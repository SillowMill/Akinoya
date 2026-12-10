import express, { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';
// EMERGENCY COST PROTECTION: must load first so the fal.ai network guard wraps fetch before any route runs
import {
  isFalGenerationBlocked,
  buildPrelaunchBlockedResponse,
  PRELAUNCH_MESSAGE,
  ONE_WORLD_PER_ACCOUNT_MESSAGE,
} from './falKillSwitch';
import {
  isQrOpenEarlyAccessActive,
  QR_EARLY_ACCESS_CUTOFF_ISO,
} from '../config/qrEarlyAccess';
import {
  getStripe,
  createComicCheckoutSession,
  processCompletedCheckout,
  processSubscriptionInvoice,
  processChargeRefund,
  getInventoryStatus,
  loadOrders,
  verifyPhysicalComicPurchaseViaStripe,
} from './stripeService';
import {
  getPassRecord,
  resetPassRecord,
  resetAllPassRecords,
  verifyDnaCipher,
  generateAuthenticDnaCipher,
  registerPassHolder,
  isValidPassId,
} from './nfcDnaService';
import { handleCertificateAction } from '../../api/nfc/_certificateService.js';
import {
  resetPassInGoogleSheets,
  syncPassClaimToGoogleSheets,
  syncSubscriberRowToGoogleSheets,
  appendWhitelistEmailToGoogleSheets,
  appendWaitlistSubmissionToGoogleSheets,
  appendPrelaunchWorldSubmissionToGoogleSheets,
  updateMondayBatchDeploymentInSheets,
  upsertWorldRegistrationToMasterSheet,
  findWorldRegistrationByEmailInMasterSheet,
  markWorldResetByAdminInMasterSheet,
  listReadyUnnotifiedWorldsFromMasterSheet,
  markWorldNotificationSentInMasterSheet,
  computeSegmentType,
  upsertWallpaperPackToMasterSheet,
  updateWallpaperDispatchStatusInMasterSheet,
  listPendingWallpapersFromMasterSheet,
  getMasterSheetResilienceStats,
  CENTRALE_MASTER_SPREADSHEET_ID,
  WHITELIST_SPREADSHEET_ID,
} from '../../api/nfc/_googleSheetsSync.js';
import {
  generatePlanetRenders,
  generateSectorImages,
  generateSlotRender,
  checkAndLockUserGeneration,
  lockUserGeneration,
  resetGenerationLocks,
  normalizeSlot,
  SLOT_METADATA,
  checkAndResolveDynamicVideo,
  isValAiKeyConfigured,
  verifyFalApiConnection,
  loadFalLedger,
  generateQueuedWorldsBatch,
  generateSingleWorldByIdentifier,
} from '../../api/_generatePlanet';
import { checkVipTokenStatus, claimVipTokenForUser, resetAllVipTokens, isFounderEmail } from '../lib/vipTokens';
import {
  registerUserCredentials,
  loginUserCredentials,
  getUserFromSessionToken,
  updateUserPassword,
  updateUserSubscription,
  getUserByEmail,
  getUserByStripeCustomerId,
  castSubmissionVote,
  getVotesSummary,
  saveSubmissionRecord,
  findExistingSubmissionByAccount,
  resetUserWorldByEmail,
  getAllSubmissionRecords,
  getSubmissionRecordByIdOrAccount,
  deployMondayBatchRecords,
  resetTestAccountData,
  getUserWorldCreationSlots,
  isOwnerAdminEmail,
  markUserPlanetClaimed,
} from './authVoteService';
import {
  sendWallpaperPackEmail,
  sendWorldRegistrationConfirmationEmail,
  sendWorldReadyEmail,
  validateGeneratedMainPlanetImageUrl,
} from './resendEmailService';
import { validatePlanetName, validateUserText } from '../utils/profanityFilter';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import {
  QueueSaturatedError,
  OperationTimeoutError,
  SlidingWindowRateLimiter,
  dossierReadCache,
  dossierReadCoalescer,
  accountWriteMutex,
  mediaProxyLimiter,
  mediaProxyCoalescer,
  mediaProxyByteCache,
  resendApiLimiter,
  stripeReadLimiter,
  loungeReadCache,
  loungeReadCoalescer,
  loungeWriteMutex,
  invalidateDossierCaches,
  withTimeout,
  fetchWithTimeoutAndRetry,
} from './resilience';
import {
  getPioneerLoungeState,
  getPioneerNewsDrops,
  postPioneerNewsDrop,
  postLoungeChatMessage,
  createLoungeShowcasePost,
  addLoungeShowcaseReply,
  toggleLoungeShowcaseLike,
  saveLoungeUploadedFile,
  sanitizeLoungeUserText,
  sanitizeOptionalHttpUrl,
  readLoungeUploadedFile,
  purgeLoungeTestDataByMarker,
  isFounderActor,
  isMemberActor,
  MAX_LOUNGE_UPLOAD_BYTES,
  type LoungeActor,
} from './pioneerLoungeService';
import { fetchLinkPreview } from './linkPreview';
import { scanLinkSafety, scanMessageLinks } from './safeLinkScanner';
import {
  applyHardenedVaultHeaders,
  checkVaultPreviewRateLimit,
  checkVaultStreamRateLimit,
  checkVaultTokenRateLimit,
  findVaultUnreleasedTrack,
  getVaultUnreleasedCatalog,
  isBlockedScraperUserAgent,
  isSameOriginVaultRequest,
  mintEphemeralPreviewToken,
  mintEphemeralStreamToken,
  serveProtectedAudioChunk,
  serveProtectedPreviewChunk,
  verifyEphemeralPreviewToken,
  verifyEphemeralStreamToken,
} from './vaultAudioService';
import {
  checkVaultDownloadTicketRateLimit,
  consumeSingleUseDownloadTicket,
  findVaultAsset,
  mintSingleUseDownloadTicket,
  resolveVaultAssetFilePath,
  streamProtectedVaultDownload,
} from './vaultDownloadService';

const EXTERNAL_SYNC_TIMEOUT_MS = 6500;
const mediaProxyRateLimiter = new SlidingWindowRateLimiter({
  maxRequests: 240,
  windowMs: 60_000,
});
const authPostRateLimiter = new SlidingWindowRateLimiter({
  maxRequests: 15,
  windowMs: 15 * 60_000,
});
const loungeWriteRateLimiter = new SlidingWindowRateLimiter({
  maxRequests: 20,
  windowMs: 60_000,
});
const API_CONTENT_SECURITY_POLICY =
  "default-src 'self'; script-src 'self' 'unsafe-inline' https://js.stripe.com https://va.vercel-scripts.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' data: https://fonts.gstatic.com; img-src 'self' data: blob: https:; media-src 'self' blob: data: https:; connect-src 'self' blob: https://*.supabase.co wss://*.supabase.co https://api.stripe.com https://vitals.vercel-insights.com https://va.vercel-scripts.com; worker-src 'self' blob:; frame-src 'self' https://js.stripe.com https://checkout.stripe.com https://hooks.stripe.com; object-src 'none'; base-uri 'self'; form-action 'self' https://checkout.stripe.com; frame-ancestors 'none'";

function getClientIp(req: Request): string {
  const fwd = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
  return fwd || req.ip || req.socket?.remoteAddress || 'unknown';
}

function validateWorldPayloadProfanity(payload: any): { isValid: boolean; error?: string } {
  const ha = payload?.humanAnswers || payload?.answers || {};
  const planetName = String(payload?.planetName || payload?.worldName || ha?.planetName || '').trim();
  if (planetName) {
    const nameCheck = validatePlanetName(planetName);
    if (!nameCheck.isValid) return nameCheck;
  }

  const fieldsToCheck: Array<[string, any]> = [
    ['your planetary biome', payload?.customBiome || ha?.customBiome || payload?.biome || ha?.biome],
    ['Question 1 (Inner Landscape)', payload?.q1 || ha?.naturalEnvironment || payload?.naturalEnvironment || payload?.atmosphere],
    ['Question 2 (Elemental Drive)', payload?.q2 || ha?.creativeExpression || payload?.creativeExpression || payload?.flora],
    ['Question 3 (Color Palette)', payload?.q3 || ha?.colorPalette || payload?.colorPalette || payload?.landmark],
    ['Question 4 (Life & Fauna)', payload?.q4 || ha?.admiredCreature || payload?.admiredCreature || payload?.fauna],
    ['Question 5 (Life Motto)', payload?.q5 || ha?.futurePromise || ha?.lifePhilosophy || payload?.futurePromise || payload?.lifePhilosophy],
  ];

  for (const [label, val] of fieldsToCheck) {
    const str = String(val || '').trim();
    if (!str) continue;
    const res = validateUserText(str, label, { required: false, minLength: 0, maxLength: 1000 });
    if (!res.isValid) return res;
  }

  return { isValid: true };
}

function hasValidAdminKey(req: Request): boolean {
  const providedKey = String(
    req.headers['x-admin-key'] ||
      req.headers['x-cron-secret'] ||
      req.body?.adminKey ||
      req.query?.adminKey ||
      ''
  ).trim();
  const configuredKey = String(process.env.ADMIN_KEY || process.env.CRON_SECRET || '').trim();
  if (!configuredKey || !providedKey) return false;
  try {
    const a = Buffer.from(providedKey);
    const b = Buffer.from(configuredKey);
    return a.length === b.length && crypto.timingSafeEqual(a, b);
  } catch {
    return false;
  }
}

function isProtectedAdminRequest(req: Request): boolean {
  if (hasValidAdminKey(req)) return true;
  const email = String(req.headers['x-admin-email'] || req.body?.adminEmail || req.query?.adminEmail || '').trim().toLowerCase();
  if (email && (isFounderEmail(email) || isOwnerAdminEmail(email))) return true;
  return false;
}

export const apiApp = express();
apiApp.disable('x-powered-by');
export const apiRouter = express.Router();

// ─── Global Security Headers Middleware (API & Serverless) ───────────────────
apiApp.use((_req: Request, res: Response, next: NextFunction) => {
  res.setHeader('Strict-Transport-Security', 'max-age=63072000; includeSubDomains; preload');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), interest-cohort=()');
  res.setHeader('Content-Security-Policy', API_CONTENT_SECURITY_POLICY);
  next();
});

// ─── Per-IP Sliding-Window Rate Limit for Auth Mutation Endpoints ────────────
apiRouter.use('/auth', (req: Request, res: Response, next: NextFunction): void => {
  if (req.method !== 'POST') {
    next();
    return;
  }
  const rate = authPostRateLimiter.check(`auth:${getClientIp(req)}`);
  if (!rate.allowed) {
    res.setHeader('Retry-After', String(rate.retryAfterSeconds));
    res.status(429).json({
      success: false,
      code: 'RATE_LIMITED',
      error: 'Too many authentication attempts. Please wait a few minutes before trying again.',
      retryAfterSeconds: rate.retryAfterSeconds,
    });
    return;
  }
  next();
});

// ─── Gateway Health Check & Resilience Telemetry ──────────────────────────────
apiRouter.get('/', (_req: Request, res: Response): void => {
  res.setHeader('Cache-Control', 'no-store');
  res.status(200).json({
    status: 'online',
    protocol: 'Akinoya VIP Protocol Gateway',
    uptimeSec: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
    resilience: {
      dossierReadCache: dossierReadCache.getStats(),
      dossierReadCoalescer: dossierReadCoalescer.getStats(),
      activeAccountLocks: accountWriteMutex.getActiveKeysCount(),
      mediaProxyLimiter: mediaProxyLimiter.getStats(),
      mediaProxyCoalescer: mediaProxyCoalescer.getStats(),
      mediaProxyByteCache: mediaProxyByteCache.getStats(),
      resendApiLimiter: resendApiLimiter.getStats(),
      stripeReadLimiter: stripeReadLimiter.getStats(),
      loungeReadCache: loungeReadCache.getStats(),
      activeLoungeLocks: loungeWriteMutex.getActiveKeysCount(),
      googleSheets: getMasterSheetResilienceStats(),
    },
  });
});

// ─── Middleware: always set JSON content-type for all /api responses ──────────
apiApp.use('/api', (_req: Request, res: Response, next: NextFunction) => {
  res.setHeader('Content-Type', 'application/json');
  next();
});

// ─── Stripe Webhook (raw body BEFORE json parser) ─────────────────────────────
apiApp.post(
  ['/api/webhooks/stripe', '/api/stripe-webhook', '/webhooks/stripe', '/stripe-webhook'],
  express.raw({ type: '*/*' }),
  async (req: Request, res: Response): Promise<void> => {
    const sig = req.headers['stripe-signature'];
    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

    let event: any;

    try {
      const stripe = getStripe();
      if (webhookSecret && sig) {
        event = stripe.webhooks.constructEvent(req.body, sig, webhookSecret);
      } else {
        const rawPayload = typeof req.body === 'string' ? req.body : req.body.toString('utf8');
        event = JSON.parse(rawPayload);
      }
    } catch (err: any) {
      console.error(`[API Webhook] Webhook error: ${err.message}`);
      res.status(400).json({ error: `Webhook Error: ${err.message}` });
      return;
    }

    if (event.type === 'checkout.session.completed') {
      const session = event.data.object;
      try {
        const order = await processCompletedCheckout(session);
        res.status(200).json({
          received: true,
          type: 'checkout.session.completed',
          orderId: order.id,
          passId: order.passId,
          waveRemaining: getInventoryStatus().available,
        });
        return;
      } catch (err: any) {
        console.error('[API Webhook] Error processing checkout completion:', err);
        res.status(500).json({ error: 'Failed to process order' });
        return;
      }
    }

    // ── Automated Annual Renewal (SEPA Direct Debit / Saved Card Domiciliëring) ──
    if (event.type === 'invoice.payment_succeeded') {
      const invoice = event.data.object;
      try {
        const order = await processSubscriptionInvoice(invoice);
        res.status(200).json({
          received: true,
          type: 'invoice.payment_succeeded',
          orderId: order?.id,
          renewed: Boolean(order),
        });
        return;
      } catch (err: any) {
        console.error('[API Webhook] Error processing subscription invoice payment:', err);
        res.status(500).json({ error: 'Failed to process invoice payment' });
        return;
      }
    }

    // ── Charge Refunded (Sync negative refund row to 03_Boekhouding_Verkopen) ──
    if (event.type === 'charge.refunded') {
      const charge = event.data.object;
      try {
        const refundRes = await processChargeRefund(charge);
        res.status(200).json({
          received: true,
          type: 'charge.refunded',
          ...refundRes,
        });
        return;
      } catch (err: any) {
        console.error('[API Webhook] Error processing charge refund:', err);
        res.status(500).json({ error: 'Failed to process charge refund' });
        return;
      }
    }

    // ── Subscription Status Updates (Cancellations, Renewals, Active Status) ──
    if (event.type === 'customer.subscription.updated') {
      const subscription = event.data.object;
      try {
        const customerId = typeof subscription.customer === 'string' ? subscription.customer : subscription.customer?.id;
        const user = getUserByStripeCustomerId(customerId);
        if (user) {
          const cancelAtPeriodEnd = Boolean(subscription.cancel_at_period_end);
          const status = subscription.status === 'active' ? 'active' : (subscription.status || 'inactive');
          const renewalDate = subscription.current_period_end
            ? new Date(subscription.current_period_end * 1000).toISOString()
            : undefined;

          updateUserSubscription(user.email, {
            subscriptionStatus: status,
            stripeCustomerId: customerId,
            stripeSubscriptionId: subscription.id,
            subscriptionRenewalDate: renewalDate,
            subscriptionCancelAtPeriodEnd: cancelAtPeriodEnd,
          });
        }
        res.status(200).json({ received: true, type: 'customer.subscription.updated' });
        return;
      } catch (err: any) {
        console.error('[API Webhook] Error updating subscription:', err);
        res.status(500).json({ error: 'Failed to update subscription' });
        return;
      }
    }

    // ── Subscription Termination (Expired or Revoked) ──
    if (event.type === 'customer.subscription.deleted') {
      const subscription = event.data.object;
      try {
        const customerId = typeof subscription.customer === 'string' ? subscription.customer : subscription.customer?.id;
        const user = getUserByStripeCustomerId(customerId);
        if (user) {
          updateUserSubscription(user.email, {
            role: user.hasVipPass ? 'VIP_GUEST' : 'FREE',
            subscriptionStatus: 'canceled',
            subscriptionCancelAtPeriodEnd: false,
          });
        }
        res.status(200).json({ received: true, type: 'customer.subscription.deleted' });
        return;
      } catch (err: any) {
        console.error('[API Webhook] Error processing subscription deletion:', err);
        res.status(500).json({ error: 'Failed to delete subscription' });
        return;
      }
    }

    res.status(200).json({ received: true, event: event.type });
  }
);

// ─── Pioneer Lounge Binary File Upload (raw body BEFORE json parser, 4MB max) ─
const loungeRawUploadParser = express.raw({
  type: '*/*',
  limit: `${Math.ceil(MAX_LOUNGE_UPLOAD_BYTES / (1024 * 1024)) + 0.25}mb`,
});
apiApp.post(
  ['/api/lounge/upload', '/lounge/upload'],
  (req: Request, res: Response, next: NextFunction) => {
    if (Buffer.isBuffer(req.body) && req.body.length > 0) {
      next();
      return;
    }
    loungeRawUploadParser(req, res, next);
  },
  async (req: Request, res: Response): Promise<void> => {
    try {
      const rate = loungeWriteRateLimiter.check(`upload:${getClientIp(req)}`);
      if (!rate.allowed) {
        res.setHeader('Retry-After', String(rate.retryAfterSeconds));
        res.status(429).json({
          success: false,
          code: 'RATE_LIMITED',
          error: 'Too many uploads in a short moment. Please retry shortly.',
          retryAfterSeconds: rate.retryAfterSeconds,
        });
        return;
      }

      const { authenticated } = await resolveLoungeActorFromReq(req);
      if (!authenticated) {
        res.status(401).json({
          success: false,
          code: 'AUTH_REQUIRED',
          error: 'Sign in with your account to upload files to the Pioneer Lounge.',
        });
        return;
      }

      const rawHeaderName = String(req.headers['x-file-name'] || req.query?.filename || 'member-upload').trim();
      let decodedName = rawHeaderName;
      try {
        decodedName = decodeURIComponent(rawHeaderName);
      } catch {
        decodedName = rawHeaderName;
      }

      const buf = Buffer.isBuffer(req.body)
        ? req.body
        : typeof req.body === 'string'
        ? Buffer.from(req.body, 'binary')
        : Buffer.alloc(0);

      const saved = saveLoungeUploadedFile({
        buffer: buf,
        contentType: String(req.headers['content-type'] || ''),
        originalName: decodedName,
      });

      if (!saved.success) {
        const status = saved.code === 'FILE_TOO_LARGE' ? 413 : 400;
        res.status(status).json(saved);
        return;
      }

      res.status(200).json(saved);
    } catch (err: any) {
      console.error('[API Lounge] POST /lounge/upload error:', err);
      res.status(500).json({ success: false, error: err?.message || 'File upload failed.' });
    }
  }
);

// ─── Standard JSON middleware for remaining routes (2MB ceiling) ──────────────
apiApp.use(express.json({ limit: '2mb' }));

