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

/**
 * 1. Immediate Calm Confirmation Email on World Registration (/qr-synthesis-gate)
 * Confirms the chosen Planet Name, Primary Planetary Biome (incl. emoji or ✨ Choose Your Own),
 * Vault storage, and post-January 9, 2027 email notification for visuals + 16:9 drone film.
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

  const html = `
    <div style="background-color:#050812;color:#f1f5f9;padding:34px 30px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;border-radius:16px;border:1px solid rgba(56,189,248,0.28);max-width:620px;margin:0 auto;">
      <div style="font-size:11px;letter-spacing:0.16em;text-transform:uppercase;color:#38bdf8;font-weight:700;margin-bottom:10px;">
        SILLOW MILL · ÄKINOYA VAULT CONFIRMATION
      </div>
      <h1 style="margin:0 0 14px 0;font-size:24px;line-height:1.25;color:#ffffff;">
        ${planet} Is Safely Stored in Your Vault
      </h1>
      <p style="margin:0 0 20px 0;font-size:14px;line-height:1.7;color:#cbd5e1;">
        Hi <strong style="color:#ffffff;">${name}</strong>,<br/>
        Thank you for shaping your world with Mill. Your planetary dossier has been permanently bound to your Sillow Mill account.
      </p>

      <div style="background-color:#0a1224;border:1px solid rgba(255,255,255,0.12);border-radius:12px;padding:18px;margin-bottom:20px;">
        <div style="font-size:11px;letter-spacing:0.12em;text-transform:uppercase;color:#fcd34d;font-weight:700;margin-bottom:10px;">
          Registered World Specs
        </div>
        <table style="width:100%;border-collapse:collapse;font-size:13.5px;">
          <tr>
            <td style="padding:6px 0;color:#94a3b8;width:170px;">Planet Name</td>
            <td style="padding:6px 0;color:#ffffff;font-weight:700;">${planet}</td>
          </tr>
          <tr>
            <td style="padding:6px 0;color:#94a3b8;">Primary Planetary Biome</td>
            <td style="padding:6px 0;color:#38bdf8;font-weight:600;">${biome}</td>
          </tr>
          <tr>
            <td style="padding:6px 0;color:#94a3b8;">Vault Status</td>
            <td style="padding:6px 0;color:#34d399;font-weight:600;">Pending Generation — Post-Jan 9 Release</td>
          </tr>
        </table>
      </div>

      <div style="background-color:#07131e;border:1px solid rgba(56,189,248,0.28);border-radius:12px;padding:18px;margin-bottom:22px;">
        <div style="font-size:12px;font-weight:700;color:#7dd3fc;margin-bottom:6px;">
          What Happens Next
        </div>
        <p style="margin:0 0 14px 0;font-size:13.5px;line-height:1.65;color:#cbd5e1;">
          Your world is safely stored in your Vault. After the official release on <strong style="color:#fcd34d;">January 9, 2027</strong>, we will synthesize your 5 cohesive 4K planetary visuals and your cinematic <strong style="color:#ffffff;">16:9 FPV drone video</strong>, and notify you immediately by email as soon as everything is ready inside <strong>My Assets</strong>.
        </p>
        <a href="${vaultUrl}" style="display:inline-block;padding:12px 22px;background:linear-gradient(90deg,#22d3ee,#38bdf8);color:#04070f;font-weight:800;font-size:12.5px;text-decoration:none;border-radius:10px;letter-spacing:0.05em;text-transform:uppercase;">
          Open My World &amp; Vault →
        </a>
      </div>

      <p style="margin:0;font-size:11px;color:#64748b;line-height:1.5;">
        Sillow Mill — Äkinoya Universe${ref ? ` · Registration ID: ${ref}` : ''}<br/>
        Questions? Reply to <a href="mailto:odi@sillowmill.com" style="color:#38bdf8;text-decoration:none;">odi@sillowmill.com</a>.
      </p>
    </div>
  `;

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
 * 3. Post-Generation "Hey, Your World Is Ready" Notification Email (`sendWorldReadyEmail`)
 * Sent automatically (idempotently, only if Notificatie_Mail is not already "JA...")
 * from auth@sillowmill.com once a planet's 5 visuals + 16:9 drone video are ready in My Assets.
 */
export async function sendWorldReadyEmail(params: {
  email: string;
  authorName?: string;
  planetName: string;
  biome?: string;
  heroImageUrl?: string;
  videoUrl?: string;
}): Promise<EmailDispatchResult> {
  const name = escapeHtml(params.authorName || String(params.email || '').split('@')[0] || 'Explorer');
  const planet = escapeHtml(params.planetName || 'Your Äkinoya World');
  const biome = escapeHtml(params.biome || '');
  const vaultUrl = 'https://www.sillowmill.com/#assets';

  const html = `
    <div style="background-color:#050812;color:#f1f5f9;padding:34px 30px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;border-radius:16px;border:1px solid rgba(251,191,36,0.35);max-width:620px;margin:0 auto;">
      <div style="font-size:11px;letter-spacing:0.16em;text-transform:uppercase;color:#fcd34d;font-weight:700;margin-bottom:10px;">
        SILLOW MILL · ÄKINOYA GALAXY
      </div>
      <h1 style="margin:0 0 14px 0;font-size:25px;line-height:1.25;color:#ffffff;">
        Hey ${name}, your world ${planet} is ready!
      </h1>
      <p style="margin:0 0 18px 0;font-size:14.5px;line-height:1.7;color:#cbd5e1;">
        The wait is over — your custom world <strong style="color:#38bdf8;">${planet}</strong>${biome ? ` (${biome})` : ''} is now live in your Sillow Mill Vault. All 5 cohesive 4K planetary visuals and your cinematic <strong style="color:#ffffff;">16:9 FPV drone video</strong> are unlocked and waiting for you in <strong>My Assets</strong>.
      </p>
      ${
        params.heroImageUrl
          ? `<div style="margin-bottom:20px;border-radius:12px;overflow:hidden;border:1px solid rgba(255,255,255,0.14);"><img src="${escapeHtml(params.heroImageUrl)}" alt="${planet}" style="width:100%;height:auto;display:block;" /></div>`
          : ''
      }
      <div style="margin-bottom:22px;">
        <a href="${vaultUrl}" style="display:inline-block;padding:14px 26px;background:linear-gradient(90deg,#fbbf24,#f59e0b);color:#04070f;font-weight:800;font-size:13px;text-decoration:none;border-radius:10px;letter-spacing:0.05em;text-transform:uppercase;">
          Open My World in My Assets →
        </a>
      </div>
      <p style="margin:0;font-size:11.5px;color:#64748b;line-height:1.6;">
        Direct link: <a href="${vaultUrl}" style="color:#38bdf8;text-decoration:none;">https://www.sillowmill.com/#assets</a><br/>
        Sillow Mill — Äkinoya · Questions? Reply to <a href="mailto:odi@sillowmill.com" style="color:#38bdf8;text-decoration:none;">odi@sillowmill.com</a>
      </p>
    </div>
  `;

  return dispatchViaResendApi({
    to: params.email,
    subject: `Hey ${params.authorName || 'Explorer'}, your world "${params.planetName}" is ready!`,
    html,
    replyTo: 'odi@sillowmill.com',
  });
}

export const sendWorldReadyNotificationEmail = sendWorldReadyEmail;
