import Stripe from 'stripe';
import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';
import {
  updateUserSubscription,
  markUserVerifiedComicPurchase,
} from './authVoteService';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { dispatchGelatoOrder } from './gelatoService';
import {
  atomicWriteFileSync,
  invalidateDossierCaches,
  stripeReadLimiter,
  stripeVerifyCache,
  stripeVerifyCoalescer,
  withTimeout,
} from './resilience';
// @ts-ignore
import {
  appendOrderShippingToGoogleSheets,
  upsertAccountingSaleToMasterSheet,
  upsertWallpaperPackToMasterSheet,
} from '../../api/nfc/_googleSheetsSync.js';

dotenv.config();

// Lazy Stripe initialization — NEVER crash at module evaluation time
let _stripeInstance: Stripe | null = null;

export function getStripe(): Stripe {
  if (_stripeInstance) return _stripeInstance;

  const key =
    process.env.STRIPE_SECRET_KEY ||
    process.env.STRIPE_API_KEY ||
    process.env.STRIPE_KEY ||
    '';

  if (!key) {
    throw new Error(
      'STRIPE_SECRET_KEY is not configured in Vercel. Please check Project Settings > Environment Variables.'
    );
  }

  _stripeInstance = new Stripe(key, {
    apiVersion: '2026-09-30.endive' as any,
  });

  return _stripeInstance;
}

const ORDERS_FILE = path.resolve(process.cwd(), 'data/orders.json');
const TMP_ORDERS_FILE = '/tmp/sillow_orders.json';
const INITIAL_WAVE_INVENTORY = 100;

export interface ComicOrder {
  id: string;
  date: string;
  amount: number;
  currency: string;
  customerEmail: string;
  customerName?: string;
  shippingAddress?: string;
  apartmentBus?: string;
  shippingCity?: string;
  status: 'paid' | 'pending' | 'failed';
  wave: string;
  passId: string;
  entitled: boolean;
  paymentMethod?: string;
  product?: string;
  productTitle?: string;
  isSubscription?: boolean;
  subscriptionId?: string;
  customerId?: string;
  billingInterval?: string;
}

let _cachedOrders: ComicOrder[] | null = null;
let _ordersDiskSig = '';
let _ordersLastStatAt = 0;
const ORDERS_STAT_COALESCE_MS = 250;

function getOrdersDiskSignature(): string {
  return [ORDERS_FILE, TMP_ORDERS_FILE]
    .map((file) => {
      try {
        const st = fs.statSync(file);
        return `${st.mtimeMs}:${st.size}`;
      } catch {
        return 'missing';
      }
    })
    .join('|');
}

export function loadOrders(forceReload = false): ComicOrder[] {
  const now = Date.now();
  if (!forceReload && _cachedOrders && now - _ordersLastStatAt < ORDERS_STAT_COALESCE_MS) {
    return _cachedOrders.slice();
  }
  const sig = getOrdersDiskSignature();
  _ordersLastStatAt = now;
  if (!forceReload && _cachedOrders && sig === _ordersDiskSig) {
    return _cachedOrders.slice();
  }

  const byId = new Map<string, ComicOrder>();
  for (const file of [ORDERS_FILE, TMP_ORDERS_FILE]) {
    try {
      if (fs.existsSync(file)) {
        const data = fs.readFileSync(file, 'utf-8');
        const parsed = JSON.parse(data);
        if (Array.isArray(parsed)) {
          for (const order of parsed) {
            if (order?.id) byId.set(order.id, order);
          }
        }
      }
    } catch (err) {
      console.warn('[StripeService] Could not read orders file:', err);
    }
  }
  _cachedOrders = Array.from(byId.values());
  _ordersDiskSig = sig;
  return _cachedOrders.slice();
}

export function saveOrders(orders: ComicOrder[]): void {
  const json = JSON.stringify(orders, null, 2);
  for (const file of [TMP_ORDERS_FILE, ORDERS_FILE]) {
    atomicWriteFileSync(file, json);
  }
  _cachedOrders = orders.slice();
  _ordersDiskSig = getOrdersDiskSignature();
  _ordersLastStatAt = Date.now();
  invalidateDossierCaches('inventory');
  stripeVerifyCache.clear();
}