// ─── 1. Create Checkout Session ───────────────────────────────────────────────
apiRouter.post('/create-checkout-session', async (req: Request, res: Response): Promise<void> => {
  try {
    const {
      customerEmail,
      customerName,
      customerPassword,
      shippingAddress,
      shippingCity,
      apartmentBus,
      productId,
      productTitle,
      amount,
      isPhysical,
    } = req.body || {};
    const origin = req.headers.origin || (req.headers.referer ? new URL(req.headers.referer).origin : undefined);

    const normalizedProdId = String(productId || '').trim().toLowerCase();
    if (
      normalizedProdId === 'world-synthesis' ||
      normalizedProdId === 'world-pass' ||
      normalizedProdId === 'pioneer-world-pass'
    ) {
      res.status(410).json({
        error:
          'Planet creation is exclusively unlocked with the physical Bingäa comic — not sold separately. Catch your comic at /#edition.',
        redirectTo: '/#edition',
      });
      return;
    }

    // Automated account creation upon checkout submission
    if (customerPassword && customerPassword.length >= 6 && customerEmail) {
      try {
        const parts = (customerName || '').trim().split(' ');
        const firstName = parts[0] || 'Collector';
        const lastName = parts.slice(1).join(' ') || '';
        const role = (productId === 'membership' ? 'ANNUAL_PASS' : 'VIP_GUEST') as any;
        await registerUserCredentials({
          email: customerEmail,
          password: customerPassword,
          firstName,
          lastName,
          role,
        }).catch(() => {});
      } catch (regErr) {
        console.warn('[Checkout] Account auto-registration notice:', regErr);
      }
    }

    const session = await createComicCheckoutSession({
      customerEmail,
      customerName,
      shippingAddress,
      shippingCity,
      apartmentBus,
      productId: productId || (req.body?.plan === 'membership' ? 'membership' : undefined),
      productTitle,
      amount,
      isPhysical,
      origin,
    });

    res.status(200).json({
      url: session.url,
      sessionId: session.id,
    });
  } catch (err: any) {
    console.error('[API] create-checkout-session error:', err);
    res.status(500).json({
      error: err?.message || 'Failed to initialize Stripe Checkout session',
    });
  }
});

apiRouter.get('/user/world-slots', async (req: Request, res: Response): Promise<void> => {
  const email = ((req.query.email as string) || '').trim().toLowerCase();
  const slots = email ? getUserWorldCreationSlots(email) : 0;
  res.status(200).json({ success: true, email, slots });
});

// ─── 2. Inventory Status (Cached + Coalesced) ─────────────────────────────────
apiRouter.get('/inventory/status', async (_req: Request, res: Response): Promise<void> => {
  try {
    const cacheKey = 'inventory:status';
    let inventory = dossierReadCache.get(cacheKey);
    const cacheHit = inventory !== undefined;
    if (!cacheHit) {
      inventory = await dossierReadCoalescer.run(cacheKey, async () => {
        const fresh = getInventoryStatus();
        dossierReadCache.set(cacheKey, fresh, 5000);
        return fresh;
      });
    }
    res.setHeader('Cache-Control', 'public, max-age=5, stale-while-revalidate=20');
    res.setHeader('X-Sillow-Cache', cacheHit ? 'HIT' : 'MISS');
    res.status(200).json(inventory);
  } catch (err: any) {
    console.error('[API] inventory/status error:', err);
    res.status(200).json({ wave: 'Wave 2', total: 100, claimed: 0, available: 100 });
  }
});

// ─── 3. Session Verification ──────────────────────────────────────────────────
apiRouter.get('/checkout/session/:id', async (req: Request, res: Response): Promise<void> => {
  try {
    const sessionId = req.params.id;
    const stripe = getStripe();
    const session = await stripe.checkout.sessions.retrieve(sessionId);
    const orders = loadOrders();
    const matchedOrder = orders.find((o) => o.id === sessionId);

    res.status(200).json({
      session,
      order: matchedOrder || null,
      passId: matchedOrder
        ? matchedOrder.passId
        : `PASS-${(session.metadata?.product || 'BINGAA').toUpperCase()}-${session.id.slice(-8).toUpperCase()}`,
      status: session.payment_status,
      customerEmail: session.customer_details?.email,
      customerName: session.customer_details?.name,
      product: matchedOrder?.product || session.metadata?.product || 'comic',
      productTitle: matchedOrder?.productTitle || session.metadata?.product_title || 'Sillow Mill Order',
      amount: session.amount_total ? session.amount_total / 100 : undefined,
    });
  } catch (err: any) {
    console.error('[API] Retrieve session error:', err);
    res.status(404).json({ error: 'Session not found or invalid.' });
  }
});

// ─── 4. NFC Magic Link Token Redemption & Device Binding ──────────────────────
const _nfcRedemptions = new Map<string, { deviceId: string; redeemedAt: string }>();

apiRouter.all(['/nfc/redeem', '/nfc/verify'], (req: Request, res: Response): void => {
  const token = ((req.body?.token || req.query?.token) as string)?.trim().toUpperCase();
  const deviceId = (((req.body?.deviceId || req.query?.deviceId) as string) || 'UNKNOWN_DEVICE').trim();

  if (!token) {
    res.status(400).json({
      success: false,
      error: 'MISSING_TOKEN',
      message: 'Token parameter is required for NFC redemption.',
    });
    return;
  }

  if (!isValidPassId(token)) {
    res.status(403).json({
      success: false,
      error: 'INVALID_PASS_ID',
      token,
      message: 'This Pass ID is not recognized. Please use an authentic Äkinoya NFC pass.',
    });
    return;
  }

  const existing = _nfcRedemptions.get(token);

  if (existing) {
    if (existing.deviceId === deviceId) {
      res.status(200).json({
        success: true,
        bound: true,
        isExistingDevice: true,
        token,
        message: 'NFC Pass verified for authorized device session.',
      });
      return;
    } else {
      res.status(403).json({
        success: false,
        error: 'TOKEN_ALREADY_BOUND',
        token,
        message: 'This NFC magic link has already been bound to another device. Transfer not permitted.',
      });
      return;
    }
  }

  _nfcRedemptions.set(token, {
    deviceId,
    redeemedAt: new Date().toISOString(),
  });

  res.status(200).json({
    success: true,
    bound: true,
    isNewRedemption: true,
    token,
    message: 'NFC Pass successfully redeemed and bound to device.',
  });
});

// ─── 5. NXP NTAG 424 DNA Dynamic Verification Endpoint ────────────────────────
apiRouter.all('/nfc/verify-dna', (req: Request, res: Response): void => {
  const token = (req.body?.token || req.body?.id || req.query?.token || req.query?.id) as string;
  const enc = (req.body?.enc || req.query?.enc) as string | undefined;
  const cmac = (req.body?.cmac || req.query?.cmac) as string | undefined;

  if (!isValidPassId(token)) {
    res.status(403).json({
      valid: false,
      isAuthentic: false,
      status: 'INVALID PASS ID',
      error: 'INVALID_PASS_ID',
      message: 'This Pass ID is not recognized. Use the verification link from your physical Äkinoya pass.',
    });
    return;
  }

  const result = verifyDnaCipher(token, enc, cmac);
  const pass = getPassRecord(token);

  if (!result.valid) {
    res.status(403).json({
      valid: false,
      isAuthentic: false,
      status: result.status,
      error: result.error,
      message: result.message,
      pass,
    });
    return;
  }

  res.status(200).json({
    valid: true,
    isAuthentic: Boolean(enc && result.valid),
    status: enc ? 'AUTHENTIC FOUNDING PASS VERIFIED' : result.status,
    message: result.message,
    counter: result.counter,
    pass,
  });
});

// ─── 5.5. Send Card PIN via Resend ─────────────────────────────────────────
apiRouter.post('/nfc/send-pin', async (req: Request, res: Response): Promise<void> => {
  const result = await handleCertificateAction({
    action: 'send-pin',
    token: req.body?.token || req.body?.passId || req.body?.id,
    email: req.body?.email,
    ownerName: req.body?.ownerName || req.body?.holderName || req.body?.name,
  });
  res.status(result.status).json(result.body);
});

// ─── 6. Holder Pass Registration ──────────────────────────────────────────────
apiRouter.post('/nfc/register', async (req: Request, res: Response): Promise<void> => {
  const body = req.body || {};

  // Magic Link dispatch via Resend
  if (body.action === 'magic-link') {
    const email = ((body.email as string) || '').trim().toLowerCase();
    const token = (body.token as string) || 'AKN-VIP-2027-X0914';
    if (!email || !email.includes('@')) {
      res.status(400).json({ success: false, error: 'INVALID_EMAIL', message: 'Please enter a valid email address.' });
      return;
    }

    const resendApiKey = process.env.RESEND_API_KEY || '';
    const host = req.headers['x-forwarded-host'] || req.headers?.host;
    const proto = req.headers['x-forwarded-proto'] || 'https';
    const baseUrl = req.headers?.origin || (host ? `${proto}://${host}` : 'https://www.sillowmill.com');
    const magicUrl = `${baseUrl}/verify/${token}?auth=magic&email=${encodeURIComponent(email)}`;

    // Also synchronize magic-link VIP email to Google Sheets
    const magicHolderName = ((body.ownerName || body.holderName || email.split('@')[0]) as string).trim();
    syncPassClaimToGoogleSheets(token, magicHolderName, email).catch(() => {});

    if (!resendApiKey) {
      res.status(200).json({ success: true, message: `Magic link dispatched to ${email}.`, magicUrl, devMode: true });
      return;
    }

    try {
      await resendApiLimiter.run(() =>
        fetchWithTimeoutAndRetry(
          'https://api.resend.com/emails',
          {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${resendApiKey}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              from: process.env.AUTH_FROM_EMAIL || process.env.RESEND_FROM_EMAIL || 'Sillow Mill <auth@sillowmill.com>',
              to: [email],
              subject: 'Your Äkinoya VIP Magic Sign-In Link',
              html: `<div style="background-color: #05080e; color: #ffffff; padding: 32px; font-family: sans-serif; text-align: center; border-radius: 12px;">
            <h2 style="color: #38bdf8; margin-bottom: 12px;">Äkinoya Community Access</h2>
            <p style="color: #94a3b8; font-size: 14px; margin-bottom: 24px;">Click the button below to sign in instantly with your verified pass session.</p>
            <a href="${magicUrl}" style="background-color: #06b6d4; color: #000000; padding: 12px 24px; border-radius: 8px; font-weight: bold; text-decoration: none; display: inline-block;">SIGN IN TO ÄKINOYA →</a>
            <p style="color: #64748b; font-size: 11px; margin-top: 24px;">If you did not request this email, you can safely ignore it.</p>
          </div>`,
            }),
          },
          { timeoutMs: 7000, maxRetries: 2, label: 'resend-magic-link' }
        )
      );
    } catch (err) {
      console.warn('[Register/MagicLink] Dispatch failed:', err);
    }

    res.status(200).json({ success: true, message: `Magic link dispatched to ${email}. Check your inbox!` });
    return;
  }

  // Bingäa Certificate of Authenticity actions (Card PIN + optional email OTP)
  if (body.action === 'send-pin' || body.action === 'send-otp' || body.action === 'certify') {
    const result = await handleCertificateAction(body);
    if (body.action === 'certify' && result.status === 200) {
      const certPassId = (body.token || body.passId || body.id) as string;
      const certName = (body.ownerName || body.holderName || body.name) as string;
      const certEmail = (body.email || body.ownerEmail || body.holderEmail) as string | undefined;
      if (certPassId && certName) {
        await registerPassHolder(certPassId, certName, certEmail, body.deviceId).catch(() => {});
      }
    }
    res.status(result.status).json(result.body);
    return;
  }

  const token = (body.token || body.id) as string;
  const ownerEmail = ((body.ownerEmail || body.email) as string | undefined)?.trim();
  const ownerName = ((body.ownerName || body.displayName || body.holderName || (ownerEmail ? ownerEmail.split('@')[0] : '')) as string).trim();
  const deviceId = body.deviceId as string | undefined;

  if (!token) {
    res.status(400).json({ success: false, error: 'MISSING_TOKEN', message: 'Token is required' });
    return;
  }

  if (!ownerName) {
    res.status(400).json({ success: false, error: 'MISSING_NAME', message: 'Owner name or handle is required' });
    return;
  }

  const result = await registerPassHolder(token, ownerName, ownerEmail, deviceId);
  res.status(result.success === false ? 403 : 200).json(result);
});

// ─── 6.5. Reset VIP Pass (Development / Test Reset) ──────────────────────────
apiRouter.all('/nfc/reset-pass', async (req: Request, res: Response): Promise<void> => {
  const token = ((req.body?.token || req.body?.id || req.query?.token || req.query?.id || 'AKN-VIP-2027-X001') as string)
    .trim()
    .toUpperCase();
  if (!isValidPassId(token)) {
    res.status(400).json({
      success: false,
      error: 'INVALID_PASS_ID',
      message: 'Pass ID not recognized.',
    });
    return;
  }

  const passRecord = resetPassRecord(token);
  _nfcRedemptions.delete(token);
  const sheetResult = await resetPassInGoogleSheets(token).catch(() => ({ synced: false }));

  res.status(200).json({
    success: true,
    token,
    message: `Digital VIP Pass ${token} has been reset to active / unclaimed status.`,
    pass: passRecord,
    sheetResult,
    resetAt: new Date().toISOString(),
  });
});

// ─── 6.6. Reset All VIP Passes (Non-Founder Reissuance) ───────────────────────
apiRouter.all('/nfc/reset-all-passes', async (req: Request, res: Response): Promise<void> => {
  try {
    const adminKey = req.body?.adminKey || req.query?.adminKey;
    const email = req.body?.email || req.query?.email;
    const isFounder = (adminKey && adminKey === process.env.ADMIN_KEY) || isFounderEmail(email as string);

    if (!isFounder) {
      res.status(403).json({ success: false, error: 'UNAUTHORIZED', message: 'Restricted to founder credentials.' });
      return;
    }

    // Reset local/tmp pass store for all guest tokens X001..X100
    resetAllPassRecords();

    // Re-initialize Founder Pass #0
    const founderPass = getPassRecord('AKN-VIP-2027-X0914');
    founderPass.ownerName = 'Odi Selis';
    founderPass.ownerEmail = 'odi.selis3@gmail.com';
    founderPass.isClaimed = true;
    founderPass.status = 'MASTER FOUNDER ORIGINAL';

    // In Supabase, reset guest tokens and preserve founder
    const supabaseReset = await resetAllVipTokens().catch((e: any) => ({ success: false, error: e?.message }));

    res.status(200).json({
      success: true,
      message: 'All non-founder VIP tokens have been reset and re-issued. Founder Pass (#0) remains active.',
      founderPass,
      supabaseReset,
      timestamp: new Date().toISOString(),
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err?.message || 'Reset failed' });
  }
});

// ─── 7. Wallpaper Pack & Whitelist Subscription (Centrale Master Sheet + Idempotent Resend) ──
apiRouter.post(['/whitelist/subscribe', '/wallpaper/register'], async (req: Request, res: Response): Promise<void> => {
  const rawEmail = ((req.body?.email as string) || '').trim().toLowerCase();
  const isValidEmail = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(rawEmail);

  if (!rawEmail || !isValidEmail) {
    res.status(400).json({ success: false, error: 'INVALID_EMAIL', message: 'Please provide a valid email address.' });
    return;
  }

  const customerName = String(req.body?.name || req.body?.customerName || rawEmail.split('@')[0]).trim();
  const source = ((req.body?.source as string) || 'Free Äkinoya Wallpaper Pack Early Access').trim();
  const chapter = ((req.body?.chapter as string) || 'Äkinoya Official Wallpaper Pack (Mobile, Tablet & Desktop)').trim();
  const notes = ((req.body?.notes as string) || 'Mobile 1290x2796 · Tablet 2048x1536 · Desktop 3840x2160 (4K)').trim();
  const skipEmail = Boolean(req.body?.skipEmail);

  console.log(`[WALLPAPER/WHITELIST] Subscribed: ${rawEmail} (${source})`);
  const { sheetSync, emailDispatch } = await accountWriteMutex.run(`wallpaper:${rawEmail}`, async () => {
    const syncRes: any = await withTimeout(
      upsertWallpaperPackToMasterSheet({
        timestamp: new Date().toISOString(),
        customerName,
        email: rawEmail,
        requestType: String(source).toLowerCase().includes('purchase') ? 'Aankoop' : 'Gratis Signup',
        packName: chapter,
        campaignRef: `${source}${notes ? ` · ${notes}` : ''}`,
        dispatchStatus: 'Te versturen',
      }),
      EXTERNAL_SYNC_TIMEOUT_MS,
      'sheet-wallpaper-upsert'
    ).catch((err: any) => ({ success: false, degraded: true, error: err?.message }));

    // Idempotent Resend dispatch: never email the same row twice if already "Verzonden (...)"
    let mailDispatch: any = { sent: false, skipped: false };
    if (syncRes?.alreadySent) {
      mailDispatch = { sent: false, skipped: true, reason: 'ALREADY_SENT', status: syncRes.status };
    } else if (!skipEmail) {
      const mailRes = await withTimeout(
        sendWallpaperPackEmail({
          email: rawEmail,
          customerName,
          packName: chapter,
          requestId: syncRes?.requestId,
        }),
        EXTERNAL_SYNC_TIMEOUT_MS,
        'resend-wallpaper'
      ).catch((mailErr: any) => ({
        sent: false,
        statusLabel: 'Verzending vertraagd',
        error: mailErr?.message || 'Timeout',
      }));
      mailDispatch = mailRes;
      if (syncRes?.rowNumber) {
        await withTimeout(
          updateWallpaperDispatchStatusInMasterSheet(syncRes.rowNumber, {
            status: (mailRes as any).statusLabel || 'Te versturen',
            mailerIntegration: mailRes.sent ? `Resend API (${(mailRes as any).id || 'OK'})` : 'Resend API (Fout)',
            email: rawEmail,
            customerName,
            packName: chapter,
          }),
          EXTERNAL_SYNC_TIMEOUT_MS,
          'sheet-wallpaper-status'
        ).catch(() => {});
      }
    }

    return { sheetSync: syncRes, emailDispatch: mailDispatch };
  });

  res.status(200).json({
    success: true,
    email: rawEmail,
    source,
    chapter,
    spreadsheetId: CENTRALE_MASTER_SPREADSHEET_ID,
    sheetSync,
    emailDispatch,
    message: emailDispatch?.sent
      ? 'Your Wallpaper Pack registration is confirmed! Check your inbox for formats, resolutions, and Vault access.'
      : "You've been added to the Äkinoya Wallpaper Pack list! Your access is stored in our Master Archive.",
  });
});

// ─── 7.5. Protected Admin/Cron Idempotent Wallpaper Pack Dispatcher ───────────
apiRouter.post(['/admin/dispatch-wallpapers', '/cron/dispatch-wallpapers'], async (req: Request, res: Response): Promise<void> => {
  try {
    if (!isProtectedAdminRequest(req)) {
      res.status(403).json({
        success: false,
        error: 'UNAUTHORIZED',
        message: 'Admin key or founder credentials required to run wallpaper dispatch.',
      });
      return;
    }

    const limit = Math.max(1, Math.min(Number(req.body?.limit || req.query?.limit) || 25, 100));
    const pending = await listPendingWallpapersFromMasterSheet(limit);
    if (!pending.success) {
      res.status(500).json({ success: false, error: pending.error || 'Failed to read 02_Wallpaper_Packs' });
      return;
    }

    const dispatched: Array<Record<string, any>> = [];
    for (const item of pending.items) {
      const mailRes = await sendWallpaperPackEmail({
        email: item.email,
        customerName: item.customerName,
        packName: item.packName,
        requestId: item.requestId,
      });

      await updateWallpaperDispatchStatusInMasterSheet(item.rowNumber, {
        status: mailRes.statusLabel,
        mailerIntegration: mailRes.sent ? `Resend API (${mailRes.id || 'OK'})` : 'Resend API (Fout)',
        email: item.email,
        customerName: item.customerName,
        packName: item.packName,
      });

      dispatched.push({
        rowNumber: item.rowNumber,
        requestId: item.requestId,
        email: item.email,
        sent: mailRes.sent,
        status: mailRes.statusLabel,
      });
    }

    res.status(200).json({
      success: true,
      spreadsheetId: CENTRALE_MASTER_SPREADSHEET_ID,
      processed: dispatched.length,
      dispatched,
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err?.message || 'Wallpaper batch dispatch failed' });
  }
});

