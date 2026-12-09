/**
 * Resend Email Dispatch Service — Sillow Mill — Äkinoya
 * Handles:
 * 1. Immediate calm confirmation email when a user registers a world on /qr-synthesis-gate
 * 2. Idempotent Wallpaper Pack confirmation/download emails (02_Wallpaper_Packs)
 * 3. Post-generation "Your World is Ready" notification emails (01_Wereldregistraties)
 */

function escapeHtml(input: string): string {
  return String(input || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatStatusTimestamp(d = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`;
}

/**
 * Cleanly extracts and sanitizes RESEND_API_KEY from environment variables.
 * Strips surrounding quotes, accidental "Bearer " prefix, and trailing whitespace/newlines
 * that commonly cause HTTP 401 ("API key is invalid") on serverless deployments.
 */
export function getCleanResendApiKey(): string {
  const raw = String(process.env.RESEND_API_KEY || '');
  return raw
    .replace(/^[\s"'`]+|[\s"'`]+$/g, '')
    .replace(/^Bearer\s+/i, '')
    .replace(/[\r\n\t]+/g, '')
    .trim();
}

/**
 * Cleanly extracts and sanitizes the Resend From address.
 */
export function getResendFromAddress(): string {
  const raw = String(
    process.env.RESEND_FROM_EMAIL ||
      process.env.AUTH_FROM_EMAIL ||
      'Sillow Mill <auth@sillowmill.com>'
  );
  const cleaned = raw
    .replace(/^[\s"'`]+|[\s"'`]+$/g, '')
    .replace(/[\r\n\t]+/g, '')
    .trim();
  return cleaned || 'Sillow Mill <auth@sillowmill.com>';
}

export interface EmailDispatchResult {
  sent: boolean;
  id?: string;
  timestamp: string;
  statusLabel: string;
  from?: string;
  error?: string;
  httpStatus?: number;
}

async function dispatchViaResendApi(payload: {
  to: string;
  subject: string;
  html: string;
  replyTo?: string;
}): Promise<EmailDispatchResult> {
  const timestamp = formatStatusTimestamp();
  const apiKey = getCleanResendApiKey();
  const from = getResendFromAddress();
  const recipient = String(payload.to || '').trim().toLowerCase();

  if (!recipient || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(recipient)) {
    return {
      sent: false,
      timestamp,
      from,
      statusLabel: 'Fout: Ongeldig e-mailadres',
      error: 'INVALID_EMAIL',
    };
  }

  if (!apiKey || apiKey === '[SENSITIVE]') {
    return {
      sent: false,
      timestamp,
      from,
      statusLabel: 'Fout: RESEND_API_KEY niet geconfigureerd',
      error: 'RESEND_API_KEY_MISSING',
    };
  }

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from,
        to: [recipient],
        ...(payload.replyTo ? { reply_to: payload.replyTo } : {}),
        subject: payload.subject,
        html: payload.html,
      }),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      return {
        sent: false,
        timestamp,
        from,
        httpStatus: res.status,
        statusLabel: `Fout (HTTP ${res.status})`,
        error: errText || `HTTP ${res.status}`,
      };
    }

    const data: any = await res.json().catch(() => ({}));
    return {
      sent: true,
      id: data?.id || undefined,
      timestamp,
      from,
      httpStatus: res.status,
      statusLabel: `Verzonden (${timestamp})`,
    };
  } catch (err: any) {
    return {
      sent: false,
      timestamp,
      from,
      statusLabel: `Fout (${err?.message || 'Network error'})`,
      error: err?.message || 'Network error',
    };
  }
}

const EMAIL_PLANET_BG_URL = 'https://www.sillowmill.com/images/email_planet_bg.jpg';
const EMAIL_DEFAULT_CARD_PREVIEW_URL = 'https://www.sillowmill.com/assets/wallpapers/akinoya-wallpaper-iphone.jpg';