export function isPhysicalComicOrderProduct(product?: string | null, title?: string | null): boolean {
  const prod = (product || '').trim().toLowerCase();
  const titleLower = (title || '').trim().toLowerCase();
  if (prod === 'comic' || prod === 'comic-physical') return true;
  if (prod === 'comic-digital' || prod === 'workflow' || prod === 'vocal' || prod === 'membership') return false;
  if (titleLower.includes('bing') && !titleLower.includes('digital')) return true;
  return false;
}

/**
 * Authoritatively checks whether an email address holds a confirmed, paid physical Bingäa comic order
 * across local/serverless order logs and (when configured) Stripe Checkout Sessions directly.
 * Uses TTL cache + in-flight request coalescing + bounded concurrency so 50+ concurrent gate checks
 * never burst Stripe API quotas or stall.
 */
export async function verifyPhysicalComicPurchaseViaStripe(
  email: string
): Promise<{ verified: boolean; orderId?: string; source?: string }> {
  const cleanEmail = (email || '').trim().toLowerCase();
  if (!cleanEmail) return { verified: false };

  // 1. Fast check: mtime-cached persisted orders.json / /tmp/sillow_orders.json
  const localOrders = loadOrders();
  const matchedLocal = localOrders.find(
    (o) =>
      o.status === 'paid' &&
      (o.customerEmail || '').trim().toLowerCase() === cleanEmail &&
      isPhysicalComicOrderProduct(o.product, o.productTitle)
  );
  if (matchedLocal) {
    return { verified: true, orderId: matchedLocal.id, source: 'orders_store' };
  }

  // 2. Authoritative live Stripe Checkout Session lookup (cached + coalesced + concurrency-limited)
  const key =
    process.env.STRIPE_SECRET_KEY ||
    process.env.STRIPE_API_KEY ||
    process.env.STRIPE_KEY ||
    '';
  if (!key) return { verified: false };

  const cached = stripeVerifyCache.get(cleanEmail);
  if (cached) return cached;

  return stripeVerifyCoalescer.run(cleanEmail, async () => {
    try {
      const result = await stripeReadLimiter.run(async () => {
        const stripe = getStripe();
        const sessions = await withTimeout(
          stripe.checkout.sessions.list({
            customer_details: { email: cleanEmail },
            limit: 25,
          }),
          7000,
          'stripe-verify-comic'
        );
        for (const s of sessions.data) {
          if (s.payment_status !== 'paid') continue;
          const prod = s.metadata?.product || '';
          const prodTitle = s.metadata?.product_title || '';
          if (isPhysicalComicOrderProduct(prod, prodTitle)) {
            markUserVerifiedComicPurchase(cleanEmail, s.id);
            return { verified: true, orderId: s.id, source: 'stripe_live_sessions' };
          }
        }
        return { verified: false };
      });
      stripeVerifyCache.set(cleanEmail, result, result.verified ? 60000 : 15000);
      return result;
    } catch (err) {
      console.warn('[StripeService] Stripe physical comic verification notice:', err);
      return { verified: false };
    }
  });
}

export function getInventoryStatus() {
  try {
    const orders = loadOrders();
    const claimedCount = orders.filter((o) => o.status === 'paid' && o.wave === 'Wave 2').length;
    const availableCount = Math.max(0, INITIAL_WAVE_INVENTORY - claimedCount);

    return {
      wave: 'Wave 2',
      total: INITIAL_WAVE_INVENTORY,
      claimed: claimedCount,
      available: availableCount,
    };
  } catch {
    return {
      wave: 'Wave 2',
      total: INITIAL_WAVE_INVENTORY,
      claimed: 0,
      available: INITIAL_WAVE_INVENTORY,
    };
  }
}