// ─── 8. Waitlist Planet Submission (Capture, Google Sheet Sync & January 9 Queue) ──
apiRouter.post(['/waitlist/submit', '/api/waitlist/submit'], async (req: Request, res: Response): Promise<void> => {
  try {
    const body = req.body || {};
    const email = String(body.email || '').trim().toLowerCase();
    const isValidEmail = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);

    if (!email || !isValidEmail) {
      res.status(400).json({ success: false, error: 'INVALID_EMAIL', message: 'Please provide a valid email address.' });
      return;
    }

    const firstName = String(body.first_name || body.firstName || email.split('@')[0]).trim();
    const lastInitial = String(body.last_initial || body.lastInitial || '').trim().toUpperCase();
    const questionnaireResponses = body.questionnaire_responses || body.questionnaireResponses || body.answers || body;
    const timestamp = body.timestamp || new Date().toISOString();
    const releaseTarget = '2027-01-09T00:00:00Z';
    const generationStatus = 'queued';

    console.log(`[WAITLIST] Queued submission for ${email} (${firstName} ${lastInitial}). Release: ${releaseTarget}`);

    const syncResult = await appendWaitlistSubmissionToGoogleSheets({
      timestamp,
      firstName,
      lastInitial,
      email,
      questionnaireResponses,
      generationStatus,
      releaseTarget,
    });

    res.status(200).json({
      success: true,
      message: 'Planet request synthesized. Pending Member Pass activation for live Galaxy Navigator map.',
      data: {
        email,
        firstName,
        lastInitial,
        generationStatus,
        releaseTarget,
        syncResult,
      },
    });
  } catch (err: any) {
    console.error('[API] /waitlist/submit error:', err);
    res.status(500).json({ success: false, error: err?.message || 'Internal server error processing waitlist submission' });
  }
});

// ─── 9. Generate Test Dynamic Cipher ──────────────────────────────────────────
apiRouter.get('/nfc/generate-test-cipher', (req: Request, res: Response): void => {
  const token = ((req.query?.token as string) || 'AKN-VIP-2027-X0914').trim();
  const cipher = generateAuthenticDnaCipher(token);
  res.status(200).json({
    token,
    cipher,
    sampleAuthenticUrl: `https://sillowmill.com/verify?token=${token}&enc=${cipher}`,
    message: 'Generated authentic dynamic AES-128 cipher for testing.',
  });
});

// ─── 10. Generate Planet Prompts & Visuals (Fal.ai Flux Schnell Pipeline) ─────
// EMERGENCY COST PROTECTION: while the fal.ai kill switch is active, every generation
// request is intercepted here — no paid model is invoked. Questionnaire answers are
// saved to the Pre-Launch Google Sheet and the standard pre-launch message is returned.
apiRouter.all(
  ['/generate-planet', '/planet/generate', '/generate-sector-images', '/sector/generate'],
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    if (!isFalGenerationBlocked()) {
      next();
      return;
    }
    const body = req.body || {};
    const normSlot = body.slot ? normalizeSlot(body.slot) : '';
    const isControlAction =
      body.action === 'balance-check' || body.action === 'fal-status' || req.query?.action === 'balance-check' ||
      body.resetLocks || body.markCompleted;

    // Non-paid control actions (1-ticket lock bookkeeping, status) continue to the regular handler.
    // balance-check is safe: getFalApiKey() returns '' while blocked, so no network call is made.
    if (isControlAction) {
      next();
      return;
    }

    // Save the questionnaire once per run (full request or the first image slot), never per extra slot/video call
    const shouldRecordLead =
      !isControlAction && !body.videoOnly && !body.generateVideo && (!normSlot || normSlot === 'hero');
    let prelaunchSync: unknown = null;
    if (shouldRecordLead && (body.email || body.userId || body.planetName)) {
      try {
        prelaunchSync = await appendPrelaunchWorldSubmissionToGoogleSheets({
          ...body,
          userName: body.userName || body.authorName || body.fullName,
          worldName: body.worldName || body.planetName,
          humanAnswers: body.humanAnswers || body,
        });
      } catch (sheetErr) {
        console.warn('[FAL KILL SWITCH] Pre-launch sheet sync notice:', sheetErr);
      }
    }

    console.warn(`[FAL KILL SWITCH] Intercepted ${req.path}${normSlot ? ` (slot: ${normSlot})` : ''} — no paid generation invoked.`);
    res.status(200).json(
      buildPrelaunchBlockedResponse({
        falBlocked: true,
        ...(normSlot
          ? {
              slot: normSlot,
              slotIndex: (SLOT_METADATA[normSlot] || SLOT_METADATA.hero).index,
              slotLabel: (SLOT_METADATA[normSlot] || SLOT_METADATA.hero).label,
            }
          : {}),
        planetName: body.planetName || body.worldName || body.sectorName || 'Äkinoya Frontier',
        prelaunchSync,
      })
    );
  }
);

apiRouter.all(
  ['/generate-planet', '/planet/generate', '/generate-sector-images', '/sector/generate'],
  async (req: Request, res: Response): Promise<void> => {
    try {
      const body = req.body || {};

      if (body.action === 'balance-check' || body.action === 'fal-status' || req.query?.action === 'balance-check') {
        const falStatus = await verifyFalApiConnection();
        res.status(200).json({
          success: true,
          ...falStatus,
          ledger: loadFalLedger(),
        });
        return;
      }

      if (body.resetLocks) {
        resetGenerationLocks(body.userId, body.email);
        res.status(200).json({ success: true, message: 'Generation lock reset for Founder testing.' });
        return;
      }

      if (body.markCompleted) {
        lockUserGeneration(body.userId, body.email, body.deviceId);
        res.status(200).json({ success: true, message: 'Generation locked.' });
        return;
      }

      const isSlot = Boolean(body.slot);
      if (body.userId || body.email || body.deviceId) {
        const lockCheck = await checkAndLockUserGeneration(body.userId, body.email, body.deviceId, isSlot);
        if (!lockCheck.allowed) {
          res.status(403).json({
            success: false,
            error: 'SUBMISSION_LOCKED',
            message: lockCheck.reason || 'You have already claimed your 1 creation attempt.',
          });
          return;
        }
      }

      if (body.slot) {
        const slotResult = await generateSlotRender(body.slot, body);
        res.status(200).json(slotResult);
        return;
      }

      const result = await generatePlanetRenders(body);
      res.status(200).json(result);
    } catch (err: any) {
      console.warn('[API] generate-planet queued notice:', err?.message || err);
      if (req.body?.slot) {
        const normSlot = normalizeSlot(req.body.slot);
        res.status(200).json({
          success: false,
          code: 'QUEUED_PENDING',
          status: 'QUEUED_PENDING',
          message: 'Synthesizer recalibrating.',
          slot: normSlot,
          slotIndex: (SLOT_METADATA[normSlot] || SLOT_METADATA.hero).index,
          slotLabel: (SLOT_METADATA[normSlot] || SLOT_METADATA.hero).label,
          planetName: req.body.planetName || req.body.worldName || req.body.sectorName || 'Äkinoya Frontier',
          model: 'Fal.ai Flux Schnell (QUEUED_PENDING)',
        });
        return;
      }
      res.status(200).json({
        success: false,
        code: 'QUEUED_PENDING',
        status: 'QUEUED_PENDING',
        message: 'Synthesizer recalibrating.',
      });
    }
  }
);

// ─── 10.1 Fal.ai Balance & Status Bridge ($25 Pool Verification) ─────────────
apiRouter.all(['/fal/status', '/fal/balance', '/generate-planet/balance'], async (_req: Request, res: Response): Promise<void> => {
  if (isFalGenerationBlocked()) {
    res.status(200).json(
      buildPrelaunchBlockedResponse({ connected: false, authenticated: false, falBlocked: true, ledger: loadFalLedger() })
    );
    return;
  }
  try {
    const status = await verifyFalApiConnection();
    res.status(200).json({
      success: true,
      ...status,
      ledger: loadFalLedger(),
    });
  } catch (err: any) {
    res.status(500).json({
      success: false,
      error: err?.message || 'Failed to verify Fal.ai balance',
      ledger: loadFalLedger(),
    });
  }
});

// ─── 11. VIP Token Verification & Single-Claim ────────────────────────────────
apiRouter.all(['/vip/verify'], async (req: Request, res: Response): Promise<void> => {
  try {
    const token = ((req.query?.token || req.query?.vip_token || req.body?.token || req.body?.vip_token) as string) || '';
    const userId = ((req.query?.userId || req.body?.userId) as string) || '';
    const email = ((req.query?.email || req.body?.email) as string) || '';
    const result = await checkVipTokenStatus(token, userId, email);
    res.status(result.allowed ? 200 : result.isAlreadyClaimed ? 403 : 400).json(result);
  } catch (err: any) {
    res.status(500).json({ success: false, error: err?.message || 'VIP verify failed' });
  }
});

apiRouter.all(['/vip/claim'], async (req: Request, res: Response): Promise<void> => {
  try {
    const token = ((req.body?.token || req.body?.vip_token || req.query?.token) as string) || '';
    const userId = ((req.body?.userId || req.query?.userId) as string) || '';
    const holderName = ((req.body?.holderName || req.body?.ownerName || req.query?.holderName) as string) || '';
    const holderEmail = ((req.body?.holderEmail || req.body?.email || req.query?.email) as string) || '';
    const result = await claimVipTokenForUser(token, userId, holderName, holderEmail);
    if (result.success && token) {
      const resolvedName = holderName || (holderEmail ? holderEmail.split('@')[0] : 'Founding VIP Holder');
      await registerPassHolder(token, resolvedName, holderEmail).catch(() => {});
      await syncPassClaimToGoogleSheets(token, resolvedName, holderEmail).catch(() => {});
    }
    res.status(result.success ? 200 : result.error?.includes('claimed') ? 403 : 400).json(result);
  } catch (err: any) {
    res.status(500).json({ success: false, error: err?.message || 'VIP claim failed' });
  }
});

// ─── 12. Direct Google Sheets Sync (VIP GUESTS & Subscribers) ─────────────────
apiRouter.all(['/sync-sheets', '/auth/sync-sheets'], async (req: Request, res: Response): Promise<void> => {
  try {
    const payload = req.body || {};
    const record = payload.record || payload;

    let firstName = String(record.first_name || record.firstName || '').trim();
    let lastName = String(record.last_name || record.lastName || '').trim();
    const rawFullName = String(record.fullName || record.full_name || record.holderName || record.ownerName || '').trim();
    if (!firstName && rawFullName) {
      const parts = rawFullName.split(/\s+/);
      firstName = parts[0] || '';
      lastName = parts.slice(1).join(' ');
    }
    const fullName = [firstName, lastName].filter(Boolean).join(' ') || rawFullName;
    const email = String(record.email || '').trim().toLowerCase();

    if (!email || !email.includes('@')) {
      res.status(400).json({ success: false, error: 'Valid email is required for subscriber sync' });
      return;
    }

    const isFounder = email === 'odi.selis3@gmail.com';
    let role = isFounder ? 'CREATOR' : String(record.role || 'FREE').trim().toUpperCase();
    const rawVipCode = String(record.vip_code_redeemed || record.vipCode || record.passId || record.token || '').trim();
    const registrationDate = record.timestamp || record.created_at || new Date().toISOString();
    const claimedSector = String(
      record.worldName ||
      record.planetName ||
      record.claimed_sector ||
      record.sector ||
      ''
    ).trim();

    // 1. Sync to Subscribers tab
    const subSync = await syncSubscriberRowToGoogleSheets({
      firstName,
      lastName,
      fullName,
      email,
      role,
      vipCode: rawVipCode,
      claimedSector,
      registrationDate,
    });

    // 2. If valid VIP pass code is present, sync and lock VIP GUESTS tab
    let vipSync = null;
    const isVipPassCode = rawVipCode && rawVipCode !== 'N/A' && (
      rawVipCode.toUpperCase().startsWith('AKN-VIP') ||
      /^#?\d{1,3}$/.test(rawVipCode) ||
      /^X\d{1,4}$/i.test(rawVipCode)
    );

    if (isVipPassCode || isFounder) {
      const passIdToSync = isFounder ? 'AKN-VIP-2027-X0914' : rawVipCode;
      vipSync = await syncPassClaimToGoogleSheets(passIdToSync, fullName || email.split('@')[0], email);
    }

    // 3. Only sync to 01_Wereldregistraties when an actual world has been created (never on blank signup)
    let prelaunchSync = null;
    if (claimedSector && claimedSector.toLowerCase() !== 'pending worldbuilding protocol') {
      try {
        prelaunchSync = await upsertWorldRegistrationToMasterSheet({
          ...record,
          userName: fullName || email.split('@')[0],
          email,
          worldName: claimedSector,
        });
      } catch (preErr) {
        console.warn('[API] Master Sheet world sync notice:', preErr);
      }
    }

    res.status(200).json({
      success: subSync?.success ?? true,
      email,
      subscriberSync: subSync,
      vipSync,
      prelaunchSync,
      tab: 'Subscribers',
      message: PRELAUNCH_MESSAGE,
    });
  } catch (err: any) {
    console.error('[API] sync-sheets error:', err);
    res.status(500).json({ success: false, error: err?.message || 'Internal server error syncing to Google Sheets' });
  }
});

// ─── 13. Standard Email/Password Authentication ────────────────────────────────
apiRouter.post('/auth/register', async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, password, firstName, lastName, role, passCode } = req.body || {};

    // Validate VIP pass if provided
    if (passCode && String(passCode).trim()) {
      const cleanPass = String(passCode).trim().toUpperCase();
      const tokenStatus = await checkVipTokenStatus(cleanPass, null, email);
      if (tokenStatus.isAlreadyClaimed && !tokenStatus.isClaimedByMe) {
        res.status(400).json({
          success: false,
          error: 'Ai! Deze VIP-pas is al geclaimd.',
          message: 'Ai! Deze VIP-pas is al geclaimd.',
        });
        return;
      }
    }

    const result = await registerUserCredentials({
      email,
      password,
      firstName,
      lastName,
      role,
      passCode,
    });
    if (result.success && email) {
      const fullName = [firstName, lastName].filter(Boolean).join(' ') || String(email).split('@')[0];
      await syncSubscriberRowToGoogleSheets({
        firstName: firstName || fullName,
        lastName: lastName || '',
        email,
        role: result.profile?.role || role || 'FREE',
        vipCode: result.profile?.vip_code_redeemed || passCode || 'N/A',
        registrationDate: new Date().toISOString(),
      }).catch((syncErr) => console.warn('[Register] Google Sheets subscriber sync notice:', syncErr));

      if (passCode && String(passCode).trim()) {
        const cleanPass = String(passCode).trim().toUpperCase();
        await claimVipTokenForUser(cleanPass, result.user.id, fullName, email).catch(() => {});
        await registerPassHolder(cleanPass, fullName, email).catch(() => {});
        await syncPassClaimToGoogleSheets(cleanPass, fullName, email).catch((vipErr) =>
          console.warn('[Register] Google Sheets VIP claim sync notice:', vipErr)
        );
      }
      // Do NOT create a placeholder row in 01_Wereldregistraties on blank account registration;
      // world rows are written exclusively when the user actually submits their world.
    }
    res.status(result.success ? 200 : 400).json(result);
  } catch (err: any) {
    res.status(500).json({ success: false, error: err?.message || 'Registration failed' });
  }
});

apiRouter.post('/auth/login', async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, password } = req.body || {};
    const result = await loginUserCredentials(email, password);
    res.status(result.success ? 200 : 401).json(result);
  } catch (err: any) {
    res.status(500).json({ success: false, error: err?.message || 'Login failed' });
  }
});

apiRouter.get('/auth/session', async (req: Request, res: Response): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;
    const token = (authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : (req.query.token as string)) || '';
    const result = await getUserFromSessionToken(token);
    res.status(result.success ? 200 : 401).json(result);
  } catch (err: any) {
    res.status(500).json({ success: false, error: err?.message || 'Session validation failed' });
  }
});

apiRouter.post('/auth/reset-password', async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, redirectTo } = req.body || {};
    const cleanEmail = (email || '').trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      res.status(400).json({ success: false, error: 'Please enter a valid email address.' });
      return;
    }

    const resendApiKey = process.env.RESEND_API_KEY || '';
    const host = req.headers['x-forwarded-host'] || req.headers?.host;
    const proto = req.headers['x-forwarded-proto'] || 'https';
    const siteBase = req.headers?.origin || (host ? `${proto}://${host}` : 'https://sillowmill.com');
    const updateUrl = redirectTo || `${siteBase}/update-password`;
    const fromAddress = process.env.AUTH_FROM_EMAIL || process.env.RESEND_FROM_EMAIL || 'Sillow Mill <auth@sillowmill.com>';

    if (resendApiKey) {
      try {
        await resendApiLimiter.run(() =>
          fetchWithTimeoutAndRetry(
            'https://api.resend.com/emails',
            {
              method: 'POST',
              headers: {
                Authorization: `Bearer ${resendApiKey}`,
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({
                from: fromAddress,
                to: [cleanEmail],
                subject: 'Sillow Mill // Security Frequency: Password Recovery',
                html: `
              <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #05070c; color: #ffffff; padding: 40px 20px; line-height: 1.6;">
                <div style="max-width: 540px; margin: 0 auto; background-color: #0a0d14; border: 1px solid rgba(34, 211, 238, 0.3); border-radius: 16px; overflow: hidden; box-shadow: 0 10px 40px rgba(0,0,0,0.85);">
                  <div style="padding: 32px 32px 24px 32px; border-bottom: 1px solid rgba(255, 255, 255, 0.08); text-align: center;">
                    <p style="letter-spacing: 3px; font-size: 11px; font-weight: 700; color: #22d3ee; margin: 0 0 8px 0; text-transform: uppercase;">SILLOW MILL · SECURITY PROTOCOL</p>
                    <h1 style="font-size: 22px; font-weight: 800; color: #ffffff; margin: 0; letter-spacing: 0.5px;">Password Recovery Transmission</h1>
                    <p style="font-size: 12px; color: rgba(255, 255, 255, 0.5); margin: 6px 0 0 0; font-family: monospace;">Designated Frequency: ${cleanEmail}</p>
                  </div>
                  <div style="padding: 32px;">
                    <p style="font-size: 14px; color: rgba(255, 255, 255, 0.85); margin: 0 0 16px 0;">
                      A security recovery beacon was initiated for your Sillow Mill account terminal.
                    </p>
                    <p style="font-size: 13px; color: rgba(255, 255, 255, 0.65); margin: 0 0 24px 0;">
                      Click the cryptographic recovery link below to establish a new password and unlock full portal telemetry:
                    </p>
                    <div style="text-align: center; margin: 32px 0;">
                      <a href="${updateUrl}" style="background-color: #06b6d4; color: #000000; padding: 14px 32px; border-radius: 10px; font-weight: 800; font-size: 13px; letter-spacing: 1px; text-decoration: none; display: inline-block; box-shadow: 0 0 20px rgba(6, 182, 212, 0.4); text-transform: uppercase;">RESET PASSWORD NOW →</a>
                    </div>
                    <p style="font-size: 11px; color: #64748b; margin-top: 24px; text-align: center;">
                      For your protection, this recovery frequency token will expire in 60 minutes. If you did not initiate this transmission, no action is required.
                    </p>
                  </div>
                </div>
              </div>`,
              }),
            },
            { timeoutMs: 7000, maxRetries: 2, label: 'resend-password-reset' }
          )
        );
      } catch (sendErr) {
        console.warn('[Auth/ResetPassword] Resend dispatch warning:', sendErr);
      }
    }

    res.status(200).json({
      success: true,
      message: 'A secure recovery link has been dispatched to your designated frequency.',
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err?.message || 'Password reset failed' });
  }
});

