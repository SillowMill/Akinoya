/**
 * Pioneer Lounge — safe link previews.
 * Fetched once when a member posts a link and stored with the post. There is no public
 * "fetch any URL" endpoint. Guards: http(s) only, ports 80/443, public IPs only (re-checked on
 * every redirect), short timeout, small body, HTML only.
 */
import dns from 'dns/promises';
import net from 'net';

export type LinkKind = 'soundcloud' | 'youtube' | 'drive' | 'instagram' | 'other';

export interface LinkPreview {
  url: string;
  domain: string;
  kind: LinkKind;
  title: string | null;
  description: string | null;
  imageUrl: string | null;
  siteName: string | null;
  status: 'ok' | 'partial' | 'unavailable';
  fetchedAt: string;
}

const FETCH_TIMEOUT_MS = 4000;
const MAX_BYTES = 300 * 1024;
const MAX_REDIRECTS = 3;
const CACHE_TTL_MS = 60 * 60 * 1000;
const CACHE_MAX = 200;
const MAX_IN_FLIGHT = 4;

const cache = new Map<string, { at: number; value: LinkPreview }>();
let inFlight = 0;

export function getLinkDomain(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./i, '');
  } catch {
    return '';
  }
}

export function classifyLink(url: string): LinkKind {
  const d = getLinkDomain(url).toLowerCase();
  if (d.endsWith('soundcloud.com') || d === 'on.soundcloud.com') return 'soundcloud';
  if (d.endsWith('youtube.com') || d === 'youtu.be') return 'youtube';
  if (d === 'drive.google.com' || d === 'docs.google.com') return 'drive';
  if (d.endsWith('instagram.com')) return 'instagram';
  return 'other';
}

function isPrivateIp(ip: string): boolean {
  if (net.isIPv4(ip)) {
    const [a, b] = ip.split('.').map(Number);
    return (
      a === 0 || a === 10 || a === 127 ||
      (a === 100 && b >= 64 && b <= 127) ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      (a === 192 && b === 0) ||
      a >= 224
    );
  }
  if (net.isIPv6(ip)) {
    const l = ip.toLowerCase();
    if (l === '::1' || l === '::') return true;
    if (l.startsWith('fc') || l.startsWith('fd') || l.startsWith('fe8') || l.startsWith('fe9') || l.startsWith('fea') || l.startsWith('feb')) return true;
    const mapped = l.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
    if (mapped) return isPrivateIp(mapped[1]);
    return false;
  }
  return true;
}

async function assertPublicHttpUrl(raw: string): Promise<URL> {
  const u = new URL(raw);
  if (u.protocol !== 'http:' && u.protocol !== 'https:') throw new Error('protocol');
  if (u.username || u.password) throw new Error('credentials');
  const port = u.port || (u.protocol === 'https:' ? '443' : '80');
  if (port !== '80' && port !== '443') throw new Error('port');
  const host = u.hostname;
  if (net.isIP(host)) {
    if (isPrivateIp(host)) throw new Error('private-ip');
    return u;
  }
  if (host === 'localhost' || host.endsWith('.local') || host.endsWith('.internal')) throw new Error('local-host');
  const addrs = await dns.lookup(host, { all: true });
  if (addrs.length === 0 || addrs.some((a) => isPrivateIp(a.address))) throw new Error('private-ip');
  return u;
}

function decodeEntities(s: string): string {
  return s
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16) || 32))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(parseInt(d, 10) || 32));
}

function clean(s: string | null | undefined, max: number): string | null {
  if (!s) return null;
  const t = decodeEntities(s).replace(/\s+/g, ' ').trim();
  return t ? t.slice(0, max) : null;
}

function metaContent(html: string, keys: string[]): string | null {
  for (const key of keys) {
    const re1 = new RegExp(`<meta[^>]+(?:property|name)=["']${key}["'][^>]*content=["']([^"']*)["']`, 'i');
    const re2 = new RegExp(`<meta[^>]+content=["']([^"']*)["'][^>]*(?:property|name)=["']${key}["']`, 'i');
    const m = html.match(re1) || html.match(re2);
    if (m?.[1]) return m[1];
  }
  return null;
}

function fallbackPreview(url: string, status: 'partial' | 'unavailable'): LinkPreview {
  return {
    url,
    domain: getLinkDomain(url),
    kind: classifyLink(url),
    title: null,
    description: null,
    imageUrl: null,
    siteName: null,
    status,
    fetchedAt: new Date().toISOString(),
  };
}

async function readLimited(res: Response): Promise<string> {
  const reader = res.body?.getReader();
  if (!reader) return '';
  const chunks: Uint8Array[] = [];
  let total = 0;
  while (total < MAX_BYTES) {
    const { done, value } = await reader.read();
    if (done || !value) break;
    chunks.push(value);
    total += value.length;
  }
  try { await reader.cancel(); } catch {}
  return Buffer.concat(chunks.map((c) => Buffer.from(c))).toString('utf8');
}

