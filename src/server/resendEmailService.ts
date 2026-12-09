/**
 * Resend Email Dispatch Service — Sillow Mill — Äkinoya
 * Handles:
 * 1. Immediate calm confirmation email when a user registers a world on /qr-synthesis-gate
 * 2. Idempotent Wallpaper Pack confirmation/download emails (02_Wallpaper_Packs)
 * 3. Post-generation "Your World is Ready" notification emails (01_Wereldregistraties)
 */

import { resendApiLimiter, fetchWithTimeoutAndRetry } from './resilience';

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
    const res = await resendApiLimiter.run(() =>
      fetchWithTimeoutAndRetry(
        'https://api.resend.com/emails',
        {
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
        },
        {
          timeoutMs: 7000,
          maxRetries: 2,
          baseDelayMs: 350,
          label: 'resend-email',
        }
      )
    );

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

/**
 * Shared High-End Sillow Mill / Äkinoya Editorial HTML Email Shell
 * Deep cosmic obsidian (#07090F) with refined gold/copper accents (#D4AF37 / #F5C451),
 * table-based layout and explicit bgcolors for crisp readability across Gmail dark & light modes.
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
  <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" bgcolor="#07090F" style="background-color:#07090F;width:100%;margin:0;padding:0;">
    <tr>
      <td align="center" style="padding:36px 16px 44px 16px;">
        <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="600" bgcolor="#0C101B" style="width:100%;max-width:600px;background-color:#0C101B;border-radius:18px;border:1px solid #2C2516;overflow:hidden;">
          <!-- Top Editorial Gold Accent Bar -->
          <tr>
            <td height="3" bgcolor="#D4AF37" style="height:3px;line-height:3px;font-size:0;background:linear-gradient(90deg,#0C101B 0%,#D4AF37 25%,#F5C451 50%,#D4AF37 75%,#0C101B 100%);">&nbsp;</td>
          </tr>

          <!-- SILLOW MILL Brand Header: [Logo] | [SILLOW MILL / ÄKINOYA UNIVERSE (untouched)] -->
          <tr>
            <td align="center" bgcolor="#0C101B" style="padding:32px 36px 24px 36px;border-bottom:1px solid #1E2436;background-color:#0C101B;">
              <table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center" style="margin:0 auto;border-collapse:collapse;">
                <tr>
                  <td valign="middle" bgcolor="#0C101B" style="padding:0 16px 0 0;background-color:#0C101B;line-height:0;font-size:0;">
                    <img src="https://www.sillowmill.com/Sillowmilllogo.png" alt="Sillow Mill" width="50" height="36" style="display:block;width:50px;height:36px;border:0;outline:none;text-decoration:none;background-color:#0C101B;" />
                  </td>
                  <td valign="middle" style="padding:0 16px 0 0;">
                    <div style="width:1px;height:36px;background-color:#3D3422;line-height:36px;font-size:0;">&nbsp;</div>
                  </td>
                  <td valign="middle" align="center">
                    <div style="font-size:20px;font-weight:800;letter-spacing:0.34em;text-transform:uppercase;color:#F8FAFC;line-height:1.2;margin:0 0 6px 0;">
                      SILLOW MILL
                    </div>
                    <div style="font-size:10px;font-weight:600;letter-spacing:0.28em;text-transform:uppercase;color:#D4AF37;line-height:1.4;margin:0;">
                      &Auml;KINOYA UNIVERSE
                    </div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Main Content -->
          <tr>
            <td bgcolor="#0C101B" style="padding:34px 36px 32px 36px;">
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
            <td bgcolor="#090C14" style="padding:22px 36px 26px 36px;border-top:1px solid #1B2132;">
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
            Your world will go live after <strong style="color:#FFFFFF;">January 9, 2027</strong>. You do not need to take any action &mdash; we will notify you automatically by email as soon as your 5 high-resolution 4K planetary visuals and cinematic <strong style="color:#FFFFFF;">9:16 drone film</strong> are ready in <strong style="color:#F5C451;">My Assets</strong>.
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

const STATIC_WEBSITE_FALLBACK_IMAGE_PATTERNS = [
  /sillowmill\.com\/(assets|images)\//i,
  /\/assets\/amlemi_renders\//i,
  /\/assets\/wallpapers\//i,
  /email_planet_bg\./i,
  /akinoya_hero_bg/i,
  /akinoya_exact_planet/i,
  /planet_akinoya_/i,
  /world_view_planet/i,
  /akinoya-wallpaper/i,
  /\/galaxy\.png/i,
  /bingaa_comic_cover/i,
];

/**
 * Validates that a `01_Main_Planet_View` URL is a real, user-specific generated render
 * (e.g. fal.ai / Higgsfield / Supabase Storage / CDN) and NOT empty or a static website fallback asset.
 */