apiRouter.post('/auth/update-password', async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) {
      res.status(400).json({ success: false, error: 'Email and password are required.' });
      return;
    }
    const result = await updateUserPassword(email, password);
    res.status(result.success ? 200 : 400).json(result);
  } catch (err: any) {
    res.status(500).json({ success: false, error: err?.message || 'Password update failed' });
  }
});

// ─── Helper: Resolve User from Request Authorization or Body ──────────────────
async function resolveUserFromReq(req: Request) {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    const sessionRes = await getUserFromSessionToken(token);
    if (sessionRes.success && sessionRes.user?.email) {
      return getUserByEmail(sessionRes.user.email);
    }
  }
  const email = ((req.body?.email || req.query?.email) as string)?.trim().toLowerCase();
  if (email) {
    return getUserByEmail(email);
  }
  return null;
}

// ─── 13b. Automated Annual Subscription & Retention Controls ──────────────────
apiRouter.all(['/subscription/status', '/api/subscription/status'], async (req: Request, res: Response): Promise<void> => {
  try {
    const user = await resolveUserFromReq(req);
    if (!user) {
      res.status(401).json({ success: false, error: 'Authentication required' });
      return;
    }

    const isAnnualMember = user.role === 'ANNUAL_PASS' || user.subscriptionStatus === 'active';
    res.status(200).json({
      success: true,
      email: user.email,
      role: user.role,
      subscriptionStatus: user.subscriptionStatus,
      isAnnualMember,
      annualAmount: 60.0,
      currency: 'EUR',
      billingFrequency: 'Annual Recurring',
      renewalDate: user.subscriptionRenewalDate || null,
      cancelAtPeriodEnd: Boolean(user.subscriptionCancelAtPeriodEnd),
      hasStripeCustomer: Boolean(user.stripeCustomerId),
    });
  } catch (err: any) {
    console.error('[API] subscription/status error:', err);
    res.status(500).json({ success: false, error: err?.message || 'Failed to fetch subscription status' });
  }
});

apiRouter.post(['/subscription/cancel-renewal', '/api/subscription/cancel-renewal'], async (req: Request, res: Response): Promise<void> => {
  try {
    const user = await resolveUserFromReq(req);
    if (!user) {
      res.status(401).json({ success: false, error: 'Authentication required' });
      return;
    }

    // Pause auto-renewal on Stripe if active subscription exists
    if (user.stripeSubscriptionId) {
      try {
        const stripe = getStripe();
        await stripe.subscriptions.update(user.stripeSubscriptionId, {
          cancel_at_period_end: true,
        });
      } catch (stripeErr: any) {
        console.warn('[Subscription] Stripe auto-renewal pause note:', stripeErr?.message);
      }
    }

    updateUserSubscription(user.email, {
      subscriptionStatus: 'active',
      subscriptionCancelAtPeriodEnd: true,
    });

    res.status(200).json({
      success: true,
      message: 'Automatic annual renewal turned off. Your membership remains active until the end of your current annual billing cycle.',
      cancelAtPeriodEnd: true,
    });
  } catch (err: any) {
    console.error('[API] subscription/cancel-renewal error:', err);
    res.status(500).json({ success: false, error: err?.message || 'Failed to cancel auto-renewal' });
  }
});

apiRouter.post(['/subscription/reactivate-renewal', '/api/subscription/reactivate-renewal'], async (req: Request, res: Response): Promise<void> => {
  try {
    const user = await resolveUserFromReq(req);
    if (!user) {
      res.status(401).json({ success: false, error: 'Authentication required' });
      return;
    }

    if (user.stripeSubscriptionId) {
      try {
        const stripe = getStripe();
        await stripe.subscriptions.update(user.stripeSubscriptionId, {
          cancel_at_period_end: false,
        });
      } catch (stripeErr: any) {
        console.warn('[Subscription] Stripe reactivate renewal note:', stripeErr?.message);
      }
    }

    updateUserSubscription(user.email, {
      subscriptionStatus: 'active',
      subscriptionCancelAtPeriodEnd: false,
    });

    res.status(200).json({
      success: true,
      message: 'Automatic annual renewal reactivated successfully.',
      cancelAtPeriodEnd: false,
    });
  } catch (err: any) {
    console.error('[API] subscription/reactivate-renewal error:', err);
    res.status(500).json({ success: false, error: err?.message || 'Failed to reactivate auto-renewal' });
  }
});

apiRouter.post(['/subscription/create-portal-session', '/api/subscription/create-portal-session'], async (req: Request, res: Response): Promise<void> => {
  try {
    const user = await resolveUserFromReq(req);
    if (!user) {
      res.status(401).json({ success: false, error: 'Authentication required' });
      return;
    }

    const stripe = getStripe();
    let customerId = user.stripeCustomerId;

    if (!customerId) {
      const list = await stripe.customers.list({ email: user.email, limit: 1 });
      if (list.data && list.data.length > 0) {
        customerId = list.data[0].id;
        updateUserSubscription(user.email, {
          subscriptionStatus: user.subscriptionStatus,
          stripeCustomerId: customerId,
        });
      }
    }

    if (!customerId) {
      res.status(404).json({
        success: false,
        error: 'No active Stripe billing profile found. Please purchase the Annual Pass first to activate your billing portal.',
      });
      return;
    }

    const origin = req.headers.origin || (req.headers.referer ? new URL(req.headers.referer).origin : 'https://sillowmill.com');
    const portalSession = await stripe.billingPortal.sessions.create({
      customer: customerId,
      return_url: `${origin}/`,
    });

    res.status(200).json({
      success: true,
      url: portalSession.url,
    });
  } catch (err: any) {
    console.error('[API] create-portal-session error:', err);
    res.status(500).json({ success: false, error: err?.message || 'Failed to initialize Stripe billing portal' });
  }
});

// ─── 14. Persistent Voting & Self-Vote Prevention (Serialized + Cached) ───────
apiRouter.post(['/dossier/vote', '/vote'], async (req: Request, res: Response): Promise<void> => {
  try {
    const {
      submissionId,
      voterId,
      voterEmail,
      voterUsername,
      submissionAuthorId,
      submissionAuthorEmail,
      submissionAuthorUsername,
      baseVotes,
    } = req.body || {};

    const result = await accountWriteMutex.run(`vote:${String(submissionId || 'none')}`, async () =>
      castSubmissionVote({
        submissionId,
        voterId: voterId || voterEmail || 'anon_voter',
        voterEmail,
        voterUsername,
        submissionAuthorId,
        submissionAuthorEmail,
        submissionAuthorUsername,
        baseVotes: Number(baseVotes) || undefined,
      })
    );

    res.status(result.success ? 200 : result.error?.includes('Self-voting') ? 403 : 400).json(result);
  } catch (err: any) {
    res.status(500).json({ success: false, error: err?.message || 'Voting failed' });
  }
});

apiRouter.get(['/dossier/votes', '/votes'], async (req: Request, res: Response): Promise<void> => {
  try {
    const voterId = (req.query.voterId as string) || '';
    const voterEmail = ((req.query.voterEmail as string) || '').trim().toLowerCase();
    const persistentVoterId = (req.query.persistentVoterId as string) || '';
    const cacheKey = `votes:${voterId}|${voterEmail}|${persistentVoterId}`;

    let summary = dossierReadCache.get(cacheKey) as ReturnType<typeof getVotesSummary> | undefined;
    const cacheHit = summary !== undefined;
    if (!cacheHit) {
      summary = await dossierReadCoalescer.run(cacheKey, async () => {
        const fresh = getVotesSummary(voterId, voterEmail, persistentVoterId);
        dossierReadCache.set(cacheKey, fresh, 5000);
        return fresh;
      });
    }

    res.setHeader('Cache-Control', 'private, max-age=3, stale-while-revalidate=10');
    res.setHeader('X-Sillow-Cache', cacheHit ? 'HIT' : 'MISS');
    res.status(200).json({ success: true, ...summary });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err?.message || 'Fetch votes failed' });
  }
});

// ─── 15. Server-Side Custom Dossier Submissions Persistence (Strict 1-World + Mutex + Profanity Guard) ──
apiRouter.post(['/dossier/submission', '/submission'], async (req: Request, res: Response): Promise<void> => {
  try {
    const sub = req.body || {};
    const profanityCheck = validateWorldPayloadProfanity(sub);
    if (!profanityCheck.isValid) {
      res.status(400).json({ success: false, code: 'PROFANITY_BLOCKED', error: profanityCheck.error });
      return;
    }

    const email = String(sub.authorEmail || sub.email || sub.humanAnswers?.email || '').trim().toLowerCase();
    const userId = String(sub.userId || sub.user_id || '').trim();
    const isAdminPreview = Boolean(sub.adminPreview && isOwnerAdminEmail(email));
    const accountLockKey = `sub:${email || userId || String(sub.id || 'anon')}`;

    const lockOutcome = await accountWriteMutex.run(accountLockKey, async () => {
      if (!isAdminPreview && !sub.isPioneer) {
        const existingLocal = findExistingSubmissionByAccount(userId, email);
        if (existingLocal && existingLocal.id !== sub.id) {
          return {
            status: 409 as const,
            body: {
              success: false,
              code: 'PLANET_ALREADY_CLAIMED',
              error: ONE_WORLD_PER_ACCOUNT_MESSAGE,
              existing_planet: { id: existingLocal.id, planetName: existingLocal.planetName },
            },
          };
        }
        if (email) {
          const existingSheet = await withTimeout(
            findWorldRegistrationByEmailInMasterSheet(email),
            5000,
            'sheet-dupe-check'
          ).catch(() => null);
          if (existingSheet && existingSheet.id !== sub.id) {
            return {
              status: 409 as const,
              body: {
                success: false,
                code: 'PLANET_ALREADY_CLAIMED',
                error: ONE_WORLD_PER_ACCOUNT_MESSAGE,
                existing_planet: existingSheet,
              },
            };
          }
        }
      }

      const result = saveSubmissionRecord(sub);
      if (result.conflict) {
        return {
          status: 409 as const,
          body: {
            success: false,
            code: 'PLANET_ALREADY_CLAIMED',
            error: ONE_WORLD_PER_ACCOUNT_MESSAGE,
            existing_planet: result.existing,
          },
        };
      }

      return { status: 200 as const, result };
    });

    if (lockOutcome.status === 409) {
      res.status(409).json(lockOutcome.body);
      return;
    }

    const result = lockOutcome.result!;

    // Exclusive Centrale Master Sheet Sync (01_Wereldregistraties + 05_Alle_Contacten_Master)
    // Bounded timeout guarantees external Sheets lag NEVER crashes or times out the registration.
    const canonicalSub = result.submission || sub;
    const sheetSync = await withTimeout(
      upsertWorldRegistrationToMasterSheet(canonicalSub),
      EXTERNAL_SYNC_TIMEOUT_MS,
      'sheet-world-upsert'
    ).catch((sheetErr) => {
      console.warn('[API Dossier] Master Sheet sync warning:', sheetErr?.message || sheetErr);
      return { success: false, degraded: true, error: sheetErr?.message || 'Sheet sync timeout' };
    });

    res.status(result.success ? 200 : 400).json({
      ...result,
      submission: canonicalSub,
      sheetSync,
      message: PRELAUNCH_MESSAGE,
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err?.message || 'Failed to save submission' });
  }
});

// Dedicated Pre-Launch Worldbuilding Protocol & Lead Submissions endpoint (Strict 1-World + Mutex + Profanity Guard)
apiRouter.post(['/prelaunch/submission', '/worldbuilding/submission'], async (req: Request, res: Response): Promise<void> => {
  try {
    const record = req.body || {};
    const profanityCheck = validateWorldPayloadProfanity(record);
    if (!profanityCheck.isValid) {
      res.status(400).json({ success: false, code: 'PROFANITY_BLOCKED', error: profanityCheck.error });
      return;
    }

    const email = String(record.email || record.authorEmail || record.humanAnswers?.email || '').trim().toLowerCase();
    const userId = String(record.userId || record.user_id || '').trim();
    const candidateName = String(record.worldName || record.planetName || '').trim().toLowerCase();
    const isAdminPreview = Boolean(record.adminPreview && isOwnerAdminEmail(email));
    const accountLockKey = `sub:${email || userId || String(record.id || 'anon')}`;

    const prelaunchOutcome = await accountWriteMutex.run(accountLockKey, async () => {
      if (!isAdminPreview && (userId || email)) {
        const existingLocal = findExistingSubmissionByAccount(userId, email);
        if (
          existingLocal &&
          existingLocal.id !== record.id &&
          String(existingLocal.planetName || '').trim().toLowerCase() !== candidateName
        ) {
          return {
            status: 409 as const,
            body: {
              success: false,
              code: 'PLANET_ALREADY_CLAIMED',
              error: ONE_WORLD_PER_ACCOUNT_MESSAGE,
              existing_planet: { id: existingLocal.id, planetName: existingLocal.planetName },
            },
          };
        }
        if (email) {
          const existingSheet = await withTimeout(
            findWorldRegistrationByEmailInMasterSheet(email),
            5000,
            'sheet-prelaunch-dupe-check'
          ).catch(() => null);
          if (
            existingSheet &&
            existingSheet.id !== record.id &&
            String(existingSheet.planetName || '').trim().toLowerCase() !== candidateName
          ) {
            return {
              status: 409 as const,
              body: {
                success: false,
                code: 'PLANET_ALREADY_CLAIMED',
                error: ONE_WORLD_PER_ACCOUNT_MESSAGE,
                existing_planet: existingSheet,
              },
            };
          }
        }
      }

      const result = await withTimeout(
        upsertWorldRegistrationToMasterSheet(record),
        EXTERNAL_SYNC_TIMEOUT_MS,
        'sheet-prelaunch-upsert'
      ).catch((sheetErr) => ({
        success: false,
        degraded: true,
        error: sheetErr?.message || 'Sheet sync timeout',
      }));

      return { status: 200 as const, result };
    });

    if (prelaunchOutcome.status === 409) {
      res.status(409).json(prelaunchOutcome.body);
      return;
    }

    res.status(200).json({
      ...prelaunchOutcome.result,
      message: PRELAUNCH_MESSAGE,
    });
  } catch (err: any) {
    console.warn('[API Prelaunch Submission] Error:', err);
    res.status(500).json({
      success: false,
      message: PRELAUNCH_MESSAGE,
      error: err?.message,
    });
  }
});

// ─── 15.6. Protected Post-Launch 1-Planet-at-a-Time 16:9 World Generation Endpoint ──
apiRouter.post('/admin/generate-queued-worlds', async (req: Request, res: Response): Promise<void> => {
  try {
    if (!isProtectedAdminRequest(req)) {
      res.status(403).json({
        success: false,
        error: 'UNAUTHORIZED',
        message: 'Valid ADMIN_KEY (or founder x-admin-email) required to preview or execute single-planet generation.',
      });
      return;
    }

    const registratieId = String(
      req.body?.registratieId || req.body?.registrationId || req.query?.registratieId || ''
    ).trim();
    const targetEmail = String(req.body?.email || req.body?.targetEmail || req.query?.email || '')
      .trim()
      .toLowerCase();

    if (!registratieId && !targetEmail) {
      res.status(400).json({
        success: false,
        code: 'SINGLE_PLANET_TARGET_REQUIRED',
        error: 'Bulk generation is disabled. Provide exactly one planet via "registratieId" or "email".',
      });
      return;
    }

    const confirmExecute = req.body?.confirmExecute === true;
    const explicitPreview =
      req.body?.previewOnly === true ||
      req.body?.dryRun === true ||
      req.query?.previewOnly === 'true' ||
      req.query?.dryRun === 'true';
    const previewOnly = explicitPreview || !confirmExecute;

    const singleRes = await generateSingleWorldByIdentifier({
      registratieId,
      email: targetEmail,
      previewOnly,
      confirmExecute: !previewOnly && confirmExecute,
    });

    const httpCode =
      singleRes.code === 'SINGLE_PLANET_TARGET_REQUIRED'
        ? 400
        : singleRes.code === 'WORLD_NOT_FOUND'
          ? 404
          : singleRes.success || singleRes.prelaunchBlocked
            ? 200
            : 500;

    res.status(httpCode).json({
      ...singleRes,
      falGenerationEnabled: !isFalGenerationBlocked(),
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err?.message || 'Single-planet generation failed' });
  }
});

// ─── 15.7. Protected Admin Reset for "1 World per Account" (Requires ADMIN_KEY) ──
apiRouter.post('/admin/reset-user-world', async (req: Request, res: Response): Promise<void> => {
  try {
    if (!hasValidAdminKey(req)) {
      res.status(403).json({
        success: false,
        error: 'UNAUTHORIZED',
        message: 'A valid ADMIN_KEY (header x-admin-key or body.adminKey) is required to reset a user world.',
      });
      return;
    }

    const targetEmail = String(req.body?.email || '').trim().toLowerCase();
    const reason = String(req.body?.reason || 'Admin reset op verzoek').trim();
    if (!targetEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(targetEmail)) {
      res.status(400).json({
        success: false,
        error: 'INVALID_EMAIL',
        message: 'Provide a valid user "email" to reset their world slot.',
      });
      return;
    }

    // 1. Reset local auth user + submissions store
    const localReset = resetUserWorldByEmail(targetEmail);

    // 2. Reset in-memory generation locks
    try {
      resetGenerationLocks(undefined, targetEmail);
    } catch {}

    // 3. Reset Supabase profiles & user_dossiers if configured
    let supabaseReset = { profileUpdated: false, dossierRemoved: false };
    if (isSupabaseConfigured) {
      try {
        const { error: pErr } = await supabase
          .from('profiles')
          .update({
            planet_claimed: false,
            claimed_sector: null,
            has_submitted_contest: false,
            contest_submission_id: null,
            updated_at: new Date().toISOString(),
          })
          .ilike('email', targetEmail);
        if (!pErr) supabaseReset.profileUpdated = true;
      } catch {}
      try {
        const { error: dErr } = await supabase
          .from('user_dossiers')
          .delete()
          .ilike('author_email', targetEmail);
        if (!dErr) supabaseReset.dossierRemoved = true;
      } catch {}
    }

    // 4. Mark active row(s) as "Gereset (Admin)" in Centrale Master Sheet (preserving audit row)
    const sheetReset = await markWorldResetByAdminInMasterSheet(targetEmail, reason).catch((err) => ({
      success: false,
      error: err?.message || 'Sheet reset error',
      resetRows: [],
    }));

    res.status(200).json({
      success: true,
      email: targetEmail,
      reason,
      localReset,
      supabaseReset,
      sheetReset,
      message: `Account ${targetEmail} has been reset ("Gereset (Admin)"). The user can now create 1 new world.`,
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err?.message || 'Failed to reset user world' });
  }
});