function parseCityPostal(raw: string): { city: string; postalCode: string } {
  const trimmed = (raw || '').trim();
  if (!trimmed) return { city: 'Unknown', postalCode: '1000' };

  const postalMatch = trimmed.match(/\d{4,5}/);
  const postalCode = postalMatch ? postalMatch[0] : '1000';
  const city = trimmed.replace(/\d{4,5}/, '').replace(/\s+/g, ' ').trim() || trimmed;

  return { city: city || 'Unknown', postalCode };
}

function sanitizeStripeString(s: string): string {
  return (s || '')
    .trim()
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u2013|\u2014/g, '-')
    .replace(/[^\x20-\x7E\u00C0-\u024F]/g, '')
    .trim();
}

export async function createStripeCheckoutSession(params: {
  customerEmail?: string;
  customerName?: string;
  shippingAddress?: string;
  apartmentBus?: string;
  shippingCity?: string;
  productId?: string;
  productTitle?: string;
  amount?: number;
  isPhysical?: boolean;
  origin?: string;
}) {
  const stripe = getStripe();
  const baseUrl = params.origin || 'https://sillowmill.com';

  const sanitizedEmail = (params.customerEmail || '').trim().toLowerCase() || undefined;
  const sanitizedName = sanitizeStripeString(params.customerName || '') || undefined;
  const sanitizedLine1 = sanitizeStripeString(params.shippingAddress || '') || undefined;
  const sanitizedLine2 = sanitizeStripeString(params.apartmentBus || '') || undefined;

  const rawCityPostal = (params.shippingCity || '').trim();
  const { city: parsedCity, postalCode: parsedPostal } = parseCityPostal(rawCityPostal);

  const truncate = (s: string, max = 480) => (s || '').slice(0, max);

  const productId = params.productId || 'comic';
  const isPhysical = params.isPhysical ?? (productId === 'comic' || productId === 'membership');

  // Dynamic product mapping
  let productName = 'Sillow Mill - Bingaa (Collectors Graphic Novel)';
  let productDescription = 'Physical First Edition Graphic Novel Drop with Scannable QR Priority Verification (Wave 2)';
  let unitAmount = 1999; // €19,99 incl. VAT
  let productImage = `${baseUrl}/images/bingaa_comic_cover.jpg`;

  if (productId === 'vocal') {
    productName = 'Sillow Mill - Vocal Acapella & Remix Pack';
    productDescription = 'Studio Acapellas of the whole "Dream of Akainoya" tracklist. 24-bit / 48kHz uncompressed WAV stems. Instantly unlocked and securely stored in your Asset Vault inside the Hub upon purchase.';
    unitAmount = params.amount ? Math.round(params.amount * 100) : 1999;
    productImage = `${baseUrl}/images/vocal_acapella_remix_pack.png`;
  } else if (productId === 'workflow' || productId === 'logic-visualizer' || productId === 'enerwise') {
    productName = 'Sillow Mill - Workflow';
    productDescription = 'Official 2D visualizer workflow, Enerwise sound architecture, vocal chain & dedicated Logic Pro template. Instantly unlocked and securely stored in your Asset Vault inside the Hub upon purchase.';
    unitAmount = params.amount ? Math.round(params.amount * 100) : 2999;
  } else if (productId === 'comic-digital') {
    productName = 'Sillow Mill - Digital Copy of Bingaa';
    productDescription = 'Complete graphic novel with interactive dual-page flipbook reader & DRM-free 4K download. Instantly unlocked and securely stored in your Asset Vault inside the Hub upon purchase.';
    unitAmount = params.amount ? Math.round(params.amount * 100) : 999;
  } else if (productId === 'world-synthesis' || productId === 'world-pass' || productId === 'pioneer-world-pass') {
    throw new Error(
      'Planet creation is exclusively unlocked with the physical Bingäa comic — not sold separately. Catch your comic at /#edition.'
    );
  } else if (productId === 'membership') {
    productName = 'Sillow Mill - Annual Pioneer Member Pass (All-Inclusive)';
    productDescription = 'Annual Pioneer Member Pass with All Digital Extras & Continuous Vault Hub Access instantly unlocked and securely stored in your Asset Vault inside the Hub upon purchase.';
    unitAmount = params.amount ? Math.round(params.amount * 100) : 6000;
  } else if (params.productTitle && params.amount) {
    productName = sanitizeStripeString(params.productTitle);
    unitAmount = Math.round(params.amount * 100);
  }

  const isSubscription = productId === 'membership';

  const lineItems: Stripe.Checkout.SessionCreateParams.LineItem[] = [
    {
      price_data: {
        currency: 'eur',
        product_data: {
          name: productName,
          description: productDescription,
          images: [productImage],
        },
        unit_amount: unitAmount,
        ...(isSubscription
          ? {
              recurring: {
                interval: 'year',
                interval_count: 1,
              },
            }
          : {}),
      },
      quantity: 1,
    },
  ];

  const sessionConfig: Stripe.Checkout.SessionCreateParams = {
    mode: isSubscription ? 'subscription' : 'payment',
    line_items: lineItems,
    customer_email: sanitizedEmail,
    automatic_tax: { enabled: true },
    tax_id_collection: { enabled: true },
    ...(!isSubscription ? { invoice_creation: { enabled: true } } : {}),
    metadata: {
      wave: 'Wave 2',
      product: productId,
      product_title: truncate(productName),
      customer_name: truncate(sanitizedName || ''),
      shipping_address: truncate(sanitizedLine1 || ''),
      apartment_bus: truncate(sanitizedLine2 || ''),
      shipping_city: truncate(parsedCity),
      shipping_postal: truncate(parsedPostal),
      billing_scheme: isSubscription ? 'annual_recurring_subscription' : 'one_time_payment',
    },
    success_url: `${baseUrl}/success?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${baseUrl}/?canceled=true`,
    billing_address_collection: 'auto',
  };

  // Automated recurring retention configuration for Annual Pioneer Pass
  if (isSubscription) {
    sessionConfig.payment_method_collection = 'always';
    sessionConfig.subscription_data = {
      description: 'Sillow Mill - Annual Pioneer Member Pass Recurring Subscription (€60.00/year)',
      metadata: {
        product: 'membership',
        wave: 'Wave 2',
        product_title: truncate(productName),
        customer_name: truncate(sanitizedName || ''),
        customer_email: truncate(sanitizedEmail || ''),
        billing_interval: 'year',
      },
    };
  }

  // Consolidate customer profile if customer already exists in Stripe
  if (sanitizedEmail) {
    try {
      const existingCustomers = await stripe.customers.list({
        email: sanitizedEmail,
        limit: 1,
      });
      if (existingCustomers.data && existingCustomers.data.length > 0) {
        sessionConfig.customer = existingCustomers.data[0].id;
        sessionConfig.customer_update = { address: 'auto', name: 'auto' };
        delete sessionConfig.customer_email;
      }
    } catch (custErr) {
      console.warn('[StripeService] Customer consolidation note:', custErr);
    }
  }

  if (isPhysical) {
    sessionConfig.shipping_address_collection = {
      allowed_countries: [
        'BE', 'NL', 'DE', 'FR', 'LU', 'GB', 'US', 'ES', 'IT', 'CH', 'AT',
        'DK', 'SE', 'NO', 'FI', 'IE', 'PT', 'CA', 'AU', 'JP',
      ],
    };
  }

  const session = await stripe.checkout.sessions.create(sessionConfig);
  return session;
}