export function validateGeneratedMainPlanetImageUrl(rawUrl?: string): {
  valid: boolean;
  url: string;
  reason?: string;
} {
  const url = String(rawUrl || '').trim();
  if (!url) {
    return {
      valid: false,
      url: '',
      reason: 'MISSING_MAIN_PLANET_VIEW_URL: Real generated 01_Main_Planet_View (Foto_URLs[0]) is required before sending a World Ready email.',
    };
  }
  if (!/^https?:\/\/[^\s]+$/i.test(url)) {
    return {
      valid: false,
      url,
      reason: 'INVALID_MAIN_PLANET_VIEW_URL: 01_Main_Planet_View must be a valid absolute http(s) URL.',
    };
  }
  if (STATIC_WEBSITE_FALLBACK_IMAGE_PATTERNS.some((rx) => rx.test(url))) {
    return {
      valid: false,
      url,
      reason:
        'STATIC_WEBSITE_FALLBACK_IMAGE_BLOCKED: Refusing to send a static website asset as a user-generated 01_Main_Planet_View in production.',
    };
  }
  return { valid: true, url };
}

/**
 * 3. Post-Creation "Your World Has Come to Life" Notification Email (`sendWorldReadyEmail`)
 * Sent automatically (idempotently, only if Notificatie_Mail is not already "JA...")
 * from auth@sillowmill.com once a planet's real generated 01_Main_Planet_View + assets are ready.
 *
 * PRODUCTION GUARDRAIL: Unless `allowTestFallback === true` (ONLY used by `/api/admin/send-test-email`),
 * sending is strictly BLOCKED if `heroImageUrl` is missing or points to a static website fallback image.
 */
export async function sendWorldReadyEmail(params: {
  email: string;
  authorName?: string;
  planetName: string;
  biome?: string;
  heroImageUrl?: string;
  videoUrl?: string;
  allowTestFallback?: boolean;
}): Promise<EmailDispatchResult> {
  const timestamp = formatStatusTimestamp();
  const from = getResendFromAddress();
  const isTestPreview = params.allowTestFallback === true;

  if (!isTestPreview) {
    const imgCheck = validateGeneratedMainPlanetImageUrl(params.heroImageUrl);
    if (!imgCheck.valid) {
      return {
        sent: false,
        timestamp,
        from,
        statusLabel: 'Geblokkeerd: Geen gegenereerde 01_Main_Planet_View URL',
        error: imgCheck.reason,
      };
    }
  }

  const name = escapeHtml(params.authorName || String(params.email || '').split('@')[0] || 'Explorer');
  const planet = escapeHtml(params.planetName || 'Your Äkinoya World');
  const biome = escapeHtml(params.biome || '');
  const vaultUrl = 'https://www.sillowmill.com/#assets';
  const safeHeroUrl = params.heroImageUrl ? escapeHtml(String(params.heroImageUrl).trim()) : '';

  const previewCardHtml = safeHeroUrl
    ? `
    <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" bgcolor="#111726" style="width:100%;background-color:#111726;border:1px solid #3A301B;border-radius:14px;overflow:hidden;margin:0 0 26px 0;">
      <tr>
        <td style="padding:0;line-height:0;font-size:0;">
          <a href="${vaultUrl}" target="_blank" style="text-decoration:none;display:block;">
            <img src="${safeHeroUrl}" alt="${planet} — Main Planet View" width="528" style="width:100%;max-width:528px;height:auto;display:block;border:0;" />
          </a>
        </td>
      </tr>
      <tr>
        <td bgcolor="#111726" style="padding:12px 18px;border-top:1px solid #242119;">
          <span style="font-size:10px;font-weight:700;letter-spacing:0.2em;text-transform:uppercase;color:#D4AF37;">
            01 · MAIN PLANET VIEW &mdash; ${planet}
          </span>
        </td>
      </tr>
    </table>`
    : '';

  const bodyHtml = `
    <p style="margin:0 0 22px 0;font-size:15px;line-height:1.75;color:#CBD5E1;">
      Hey <strong style="color:#FFFFFF;">${name}</strong>,<br/>
      The wait is over &mdash; your world <strong style="color:#F5C451;">${planet}</strong>${biome ? ` <span style="color:#94A3B8;">(${biome})</span>` : ''} has now fully come to life inside the &Auml;kinoya Universe.
    </p>

    ${previewCardHtml}

    <!-- Unlocked Assets Summary -->
    <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" bgcolor="#111726" style="width:100%;background-color:#111726;border:1px solid #2A2418;border-radius:14px;margin:0 0 28px 0;">
      <tr>
        <td style="padding:18px 22px;">
          <div style="font-size:10px;font-weight:700;letter-spacing:0.2em;text-transform:uppercase;color:#D4AF37;margin:0 0 10px 0;">
            NOW UNLOCKED IN MY ASSETS
          </div>
          <p style="margin:0;font-size:13.5px;line-height:1.75;color:#CBD5E1;">
            &bull;&nbsp; <strong style="color:#FFFFFF;">5 Cohesive 4K Planetary Renders</strong> (Main View, Elemental Core, Atmosphere, Sanctuary &amp; Lore Monument)<br/>
            &bull;&nbsp; <strong style="color:#FFFFFF;">9:16 Cinematic Drone Flight Film</strong><br/>
            &bull;&nbsp; <strong style="color:#FFFFFF;">Official 9:16 Story Verification Badge</strong> ready to save &amp; share
          </p>
        </td>
      </tr>
    </table>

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
    preheader: `${params.planetName} has come to life — open your 4K planetary renders and 9:16 drone film in My Assets.`,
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