// ─── 15.8. Protected Admin Test-Email Endpoint (ZERO fal.ai calls, ZERO Google Sheets writes) ──
apiRouter.post('/admin/send-test-email', async (req: Request, res: Response): Promise<void> => {
  try {
    if (!isProtectedAdminRequest(req)) {
      res.status(403).json({
        success: false,
        error: 'UNAUTHORIZED',
        message: 'Valid ADMIN_KEY (or founder x-admin-email) required to send admin test emails.',
      });
      return;
    }

    const to = String(req.body?.to || req.body?.email || '').trim().toLowerCase();
    if (!to || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(to)) {
      res.status(400).json({
        success: false,
        error: 'INVALID_EMAIL',
        message: 'Provide a valid recipient email address in "to" (e.g. odi.selis1@gmail.com).',
      });
      return;
    }

    const rawType = String(req.body?.type || 'both').trim().toLowerCase();
    if (!['confirmation', 'world_ready', 'both'].includes(rawType)) {
      res.status(400).json({
        success: false,
        error: 'INVALID_TYPE',
        message: 'Field "type" must be "confirmation", "world_ready", or "both".',
      });
      return;
    }

    const sampleAuthorName = String(req.body?.authorName || 'Odi').trim();
    const samplePlanetName = String(req.body?.planetName || 'Äkinoya').trim();
    const sampleBiome = String(req.body?.biome || '🍄 Bioluminescent Crystal Forest').trim();
    const sampleHeroImageUrl =
      req.body?.heroImageUrl !== undefined
        ? String(req.body.heroImageUrl).trim()
        : 'https://www.sillowmill.com/assets/amlemi_renders/01-orbital.png';

    const results: Record<string, any> = {};

    if (rawType === 'confirmation' || rawType === 'both') {
      results.confirmation = await sendWorldRegistrationConfirmationEmail({
        email: to,
        authorName: sampleAuthorName,
        planetName: samplePlanetName,
        biome: sampleBiome,
        registrationId: 'PLN-TEST-PREVIEW',
      });
    }

    if (rawType === 'world_ready' || rawType === 'both') {
      results.world_ready = await sendWorldReadyEmail({
        email: to,
        authorName: sampleAuthorName,
        planetName: samplePlanetName,
        biome: sampleBiome,
        heroImageUrl: sampleHeroImageUrl || undefined,
        allowTestFallback: true,
      });
    }

    const allSent = Object.values(results).every((r: any) => Boolean(r?.sent));
    res.status(allSent ? 200 : 502).json({
      success: allSent,
      mode: 'ADMIN_TEST_EMAIL_ONLY',
      to,
      type: rawType,
      falApiCallsExecuted: 0,
      googleSheetsModified: false,
      sampleData: {
        authorName: sampleAuthorName,
        planetName: samplePlanetName,
        biome: sampleBiome,
        heroImageUrl: sampleHeroImageUrl || null,
      },
      results,
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err?.message || 'Failed to send test email' });
  }
});

// ─── 15.9. Protected Admin Notify Ready Worlds (`Generatie_Status === "Klaar"` & `Notificatie_Mail === "NEE"`) ──
apiRouter.post('/admin/notify-ready-worlds', async (req: Request, res: Response): Promise<void> => {
  try {
    if (!isProtectedAdminRequest(req)) {
      res.status(403).json({
        success: false,
        error: 'UNAUTHORIZED',
        message: 'Valid ADMIN_KEY (or founder x-admin-email) required to dispatch ready-world notifications.',
      });
      return;
    }

    const dryRun = req.body?.dryRun === true || req.query?.dryRun === 'true';
    const limit = Math.max(1, Math.min(Number(req.body?.limit || req.query?.limit || 25) || 25, 100));

    const lookup = await listReadyUnnotifiedWorldsFromMasterSheet(limit);
    if (!lookup.success) {
      res.status(500).json({
        success: false,
        error: lookup.error || 'MASTER_SHEET_READ_ERROR',
      });
      return;
    }

    const pendingWorlds = lookup.worlds || [];
    if (dryRun) {
      res.status(200).json({
        success: true,
        dryRun: true,
        eligibleCount: pendingWorlds.length,
        worlds: pendingWorlds.map((w: any) => {
          const imgCheck = validateGeneratedMainPlanetImageUrl(w.heroImageUrl);
          return {
            rowNumber: w.rowNumber,
            registrationId: w.registrationId,
            email: w.email,
            authorName: w.authorName,
            planetName: w.planetName,
            biome: w.biome,
            mainPlanetViewUrl: w.heroImageUrl || null,
            hasValidGeneratedMainPlanetView: imgCheck.valid,
            blockedReason: imgCheck.valid ? null : imgCheck.reason,
            generationStatus: w.generationStatus,
            notificationMail: w.notificationMail,
          };
        }),
      });
      return;
    }

    const dispatched: any[] = [];
    let sentCount = 0;
    let blockedCount = 0;
    let failedCount = 0;

    for (const world of pendingWorlds) {
      // Strict guardrail: require real generated 01_Main_Planet_View (Foto_URLs[0]), NEVER static website fallback
      const imgCheck = validateGeneratedMainPlanetImageUrl(world.heroImageUrl);
      if (!imgCheck.valid) {
        blockedCount++;
        dispatched.push({
          rowNumber: world.rowNumber,
          registrationId: world.registrationId,
          email: world.email,
          planetName: world.planetName,
          sent: false,
          blocked: true,
          error: imgCheck.reason,
        });
        continue;
      }

      const mailRes = await sendWorldReadyEmail({
        email: world.email,
        authorName: world.authorName,
        planetName: world.planetName,
        biome: world.biome,
        heroImageUrl: imgCheck.url,
        videoUrl: world.videoUrl || undefined,
        allowTestFallback: false,
      });

      if (mailRes.sent) {
        const label = `JA (${mailRes.timestamp})`;
        const sheetUpdate = await markWorldNotificationSentInMasterSheet(world.rowNumber, label);
        sentCount++;
        dispatched.push({
          rowNumber: world.rowNumber,
          registrationId: world.registrationId,
          email: world.email,
          planetName: world.planetName,
          mainPlanetViewUrl: imgCheck.url,
          sent: true,
          resendId: mailRes.id,
          notificationLabel: label,
          sheetUpdated: Boolean(sheetUpdate.success),
        });
      } else {
        failedCount++;
        dispatched.push({
          rowNumber: world.rowNumber,
          registrationId: world.registrationId,
          email: world.email,
          planetName: world.planetName,
          sent: false,
          error: mailRes.error || mailRes.statusLabel,
        });
      }
    }

    res.status(200).json({
      success: failedCount === 0 && blockedCount === 0,
      dryRun: false,
      checked: pendingWorlds.length,
      sent: sentCount,
      blocked: blockedCount,
      failed: failedCount,
      results: dispatched,
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err?.message || 'Failed to notify ready worlds' });
  }
});

apiRouter.all(['/reset-test-account', '/admin/reset-test-account'], async (_req: Request, res: Response): Promise<void> => {
  resetTestAccountData('hanna.meers@gmail.com');
  invalidateDossierCaches('all');
  res.status(200).json({
    success: true,
    message: 'Test account Hanna RB (hanna.meers@gmail.com) and Aethelgard reset successfully. Claim status unlocked.',
  });
});

apiRouter.get(['/dossier/submissions', '/submissions'], async (req: Request, res: Response): Promise<void> => {
  try {
    const cacheKey = 'submissions:all';
    let cached = dossierReadCache.get(cacheKey) as { json: string; etag: string } | undefined;
    const cacheHit = cached !== undefined;

    if (!cacheHit) {
      cached = await dossierReadCoalescer.run(cacheKey, async () => {
        const submissions = getAllSubmissionRecords();
        const json = JSON.stringify({ success: true, submissions });
        const etag = `W/"${crypto.createHash('sha1').update(json).digest('hex').slice(0, 16)}"`;
        const entry = { json, etag };
        dossierReadCache.set(cacheKey, entry, 10000);
        return entry;
      });
    }

    res.setHeader('Cache-Control', 'public, max-age=5, stale-while-revalidate=30');
    res.setHeader('ETag', cached!.etag);
    res.setHeader('X-Sillow-Cache', cacheHit ? 'HIT' : 'MISS');

    if (req.headers['if-none-match'] === cached!.etag) {
      res.status(304).end();
      return;
    }

    res.status(200).send(cached!.json);
  } catch (err: any) {
    res.status(500).json({ success: false, error: err?.message || 'Failed to fetch submissions' });
  }
});

// Single-world / account-bound canonical retrieval for cross-device My Assets & direct links (Cached + Coalesced)
apiRouter.get(['/dossier/mine', '/dossier/submission/:id'], async (req: Request, res: Response): Promise<void> => {
  try {
    const id = String(req.params?.id || req.query?.id || '').trim();
    const userId = String(req.query?.userId || req.query?.user_id || '').trim();
    const email = String(req.query?.email || '').trim().toLowerCase();
    const cacheKey = `submissions:one:${id}|${userId}|${email}`;

    let cached = dossierReadCache.get(cacheKey) as { found: boolean; submission: any | null } | undefined;
    const cacheHit = cached !== undefined;
    if (!cacheHit) {
      cached = await dossierReadCoalescer.run(cacheKey, async () => {
        const submission = getSubmissionRecordByIdOrAccount({ id, userId, email });
        const entry = { found: Boolean(submission), submission: submission || null };
        dossierReadCache.set(cacheKey, entry, 5000);
        return entry;
      });
    }

    res.setHeader('Cache-Control', 'private, max-age=3, stale-while-revalidate=10');
    res.setHeader('X-Sillow-Cache', cacheHit ? 'HIT' : 'MISS');
    if (!cached!.found) {
      res.status(404).json({ success: false, submission: null, error: 'World dossier not found.' });
      return;
    }
    res.status(200).json({ success: true, submission: cached!.submission });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err?.message || 'Failed to resolve world dossier' });
  }
});

// ─── Allowlisted Same-Origin Media Download & CORS Proxy (/api/media/proxy) ──
// Strictly restricted to trusted HTTPS media CDNs so Canvas Story Card exports,
// 4K Watermark exports, and direct MP4/image social downloads NEVER suffer CORS tainting
// or raw-tab navigation failures. Never permits private IPs or non-allowlisted origins.
// Protected by bounded concurrency, in-flight request coalescing, and 24MB LRU byte cache.
const ALLOWED_MEDIA_PROXY_HOSTS: ReadonlyArray<RegExp> = [
  /(^|\.)fal\.media$/i,
  /(^|\.)supabase\.co$/i,
  /(^|\.)sillowmill\.com$/i,
  /(^|\.)vercel-storage\.com$/i,
];
const MAX_MEDIA_PROXY_BYTES = 60 * 1024 * 1024; // 60 MB ceiling
const MAX_CACHEABLE_MEDIA_BYTES = 4 * 1024 * 1024; // 4 MB per cached image/card

function isAllowedMediaProxyUrl(raw: string): URL | null {
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== 'https:') return null;
    if (parsed.username || parsed.password) return null;
    const host = parsed.hostname.toLowerCase();
    if (!ALLOWED_MEDIA_PROXY_HOSTS.some((re) => re.test(host))) return null;
    return parsed;
  } catch {
    return null;
  }
}

apiRouter.get('/media/proxy', async (req: Request, res: Response): Promise<void> => {
  try {
    const rawUrl = String(req.query?.url || '').trim();
    const parsed = isAllowedMediaProxyUrl(rawUrl);
    if (!parsed) {
      res.status(400).json({
        success: false,
        error: 'Invalid or non-allowlisted media URL.',
      });
      return;
    }

    const rateCheck = mediaProxyRateLimiter.check(getClientIp(req));
    if (!rateCheck.allowed) {
      res.setHeader('Retry-After', String(rateCheck.retryAfterSeconds));
      res.status(429).json({
        success: false,
        code: 'RATE_LIMITED',
        error: 'Too many media proxy requests. Please retry shortly.',
        retryAfterSeconds: rateCheck.retryAfterSeconds,
      });
      return;
    }

    const sendMediaBuffer = (contentType: string, buffer: Buffer, cacheStatus: string) => {
      res.setHeader('Content-Type', contentType);
      res.setHeader('Content-Length', String(buffer.byteLength));
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
      res.setHeader('Cache-Control', 'public, max-age=86400, stale-while-revalidate=604800');
      res.setHeader('X-Sillow-Cache', cacheStatus);

      const wantsDownload = String(req.query?.download || '') === '1';
      if (wantsDownload) {
        const rawFilename = String(req.query?.filename || 'sillowmill-asset').trim();
        const safeFilename =
          rawFilename
            .replace(/[^a-zA-Z0-9._-]+/g, '-')
            .replace(/^-+|-+$/g, '')
            .slice(0, 120) || 'sillowmill-asset';
        res.setHeader('Content-Disposition', `attachment; filename="${safeFilename}"`);
      }

      res.status(200).send(buffer);
    };

    const cacheKey = parsed.toString();
    const cachedAsset = mediaProxyByteCache.get(cacheKey);
    if (cachedAsset) {
      sendMediaBuffer(cachedAsset.contentType, cachedAsset.buffer, 'HIT');
      return;
    }

    // Coalesce identical simultaneous downloads so 50 concurrent hits trigger ONLY 1 upstream fetch
    const fetched = await mediaProxyCoalescer.run(cacheKey, () =>
      mediaProxyLimiter.run(async () => {
        const upstream = await fetchWithTimeoutAndRetry(
          cacheKey,
          { method: 'GET', redirect: 'follow' },
          { timeoutMs: 12000, maxRetries: 1, baseDelayMs: 250, label: 'media-proxy' }
        );

        // Re-validate final URL after any CDN redirect to prevent open-redirect bypass
        if (upstream.url && !isAllowedMediaProxyUrl(upstream.url)) {
          return { ok: false as const, status: 403, error: 'Redirected to disallowed media host.' };
        }

        if (!upstream.ok) {
          return {
            ok: false as const,
            status: upstream.status,
            error: `Upstream media fetch failed (${upstream.status})`,
          };
        }

        const contentType = String(upstream.headers.get('content-type') || 'application/octet-stream');
        if (
          !contentType.startsWith('image/') &&
          !contentType.startsWith('video/') &&
          !contentType.startsWith('audio/') &&
          !contentType.includes('octet-stream')
        ) {
          return { ok: false as const, status: 415, error: 'Unsupported media content-type.' };
        }

        const contentLength = Number(upstream.headers.get('content-length') || '0');
        if (contentLength > MAX_MEDIA_PROXY_BYTES) {
          return { ok: false as const, status: 413, error: 'Media asset exceeds download proxy limit.' };
        }

        const arrayBuf = await upstream.arrayBuffer();
        if (arrayBuf.byteLength === 0 || arrayBuf.byteLength > MAX_MEDIA_PROXY_BYTES) {
          return {
            ok: false as const,
            status: arrayBuf.byteLength === 0 ? 502 : 413,
            error: arrayBuf.byteLength === 0 ? 'Empty media payload.' : 'Media asset exceeds download proxy limit.',
          };
        }

        const buffer = Buffer.from(arrayBuf);
        if (buffer.byteLength <= MAX_CACHEABLE_MEDIA_BYTES) {
          mediaProxyByteCache.set(cacheKey, { contentType, buffer }, 5 * 60 * 1000, buffer.byteLength);
        }

        return { ok: true as const, contentType, buffer };
      })
    );

    if (!fetched.ok) {
      res.status(fetched.status).json({ success: false, error: fetched.error });
      return;
    }

    sendMediaBuffer(fetched.contentType, fetched.buffer, 'MISS');
  } catch (err: any) {
    if (err instanceof QueueSaturatedError) {
      res.setHeader('Retry-After', String(err.retryAfterSeconds));
      res.status(503).json({
        success: false,
        code: err.code,
        error: 'Media download proxy is briefly at capacity. Please retry in a moment.',
        retryAfterSeconds: err.retryAfterSeconds,
      });
      return;
    }
    const isAbort = err?.name === 'AbortError' || err instanceof OperationTimeoutError;
    res.status(isAbort ? 504 : 502).json({
      success: false,
      error: isAbort ? 'Media download proxy timed out.' : err?.message || 'Media proxy failed.',
    });
  }
});

// ─── 15.5. Administrator Weekly Monday Batch Routine Endpoints ───────────────
apiRouter.get(['/admin/monday-batch', '/admin/batch-queue'], async (req: Request, res: Response): Promise<void> => {
  try {
    const email = String(req.body?.email || req.query?.email || '').trim();
    const adminKey = req.body?.adminKey || req.query?.adminKey;
    const isAuthorized = isFounderEmail(email) || (adminKey && adminKey === process.env.ADMIN_KEY);

    // Calculate upcoming Monday date string
    const now = new Date();
    const dayOfWeek = now.getDay();
    const daysUntilMonday = dayOfWeek === 1 ? 0 : (8 - dayOfWeek) % 7 || 7;
    const nextMonday = new Date(now);
    nextMonday.setDate(now.getDate() + daysUntilMonday);
    const nextMondayDateStr = nextMonday.toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });

    const allSubmissions = getAllSubmissionRecords();
    const orders = loadOrders();
    const memberEmails = new Set(
      orders
        .filter((o) => o.status === 'paid' && (o.isSubscription || o.product === 'membership'))
        .map((o) => (o.customerEmail || '').trim().toLowerCase())
    );

    const pendingBatch: any[] = [];
    const alreadyDeployed: any[] = [];
    const unactivatedFree: any[] = [];

    for (const sub of allSubmissions) {
      const authorEmail = String(sub.authorEmail || sub.humanAnswers?.email || '').trim().toLowerCase();
      const hasMemberPass =
        memberEmails.has(authorEmail) ||
        sub.isVipPioneer === true ||
        sub.isActivated === true ||
        (typeof sub.pioneerBadge === 'string' && sub.pioneerBadge.toUpperCase().includes('VIP')) ||
        isFounderEmail(authorEmail);

      const isLive = sub.adminApproved === true || sub.galaxyApproved === true;

      if (isLive) {
        alreadyDeployed.push(sub);
      } else if (hasMemberPass) {
        pendingBatch.push(sub);
      } else {
        unactivatedFree.push(sub);
      }
    }

    res.status(200).json({
      success: true,
      isAuthorized,
      nextMondayDate: nextMondayDateStr,
      scheduleNotice: 'The Galaxy Navigator is updated every Monday morning with new custom sector batches.',
      summary: {
        totalPendingBatch: pendingBatch.length,
        totalDeployedLive: alreadyDeployed.length,
        totalUnactivatedFree: unactivatedFree.length,
      },
      pendingBatch,
      alreadyDeployed,
      unactivatedFree,
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err?.message || 'Failed to fetch Monday batch queue' });
  }
});

apiRouter.post(['/admin/monday-batch/deploy', '/admin/batch-deploy'], async (req: Request, res: Response): Promise<void> => {
  try {
    const email = String(req.body?.email || req.query?.email || '').trim();
    const adminKey = req.body?.adminKey || req.query?.adminKey;
    const isAuthorized = isFounderEmail(email) || (adminKey && adminKey === process.env.ADMIN_KEY);

    if (!isAuthorized) {
      res.status(403).json({
        success: false,
        error: 'UNAUTHORIZED',
        message: 'Administrator Monday batch deployment is restricted to founder credentials.',
      });
      return;
    }

    const planetIds: string[] | undefined = Array.isArray(req.body?.planetIds) ? req.body.planetIds : undefined;
    const { deployedCount, deployedPlanets } = deployMondayBatchRecords(planetIds);

    // Sync deployment to Google Sheets Status column
    const now = new Date();
    const nextMondayDateStr = now.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });

    const identifiers = deployedPlanets.flatMap((p) => [p.authorEmail, p.planetName, p.id, p.sectorId].filter(Boolean));
    updateMondayBatchDeploymentInSheets(identifiers, nextMondayDateStr).catch((sheetErr) => {
      console.warn('[Admin Batch] Google Sheets sync warning:', sheetErr);
    });

    res.status(200).json({
      success: true,
      message: `Successfully pushed ${deployedCount} custom sector(s) live to the Galaxy Navigator for the Monday batch.`,
      deployedCount,
      batchDate: nextMondayDateStr,
      deployedPlanets: deployedPlanets.map((p) => ({
        id: p.id,
        planetName: p.planetName,
        authorName: p.authorName,
        sectorId: p.sectorId,
      })),
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err?.message || 'Failed to deploy Monday batch' });
  }
});