async function fetchOEmbedPreview(rawUrl: string, kind: LinkKind): Promise<LinkPreview | null> {
  // Fixed, trusted endpoints (no user-controlled host).
  const endpoint =
    kind === 'youtube' ? 'https://www.youtube.com/oembed?format=json&url=' :
    kind === 'soundcloud' ? 'https://soundcloud.com/oembed?format=json&url=' : null;
  if (!endpoint) return null;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), FETCH_TIMEOUT_MS);
  try {
    const res = await fetch(endpoint + encodeURIComponent(rawUrl), { signal: ctrl.signal, headers: { Accept: 'application/json' } });
    if (!res.ok) return null;
    const j: any = await res.json();
    const title = clean(j?.title, 140);
    if (!title) return null;
    const img = typeof j?.thumbnail_url === 'string' && /^https:\/\//i.test(j.thumbnail_url) ? j.thumbnail_url.slice(0, 600) : null;
    return {
      url: rawUrl,
      domain: getLinkDomain(rawUrl),
      kind,
      title,
      description: clean(j?.author_name ? `by ${j.author_name}` : null, 240),
      imageUrl: img,
      siteName: clean(j?.provider_name, 60),
      status: img ? 'ok' : 'partial',
      fetchedAt: new Date().toISOString(),
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchLinkPreview(rawUrl: string): Promise<LinkPreview> {
  const cached = cache.get(rawUrl);
  if (cached && Date.now() - cached.at < CACHE_TTL_MS) return cached.value;

  if (inFlight >= MAX_IN_FLIGHT) return fallbackPreview(rawUrl, 'unavailable');
  inFlight++;
  let result: LinkPreview;
  try {
    const oembed = await fetchOEmbedPreview(rawUrl, classifyLink(rawUrl));
    if (oembed) {
      cache.set(rawUrl, { at: Date.now(), value: oembed });
      return oembed;
    }
    let current = rawUrl;
    let html = '';
    let finalUrl = rawUrl;
    for (let i = 0; i <= MAX_REDIRECTS; i++) {
      const safe = await assertPublicHttpUrl(current);
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), FETCH_TIMEOUT_MS);
      try {
        const res = await fetch(safe.toString(), {
          redirect: 'manual',
          signal: ctrl.signal,
          headers: {
            'User-Agent': 'Mozilla/5.0 (compatible; SillowMillLinkPreview/1.0)',
            Accept: 'text/html,application/xhtml+xml',
          },
        });
        if (res.status >= 300 && res.status < 400 && res.headers.get('location')) {
          current = new URL(res.headers.get('location')!, safe).toString();
          continue;
        }
        const ct = String(res.headers.get('content-type') || '').toLowerCase();
        if (res.ok && ct.includes('html')) {
          html = await readLimited(res);
          finalUrl = safe.toString();
        }
        break;
      } finally {
        clearTimeout(timer);
      }
    }

    if (!html) {
      result = fallbackPreview(rawUrl, 'unavailable');
    } else {
      const title = clean(metaContent(html, ['og:title', 'twitter:title']) || html.match(/<title[^>]*>([^<]*)<\/title>/i)?.[1], 140);
      const description = clean(metaContent(html, ['og:description', 'twitter:description', 'description']), 240);
      const siteName = clean(metaContent(html, ['og:site_name']), 60);
      let imageUrl: string | null = null;
      const img = metaContent(html, ['og:image', 'og:image:url', 'twitter:image']);
      if (img) {
        try {
          const abs = new URL(decodeEntities(img), finalUrl);
          if (abs.protocol === 'https:') imageUrl = abs.toString().slice(0, 600);
        } catch {}
      }
      result = {
        url: rawUrl,
        domain: getLinkDomain(rawUrl),
        kind: classifyLink(rawUrl),
        title,
        description,
        imageUrl,
        siteName,
        status: title || description || imageUrl ? (title && imageUrl ? 'ok' : 'partial') : 'unavailable',
        fetchedAt: new Date().toISOString(),
      };
    }
  } catch {
    result = fallbackPreview(rawUrl, 'unavailable');
  } finally {
    inFlight--;
  }

  if (cache.size >= CACHE_MAX) cache.delete(cache.keys().next().value as string);
  cache.set(rawUrl, { at: Date.now(), value: result });
  return result;
}

/** Re-validate a preview object that arrives from storage/clients. */
export function sanitizeLinkPreview(raw: any, url: string | null): LinkPreview | null {
  if (!url || !raw || typeof raw !== 'object') return null;
  const img = typeof raw.imageUrl === 'string' && /^https:\/\//i.test(raw.imageUrl) ? raw.imageUrl.slice(0, 600) : null;
  const status = raw.status === 'ok' || raw.status === 'partial' ? raw.status : 'unavailable';
  return {
    url,
    domain: getLinkDomain(url),
    kind: classifyLink(url),
    title: clean(raw.title, 140),
    description: clean(raw.description, 240),
    imageUrl: img,
    siteName: clean(raw.siteName, 60),
    status,
    fetchedAt: typeof raw.fetchedAt === 'string' ? raw.fetchedAt : new Date().toISOString(),
  };
}