export const createComicCheckoutSession = createStripeCheckoutSession;

export async function processCompletedCheckout(session: Stripe.Checkout.Session): Promise<ComicOrder> {
  const orders = loadOrders();
  const existingOrder = orders.find((o) => o.id === session.id);

  if (existingOrder) {
    return existingOrder;
  }

  const email = session.customer_details?.email || session.customer_email || 'unknown@sillowmill.com';
  const name = session.customer_details?.name || session.metadata?.customer_name || 'Collector';
  const productId = session.metadata?.product || 'comic';
  const isSubscription = session.mode === 'subscription' || productId === 'membership';
  const passId = `PASS-${productId.toUpperCase()}-${session.id.slice(-8).toUpperCase()}`;

  const customerId = (typeof session.customer === 'string' ? session.customer : session.customer?.id) || undefined;
  const subscriptionId = (typeof session.subscription === 'string' ? session.subscription : session.subscription?.id) || undefined;

  const newOrder: ComicOrder = {
    id: session.id,
    date: new Date().toISOString(),
    amount: (session.amount_total || (isSubscription ? 6000 : 1999)) / 100,
    currency: (session.currency || 'eur').toUpperCase(),
    customerEmail: email,
    customerName: name,
    shippingAddress: session.metadata?.shipping_address || session.customer_details?.address?.line1 || undefined,
    apartmentBus: session.metadata?.apartment_bus || session.customer_details?.address?.line2 || undefined,
    shippingCity: session.metadata?.shipping_city || session.customer_details?.address?.city || undefined,
    status: 'paid',
    wave: session.metadata?.wave || 'Wave 2',
    passId,
    entitled: true,
    paymentMethod: session.payment_method_types?.[0] || 'stripe',
    product: productId,
    productTitle: session.metadata?.product_title || (isSubscription ? 'Sillow Mill - Annual Pioneer Member Pass' : 'Sillow Mill Order'),
    isSubscription,
    subscriptionId,
    customerId,
    billingInterval: isSubscription ? 'year' : undefined,
  };

  orders.push(newOrder);
  saveOrders(orders);

  // Automated Google Sheets sync for Customer Orders & Membership Shipping Directory
  try {
    const rawProdId = (productId || '').toLowerCase();
    let productTypeLabel = session.metadata?.product_title || 'Comic Book';
    if (rawProdId === 'comic' || rawProdId === 'comic-physical') {
      productTypeLabel = 'Comic Book';
    } else if (rawProdId === 'membership') {
      productTypeLabel = 'Membership';
    } else if (rawProdId === 'world-synthesis' || rawProdId === 'world-pass' || rawProdId === 'pioneer-world-pass') {
      productTypeLabel = 'Äkinoya Pioneer World Pass';
    }

    const shipDetails = (session as any).shipping_details;
    const custDetails = session.customer_details;

    const line1 = shipDetails?.address?.line1 || custDetails?.address?.line1 || session.metadata?.shipping_address || '';
    const line2 = shipDetails?.address?.line2 || custDetails?.address?.line2 || session.metadata?.apartment_bus || '';
    const fullStreet = [line1, line2].filter(Boolean).join(', ') || '-';
    const city = shipDetails?.address?.city || custDetails?.address?.city || session.metadata?.shipping_city || '-';
    const postalCode = shipDetails?.address?.postal_code || custDetails?.address?.postal_code || session.metadata?.shipping_postal || '-';
    const country = shipDetails?.address?.country || custDetails?.address?.country || 'BE';
    const piRef = typeof session.payment_intent === 'string' ? session.payment_intent : (session.payment_intent as any)?.id || session.id;
    const invoiceRef = typeof (session as any).invoice === 'string' ? (session as any).invoice : (session as any).invoice?.id || '';
    const isPhysicalComic = isPhysicalComicOrderProduct(productId, newOrder.productTitle);
    const isBook = isPhysicalComic || rawProdId === 'comic' || rawProdId === 'comic-physical';
    const isWallpaperPurchase = rawProdId.includes('wallpaper') || String(newOrder.productTitle || '').toLowerCase().includes('wallpaper');
    const isPhysicalItem =
      rawProdId === 'comic' ||
      rawProdId === 'comic-physical' ||
      rawProdId === 'membership' ||
      Boolean((session as any).shipping_details) ||
      Boolean((session as any).shipping_cost);

    // Fetch exact Stripe processing fee if PaymentIntent is live in Stripe
    let actualStripeFeeEur: number | undefined;
    if (piRef && piRef.startsWith('pi_') && process.env.STRIPE_SECRET_KEY) {
      try {
        const stripe = getStripe();
        const pi = await stripe.paymentIntents.retrieve(piRef, {
          expand: ['latest_charge.balance_transaction'],
        });
        const bt = (pi.latest_charge as any)?.balance_transaction;
        if (bt && typeof bt.fee === 'number') {
          actualStripeFeeEur = Number((bt.fee / 100).toFixed(2));
        }
      } catch {
        // Fallback to EU standard estimate inside upsertAccountingSaleToMasterSheet
      }
    }

    // Direct Gelato POD Dispatch for physical items (Comic Books or physical Membership bundles)
    let gelatoDispatched = false;
    if (isPhysicalItem) {
      try {
        const gRes = await dispatchGelatoOrder({
          orderReferenceId: piRef || session.id,
          email,
          customerName: name || 'Collector',
          addressLine1: line1 || '-',
          addressLine2: line2 || '',
          city,
          postalCode,
          country,
          phone: custDetails?.phone || '',
          productType: productTypeLabel,
          quantity: 1,
        });
        gelatoDispatched = Boolean(gRes?.success);
      } catch (gelatoErr: any) {
        console.warn('[StripeService] Gelato POD dispatch notice:', gelatoErr);
      }
    }

    // Sync exclusively to Centrale Master Sheet -> 03_Boekhouding_Verkopen (+ 05_Alle_Contacten_Master)
    // MANDATORY 21% VAT RULE: all sales prices always include 21% BTW (Netto = Bruto / 1.21, BTW = Bruto - Netto)
    // Strict categories: ONLY "Fysiek Boek" or "Membership" (no "Digitaal Pack" category)
    const vatRate = 0.21;
    const accountingCategory = isBook ? 'Fysiek Boek' : 'Membership';
    const podCostEur = isPhysicalItem
      ? Number(Number(process.env.GELATO_DEFAULT_UNIT_COST_EUR || 6.5).toFixed(2))
      : 0;
    const refCombined = invoiceRef ? `${piRef} / ${invoiceRef}` : piRef || session.id;
    const formattedShippingAddress = [
      fullStreet !== '-' ? fullStreet : '',
      [postalCode !== '-' ? postalCode : '', city !== '-' ? city : ''].filter(Boolean).join(' '),
      country || '',
    ]
      .filter(Boolean)
      .join(', ');

    await upsertAccountingSaleToMasterSheet({
      orderId: session.id,
      date: newOrder.date,
      customerName: name || 'Collector',
      email,
      country,
      sku: rawProdId,
      productTitle: newOrder.productTitle || productTypeLabel,
      isBook,
      category: accountingCategory,
      quantity: 1,
      grossAmountEur: newOrder.amount,
      vatRate,
      stripeFeeEur: actualStripeFeeEur,
      podCostEur,
      paymentMethod: newOrder.paymentMethod || 'Stripe',
      paymentIntentId: refCombined,
      fulfillmentStatus: isPhysicalItem
        ? gelatoDispatched
          ? 'Betaald / In Production'
          : 'Betaald / Fysiek In Behandeling'
        : 'Betaald / Digitaal',
      qrActivation: isPhysicalComic ? 'JA — Comic QR Unlocked' : 'NEE',
      shippingAddress: formattedShippingAddress,
    }).catch((sheetErr: any) => {
      console.warn('[StripeService] Master Sheet bookkeeping sync warning:', sheetErr);
    });

    // If a paid Wallpaper Pack was purchased, log in 02_Wallpaper_Packs for automatic Resend dispatch
    if (isWallpaperPurchase) {
      await upsertWallpaperPackToMasterSheet({
        requestId: `WP-${session.id.slice(-8).toUpperCase()}`,
        timestamp: newOrder.date,
        customerName: name || 'Collector',
        email,
        requestType: 'Aankoop',
        packName: newOrder.productTitle || 'Äkinoya Official Wallpaper Pack',
        dispatchStatus: 'Te versturen',
        campaignRef: `Stripe Order ${session.id}`,
      }).catch(() => {});
    }
  } catch (sheetSyncErr) {
    console.warn('[StripeService] Error constructing bookkeeping sheet payload:', sheetSyncErr);
  }

  // Record verified physical Bingäa comic purchase for exclusive QR Synthesis Gate unlock
  if (isPhysicalComicOrderProduct(productId, newOrder.productTitle)) {
    try {
      markUserVerifiedComicPurchase(email, session.id);
      if (isSupabaseConfigured) {
        supabase
          .from('profiles')
          .update({
            has_verified_comic_purchase: true,
            comic_order_id: session.id,
            updated_at: new Date().toISOString(),
          })
          .ilike('email', email)
          .then(({ error }) => {
            if (error) {
              console.warn('[StripeService] Supabase comic purchase sync warning:', error.message);
            }
          });
      }
    } catch (cErr) {
      console.warn('[StripeService] Physical comic verification record notice:', cErr);
    }
  }

  // Automatically grant Annual Pass entitlements and record renewal schedule
  if (isSubscription || productId === 'membership') {
    try {
      const renewalDate = new Date();
      renewalDate.setFullYear(renewalDate.getFullYear() + 1);

      updateUserSubscription(email, {
        role: 'ANNUAL_PASS',
        subscriptionStatus: 'active',
        stripeCustomerId: customerId,
        stripeSubscriptionId: subscriptionId,
        subscriptionRenewalDate: renewalDate.toISOString(),
        subscriptionCancelAtPeriodEnd: false,
        hasVipPass: true,
      });
    } catch (uErr) {
      console.warn('[StripeService] Profile auto-update notice:', uErr);
    }
  }

  return newOrder;
}