// ─── 16. Dynamic Val.ai / Fal.ai Video Pipeline Status & Resolver ────────────
apiRouter.all(['/video-pipeline/status', '/generate-planet/video-check'], async (req: Request, res: Response): Promise<void> => {
  // EMERGENCY COST PROTECTION: never trigger paid video synthesis while the kill switch is active.
  // Existing (already generated) video URLs are passed straight through.
  if (isFalGenerationBlocked()) {
    const existingVideoUrl = String(req.body?.existingVideoUrl || req.query.existingVideoUrl || '').trim();
    res.status(200).json({
      success: true,
      prelaunch: true,
      falBlocked: true,
      keyConfigured: false,
      isAiVideoAvailable: Boolean(existingVideoUrl),
      videoUrl: existingVideoUrl,
      pipelineMode: existingVideoUrl ? 'EXISTING_ASSET' : 'FALLBACK_SLIDESHOW_MONTAGE',
      status: existingVideoUrl ? 'READY' : 'FALLBACK_MONTAGE',
      message: PRELAUNCH_MESSAGE,
    });
    return;
  }
  try {
    const planetId = (req.body?.planetId || req.query.planetId as string || '').trim();
    const planetName = (req.body?.planetName || req.query.planetName as string || '').trim();
    const heroImageUrl = (req.body?.heroImageUrl || req.query.heroImageUrl as string || '').trim();
    const existingVideoUrl = (req.body?.existingVideoUrl || req.query.existingVideoUrl as string || '').trim();
    const triggerSynthesis = req.body?.triggerSynthesis !== false && req.query.triggerSynthesis !== 'false';

    const result = await checkAndResolveDynamicVideo({
      planetId,
      planetName,
      heroImageUrl,
      existingVideoUrl,
      triggerSynthesis,
    });

    res.status(200).json(result);
  } catch (err: any) {
    res.status(200).json({
      success: true,
      keyConfigured: false,
      isAiVideoAvailable: false,
      videoUrl: '',
      pipelineMode: 'FALLBACK_SLIDESHOW_MONTAGE',
      status: 'FALLBACK_MONTAGE',
      error: err?.message || 'Pipeline check fallback',
    });
  }
});

// ─── 17. Exclusive QR Synthesis Gate Verification & Planet Claim Binding ─────
async function resolveQrGateVerification(req: Request): Promise<{
  authenticated: boolean;
  user_id: string | null;
  email: string | null;
  has_verified_comic_purchase: boolean;
  open_early_access_active: boolean;
  early_access_granted: boolean;
  early_access_cutoff_iso: string;
  has_entitlement: boolean;
  planet_claimed: boolean;
  can_create_planet: boolean;
  is_admin: boolean;
  comic_order_id: string | null;
  existing_planet: any | null;
  verification_sources: string[];
}> {
  const openEarlyAccessActive = isQrOpenEarlyAccessActive();
  const rawAuthHeader = String(req.headers.authorization || '').trim();
  const bearerToken = rawAuthHeader.toLowerCase().startsWith('bearer ')
    ? rawAuthHeader.slice(7).trim()
    : '';

  let userId = String(req.body?.user_id || req.body?.userId || req.query.user_id || req.query.userId || '').trim() || null;
  let email = String(req.body?.email || req.query.email || '').trim().toLowerCase() || null;
  let roleFromProfile: string | null = null;

  // Prefer verified token identity when provided
  if (bearerToken) {
    const localSession = await getUserFromSessionToken(bearerToken).catch(() => null);
    const localEmail = localSession?.profile?.email || localSession?.user?.email;
    if (localSession?.success && localEmail) {
      userId = localSession.user?.id || localSession.profile?.id || userId;
      email = String(localEmail).trim().toLowerCase();
      roleFromProfile = localSession.profile?.role || null;
    } else if (isSupabaseConfigured) {
      try {
        const { data } = await supabase.auth.getUser(bearerToken);
        if (data?.user) {
          userId = data.user.id || userId;
          email = (data.user.email || email || '').trim().toLowerCase() || null;
        }
      } catch {
        // Fallback to request-supplied user_id/email
      }
    }
  }

  if (!userId && !email) {
    return {
      authenticated: false,
      user_id: null,
      email: null,
      has_verified_comic_purchase: false,
      open_early_access_active: openEarlyAccessActive,
      early_access_granted: false,
      early_access_cutoff_iso: QR_EARLY_ACCESS_CUTOFF_ISO,
      has_entitlement: false,
      planet_claimed: false,
      can_create_planet: false,
      is_admin: false,
      comic_order_id: null,
      existing_planet: null,
      verification_sources: [],
    };
  }

  const sources: string[] = [];
  let hasVerifiedComicPurchase = false;
  let comicOrderId: string | null = null;
  let planetClaimed = false;
  let existingPlanet: any | null = null;

  // 1. Check local auth store record
  const localUser = email ? getUserByEmail(email) : null;
  if (localUser) {
    if (!userId) userId = localUser.id;
    roleFromProfile = roleFromProfile || localUser.role || null;
    if (localUser.hasVerifiedComicPurchase) {
      hasVerifiedComicPurchase = true;
      comicOrderId = localUser.comicOrderId || comicOrderId;
      sources.push('auth_store');
    }
    if (localUser.planetClaimed) {
      planetClaimed = true;
    }
  }

  // 2. Authoritative physical comic order lookup (orders store + live Stripe Checkout Sessions)
  if (email && !hasVerifiedComicPurchase) {
    const stripeCheck = await verifyPhysicalComicPurchaseViaStripe(email);
    if (stripeCheck.verified) {
      hasVerifiedComicPurchase = true;
      comicOrderId = stripeCheck.orderId || comicOrderId;
      if (stripeCheck.source) sources.push(stripeCheck.source);
    }
  }

  // 3. Check Supabase profiles & user_dossiers when configured
  if (isSupabaseConfigured) {
    try {
      const profileQuery = userId
        ? supabase.from('profiles').select('*').eq('id', userId).maybeSingle()
        : supabase.from('profiles').select('*').ilike('email', email || '').maybeSingle();
      const { data: supaProfile } = await profileQuery;
      if (supaProfile) {
        if (!roleFromProfile && supaProfile.role) roleFromProfile = supaProfile.role;
        if ((supaProfile as any).has_verified_comic_purchase === true) {
          hasVerifiedComicPurchase = true;
          comicOrderId = (supaProfile as any).comic_order_id || comicOrderId;
          sources.push('supabase_profiles');
        }
        if ((supaProfile as any).planet_claimed === true) {
          planetClaimed = true;
        }
      }
    } catch {
      // Columns may not be migrated yet in Supabase — safe to continue
    }

    try {
      if (userId) {
        const { data: dossierById } = await supabase
          .from('user_dossiers')
          .select('id, planet_name, created_at, status')
          .eq('user_id', userId)
          .maybeSingle();
        if (dossierById) {
          planetClaimed = true;
          existingPlanet = {
            id: dossierById.id,
            planetName: dossierById.planet_name,
            createdAt: dossierById.created_at,
            status: dossierById.status,
          };
        }
      }
      if (!existingPlanet && email) {
        const { data: dossierByEmail } = await supabase
          .from('user_dossiers')
          .select('id, planet_name, created_at, status')
          .ilike('author_email', email)
          .maybeSingle();
        if (dossierByEmail) {
          planetClaimed = true;
          existingPlanet = {
            id: dossierByEmail.id,
            planetName: dossierByEmail.planet_name,
            createdAt: dossierByEmail.created_at,
            status: dossierByEmail.status,
          };
        }
      }
    } catch {
      // Safe fallback to local submission store
    }
  }

  // 4. Check server submission store for claimed planet
  if (!existingPlanet) {
    const allSubs = getAllSubmissionRecords();
    const matchedSub = allSubs.find((s: any) => {
      const subUid = String(s?.userId || s?.user_id || '').trim();
      const subEmail = String(s?.authorEmail || s?.author_email || '').trim().toLowerCase();
      return Boolean((userId && subUid && subUid === userId) || (email && subEmail && subEmail === email));
    });
    if (matchedSub) {
      planetClaimed = true;
      existingPlanet = {
        id: matchedSub.id,
        planetName: matchedSub.planetName || matchedSub.planet_name || 'Your World',
        createdAt: matchedSub.createdAt || matchedSub.created_at,
        status: matchedSub.status || 'SUBMITTED',
      };
    }
  }

  // 5. Authoritative serverless-safe check against Centrale Master Sheet `01_Wereldregistraties`
  if (!existingPlanet && email) {
    try {
      const sheetWorld = await withTimeout(
        findWorldRegistrationByEmailInMasterSheet(email),
        5000,
        'qr-verify-sheet'
      );
      if (sheetWorld) {
        planetClaimed = true;
        existingPlanet = {
          id: sheetWorld.id,
          planetName: sheetWorld.planetName || 'Your World',
          createdAt: sheetWorld.createdAt,
          status: sheetWorld.status || 'Wacht op generatie',
        };
        sources.push('centrale_master_sheet');
      }
    } catch {
      // Safe fallback
    }
  }

  const isAdmin = Boolean(isOwnerAdminEmail(email) || roleFromProfile === 'CREATOR');
  const earlyAccessGranted = openEarlyAccessActive;
  const hasEntitlement = Boolean(hasVerifiedComicPurchase || earlyAccessGranted);
  if (earlyAccessGranted && !hasVerifiedComicPurchase) {
    sources.push('qr_open_early_access');
  }

  return {
    authenticated: true,
    user_id: userId,
    email,
    has_verified_comic_purchase: hasVerifiedComicPurchase,
    open_early_access_active: openEarlyAccessActive,
    early_access_granted: earlyAccessGranted,
    early_access_cutoff_iso: QR_EARLY_ACCESS_CUTOFF_ISO,
    has_entitlement: hasEntitlement,
    planet_claimed: planetClaimed,
    can_create_planet: hasEntitlement && !planetClaimed,
    is_admin: isAdmin,
    comic_order_id: comicOrderId,
    existing_planet: existingPlanet,
    verification_sources: sources,
  };
}

apiRouter.all(['/qr-synthesis-gate/verify', '/qr-synthesis-gate/status'], async (req: Request, res: Response): Promise<void> => {
  try {
    const rawUserId = String(req.body?.user_id || req.body?.userId || req.query.user_id || req.query.userId || '').trim();
    const rawEmail = String(req.body?.email || req.query.email || '').trim().toLowerCase();
    const hasBearer = Boolean(req.headers.authorization);
    const coalesceKey = !hasBearer && (rawUserId || rawEmail)
      ? `qr-verify:${rawUserId}:${rawEmail}`
      : '';

    const status = coalesceKey
      ? await dossierReadCoalescer.run(coalesceKey, () => resolveQrGateVerification(req))
      : await resolveQrGateVerification(req);
    res.status(200).json({ success: true, ...status });
  } catch (err: any) {
    console.error('[API QR Gate Verify] Error:', err);
    res.status(500).json({
      success: false,
      authenticated: false,
      has_verified_comic_purchase: false,
      open_early_access_active: isQrOpenEarlyAccessActive(),
      early_access_granted: false,
      early_access_cutoff_iso: QR_EARLY_ACCESS_CUTOFF_ISO,
      has_entitlement: false,
      planet_claimed: false,
      can_create_planet: false,
      is_admin: false,
      error: err?.message || 'Unable to verify gate access right now.',
    });
  }
});

apiRouter.post('/qr-synthesis-gate/claim', async (req: Request, res: Response): Promise<void> => {
  try {
    const submission = req.body?.submission;
    if (!submission || !submission.planetName) {
      res.status(400).json({
        success: false,
        error: 'Missing planet dossier submission payload.',
      });
      return;
    }

    // Backend profanity & content guard across planet name, custom biome, and all 5 Mill answers
    const profanityCheck = validateWorldPayloadProfanity(submission);
    if (!profanityCheck.isValid) {
      res.status(400).json({
        success: false,
        code: 'PROFANITY_BLOCKED',
        error: profanityCheck.error,
      });
      return;
    }

    const hintEmail = String(req.body?.email || submission.authorEmail || submission.humanAnswers?.email || '').trim().toLowerCase();
    const hintUserId = String(req.body?.user_id || req.body?.userId || submission.userId || '').trim();
    const accountLockKey = `sub:${hintEmail || hintUserId || String(submission.id || 'anon')}`;

    const claimOutcome = await accountWriteMutex.run(accountLockKey, async () => {
      const status = await resolveQrGateVerification(req);
      const isAdminPreview = Boolean(req.body?.adminPreview && status.is_admin);
      const hasEntitlement = Boolean(status.has_verified_comic_purchase || status.early_access_granted);
      const isEarlyAccessClaim = Boolean(status.early_access_granted && !status.has_verified_comic_purchase);

      if (!status.authenticated) {
        return {
          httpStatus: 401 as const,
          body: {
            success: false,
            error: 'Authentication required to bind your planet.',
          },
        };
      }

      if (!isAdminPreview) {
        if (!hasEntitlement) {
          return {
            httpStatus: 403 as const,
            body: {
              success: false,
              code: 'COMIC_PURCHASE_REQUIRED',
              error:
                'This gate is exclusively unlocked for verified owners of the physical Bingäa comic book.',
            },
          };
        }

        if (status.planet_claimed) {
          return {
            httpStatus: 409 as const,
            body: {
              success: false,
              code: 'PLANET_ALREADY_CLAIMED',
              error: ONE_WORLD_PER_ACCOUNT_MESSAGE,
              existing_planet: status.existing_planet,
            },
          };
        }
      }

      const saveRes = saveSubmissionRecord({
        ...submission,
        adminPreview: isAdminPreview,
        userId: status.user_id || submission.userId,
        authorEmail: status.email || submission.authorEmail,
        isVerifiedQueued: true,
        comicOrderId: status.comic_order_id || undefined,
        claimSource: isEarlyAccessClaim ? 'qr_open_early_access' : 'verified_comic_purchase',
      });

      if (saveRes.conflict && !isAdminPreview) {
        return {
          httpStatus: 409 as const,
          body: {
            success: false,
            code: 'PLANET_ALREADY_CLAIMED',
            error: ONE_WORLD_PER_ACCOUNT_MESSAGE,
            existing_planet: saveRes.existing,
          },
        };
      }

      if (!isAdminPreview && status.email) {
        markUserPlanetClaimed(status.email, submission.planetName, status.has_verified_comic_purchase);
        if (isSupabaseConfigured) {
          try {
            await withTimeout(
              Promise.resolve(
                supabase
                  .from('profiles')
                  .update({
                    planet_claimed: true,
                    claimed_sector: submission.planetName,
                    has_submitted_contest: true,
                    contest_submission_id: submission.id,
                    updated_at: new Date().toISOString(),
                  })
                  .ilike('email', status.email)
              ),
              4500,
              'supabase-profile-claim'
            );
          } catch {
            // Safe if optional columns are not yet present or transient timeout
          }
        }
      }

      return {
        httpStatus: 200 as const,
        status,
        isAdminPreview,
        isEarlyAccessClaim,
        saveRes,
      };
    });

    if (claimOutcome.httpStatus !== 200) {
      res.status(claimOutcome.httpStatus).json(claimOutcome.body);
      return;
    }

    const { status, isAdminPreview, isEarlyAccessClaim, saveRes } = claimOutcome;

    // Await Centrale Master Sheet sync within bounded timeout so Vercel serverless completes reliably
    // without stalling or returning 504 under Sheets API latency spikes.
    const ha = submission.humanAnswers || req.body?.answers || req.body?.humanAnswers || {};
    const q1 = String(req.body?.q1 || submission.q1 || ha.q1 || ha.naturalEnvironment || '').trim();
    const q2 = String(req.body?.q2 || submission.q2 || ha.q2 || ha.creativeExpression || '').trim();
    const q3 = String(req.body?.q3 || submission.q3 || ha.q3 || ha.colorPalette || '').trim();
    const q4 = String(req.body?.q4 || submission.q4 || ha.q4 || ha.admiredCreature || '').trim();
    const q5 = String(
      req.body?.q5 || submission.q5 || ha.q5 || ha.futurePromise || ha.lifePhilosophy || submission.futurePromise || ''
    ).trim();

    const recipientEmail = (status.email || submission.authorEmail || '').trim().toLowerCase();
    const segmentType = computeSegmentType(new Date());
    const sheetSync: any = await withTimeout(
      upsertWorldRegistrationToMasterSheet({
        ...submission,
        email: recipientEmail,
        worldName: submission.planetName,
        q1,
        q2,
        q3,
        q4,
        q5,
        humanAnswers: {
          ...ha,
          naturalEnvironment: q1 || ha.naturalEnvironment,
          creativeExpression: q2 || ha.creativeExpression,
          colorPalette: q3 || ha.colorPalette,
          admiredCreature: q4 || ha.admiredCreature,
          futurePromise: q5 || ha.futurePromise,
        },
        segmentType,
        claimSource: isEarlyAccessClaim ? 'qr_open_early_access' : 'verified_comic_purchase',
        comicOrderId: status.comic_order_id || undefined,
        gate: isAdminPreview
          ? 'Admin Self-Test Preview · QR Gate'
          : isEarlyAccessClaim
            ? `QR Synthesis Gate · ${segmentType}`
            : 'QR Synthesis Gate · Verified Physical Comic',
      }),
      EXTERNAL_SYNC_TIMEOUT_MS,
      'sheet-qr-claim-upsert'
    ).catch((sheetErr) => {
      console.warn('[API QR Gate Claim] Master Sheet sync notice:', sheetErr?.message || sheetErr);
      return { success: false, degraded: true, error: sheetErr?.message || 'Sheet sync timeout' };
    });

    // Send immediate calm Resend confirmation email upon world registration (bounded timeout)
    let confirmationEmailDispatch: any = { sent: false, skipped: true };
    if (!isAdminPreview && recipientEmail) {
      confirmationEmailDispatch = await withTimeout(
        sendWorldRegistrationConfirmationEmail({
          email: recipientEmail,
          authorName: submission.authorName || recipientEmail.split('@')[0],
          planetName: submission.planetName,
          biome: sheetSync?.biome || submission.biome || '🍄 Bioluminescent Crystal Forest',
          registrationId: sheetSync?.registrationId || submission.id,
        }),
        EXTERNAL_SYNC_TIMEOUT_MS,
        'resend-world-confirmation'
      ).catch((mailErr: any) => ({
        sent: false,
        degraded: true,
        error: mailErr?.message || 'Confirmation email failed',
      }));
    }

    res.status(200).json({
      success: saveRes.success,
      planet_claimed: !isAdminPreview,
      early_access_claim: isEarlyAccessClaim,
      admin_preview: isAdminPreview,
      segmentType,
      submission: saveRes.submission || submission,
      sheetSync,
      confirmationEmailDispatch,
      message: PRELAUNCH_MESSAGE,
    });
  } catch (err: any) {
    console.error('[API QR Gate Claim] Error:', err);
    res.status(500).json({
      success: false,
      error: err?.message || 'Failed to bind planet to account.',
    });
  }
});