/**
 * Shared High-End Sillow Mill / Äkinoya Editorial HTML Email Shell
 * Uses the homepage planet horizon backdrop (https://www.sillowmill.com/images/email_planet_bg.jpg)
 * with a deep cosmic dark overlay (#07090F), refined gold/copper accents (#D4AF37 / #F5C451),
 * and solid #07090F fallback bgcolor for email clients that block background images.
 */
function renderSillowMillEmailShell(opts: {
  preheader: string;
  eyebrow: string;
  title: string;
  bodyHtml: string;
  footerMetaHtml: string;
}): string {
  const preheader = escapeHtml(opts.preheader);
  const eyebrow = escapeHtml(opts.eyebrow);
  const title = opts.title; // caller escapes interpolated values

  return `<!DOCTYPE html>
<html lang="en" xmlns="http://www.w3.org/1999/xhtml">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1.0" />
  <meta name="color-scheme" content="dark" />
  <meta name="supported-color-schemes" content="dark" />
  <title>Sillow Mill — Äkinoya</title>
</head>
<body style="margin:0;padding:0;background-color:#07090F;color:#F8FAFC;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;-webkit-font-smoothing:antialiased;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all;font-size:1px;line-height:1px;color:#07090F;">
    ${preheader}&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;
  </div>
  <!-- Outer Cosmic Planet Backdrop Wrapper (solid #07090F fallback when images are blocked) -->
  <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" bgcolor="#07090F" background="${EMAIL_PLANET_BG_URL}" style="background-color:#07090F;background-image:linear-gradient(180deg,rgba(7,9,15,0.62) 0%,rgba(7,9,15,0.88) 42%,#07090F 100%),url('${EMAIL_PLANET_BG_URL}');background-position:center top;background-repeat:no-repeat;background-size:cover;width:100%;margin:0;padding:0;">
    <tr>
      <td align="center" style="padding:40px 16px 48px 16px;background-color:rgba(7,9,15,0.45);">
        <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="600" bgcolor="#0B0F1A" style="width:100%;max-width:600px;background-color:#0B0F1A;border-radius:18px;border:1px solid #332A18;overflow:hidden;box-shadow:0 24px 64px rgba(0,0,0,0.65);">
          <!-- Top Editorial Gold Accent Bar -->
          <tr>
            <td height="3" bgcolor="#D4AF37" style="height:3px;line-height:3px;font-size:0;background:linear-gradient(90deg,#0B0F1A 0%,#D4AF37 25%,#F5C451 50%,#D4AF37 75%,#0B0F1A 100%);">&nbsp;</td>
          </tr>

          <!-- SILLOW MILL Brand Header over subtle Planetary Horizon Backdrop -->
          <tr>
            <td align="center" bgcolor="#0B0F1A" background="${EMAIL_PLANET_BG_URL}" style="padding:36px 36px 28px 36px;border-bottom:1px solid #242119;background-color:#0B0F1A;background-image:linear-gradient(180deg,rgba(7,9,15,0.48) 0%,rgba(11,15,26,0.92) 100%),url('${EMAIL_PLANET_BG_URL}');background-position:center center;background-repeat:no-repeat;background-size:cover;">
              <div style="font-size:21px;font-weight:800;letter-spacing:0.36em;text-transform:uppercase;color:#FFFFFF;line-height:1.2;margin:0 0 7px 0;text-shadow:0 2px 12px rgba(0,0,0,0.75);">
                SILLOW MILL
              </div>
              <div style="font-size:10px;font-weight:700;letter-spacing:0.3em;text-transform:uppercase;color:#F5C451;line-height:1.4;margin:0;text-shadow:0 1px 8px rgba(0,0,0,0.85);">
                &Auml;KINOYA UNIVERSE
              </div>
            </td>
          </tr>

          <!-- Main Content -->
          <tr>
            <td bgcolor="#0B0F1A" style="padding:34px 36px 32px 36px;">
              <div style="font-size:10.5px;font-weight:700;letter-spacing:0.22em;text-transform:uppercase;color:#F5C451;margin:0 0 12px 0;">
                ${eyebrow}
              </div>
              <h1 style="margin:0 0 20px 0;font-size:27px;line-height:1.25;font-weight:700;letter-spacing:-0.01em;color:#FFFFFF;">
                ${title}
              </h1>
              ${opts.bodyHtml}
            </td>
          </tr>

          <!-- Editorial Footer -->
          <tr>
            <td bgcolor="#080B13" style="padding:22px 36px 26px 36px;border-top:1px solid #1B2132;">
              <p style="margin:0;font-size:11.5px;line-height:1.65;color:#7C8AA5;">
                ${opts.footerMetaHtml}
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

/**
 * 1. Immediate High-End Confirmation Email on World Registration (/qr-synthesis-gate)
 * Confirms the chosen Planet Name, Primary Planetary Biome (incl. emoji or ✨ Choose Your Own),
 * permanent account Vault binding, post-January 9, 2027 release, and automatic email notification.
 */
export async function sendWorldRegistrationConfirmationEmail(params: {
  email: string;
  authorName?: string;
  planetName: string;
  biome?: string;
  registrationId?: string;
}): Promise<EmailDispatchResult> {
  const name = escapeHtml(params.authorName || String(params.email || '').split('@')[0] || 'Architect');
  const planet = escapeHtml(params.planetName || 'Your Äkinoya World');
  const biome = escapeHtml(params.biome || '🍄 Bioluminescent Crystal Forest');
  const ref = params.registrationId ? escapeHtml(params.registrationId) : '';
  const vaultUrl = 'https://www.sillowmill.com/#assets';

  const bodyHtml = `
    <p style="margin:0 0 24px 0;font-size:15px;line-height:1.75;color:#CBD5E1;">
      Hi <strong style="color:#FFFFFF;">${name}</strong>,<br/>
      Your world <strong style="color:#F5C451;">${planet}</strong> has been synthesized and permanently bound to your Sillow Mill account. Everything you created with Mill is safely archived inside your personal Vault.
    </p>

    <!-- Registered World Specification Card -->
    <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" bgcolor="#111726" style="width:100%;background-color:#111726;border:1px solid #2A2418;border-radius:14px;margin:0 0 24px 0;">
      <tr>
        <td style="padding:20px 22px;">
          <div style="font-size:10px;font-weight:700;letter-spacing:0.2em;text-transform:uppercase;color:#D4AF37;margin:0 0 14px 0;">
            REGISTERED WORLD ARCHIVE
          </div>
          <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="width:100%;border-collapse:collapse;font-size:13.5px;">
            <tr>
              <td style="padding:8px 0;color:#94A3B8;width:165px;border-bottom:1px solid #1E2538;">Planet Name</td>
              <td style="padding:8px 0;color:#FFFFFF;font-weight:700;border-bottom:1px solid #1E2538;">${planet}</td>
            </tr>
            <tr>
              <td style="padding:8px 0;color:#94A3B8;border-bottom:1px solid #1E2538;">Primary Biome</td>
              <td style="padding:8px 0;color:#F5C451;font-weight:600;border-bottom:1px solid #1E2538;">${biome}</td>
            </tr>
            <tr>
              <td style="padding:8px 0;color:#94A3B8;border-bottom:1px solid #1E2538;">Vault Status</td>
              <td style="padding:8px 0;color:#E2E8F0;font-weight:600;border-bottom:1px solid #1E2538;">Pending Creation &mdash; Post-Jan 9 Release</td>
            </tr>
            <tr>
              <td style="padding:8px 0;color:#94A3B8;">Official Release</td>
              <td style="padding:8px 0;color:#D4AF37;font-weight:600;">After January 9, 2027</td>
            </tr>
          </table>
        </td>
      </tr>
    </table>

    <!-- Release & Notification Box -->
    <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" bgcolor="#0E1320" style="width:100%;background-color:#0E1320;border-left:3px solid #D4AF37;border-radius:0 10px 10px 0;margin:0 0 28px 0;">
      <tr>
        <td style="padding:16px 20px;">
          <div style="font-size:12px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#F5C451;margin:0 0 6px 0;">
            What Happens Next
          </div>
          <p style="margin:0;font-size:14px;line-height:1.7;color:#CBD5E1;">
            Your world will go live after <strong style="color:#FFFFFF;">January 9, 2027</strong>. You do not need to take any action &mdash; we will notify you automatically by email as soon as your 5 high-resolution 4K planetary visuals and cinematic <strong style="color:#FFFFFF;">16:9 drone film</strong> are ready in <strong style="color:#F5C451;">My Assets</strong>.
          </p>
        </td>
      </tr>
    </table>

    <!-- Gold Editorial CTA -->
    <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:0;">
      <tr>
        <td align="center" bgcolor="#D4AF37" style="border-radius:10px;background:linear-gradient(135deg,#F5C451 0%,#D4AF37 100%);">
          <a href="${vaultUrl}" target="_blank" style="display:inline-block;padding:14px 28px;font-size:12.5px;font-weight:800;letter-spacing:0.12em;text-transform:uppercase;color:#07090F;text-decoration:none;border-radius:10px;">
            Open My World &amp; Vault &rarr;
          </a>
        </td>
      </tr>
    </table>
  `;

  const footerMetaHtml = `
    Sillow Mill &mdash; &Auml;kinoya Universe${ref ? ` &middot; Registration ID: <span style="color:#CBD5E1;">${ref}</span>` : ''}<br/>
    Vault link: <a href="${vaultUrl}" style="color:#D4AF37;text-decoration:none;">www.sillowmill.com/#assets</a> &middot; Questions? Reply to <a href="mailto:odi@sillowmill.com" style="color:#D4AF37;text-decoration:none;">odi@sillowmill.com</a>
  `;

  const html = renderSillowMillEmailShell({
    preheader: `${params.planetName} is bound to your Sillow Mill Vault. We will email you after January 9, 2027 as soon as it is ready.`,
    eyebrow: 'VAULT CONFIRMATION · ACCOUNT BOUND',
    title: `${planet} Is Safely Stored in Your Vault`,
    bodyHtml,
    footerMetaHtml,
  });

  return dispatchViaResendApi({
    to: params.email,
    subject: `${params.planetName} Is Stored in Your Sillow Mill Vault`,
    html,
    replyTo: 'odi@sillowmill.com',
  });
}

/**
 * 2. Idempotent Official Sillow Mill Wallpaper Pack Confirmation & Download Email
 */
export async function sendWallpaperPackEmail(params: {
  email: string;
  customerName?: string;
  packName?: string;
  downloadUrl?: string;
  requestId?: string;
}): Promise<EmailDispatchResult> {
  const name = escapeHtml(params.customerName || String(params.email || '').split('@')[0]);
  const packName = escapeHtml(
    params.packName || 'Äkinoya Official Wallpaper Pack (Mobile, Tablet & Desktop)'
  );
  const vaultUrl = escapeHtml(
    params.downloadUrl || process.env.WALLPAPER_PACK_DOWNLOAD_URL || 'https://www.sillowmill.com/#assets'
  );
  const ref = params.requestId ? escapeHtml(params.requestId) : '';

  const html = `
    <div style="background-color:#050812;color:#f1f5f9;padding:32px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;border-radius:16px;border:1px solid rgba(56,189,248,0.28);max-width:620px;margin:0 auto;">
      <div style="font-size:11px;letter-spacing:0.16em;text-transform:uppercase;color:#38bdf8;font-weight:700;margin-bottom:8px;">
        SILLOW MILL · ÄKINOYA ARCHIVE
      </div>
      <h1 style="margin:0 0 14px 0;font-size:24px;line-height:1.25;color:#ffffff;">
        Your Äkinoya Wallpaper Pack Is Registered
      </h1>
      <p style="margin:0 0 18px 0;font-size:14px;line-height:1.65;color:#cbd5e1;">
        Hi <strong style="color:#ffffff;">${name}</strong>,<br/>
        Thank you for claiming the <strong style="color:#38bdf8;">${packName}</strong>. Your access is confirmed and permanently linked to your email address.
      </p>

      <div style="background-color:#0a1224;border:1px solid rgba(255,255,255,0.12);border-radius:12px;padding:18px;margin-bottom:20px;">
        <div style="font-size:11px;letter-spacing:0.12em;text-transform:uppercase;color:#fcd34d;font-weight:700;margin-bottom:10px;">
          Included Formats &amp; High-Resolution Exports
        </div>
        <ul style="margin:0;padding-left:18px;font-size:13px;line-height:1.75;color:#e2e8f0;">
          <li><strong>Mobile (Portrait 4K):</strong> 1290 × 2796 px (Retina PNG / JPG)</li>
          <li><strong>Tablet (Landscape HD):</strong> 2048 × 1536 px (Retina PNG / JPG)</li>
          <li><strong>Desktop (Ultra HD 4K):</strong> 3840 × 2160 px (16:9 Master PNG / JPG)</li>
        </ul>
      </div>

      <div style="background-color:#07131e;border:1px solid rgba(56,189,248,0.3);border-radius:12px;padding:16px;margin-bottom:22px;">
        <div style="font-size:12px;font-weight:700;color:#7dd3fc;margin-bottom:6px;">
          How to Access Your Downloads
        </div>
        <p style="margin:0 0 14px 0;font-size:13px;line-height:1.6;color:#cbd5e1;">
          Open your Sillow Mill Asset Vault below to view and download all available high-resolution packs. Whenever Odi releases new Äkinoya visual drops, your Vault updates automatically and you receive priority access first.
        </p>
        <a href="${vaultUrl}" style="display:inline-block;padding:12px 22px;background:linear-gradient(90deg,#22d3ee,#38bdf8);color:#04070f;font-weight:800;font-size:13px;text-decoration:none;border-radius:10px;letter-spacing:0.04em;text-transform:uppercase;">
          Open My Assets &amp; Downloads →
        </a>
      </div>

      <p style="margin:0;font-size:11px;color:#64748b;line-height:1.5;">
        Sillow Mill — Äkinoya Universe${ref ? ` · Ref: ${ref}` : ''}<br/>
        Need help? Reply to <a href="mailto:odi@sillowmill.com" style="color:#38bdf8;text-decoration:none;">odi@sillowmill.com</a>.
      </p>
    </div>
  `;

  return dispatchViaResendApi({
    to: params.email,
    subject: 'Your Äkinoya Wallpaper Pack — Formats, Resolutions & Vault Access',
    html,
    replyTo: 'odi@sillowmill.com',
  });
}

/**
 * 3. Post-Creation "Your World Has Come to Life" Notification Email (`sendWorldReadyEmail`)
 * Sent automatically (idempotently, only if Notificatie_Mail is not already "JA...")
 * from auth@sillowmill.com once a planet's 5 visuals + 16:9 drone video are ready in My Assets.
 * Features visual world preview + two compact teaser cards (16:9 Planetary Drone Trailer &
 * 9:16 Assets / Cards) with zero heavy <video> tags.
 */
export async function sendWorldReadyEmail(params: {
  email: string;
  authorName?: string;
  planetName: string;
  biome?: string;
  heroImageUrl?: string;
  cardPreviewUrl?: string;
  videoUrl?: string;
}): Promise<EmailDispatchResult> {
  const name = escapeHtml(params.authorName || String(params.email || '').split('@')[0] || 'Explorer');
  const planet = escapeHtml(params.planetName || 'Your Äkinoya World');
  const biome = escapeHtml(params.biome || '');
  const vaultUrl = 'https://www.sillowmill.com/#assets';
  const safeHeroUrl = params.heroImageUrl ? escapeHtml(String(params.heroImageUrl).trim()) : '';
  const trailerThumbUrl = safeHeroUrl || EMAIL_PLANET_BG_URL;
  const cardThumbUrl = escapeHtml(
    String(params.cardPreviewUrl || '').trim() || EMAIL_DEFAULT_CARD_PREVIEW_URL
  );

  const previewCardHtml = safeHeroUrl
    ? `
    <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" bgcolor="#101524" style="width:100%;background-color:#101524;border:1px solid #3A301B;border-radius:14px;overflow:hidden;margin:0 0 22px 0;">
      <tr>
        <td style="padding:0;line-height:0;font-size:0;">
          <a href="${vaultUrl}" target="_blank" style="text-decoration:none;display:block;">
            <img src="${safeHeroUrl}" alt="${planet} — Main Planet View" width="528" style="width:100%;max-width:528px;height:auto;display:block;border:0;" />
          </a>
        </td>
      </tr>
      <tr>
        <td bgcolor="#101524" style="padding:11px 18px;border-top:1px solid #262016;">
          <span style="font-size:10px;font-weight:700;letter-spacing:0.2em;text-transform:uppercase;color:#F5C451;">
            WORLD PREVIEW &mdash; ${planet}
          </span>
        </td>
      </tr>
    </table>`
    : '';

  const twoUpPreviewCardsHtml = `
    <div style="font-size:10px;font-weight:700;letter-spacing:0.22em;text-transform:uppercase;color:#D4AF37;margin:0 0 12px 0;">
      READY INSIDE YOUR VAULT
    </div>
    <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="width:100%;border-collapse:collapse;margin:0 0 26px 0;">
      <tr>
        <!-- Card 1: 16:9 Planetary Drone Trailer -->
        <td width="48%" valign="top" bgcolor="#111726" style="width:48%;background-color:#111726;border:1px solid #2E2617;border-radius:12px;overflow:hidden;">
          <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="width:100%;border-collapse:collapse;">
            <tr>
              <td bgcolor="#07090F" style="padding:0;line-height:0;font-size:0;">
                <a href="${vaultUrl}" target="_blank" style="text-decoration:none;display:block;">
                  <img src="${trailerThumbUrl}" alt="16:9 Planetary Drone Trailer Preview" width="252" height="118" style="width:100%;height:118px;object-fit:cover;display:block;border:0;" />
                </a>
              </td>
            </tr>
            <tr>
              <td style="padding:14px 15px 16px 15px;">
                <div style="font-size:9.5px;font-weight:700;letter-spacing:0.18em;text-transform:uppercase;color:#F5C451;margin:0 0 6px 0;">
                  &#9654;&nbsp; 16:9 · 1080P FILM
                </div>
                <div style="font-size:14px;font-weight:700;color:#FFFFFF;line-height:1.3;margin:0 0 6px 0;">
                  16:9 Planetary Drone Trailer
                </div>
                <p style="margin:0 0 10px 0;font-size:12px;line-height:1.55;color:#94A3B8;">
                  Orbital descent &amp; seamless cinematic flight across ${planet}.
                </p>
                <a href="${vaultUrl}" target="_blank" style="font-size:11px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#D4AF37;text-decoration:none;">
                  Watch Trailer &rarr;
                </a>
              </td>
            </tr>
          </table>
        </td>

        <!-- Gutter -->
        <td width="4%" style="width:4%;font-size:0;line-height:0;">&nbsp;</td>

        <!-- Card 2: 9:16 Assets & Cards -->
        <td width="48%" valign="top" bgcolor="#111726" style="width:48%;background-color:#111726;border:1px solid #2E2617;border-radius:12px;overflow:hidden;">
          <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="width:100%;border-collapse:collapse;">
            <tr>
              <td bgcolor="#07090F" style="padding:0;line-height:0;font-size:0;">
                <a href="${vaultUrl}" target="_blank" style="text-decoration:none;display:block;">
                  <img src="${cardThumbUrl}" alt="9:16 Assets and Story Verification Cards Preview" width="252" height="118" style="width:100%;height:118px;object-fit:cover;display:block;border:0;" />
                </a>
              </td>
            </tr>
            <tr>
              <td style="padding:14px 15px 16px 15px;">
                <div style="font-size:9.5px;font-weight:700;letter-spacing:0.18em;text-transform:uppercase;color:#F5C451;margin:0 0 6px 0;">
                  &#10022;&nbsp; 9:16 · 4K VAULT
                </div>
                <div style="font-size:14px;font-weight:700;color:#FFFFFF;line-height:1.3;margin:0 0 6px 0;">
                  9:16 Assets &amp; Cards
                </div>
                <p style="margin:0 0 10px 0;font-size:12px;line-height:1.55;color:#94A3B8;">
                  Story Verification Card &amp; 5 high-resolution 4K planet renders.
                </p>
                <a href="${vaultUrl}" target="_blank" style="font-size:11px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#D4AF37;text-decoration:none;">
                  Open Cards &rarr;
                </a>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  `;

  const bodyHtml = `
    <p style="margin:0 0 22px 0;font-size:15px;line-height:1.75;color:#CBD5E1;">
      Hey <strong style="color:#FFFFFF;">${name}</strong>,<br/>
      The wait is over &mdash; your world <strong style="color:#F5C451;">${planet}</strong>${biome ? ` <span style="color:#94A3B8;">(${biome})</span>` : ''} has now fully come to life inside the &Auml;kinoya Universe. Here is a first glimpse of what is unlocked and waiting for you in <strong style="color:#FFFFFF;">My Assets</strong>.
    </p>

    ${previewCardHtml}

    ${twoUpPreviewCardsHtml}

    <!-- Gold Editorial CTA -->
    <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:0;">
      <tr>
        <td align="center" bgcolor="#D4AF37" style="border-radius:10px;background:linear-gradient(135deg,#F5C451 0%,#D4AF37 100%);">
          <a href="${vaultUrl}" target="_blank" style="display:inline-block;padding:15px 30px;font-size:12.5px;font-weight:800;letter-spacing:0.12em;text-transform:uppercase;color:#07090F;text-decoration:none;border-radius:10px;">
            Open Your World in My Assets &rarr;
          </a>
        </td>
      </tr>
    </table>
  `;

  const footerMetaHtml = `
    Direct Vault access: <a href="${vaultUrl}" style="color:#D4AF37;text-decoration:none;">https://www.sillowmill.com/#assets</a><br/>
    Sillow Mill &mdash; &Auml;kinoya Universe &middot; Questions? Reply to <a href="mailto:odi@sillowmill.com" style="color:#D4AF37;text-decoration:none;">odi@sillowmill.com</a>
  `;

  const html = renderSillowMillEmailShell({
    preheader: `${params.planetName} has come to life — your 16:9 Planetary Drone Trailer and 9:16 Assets & Cards are ready in My Assets.`,
    eyebrow: 'WORLD TRANSMISSION · LIVE IN MY ASSETS',
    title: `Hey ${name}, ${planet} Has Come to Life`,
    bodyHtml,
    footerMetaHtml,
  });

  return dispatchViaResendApi({
    to: params.email,
    subject: `Hey ${params.authorName || 'Explorer'}, your world "${params.planetName}" is ready!`,
    html,
    replyTo: 'odi@sillowmill.com',
  });
}

export const sendWorldReadyNotificationEmail = sendWorldReadyEmail;