/**
 * Handles automated annual renewal invoice payments from Stripe (SEPA direct debit / card domiciliëring).
 * Renews access, updates order records, and extends subscription expiration.
 */
export async function processSubscriptionInvoice(invoice: Stripe.Invoice): Promise<ComicOrder | null> {
  const invoiceId = invoice.id;
  if (!invoiceId) return null;

  const orders = loadOrders();
  const existingOrder = orders.find((o) => o.id === invoiceId);
  if (existingOrder) {
    return existingOrder;
  }

  const email = invoice.customer_email || 'unknown@sillowmill.com';
  const name = invoice.customer_name || 'Annual Member';
  const rawSub = (invoice as any).subscription ?? (invoice as any).parent?.subscription_details?.subscription;
  const subscriptionId = (typeof rawSub === 'string' ? rawSub : rawSub?.id) || undefined;
  const rawCust = invoice.customer;
  const customerId = (typeof rawCust === 'string' ? rawCust : (rawCust as any)?.id) || undefined;

  let renewalDateStr: string;
  const periodEndUnix = invoice.lines?.data?.[0]?.period?.end;
  if (periodEndUnix) {
    renewalDateStr = new Date(periodEndUnix * 1000).toISOString();
  } else {
    const nextYear = new Date();
    nextYear.setFullYear(nextYear.getFullYear() + 1);
    renewalDateStr = nextYear.toISOString();
  }

  const passId = `PASS-RENEWAL-${invoiceId.slice(-8).toUpperCase()}`;

  const renewalOrder: ComicOrder = {
    id: invoiceId,
    date: new Date().toISOString(),
    amount: (invoice.amount_paid || 6000) / 100,
    currency: (invoice.currency || 'eur').toUpperCase(),
    customerEmail: email,
    customerName: name,
    status: 'paid',
    wave: 'Wave 2',
    passId,
    entitled: true,
    paymentMethod: 'automated_annual_renewal',
    product: 'membership',
    productTitle: 'Sillow Mill - Annual Pioneer Member Pass (Automated Annual Renewal)',
    isSubscription: true,
    subscriptionId,
    customerId,
    billingInterval: 'year',
  };

  orders.push(renewalOrder);
  saveOrders(orders);

  // Extend active Annual Pass role and update next annual renewal timestamp
  try {
    updateUserSubscription(email, {
      role: 'ANNUAL_PASS',
      subscriptionStatus: 'active',
      stripeCustomerId: customerId,
      stripeSubscriptionId: subscriptionId,
      subscriptionRenewalDate: renewalDateStr,
      subscriptionCancelAtPeriodEnd: false,
      hasVipPass: true,
    });
  } catch (uErr) {
    console.warn('[StripeService] Invoice renewal profile update notice:', uErr);
  }

  // Sync invoice payment to Centrale Master Sheet -> 03_Boekhouding_Verkopen (21% BTW for Membership)
  try {
    const invoiceNum = (invoice as any).number || invoiceId;
    const piId =
      typeof (invoice as any).payment_intent === 'string'
        ? (invoice as any).payment_intent
        : (invoice as any).payment_intent?.id || invoiceNum;
    const country = invoice.customer_address?.country || 'BE';
    await upsertAccountingSaleToMasterSheet({
      orderId: invoiceId,
      date: renewalOrder.date,
      customerName: name,
      email,
      country,
      sku: 'membership',
      productTitle: renewalOrder.productTitle,
      isBook: false,
      category: 'Membership',
      quantity: 1,
      grossAmountEur: renewalOrder.amount,
      vatRate: 0.21,
      podCostEur: 0,
      paymentMethod: 'Stripe Subscription / SEPA',
      paymentIntentId: `${piId} / ${invoiceNum}`,
      fulfillmentStatus: 'Betaald / Verlengd',
      qrActivation: 'NEE',
    });
  } catch (sheetErr) {
    console.warn('[StripeService] Invoice bookkeeping sync warning:', sheetErr);
  }

  return renewalOrder;
}

