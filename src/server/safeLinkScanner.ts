/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import dns from 'dns/promises';
import net from 'net';

export interface SafeLinkScanResult {
  url: string;
  normalizedUrl: string;
  domain: string;
  safe: boolean;
  trusted: boolean;
  label: string;
  reason?: string;
  checkedBy: string[];
}

export interface VerifiedSafeLink {
  url: string;
  domain: string;
  label: string;
  trusted: boolean;
}

const TRUSTED_CREATOR_DOMAINS: ReadonlyArray<{ host: string; label: string }> = [
  { host: 'soundcloud.com', label: 'SoundCloud' },
  { host: 'youtube.com', label: 'YouTube' },
  { host: 'youtu.be', label: 'YouTube' },
  { host: 'drive.google.com', label: 'Google Drive' },
  { host: 'dropbox.com', label: 'Dropbox' },
  { host: 'instagram.com', label: 'Instagram' },
  { host: 'vimeo.com', label: 'Vimeo' },
  { host: 'spotify.com', label: 'Spotify' },
  { host: 'open.spotify.com', label: 'Spotify' },
  { host: 'sillowmill.com', label: 'Sillow Mill' },
  { host: 'bandcamp.com', label: 'Bandcamp' },
  { host: 'music.apple.com', label: 'Apple Music' },
  { host: 'higgsfield.ai', label: 'Higgsfield' },
];

const BLOCKED_EXECUTABLE_EXTENSIONS = new Set([
  'exe',
  'bat',
  'cmd',
  'scr',
  'msi',
  'dmg',
  'pkg',
  'js',
  'mjs',
  'cjs',
  'vbs',
  'vbe',
  'ps1',
  'psm1',
  'apk',
  'iso',
  'sh',
  'command',
  'app',
  'com',
  'pif',
  'dll',
  'jar',
  'hta',
  'reg',
  'zip',
  'rar',
  '7z',
  'tar',
  'gz',
]);

const BLOCKED_URL_SHORTENERS = new Set([
  'bit.ly',
  'tinyurl.com',
  't.co',
  'goo.gl',
  'ow.ly',
  'is.gd',
  'buff.ly',
  'cutt.ly',
  'rb.gy',
  'shorturl.at',
  'rebrand.ly',
  'tiny.cc',
  'bl.ink',
  'lnkd.in',
  'shrtco.de',
  'v.gd',
  'qr.ae',
  'adf.ly',
  'grabify.link',
  'iplogger.org',
]);