// ─── Creative Studio Project Brief Dispatch (/api/project-brief) ──────────────
apiRouter.post('/project-brief', async (req: Request, res: Response): Promise<void> => {
  try {
    const body = req.body || {};
    const name = String(body.name || '').trim().slice(0, 160);
    const email = String(body.email || '').trim().toLowerCase().slice(0, 200);
    const selectedPackage = String(body.selectedPackage || 'Custom Inquiry').trim().slice(0, 120);
    const timeline = String(body.timeline || 'Flexible').trim().slice(0, 80);
    const description = String(body.description || '').trim().slice(0, 6000);

    if (!name) {
      res.status(400).json({ success: false, error: 'Name / Artist or Brand is required.' });
      return;
    }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({ success: false, error: 'A valid email address is required.' });
      return;
    }
    if (!description || description.length < 10) {
      res.status(400).json({ success: false, error: 'Please provide a brief project description.' });
      return;
    }

    const escapeHtml = (input: string) =>
      input
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');

    const studioInbox = process.env.STUDIO_INBOX_EMAIL || 'Odi@sillowmill.com';
    const resendApiKey = process.env.RESEND_API_KEY || '';

    if (!resendApiKey) {
      res.status(200).json({
        success: true,
        deliveredViaEmail: false,
        fallbackMailto: true,
        message: 'Direct mail dispatch not configured on server; use email client fallback.',
      });
      return;
    }

    const subject = `[Sillow Mill Studio Brief] ${selectedPackage} — ${name}`;
    const html = `
      <div style="background-color:#050812;color:#f1f5f9;padding:32px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;border-radius:14px;border:1px solid rgba(56,189,248,0.28);max-width:640px;margin:0 auto;">
        <div style="font-size:11px;letter-spacing:0.14em;text-transform:uppercase;color:#38bdf8;font-weight:700;margin-bottom:8px;">
          SILLOW MILL STUDIO · PROJECT BRIEF
        </div>
        <h2 style="margin:0 0 18px 0;font-size:22px;color:#ffffff;">${escapeHtml(selectedPackage)}</h2>
        <table style="width:100%;border-collapse:collapse;margin-bottom:20px;font-size:13px;">
          <tr>
            <td style="padding:8px 0;color:#94a3b8;width:180px;">Name / Artist or Brand</td>
            <td style="padding:8px 0;color:#ffffff;font-weight:600;">${escapeHtml(name)}</td>
          </tr>
          <tr>
            <td style="padding:8px 0;color:#94a3b8;">Reply Email</td>
            <td style="padding:8px 0;color:#38bdf8;"><a href="mailto:${escapeHtml(email)}" style="color:#38bdf8;text-decoration:none;">${escapeHtml(email)}</a></td>
          </tr>
          <tr>
            <td style="padding:8px 0;color:#94a3b8;">Direction / Package</td>
            <td style="padding:8px 0;color:#fcd34d;font-weight:600;">${escapeHtml(selectedPackage)}</td>
          </tr>
          <tr>
            <td style="padding:8px 0;color:#94a3b8;">Target Timeline</td>
            <td style="padding:8px 0;color:#ffffff;">${escapeHtml(timeline)}</td>
          </tr>
        </table>
        <div style="background-color:#0a1224;border:1px solid rgba(255,255,255,0.1);border-radius:10px;padding:16px;">
          <div style="font-size:11px;letter-spacing:0.12em;text-transform:uppercase;color:#94a3b8;margin-bottom:8px;">
            Project Description &amp; Vision
          </div>
          <div style="white-space:pre-wrap;line-height:1.6;color:#e2e8f0;font-size:14px;">${escapeHtml(description)}</div>
        </div>
      </div>
    `;

    const resendRes = await resendApiLimiter.run(() =>
      fetchWithTimeoutAndRetry(
        'https://api.resend.com/emails',
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${resendApiKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            from: process.env.STUDIO_FROM_EMAIL || process.env.AUTH_FROM_EMAIL || process.env.RESEND_FROM_EMAIL || 'Sillow Mill Studio <studio@sillowmill.com>',
            to: [studioInbox],
            reply_to: email,
            subject,
            html,
          }),
        },
        { timeoutMs: 7000, maxRetries: 2, label: 'resend-project-brief' }
      )
    );

    if (!resendRes.ok) {
      const errText = await resendRes.text().catch(() => '');
      console.warn('[API Project Brief] Resend non-OK response:', resendRes.status, errText);
      res.status(200).json({
        success: true,
        deliveredViaEmail: false,
        fallbackMailto: true,
        message: 'Falling back to direct email client.',
      });
      return;
    }

    res.status(200).json({
      success: true,
      deliveredViaEmail: true,
      message: `Your project brief has been dispatched directly to ${studioInbox}. Expect a personal response soon.`,
    });
  } catch (err: any) {
    console.warn('[API Project Brief] Dispatch exception:', err?.message || err);
    res.status(200).json({
      success: true,
      deliveredViaEmail: false,
      fallbackMailto: true,
      message: 'Falling back to direct email client.',
    });
  }
});

// ─── 18. Pioneer Lounge Live Chat & Member Showcase / Feedback Wall ───────────
async function resolveLoungeActorFromReq(req: Request): Promise<{
  authenticated: boolean;
  actor: LoungeActor;
  verifiedSession: boolean;
}> {
  const rawAuthHeader = String(req.headers.authorization || '').trim();
  const bearerToken = rawAuthHeader.toLowerCase().startsWith('bearer ')
    ? rawAuthHeader.slice(7).trim()
    : '';

  const body = req.body && !Buffer.isBuffer(req.body) ? req.body : {};
  let userId = String(body.userId || body.authorId || req.headers['x-user-id'] || '').trim() || null;
  let email = String(body.email || body.authorEmail || req.headers['x-user-email'] || '').trim().toLowerCase() || null;
  let displayName = String(body.authorName || body.displayName || req.headers['x-user-name'] || '').trim() || null;
  let role = String(body.role || '').trim().toUpperCase() || null;
  let isMember = Boolean(body.isMember);
  let isArtist = Boolean(body.isArtist);
  let planetTag = String(body.planetTag || '').trim() || null;
  let verifiedSession = false;

  if (bearerToken) {
    const localSession = await getUserFromSessionToken(bearerToken).catch(() => null);
    if (localSession?.success && localSession.profile) {
      verifiedSession = true;
      userId = localSession.profile.id || localSession.user?.id || userId;
      email = String(localSession.profile.email || localSession.user?.email || email || '').trim().toLowerCase() || null;
      displayName = localSession.profile.full_name || displayName;
      role = localSession.profile.role || role;
      isMember = Boolean(isMember || localSession.profile.is_annual_member || localSession.profile.is_vip || localSession.profile.has_vip_pass);
      planetTag = localSession.profile.claimed_sector || planetTag;
    } else if (isSupabaseConfigured) {
      try {
        const { data } = await withTimeout(supabase.auth.getUser(bearerToken), 4500, 'lounge-supa-auth');
        if (data?.user) {
          verifiedSession = true;
          userId = data.user.id || userId;
          email = String(data.user.email || email || '').trim().toLowerCase() || null;
          const meta = (data.user.user_metadata || {}) as Record<string, any>;
          displayName = displayName || meta.full_name || meta.name || (email ? email.split('@')[0] : null);
        }
      } catch {
        // Fallback to explicit body fields if token verification times out transiently
      }
    }
  }

  // Prevent unverified requests from spoofing the FOUNDER · ODI badge
  if (!verifiedSession) {
    if (role === 'CREATOR') role = 'PIONEER';
    if (email && (isFounderEmail(email) || isOwnerAdminEmail(email))) {
      // Allow only when server auth store does not require a token (e.g., founder local test),
      // otherwise clear founder privilege on unverified requests.
      email = null;
      role = 'PIONEER';
    }
  }

  const authenticated = Boolean(verifiedSession || userId || email);
  return {
    authenticated,
    verifiedSession,
    actor: {
      userId,
      email,
      displayName,
      role,
      isMember,
      isArtist,
      planetTag,
    },
  };
}

// ─── Hardened Vault Unreleased Music Endpoints (/api/vault/*) ─────────────────
// Anti-scraper User-Agent gate, strict same-origin token minting, 30s ephemeral
// session-bound HMAC tokens, capped 206 Partial Content streaming, zero caching.
apiRouter.use('/vault', (req: Request, res: Response, next) => {
  applyHardenedVaultHeaders(res);
  const uaCheck = isBlockedScraperUserAgent(req.headers['user-agent'] as string | undefined);
  if (uaCheck.blocked) {
    res.status(403).json({
      success: false,
      code: 'SCRAPER_BLOCKED',
      error: 'Automated access to protected vault audio endpoints is forbidden.',
    });
    return;
  }
  next();
});

apiRouter.get('/vault/unreleased', async (req: Request, res: Response): Promise<void> => {
  try {
    const ip = getClientIp(req);
    const { verifiedSession, actor } = await resolveLoungeActorFromReq(req);
    const isMember = Boolean(verifiedSession && isMemberActor(actor));

    const rate = checkVaultTokenRateLimit(ip, actor.userId || actor.email || ip);
    if (!rate.allowed) {
      res.setHeader('Retry-After', String(rate.retryAfterSeconds));
      res.status(429).json({
        success: false,
        code: 'RATE_LIMITED',
        error: 'Too many vault requests. Please wait a moment.',
      });
      return;
    }

    res.status(200).json({
      success: true,
      streamOnly: true,
      memberUnlocked: isMember,
      tracks: getVaultUnreleasedCatalog(isMember),
    });
  } catch (err: any) {
    console.error('[API Vault] GET /vault/unreleased error:', err);
    res.status(500).json({ success: false, error: 'Unable to load vault catalog.' });
  }
});

apiRouter.post('/vault/stream-token', async (req: Request, res: Response): Promise<void> => {
  try {
    if (!isSameOriginVaultRequest(req)) {
      res.status(403).json({
        success: false,
        code: 'CROSS_ORIGIN_BLOCKED',
        error: 'Cross-origin stream token requests are forbidden.',
      });
      return;
    }

    const { verifiedSession, actor } = await resolveLoungeActorFromReq(req);
    if (!verifiedSession) {
      res.status(401).json({
        success: false,
        code: 'AUTH_REQUIRED',
        error: 'Active Pioneer Member session required to stream unreleased audio.',
      });
      return;
    }
    if (!isMemberActor(actor)) {
      res.status(403).json({
        success: false,
        code: 'MEMBERSHIP_REQUIRED',
        error: 'Active Pioneer Membership is required to stream unreleased audio.',
      });
      return;
    }

    const ip = getClientIp(req);
    const sessionId = String(actor.userId || actor.email || ip);
    const rate = checkVaultTokenRateLimit(ip, sessionId);
    if (!rate.allowed) {
      res.setHeader('Retry-After', String(rate.retryAfterSeconds));
      res.status(429).json({
        success: false,
        code: 'RATE_LIMITED',
        error: 'Rate limit exceeded for stream tokens.',
      });
      return;
    }

    const trackId = String(req.body?.trackId || '').trim();
    const track = findVaultUnreleasedTrack(trackId);
    if (!track) {
      res.status(404).json({
        success: false,
        code: 'TRACK_NOT_FOUND',
        error: 'Requested unreleased track was not found.',
      });
      return;
    }

    const minted = mintEphemeralStreamToken({
      trackId: track.id,
      sessionId,
      userAgent: String(req.headers['user-agent'] || ''),
    });

    res.status(200).json({
      success: true,
      trackId: track.id,
      streamUrl: `/api/vault/stream/${encodeURIComponent(track.id)}?token=${encodeURIComponent(minted.token)}`,
      expiresAt: minted.expiresAt,
      ttlSeconds: minted.ttlSeconds,
      streamOnly: true,
    });
  } catch (err: any) {
    console.error('[API Vault] POST /vault/stream-token error:', err);
    res.status(500).json({ success: false, error: 'Unable to mint stream token.' });
  }
});

apiRouter.get('/vault/stream/:trackId', (req: Request, res: Response): void => {
  try {
    if (!isSameOriginVaultRequest(req)) {
      res.status(403).json({
        success: false,
        code: 'CROSS_ORIGIN_BLOCKED',
        error: 'Cross-origin vault audio streaming is forbidden.',
      });
      return;
    }

    const trackId = String(req.params?.trackId || '').trim();
    const token = String(req.query?.token || '').trim();
    if (!token) {
      res.status(401).json({
        success: false,
        code: 'TOKEN_REQUIRED',
        error: 'Signed ephemeral stream token is required.',
      });
      return;
    }

    const verified = verifyEphemeralStreamToken({
      token,
      trackId,
      userAgent: String(req.headers['user-agent'] || ''),
    });
    if (!verified.valid || !verified.sessionId) {
      res.status(403).json({
        success: false,
        code: 'INVALID_STREAM_TOKEN',
        error: verified.reason || 'Invalid or expired stream token.',
      });
      return;
    }

    const ip = getClientIp(req);
    const rate = checkVaultStreamRateLimit(ip, verified.sessionId);
    if (!rate.allowed) {
      res.setHeader('Retry-After', String(rate.retryAfterSeconds));
      res.status(429).json({
        success: false,
        code: 'RATE_LIMITED',
        error: 'Stream rate limit exceeded.',
      });
      return;
    }

    const track = findVaultUnreleasedTrack(trackId);
    if (!track) {
      res.status(404).json({ success: false, code: 'TRACK_NOT_FOUND', error: 'Track not found.' });
      return;
    }

    serveProtectedAudioChunk(req, res, track);
  } catch (err: any) {
    console.error('[API Vault] GET /vault/stream/:trackId error:', err);
    if (!res.headersSent) {
      res.status(500).json({ success: false, error: 'Stream error.' });
    }
  }
});

// ─── Non-Member Hard-Clipped 28s Guest Preview (Track #1 Only, Anti-Scrape) ───
apiRouter.post('/vault/preview-token', (req: Request, res: Response): void => {
  try {
    if (!isSameOriginVaultRequest(req)) {
      res.status(403).json({
        success: false,
        code: 'CROSS_ORIGIN_BLOCKED',
        error: 'Cross-origin preview requests are forbidden.',
      });
      return;
    }

    const ip = getClientIp(req);
    const rate = checkVaultPreviewRateLimit(ip);
    if (!rate.allowed) {
      res.setHeader('Retry-After', String(rate.retryAfterSeconds));
      res.status(429).json({
        success: false,
        code: 'RATE_LIMITED',
        error: 'Too many preview requests. Please wait a moment.',
      });
      return;
    }

    const trackId = String(req.body?.trackId || '').trim();
    const track = findVaultUnreleasedTrack(trackId);
    if (!track || !track.previewRelativeFilePath) {
      res.status(403).json({
        success: false,
        code: 'MEMBERSHIP_REQUIRED',
        error: 'This track is reserved for active Pioneer Members.',
      });
      return;
    }

    const minted = mintEphemeralPreviewToken({
      trackId: track.id,
      clientIp: ip,
      userAgent: String(req.headers['user-agent'] || ''),
    });

    res.status(200).json({
      success: true,
      trackId: track.id,
      previewOnly: true,
      previewSeconds: track.previewSeconds || 28,
      streamUrl: `/api/vault/preview/${encodeURIComponent(track.id)}?token=${encodeURIComponent(minted.token)}`,
      expiresAt: minted.expiresAt,
      ttlSeconds: minted.ttlSeconds,
    });
  } catch (err: any) {
    console.error('[API Vault] POST /vault/preview-token error:', err);
    res.status(500).json({ success: false, error: 'Unable to prepare track preview.' });
  }
});

apiRouter.get('/vault/preview/:trackId', (req: Request, res: Response): void => {
  try {
    if (!isSameOriginVaultRequest(req)) {
      res.status(403).json({
        success: false,
        code: 'CROSS_ORIGIN_BLOCKED',
        error: 'Cross-origin preview streaming is forbidden.',
      });
      return;
    }

    const trackId = String(req.params?.trackId || '').trim();
    const track = findVaultUnreleasedTrack(trackId);
    if (!track || !track.previewRelativeFilePath) {
      res.status(403).json({
        success: false,
        code: 'MEMBERSHIP_REQUIRED',
        error: 'Preview is not available for this track. Unlock the Vault to stream.',
      });
      return;
    }

    const token = String(req.query?.token || '').trim();
    if (!token) {
      res.status(401).json({
        success: false,
        code: 'TOKEN_REQUIRED',
        error: 'Signed ephemeral preview token is required.',
      });
      return;
    }

    const verified = verifyEphemeralPreviewToken({
      token,
      trackId,
      userAgent: String(req.headers['user-agent'] || ''),
    });
    if (!verified.valid || !verified.sessionId) {
      res.status(403).json({
        success: false,
        code: 'INVALID_PREVIEW_TOKEN',
        error: verified.reason || 'Invalid or expired preview token.',
      });
      return;
    }

    const ip = getClientIp(req);
    const rate = checkVaultStreamRateLimit(ip, verified.sessionId);
    if (!rate.allowed) {
      res.setHeader('Retry-After', String(rate.retryAfterSeconds));
      res.status(429).json({
        success: false,
        code: 'RATE_LIMITED',
        error: 'Preview rate limit exceeded.',
      });
      return;
    }

    serveProtectedPreviewChunk(req, res, track);
  } catch (err: any) {
    console.error('[API Vault] GET /vault/preview/:trackId error:', err);
    if (!res.headersSent) {
      res.status(500).json({ success: false, error: 'Preview stream error.' });
    }
  }
});

// ─── Universal Hardened Vault Download Gateway (/api/vault/download-ticket & /api/vault/download/:assetId) ─
// Shares the `/vault` anti-scraper/anti-AI middleware above:
// - Requires active Pioneer Member or Founder session -> 403 MEMBERSHIP_REQUIRED otherwise
// - Enforces Sec-Fetch-Site / same-origin checks
// - Issues 30-second HMAC-signed, single-use, User-Agent-bound download tickets
// - Sliding-window rate limit (max 4 tickets per 10 minutes per member & IP)
// - Streams protected files from `private_vault/` with strict no-store/noai headers & audit logging
apiRouter.post('/vault/download-ticket', async (req: Request, res: Response): Promise<void> => {
  try {
    if (!isSameOriginVaultRequest(req)) {
      res.status(403).json({
        success: false,
        code: 'CROSS_ORIGIN_BLOCKED',
        error: 'Cross-origin vault download ticket requests are forbidden.',
      });
      return;
    }

    const { verifiedSession, actor } = await resolveLoungeActorFromReq(req);
    if (!verifiedSession || !isMemberActor(actor)) {
      res.status(403).json({
        success: false,
        code: 'MEMBERSHIP_REQUIRED',
        error: 'An active Pioneer Membership is required to download Vault assets.',
      });
      return;
    }

    const ip = getClientIp(req);
    const userId = String(actor.userId || actor.email || ip);
    const rate = checkVaultDownloadTicketRateLimit(userId, ip);
    if (!rate.allowed) {
      res.setHeader('Retry-After', String(rate.retryAfterSeconds));
      res.status(429).json({
        success: false,
        code: 'RATE_LIMITED',
        error: 'Download limit reached. Please wait a few minutes before requesting another Vault download.',
        retryAfterSeconds: rate.retryAfterSeconds,
      });
      return;
    }

    const assetId = String(req.body?.assetId || '').trim();
    const asset = findVaultAsset(assetId);
    if (!asset || !asset.available) {
      res.status(404).json({
        success: false,
        code: 'ASSET_NOT_FOUND',
        error: 'Requested Vault asset is unavailable.',
      });
      return;
    }

    const resolvedPath = resolveVaultAssetFilePath(asset);
    if (!resolvedPath) {
      res.status(404).json({
        success: false,
        code: 'ASSET_NOT_FOUND',
        error: 'Requested Vault asset is temporarily unavailable.',
      });
      return;
    }

    const minted = mintSingleUseDownloadTicket({
      assetId: asset.assetId,
      userId,
      userAgent: String(req.headers['user-agent'] || ''),
    });

    res.status(200).json({
      success: true,
      assetId: asset.assetId,
      fileName: asset.downloadFileName,
      expiresAt: minted.expiresAt,
      expiresInSeconds: minted.expiresInSeconds,
      downloadUrl: `/api/vault/download/${encodeURIComponent(asset.assetId)}?ticket=${encodeURIComponent(minted.ticket)}`,
    });
  } catch (err: any) {
    console.error('[API Vault] POST /vault/download-ticket error:', err);
    res.status(500).json({ success: false, error: 'Unable to prepare protected download.' });
  }
});