/**
 * Handles `charge.refunded` Stripe webhook events and records negative refund rows
 * in `03_Boekhouding_Verkopen` so Row 501 financial totals remain accurate.
 */
export async function processChargeRefund(charge: Stripe.Charge): Promise<{
  refundId: string;
  amountRefundedEur: number;
  sheetSynced: boolean;
}> {
  const chargeId = charge.id || `ch_${Date.now()}`;
  const refundOrderId = `REFUND-${chargeId}`;
  const amountRefundedEur = Number(((charge.amount_refunded || charge.amount || 0) / 100).toFixed(2));
  const email =
    charge.billing_details?.email ||
    (charge as any).receipt_email ||
    charge.metadata?.customer_email ||
    'unknown@sillowmill.com';
  const name = charge.billing_details?.name || charge.metadata?.customer_name || 'Customer';
  const country = charge.billing_details?.address?.country || 'BE';
  const prod = String(charge.metadata?.product || charge.description || '').toLowerCase();
  const isBook = prod.includes('comic') || prod.includes('bingaa') || prod.includes('book');
  const piId =
    typeof charge.payment_intent === 'string'
      ? charge.payment_intent
      : (charge.payment_intent as any)?.id || chargeId;

  const syncRes = await upsertAccountingSaleToMasterSheet({
    orderId: refundOrderId,
    date: new Date().toISOString(),
    customerName: name,
    email,
    country,
    sku: isBook ? 'SIL-BK-BINGAA-REFUND' : 'SM-MEMBERSHIP-REFUND',
    productTitle: `Terugbetaling — ${charge.description || charge.metadata?.product_title || 'Sillow Mill Order'}`,
    isBook,
    category: isBook ? 'Fysiek Boek' : 'Membership',
    quantity: -1,
    grossAmountEur: -Math.abs(amountRefundedEur),
    vatRate: 0.21,
    stripeFeeEur: 0,
    podCostEur: 0,
    paymentMethod: charge.payment_method_details?.type || 'Stripe Refund',
    paymentIntentId: piId,
    fulfillmentStatus: 'Terugbetaald',
    qrActivation: 'NEE',
  }).catch((err: any) => {
    console.warn('[StripeService] Refund bookkeeping sync warning:', err);
    return { success: false };
  });

  return {
    refundId: refundOrderId,
    amountRefundedEur,
    sheetSynced: Boolean(syncRes?.success),
  };
}