const URL_EXTRACT_REGEX = /\bhttps?:\/\/[^\s<>"'`)\]]+/gi;
const SCAN_CACHE_TTL_MS = 10 * 60 * 1000;
const scanCache = new Map<string, { result: SafeLinkScanResult; expiresAt: number }>();

export function extractUrlsFromText(text: string): string[] {
  const matches = String(text || '').match(URL_EXTRACT_REGEX) || [];
  const cleaned: string[] = [];
  const seen = new Set<string>();
  for (const raw of matches) {
    const trimmed = raw.replace(/[.,;:!?]+$/, '');
    if (trimmed && !seen.has(trimmed)) {
      seen.add(trimmed);
      cleaned.push(trimmed);
    }
  }
  return cleaned.slice(0, 6);
}

function isPrivateOrReservedIp(ip: string): boolean {
  if (net.isIPv4(ip)) {
    const parts = ip.split('.').map(Number);
    if (parts.length !== 4 || parts.some((n) => Number.isNaN(n))) return true;
    const [a, b] = parts;
    if (a === 10 || a === 127 || a === 0) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    if (a >= 224) return true;
    return false;
  }
  if (net.isIPv6(ip)) {
    const lower = ip.toLowerCase();
    return (
      lower === '::1' ||
      lower === '::' ||
      lower.startsWith('fc') ||
      lower.startsWith('fd') ||
      lower.startsWith('fe80') ||
      lower.startsWith('::ffff:127.') ||
      lower.startsWith('::ffff:10.') ||
      lower.startsWith('::ffff:192.168.') ||
      lower.startsWith('::ffff:169.254.')
    );
  }
  return true;
}

function matchTrustedDomain(hostname: string): { trusted: boolean; label: string } {
  const cleanHost = hostname.toLowerCase().replace(/^www\./, '');
  for (const entry of TRUSTED_CREATOR_DOMAINS) {
    if (cleanHost === entry.host || cleanHost.endsWith(`.${entry.host}`)) {
      return { trusted: true, label: entry.label };
    }
  }
  return { trusted: false, label: cleanHost };
}

function hasBlockedExtension(pathname: string, search: string): string | null {
  const candidates = [pathname, search];
  for (const raw of candidates) {
    const decoded = (() => {
      try {
        return decodeURIComponent(raw);
      } catch {
        return raw;
      }
    })();
    const match = decoded.match(/\.([a-z0-9]{2,7})(?:$|[/?#&])/i);
    if (match) {
      const ext = match[1].toLowerCase();
      if (BLOCKED_EXECUTABLE_EXTENSIONS.has(ext)) {
        return ext;
      }
    }
  }
  return null;
}

async function checkGoogleSafeBrowsing(url: string): Promise<{ checked: boolean; safe: boolean; reason?: string }> {
  const apiKey = process.env.SAFE_BROWSING_API_KEY;
  if (!apiKey) return { checked: false, safe: true };
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
    const res = await fetch(
      `https://safebrowsing.googleapis.com/v4/threatMatches:find?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          client: { clientId: 'sillowmill-pioneer-lounge', clientVersion: '2.7.0' },
          threatInfo: {
            threatTypes: ['MALWARE', 'SOCIAL_ENGINEERING', 'UNWANTED_SOFTWARE', 'POTENTIALLY_HARMFUL_APPLICATION'],
            platformTypes: ['ANY_PLATFORM'],
            threatEntryTypes: ['URL'],
            threatEntries: [{ url }],
          },
        }),
      }
    );
    clearTimeout(timer);
    if (!res.ok) return { checked: false, safe: true };
    const data = (await res.json()) as { matches?: unknown[] };
    if (Array.isArray(data?.matches) && data.matches.length > 0) {
      return { checked: true, safe: false, reason: 'URL was flagged by Google Safe Browsing.' };
    }
    return { checked: true, safe: true };
  } catch {
    return { checked: false, safe: true };
  }
}

async function checkVirusTotal(url: string): Promise<{ checked: boolean; safe: boolean; reason?: string }> {
  const apiKey = process.env.VIRUSTOTAL_API_KEY;
  if (!apiKey) return { checked: false, safe: true };
  try {
    const urlId = Buffer.from(url).toString('base64url');
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
    const res = await fetch(`https://www.virustotal.com/api/v3/urls/${urlId}`, {
      headers: { 'x-apikey': apiKey },
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!res.ok) return { checked: false, safe: true };
    const data = (await res.json()) as any;
    const stats = data?.data?.attributes?.last_analysis_stats;
    if (stats && (Number(stats.malicious || 0) > 0 || Number(stats.suspicious || 0) > 1)) {
      return { checked: true, safe: false, reason: 'URL was flagged by VirusTotal security scan.' };
    }
    return { checked: true, safe: true };
  } catch {
    return { checked: false, safe: true };
  }
}

export async function scanLinkSafety(rawUrl: string): Promise<SafeLinkScanResult> {
  const input = String(rawUrl || '').trim();
  const cached = scanCache.get(input);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.result;
  }

  const checkedBy: string[] = ['protocol-policy', 'extension-filter', 'domain-guard'];

  let parsed: URL;
  try {
    parsed = new URL(input);
  } catch {
    return {
      url: input,
      normalizedUrl: input,
      domain: '',
      safe: false,
      trusted: false,
      label: 'Invalid URL',
      reason: 'Please share a valid https:// link.',
      checkedBy,
    };
  }

  const host = parsed.hostname.toLowerCase();
  const cleanDomain = host.replace(/^www\./, '');

  // 1. Strict HTTPS enforcement
  if (parsed.protocol !== 'https:') {
    return {
      url: input,
      normalizedUrl: parsed.toString(),
      domain: cleanDomain,
      safe: false,
      trusted: false,
      label: cleanDomain || 'Link',
      reason: 'Only secure https:// links are allowed in Live Pioneer Chat.',
      checkedBy,
    };
  }

  // 2. Block credential spoofing, non-standard ports, raw IPs & localhost
  if (parsed.username || parsed.password) {
    return {
      url: input,
      normalizedUrl: parsed.toString(),
      domain: cleanDomain,
      safe: false,
      trusted: false,
      label: cleanDomain,
      reason: 'Links with embedded credentials are blocked for member safety.',
      checkedBy,
    };
  }
  if (parsed.port && parsed.port !== '443') {
    return {
      url: input,
      normalizedUrl: parsed.toString(),
      domain: cleanDomain,
      safe: false,
      trusted: false,
      label: cleanDomain,
      reason: 'Non-standard ports are blocked in Live Pioneer Chat.',
      checkedBy,
    };
  }
  if (
    net.isIP(host) !== 0 ||
    host === 'localhost' ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    !host.includes('.')
  ) {
    return {
      url: input,
      normalizedUrl: parsed.toString(),
      domain: cleanDomain,
      safe: false,
      trusted: false,
      label: cleanDomain,
      reason: 'Direct IP addresses and internal network links are not permitted.',
      checkedBy,
    };
  }

  // 3. Block URL shorteners & known malicious redirectors
  if (BLOCKED_URL_SHORTENERS.has(cleanDomain)) {
    return {
      url: input,
      normalizedUrl: parsed.toString(),
      domain: cleanDomain,
      safe: false,
      trusted: false,
      label: cleanDomain,
      reason: 'Shortened redirect links are blocked — please paste the full destination URL.',
      checkedBy,
    };
  }

  // 4. Block executable, script, and raw archive file extensions
  const badExt = hasBlockedExtension(parsed.pathname, parsed.search);
  if (badExt) {
    return {
      url: input,
      normalizedUrl: parsed.toString(),
      domain: cleanDomain,
      safe: false,
      trusted: false,
      label: cleanDomain,
      reason: `Executable or archive downloads (.${badExt}) are blocked in Live Pioneer Chat. Share a streaming or preview link instead.`,
      checkedBy,
    };
  }

  const { trusted, label } = matchTrustedDomain(host);
  const normalizedUrl = parsed.toString().slice(0, 500);

  // 5. Optional Safe Browsing & VirusTotal checks when API keys are configured
  const [gsb, vt] = await Promise.all([
    checkGoogleSafeBrowsing(normalizedUrl),
    checkVirusTotal(normalizedUrl),
  ]);
  if (gsb.checked) checkedBy.push('google-safe-browsing');
  if (vt.checked) checkedBy.push('virustotal');

  if (!gsb.safe || !vt.safe) {
    const blocked: SafeLinkScanResult = {
      url: input,
      normalizedUrl,
      domain: cleanDomain,
      safe: false,
      trusted: false,
      label,
      reason: gsb.reason || vt.reason || 'This link failed our security scan.',
      checkedBy,
    };
    scanCache.set(input, { result: blocked, expiresAt: Date.now() + SCAN_CACHE_TTL_MS });
    return blocked;
  }

  // 6. For non-allowlisted domains, verify DNS resolves to a public IP (SSRF-safe check)
  if (!trusted) {
    try {
      const addresses = await dns.lookup(host, { all: true });
      if (!addresses.length || addresses.some((a) => isPrivateOrReservedIp(a.address))) {
        return {
          url: input,
          normalizedUrl,
          domain: cleanDomain,
          safe: false,
          trusted: false,
          label,
          reason: 'This domain could not be verified as a safe public HTTPS destination.',
          checkedBy,
        };
      }
      checkedBy.push('public-dns-verified');
    } catch {
      return {
        url: input,
        normalizedUrl,
        domain: cleanDomain,
        safe: false,
        trusted: false,
        label,
        reason: 'Could not verify this domain. Use a trusted creator platform (SoundCloud, YouTube, Google Drive, Dropbox, Spotify, Vimeo, Instagram).',
        checkedBy,
      };
    }
  } else {
    checkedBy.push('trusted-creator-domain');
  }

  const safeResult: SafeLinkScanResult = {
    url: input,
    normalizedUrl,
    domain: cleanDomain,
    safe: true,
    trusted,
    label,
    checkedBy,
  };
  scanCache.set(input, { result: safeResult, expiresAt: Date.now() + SCAN_CACHE_TTL_MS });
  return safeResult;
}

export async function scanMessageLinks(text: string): Promise<{
  safe: boolean;
  results: SafeLinkScanResult[];
  verifiedLinks: VerifiedSafeLink[];
  blockedReason?: string;
}> {
  const urls = extractUrlsFromText(text);
  // Also catch explicit non-http/https dangerous schemes or raw executable filenames mentioned as links
  if (/\b(?:javascript|data|vbscript|file):/i.test(text)) {
    return {
      safe: false,
      results: [],
      verifiedLinks: [],
      blockedReason: 'Unsafe URL protocol detected. Only standard https:// links are allowed.',
    };
  }
  if (urls.length === 0) {
    return { safe: true, results: [], verifiedLinks: [] };
  }

  const results = await Promise.all(urls.map((u) => scanLinkSafety(u)));
  const firstUnsafe = results.find((r) => !r.safe);
  if (firstUnsafe) {
    return {
      safe: false,
      results,
      verifiedLinks: [],
      blockedReason: firstUnsafe.reason || 'One or more links failed the safety scan.',
    };
  }

  const verifiedLinks: VerifiedSafeLink[] = results.map((r) => ({
    url: r.normalizedUrl,
    domain: r.domain,
    label: r.label,
    trusted: r.trusted,
  }));

  return { safe: true, results, verifiedLinks };
}