apiRouter.get('/vault/download/:assetId', (req: Request, res: Response): void => {
  try {
    if (!isSameOriginVaultRequest(req)) {
      res.status(403).json({
        success: false,
        code: 'CROSS_ORIGIN_BLOCKED',
        error: 'Cross-origin Vault downloads are forbidden.',
      });
      return;
    }

    const assetId = String(req.params?.assetId || '').trim();
    const ticket = String(req.query?.ticket || '').trim();
    if (!ticket) {
      res.status(403).json({
        success: false,
        code: 'MEMBERSHIP_REQUIRED',
        error: 'A valid single-use member download ticket is required.',
      });
      return;
    }

    const verification = consumeSingleUseDownloadTicket({
      ticket,
      expectedAssetId: assetId,
      userAgent: String(req.headers['user-agent'] || ''),
    });
    if (!verification.valid || !verification.userId || !verification.uaHash) {
      res.status(403).json({
        success: false,
        code: 'INVALID_OR_EXPIRED_TICKET',
        error: 'Download ticket is invalid, already used, or expired. Please request a fresh download.',
      });
      return;
    }

    const asset = findVaultAsset(assetId);
    if (!asset || !asset.available) {
      res.status(404).json({
        success: false,
        code: 'ASSET_NOT_FOUND',
        error: 'Requested Vault asset is unavailable.',
      });
      return;
    }

    streamProtectedVaultDownload(req, res, asset, {
      userId: verification.userId,
      clientIp: getClientIp(req),
      uaHash: verification.uaHash,
    });
  } catch (err: any) {
    console.error('[API Vault] GET /vault/download/:assetId error:', err);
    if (!res.headersSent) {
      res.status(500).json({ success: false, error: 'Unable to deliver protected Vault download.' });
    }
  }
});

// Explicit 404 responder for any direct probe of legacy/private archive paths
apiRouter.all('/vault/blocked-static', (_req: Request, res: Response): void => {
  applyHardenedVaultHeaders(res);
  res.status(404).json({
    success: false,
    code: 'NOT_FOUND',
    error: 'Protected Vault archives are not publicly accessible.',
  });
});

// ─── Pioneer Lounge Safe-Link Security Scanner (/api/scan-link) ───────────────
apiRouter.post('/scan-link', async (req: Request, res: Response): Promise<void> => {
  try {
    const rate = loungeWriteRateLimiter.check(`scan:${getClientIp(req)}`);
    if (!rate.allowed) {
      res.setHeader('Retry-After', String(rate.retryAfterSeconds));
      res.status(429).json({
        success: false,
        safe: false,
        code: 'RATE_LIMITED',
        error: 'Too many link scans in a short moment. Please retry shortly.',
      });
      return;
    }

    const singleUrl = typeof req.body?.url === 'string' ? req.body.url.trim() : '';
    const textBody = typeof req.body?.text === 'string' ? req.body.text : '';

    if (singleUrl) {
      const result = await scanLinkSafety(singleUrl);
      res.status(200).json({
        success: true,
        safe: result.safe,
        results: [result],
        verifiedLinks: result.safe
          ? [{ url: result.normalizedUrl, domain: result.domain, label: result.label, trusted: result.trusted }]
          : [],
        blockedReason: result.safe ? undefined : result.reason,
      });
      return;
    }

    const outcome = await scanMessageLinks(textBody);
    res.status(200).json({
      success: true,
      safe: outcome.safe,
      results: outcome.results,
      verifiedLinks: outcome.verifiedLinks,
      blockedReason: outcome.blockedReason,
    });
  } catch (err: any) {
    console.error('[API Lounge] POST /scan-link error:', err);
    res.status(500).json({
      success: false,
      safe: false,
      error: err?.message || 'Unable to scan link safety right now.',
    });
  }
});

// ─── Pioneer Members-Only Weekly #news Feed (/api/pioneer-news) ───────────────
apiRouter.get('/pioneer-news', async (req: Request, res: Response): Promise<void> => {
  try {
    const { verifiedSession, actor } = await resolveLoungeActorFromReq(req);
    const hasAccess = hasValidAdminKey(req) || (verifiedSession && isMemberActor(actor));
    if (!hasAccess) {
      res.status(403).json({
        success: false,
        code: 'MEMBERSHIP_REQUIRED',
        error: 'Pioneer Membership is required to access weekly #news workflow drops.',
        drops: [],
      });
      return;
    }
    res.status(200).json({
      success: true,
      drops: getPioneerNewsDrops(),
    });
  } catch (err: any) {
    console.error('[API Lounge] GET /pioneer-news error:', err);
    res.status(500).json({ success: false, error: err?.message || 'Unable to load #news drops.' });
  }
});

apiRouter.post('/pioneer-news', async (req: Request, res: Response): Promise<void> => {
  try {
    const { verifiedSession, actor } = await resolveLoungeActorFromReq(req);
    const isAdminWebhook = hasValidAdminKey(req);
    const isFounderSession = verifiedSession && isFounderActor(actor);

    if (!isAdminWebhook && !isFounderSession) {
      res.status(403).json({
        success: false,
        code: 'NEWS_POST_RESTRICTED',
        error: 'Only Odi Selis or authorized workflow schedules can publish to #news.',
      });
      return;
    }

    const result = await loungeWriteMutex.run('lounge:store', async () =>
      postPioneerNewsDrop({
        title: String(req.body?.title || ''),
        summary: String(req.body?.summary || req.body?.body || ''),
        highlights: Array.isArray(req.body?.highlights) ? req.body.highlights : undefined,
        categoryTag: typeof req.body?.categoryTag === 'string' ? req.body.categoryTag : undefined,
        relatedVaultFolder:
          typeof req.body?.relatedVaultFolder === 'string' ? req.body.relatedVaultFolder : undefined,
        authorName: typeof req.body?.authorName === 'string' ? req.body.authorName : undefined,
        isFounder: isFounderSession && !isAdminWebhook,
      })
    );

    res.status(result.success ? 200 : 400).json(result);
  } catch (err: any) {
    console.error('[API Lounge] POST /pioneer-news error:', err);
    res.status(500).json({ success: false, error: err?.message || 'Failed to publish #news drop.' });
  }
});

apiRouter.get('/lounge/state', async (req: Request, res: Response): Promise<void> => {
  try {
    const channel = String(req.query?.channel || '').trim();
    const rawViewerEmail = String(req.query?.viewerEmail || '').trim().toLowerCase();
    const rawViewerId = String(req.query?.viewerId || '').trim();
    const viewerKey = rawViewerEmail ? `email:${rawViewerEmail}` : rawViewerId;

    // Resolve whether the caller is an active Pioneer Member before exposing #news payloads
    const { verifiedSession, actor } = await resolveLoungeActorFromReq(req);
    const includeMemberNews = Boolean(
      hasValidAdminKey(req) ||
        (verifiedSession && isMemberActor(actor)) ||
        (rawViewerEmail && isMemberActor({ email: rawViewerEmail }))
    );

    const cacheKey = `lounge:state:${channel || 'all'}:${viewerKey || 'anon'}:${includeMemberNews ? 'member' : 'guest'}`;

    let cached = loungeReadCache.get(cacheKey) as { json: string; etag: string } | undefined;
    const cacheHit = cached !== undefined;

    if (!cacheHit) {
      cached = await loungeReadCoalescer.run(cacheKey, async () => {
        const state = getPioneerLoungeState({
          channel: channel || null,
          viewerId: viewerKey || null,
          includeMemberNews,
        });
        const json = JSON.stringify({ success: true, ...state });
        const etag = `W/"${crypto.createHash('sha1').update(json).digest('hex').slice(0, 16)}"`;
        const entry = { json, etag };
        loungeReadCache.set(cacheKey, entry, 4000);
        return entry;
      });
    }

    res.setHeader('Cache-Control', 'private, max-age=2, stale-while-revalidate=5');
    res.setHeader('ETag', cached!.etag);
    res.setHeader('X-Sillow-Cache', cacheHit ? 'HIT' : 'MISS');

    if (req.headers['if-none-match'] === cached!.etag) {
      res.status(304).end();
      return;
    }

    res.status(200).send(cached!.json);
  } catch (err: any) {
    console.error('[API Lounge] GET /lounge/state error:', err);
    res.status(500).json({ success: false, error: err?.message || 'Unable to load Pioneer Lounge.' });
  }
});

apiRouter.post('/lounge/chat', async (req: Request, res: Response): Promise<void> => {
  try {
    const rate = loungeWriteRateLimiter.check(`chat:${getClientIp(req)}`);
    if (!rate.allowed) {
      res.setHeader('Retry-After', String(rate.retryAfterSeconds));
      res.status(429).json({
        success: false,
        code: 'RATE_LIMITED',
        error: 'Easy there — take a quick breath before sending another message.',
        retryAfterSeconds: rate.retryAfterSeconds,
      });
      return;
    }

    const isAdminWebhook = hasValidAdminKey(req);
    const { authenticated, actor } = await resolveLoungeActorFromReq(req);
    if (!authenticated && !isAdminWebhook) {
      res.status(401).json({
        success: false,
        code: 'AUTH_REQUIRED',
        error: 'Sign in with your Pioneer Member account to join the live chat.',
      });
      return;
    }

    const channel = String(req.body?.channel || 'lounge').trim();
    const bodyText = sanitizeLoungeUserText(req.body?.body || req.body?.message || '');

    // Automatic server-side safe-link scan before storing any chat message
    const scanOutcome = await scanMessageLinks(bodyText);
    if (!scanOutcome.safe) {
      res.status(400).json({
        success: false,
        code: 'UNSAFE_LINK',
        error: scanOutcome.blockedReason || 'Link blocked by security scan. Please share a safe https:// link.',
      });
      return;
    }

    const result = await loungeWriteMutex.run('lounge:store', async () =>
      postLoungeChatMessage({
        channel,
        body: bodyText,
        actor,
        safeLinks: scanOutcome.verifiedLinks,
        authorizedAgent: isAdminWebhook,
      })
    );

    const status = result.success
      ? 200
      : result.code === 'MEMBERSHIP_REQUIRED' || result.code === 'NEWS_POST_RESTRICTED'
      ? 403
      : 400;
    res.status(status).json(result);
  } catch (err: any) {
    console.error('[API Lounge] POST /lounge/chat error:', err);
    res.status(500).json({ success: false, error: err?.message || 'Failed to send chat message.' });
  }
});

apiRouter.get('/lounge/uploads/:filename', (req: Request, res: Response): void => {
  try {
    const filename = String(req.params?.filename || '').trim();
    const file = readLoungeUploadedFile(filename);
    if (!file.found || !file.buffer || !file.mimeType) {
      res.status(404).json({ success: false, code: 'NOT_FOUND', error: 'Uploaded file not found.' });
      return;
    }

    res.setHeader('Content-Type', file.mimeType);
    res.setHeader('Content-Length', String(file.buffer.byteLength));
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
    res.setHeader('Cache-Control', 'public, max-age=86400, immutable');

    const wantsDownload = String(req.query?.download || '') === '1';
    if (wantsDownload) {
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    } else {
      res.setHeader('Content-Disposition', `inline; filename="${filename}"`);
    }

    res.status(200).send(file.buffer);
  } catch (err: any) {
    console.error('[API Lounge] GET /lounge/uploads/:filename error:', err);
    res.status(500).json({ success: false, error: err?.message || 'Failed to serve uploaded file.' });
  }
});

apiRouter.post('/lounge/showcase', async (req: Request, res: Response): Promise<void> => {
  try {
    const rate = loungeWriteRateLimiter.check(`showcase:${getClientIp(req)}`);
    if (!rate.allowed) {
      res.setHeader('Retry-After', String(rate.retryAfterSeconds));
      res.status(429).json({
        success: false,
        code: 'RATE_LIMITED',
        error: 'Too many submissions in a short moment. Please retry shortly.',
        retryAfterSeconds: rate.retryAfterSeconds,
      });
      return;
    }

    const { authenticated, actor } = await resolveLoungeActorFromReq(req);
    if (!authenticated) {
      res.status(401).json({
        success: false,
        code: 'AUTH_REQUIRED',
        error: 'Sign in with your account to share work or ask a production question.',
      });
      return;
    }

    // Link preview is fetched server-side (SSRF-guarded, cached) BEFORE taking the store lock
    const linkCheck = sanitizeOptionalHttpUrl(req.body?.mediaUrl || req.body?.url);
    const linkPreview = linkCheck.valid && linkCheck.url ? await fetchLinkPreview(linkCheck.url) : null;

    const sanitizedTitle = sanitizeLoungeUserText(req.body?.title);
    const sanitizedPitch = sanitizeLoungeUserText(req.body?.pitch || req.body?.description);
    const sanitizedQuestion = sanitizeLoungeUserText(req.body?.feedbackQuestion || req.body?.question);

    const result = await loungeWriteMutex.run('lounge:store', async () =>
      createLoungeShowcasePost({
        linkPreview,
        postType: req.body?.postType,
        title: sanitizedTitle,
        category: req.body?.category,
        mediaUrl: req.body?.mediaUrl || req.body?.url,
        attachment: req.body?.attachment || null,
        pitch: sanitizedPitch,
        feedbackQuestion: sanitizedQuestion,
        actor,
      })
    );

    res.status(result.success ? 200 : result.code === 'MEMBERSHIP_REQUIRED' ? 403 : 400).json(result);
  } catch (err: any) {
    console.error('[API Lounge] POST /lounge/showcase error:', err);
    res.status(500).json({ success: false, error: err?.message || 'Failed to publish showcase submission.' });
  }
});

apiRouter.post('/lounge/showcase/:id/reply', async (req: Request, res: Response): Promise<void> => {
  try {
    const rate = loungeWriteRateLimiter.check(`reply:${getClientIp(req)}`);
    if (!rate.allowed) {
      res.setHeader('Retry-After', String(rate.retryAfterSeconds));
      res.status(429).json({
        success: false,
        code: 'RATE_LIMITED',
        error: 'Too many replies in a short moment. Please retry shortly.',
        retryAfterSeconds: rate.retryAfterSeconds,
      });
      return;
    }

    const { authenticated, actor } = await resolveLoungeActorFromReq(req);
    if (!authenticated) {
      res.status(401).json({
        success: false,
        code: 'AUTH_REQUIRED',
        error: 'Sign in with your account to leave feedback.',
      });
      return;
    }

    const postId = String(req.params?.id || '').trim();
    const replyBody = sanitizeLoungeUserText(req.body?.body || req.body?.comment || '');

    const result = await loungeWriteMutex.run('lounge:store', async () =>
      addLoungeShowcaseReply({ postId, body: replyBody, actor })
    );

    res
      .status(
        result.success
          ? 200
          : result.code === 'MEMBERSHIP_REQUIRED'
          ? 403
          : result.code === 'NOT_FOUND'
          ? 404
          : 400
      )
      .json(result);
  } catch (err: any) {
    console.error('[API Lounge] POST /lounge/showcase/:id/reply error:', err);
    res.status(500).json({ success: false, error: err?.message || 'Failed to post feedback reply.' });
  }
});

apiRouter.post('/lounge/showcase/:id/like', async (req: Request, res: Response): Promise<void> => {
  try {
    const rate = loungeWriteRateLimiter.check(`like:${getClientIp(req)}`);
    if (!rate.allowed) {
      res.setHeader('Retry-After', String(rate.retryAfterSeconds));
      res.status(429).json({
        success: false,
        code: 'RATE_LIMITED',
        error: 'Too many likes in a short moment. Please retry shortly.',
        retryAfterSeconds: rate.retryAfterSeconds,
      });
      return;
    }

    const { authenticated, actor } = await resolveLoungeActorFromReq(req);
    if (!authenticated) {
      res.status(401).json({
        success: false,
        code: 'AUTH_REQUIRED',
        error: 'Sign in with your account to appreciate creations.',
      });
      return;
    }

    const postId = String(req.params?.id || '').trim();
    const result = await loungeWriteMutex.run('lounge:store', async () =>
      toggleLoungeShowcaseLike({ postId, actor })
    );

    res.status(result.success ? 200 : result.code === 'NOT_FOUND' ? 404 : 400).json(result);
  } catch (err: any) {
    console.error('[API Lounge] POST /lounge/showcase/:id/like error:', err);
    res.status(500).json({ success: false, error: err?.message || 'Failed to toggle appreciation.' });
  }
});

apiRouter.post('/lounge/admin/purge-test', async (req: Request, res: Response): Promise<void> => {
  try {
    const { verifiedSession, actor } = await resolveLoungeActorFromReq(req);
    const isFounderSession =
      verifiedSession &&
      Boolean(actor.email && (isFounderEmail(actor.email) || isOwnerAdminEmail(actor.email)));
    if (!hasValidAdminKey(req) && !isFounderSession) {
      res.status(403).json({
        success: false,
        code: 'UNAUTHORIZED',
        error: 'Founder session or admin key required.',
      });
      return;
    }

    const marker = String(req.body?.marker || '').trim();
    if (marker.length < 6) {
      res.status(400).json({
        success: false,
        code: 'INVALID_MARKER',
        error: 'Marker must be at least 6 characters.',
      });
      return;
    }

    const summary = await loungeWriteMutex.run('lounge:store', async () =>
      purgeLoungeTestDataByMarker(marker)
    );
    res.status(200).json({ success: true, marker, ...summary });
  } catch (err: any) {
    console.error('[API Lounge] POST /lounge/admin/purge-test error:', err);
    res.status(500).json({ success: false, error: err?.message || 'Failed to purge test entries.' });
  }
});

// ─── Mount router at both /api and / for Express & Vercel Serverless ──────────
apiApp.use('/api', apiRouter);
apiApp.use('/', apiRouter);

// ─── Global error handler (always JSON, clean status mapping under burst load) ─
apiApp.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
  console.error('[API] Unhandled error:', err?.message || err);
  if (res.headersSent) return;

  if (err instanceof QueueSaturatedError) {
    res.setHeader('Retry-After', String(err.retryAfterSeconds));
    res.status(503).json({
      success: false,
      code: err.code,
      error: err.message,
      retryAfterSeconds: err.retryAfterSeconds,
    });
    return;
  }

  if (err instanceof OperationTimeoutError) {
    res.status(504).json({
      success: false,
      code: err.code,
      error: err.message,
    });
    return;
  }

  if (err?.type === 'entity.too.large' || err?.status === 413) {
    res.status(413).json({
      success: false,
      code: 'PAYLOAD_TOO_LARGE',
      error: 'Request payload exceeds the maximum upload size limit (4 MB for direct files).',
    });
    return;
  }

  if (err?.type === 'entity.parse.failed' || (err instanceof SyntaxError && (err as any)?.status === 400)) {
    res.status(400).json({
      success: false,
      code: 'INVALID_JSON',
      error: 'Malformed JSON request body.',
    });
    return;
  }

  res.status(500).json({
    success: false,
    error: err?.message || 'Internal server error.',
  });
});
