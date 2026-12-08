/**
 * Resend Email Dispatch Service — Sillow Mill — Äkinoya
 * Handles idempotent Wallpaper Pack confirmation/download emails and
 * post-generation "Your World is Ready" notification emails.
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

function getResendFromAddress(): string {
  return (
    process.env.RESEND_FROM_EMAIL ||
    process.env.AUTH_FROM_EMAIL ||
    'Sillow Mill <auth@sillowmill.com>'
  );
}

export interface EmailDispatchResult {
  sent: boolean;
  id?: string;
  timestamp: string;
  statusLabel: string;
  error?: string;
}

/**
 * Dispatches the official Sillow Mill Wallpaper Pack confirmation & download email via Resend.
 */
export async function sendWallpaperPackEmail(params: {
  email: string;
  customerName?: string;
  packName?: string;
  downloadUrl?: string;
  requestId?: string;
}): Promise<EmailDispatchResult> {
  const timestamp = formatStatusTimestamp();
  const apiKey = (process.env.RESEND_API_KEY || '').trim();
  const recipient = String(params.email || '').trim().toLowerCase();

  if (!recipient || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(recipient)) {
    return {
      sent: false,
      timestamp,
      statusLabel: 'Fout: Ongeldig e-mailadres',
      error: 'INVALID_EMAIL',
    };
  }

  if (!apiKey) {
    return {
      sent: false,
      timestamp,
      statusLabel: 'Fout: RESEND_API_KEY niet geconfigureerd',
      error: 'RESEND_API_KEY_MISSING',
    };
  }

  const name = escapeHtml(params.customerName || recipient.split('@')[0]);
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

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: getResendFromAddress(),
        to: [recipient],
        subject: 'Your Äkinoya Wallpaper Pack — Formats, Resolutions & Vault Access',
        html,
      }),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      return {
        sent: false,
        timestamp,
        statusLabel: `Fout (HTTP ${res.status})`,
        error: errText || `HTTP ${res.status}`,
      };
    }

    const data: any = await res.json().catch(() => ({}));
    return {
      sent: true,
      id: data?.id || undefined,
      timestamp,
      statusLabel: `Verzonden (${timestamp})`,
    };
  } catch (err: any) {
    return {
      sent: false,
      timestamp,
      statusLabel: `Fout (${err?.message || 'Network error'})`,
      error: err?.message || 'Network error',
    };
  }
}

/**
 * Dispatches the "Your World is Ready" notification email once the post-launch
 * Nano Banana 2.1 + Seedance 2.5 16:9 pipeline completes a user's planet.
 */
export async function sendWorldReadyNotificationEmail(params: {
  email: string;
  authorName?: string;
  planetName: string;
  biome?: string;
  heroImageUrl?: string;
  videoUrl?: string;
}): Promise<EmailDispatchResult> {
  const timestamp = formatStatusTimestamp();
  const apiKey = (process.env.RESEND_API_KEY || '').trim();
  const recipient = String(params.email || '').trim().toLowerCase();

  if (!recipient || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(recipient)) {
    return { sent: false, timestamp, statusLabel: 'Fout: Ongeldig e-mailadres', error: 'INVALID_EMAIL' };
  }
  if (!apiKey) {
    return { sent: false, timestamp, statusLabel: 'Fout: RESEND_API_KEY ontbreekt', error: 'RESEND_API_KEY_MISSING' };
  }

  const name = escapeHtml(params.authorName || recipient.split('@')[0]);
  const planet = escapeHtml(params.planetName || 'Your Äkinoya World');
  const biome = escapeHtml(params.biome || '');
  const vaultUrl = 'https://www.sillowmill.com/#assets';

  const html = `
    <div style="background-color:#050812;color:#f1f5f9;padding:32px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;border-radius:16px;border:1px solid rgba(251,191,36,0.35);max-width:620px;margin:0 auto;">
      <div style="font-size:11px;letter-spacing:0.16em;text-transform:uppercase;color:#fcd34d;font-weight:700;margin-bottom:8px;">
        SILLOW MILL · ÄKINOYA GALAXY
      </div>
      <h1 style="margin:0 0 12px 0;font-size:24px;line-height:1.25;color:#ffffff;">
        ${planet} Is Ready in Your Vault
      </h1>
      <p style="margin:0 0 18px 0;font-size:14px;line-height:1.65;color:#cbd5e1;">
        Hi <strong style="color:#ffffff;">${name}</strong>,<br/>
        Your custom world <strong style="color:#38bdf8;">${planet}</strong>${biome ? ` (${biome})` : ''} has finished rendering! All 5 cohesive 4K planetary visuals and your cinematic 16:9 FPV drone film are now unlocked inside <strong>My Assets</strong>.
      </p>
      ${
        params.heroImageUrl
          ? `<div style="margin-bottom:18px;border-radius:12px;overflow:hidden;border:1px solid rgba(255,255,255,0.14);"><img src="${escapeHtml(params.heroImageUrl)}" alt="${planet}" style="width:100%;height:auto;display:block;" /></div>`
          : ''
      }
      <div style="margin-bottom:20px;">
        <a href="${vaultUrl}" style="display:inline-block;padding:13px 24px;background:linear-gradient(90deg,#fbbf24,#f59e0b);color:#04070f;font-weight:800;font-size:13px;text-decoration:none;border-radius:10px;letter-spacing:0.04em;text-transform:uppercase;">
          Open My World &amp; Vault →
        </a>
      </div>
      <p style="margin:0;font-size:11px;color:#64748b;">
        Sillow Mill — Äkinoya · <a href="https://www.sillowmill.com" style="color:#38bdf8;text-decoration:none;">www.sillowmill.com</a>
      </p>
    </div>
  `;

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: getResendFromAddress(),
        to: [recipient],
        subject: `Your World "${params.planetName}" Is Ready in Your Sillow Mill Vault`,
        html,
      }),
    });
    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      return { sent: false, timestamp, statusLabel: `Fout (HTTP ${res.status})`, error: errText };
    }
    const data: any = await res.json().catch(() => ({}));
    return { sent: true, id: data?.id, timestamp, statusLabel: `Verzonden (${timestamp})` };
  } catch (err: any) {
    return { sent: false, timestamp, statusLabel: `Fout`, error: err?.message || 'Network error' };
  }
}
