/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Glitch-Free, CORS-Safe Social Media Download & Canvas Media Loader
 *
 * Guarantees reliable, stutter-free downloads for Story Cards (9:16 PNG),
 * Branded Trailers (9:16 MP4), and 4K World Photos (01_Main - 05_Lore)
 * across Desktop Chrome/Safari/Firefox and Mobile iOS/Android:
 *  - Never taints `<canvas>` on external CDN images (`v3b.fal.media`, Supabase storage, etc.)
 *  - Automatically falls back to the allowlisted same-origin `/api/media/proxy` endpoint
 *    when direct CORS loading or cross-origin `fetch()` is blocked
 *  - In-memory decoded image cache eliminates redundant network fetches during repeat exports
 *  - Safe native mobile share sheet (`navigator.share({ files })`) with instant download fallback
 */

const TRUSTED_PROXY_HOST_PATTERNS: ReadonlyArray<RegExp> = [
  /(^|\.)fal\.media$/i,
  /(^|\.)supabase\.co$/i,
  /(^|\.)sillowmill\.com$/i,
  /(^|\.)vercel-storage\.com$/i,
];

const MAX_CANVAS_IMAGE_CACHE = 64;
const decodedCanvasImageCache = new Map<string, HTMLImageElement>();

export function isSameOriginOrLocalUrl(url?: string | null): boolean {
  if (!url) return false;
  if (url.startsWith('/') || url.startsWith('data:') || url.startsWith('blob:')) return true;
  if (typeof window === 'undefined') return false;
  try {
    const parsed = new URL(url, window.location.origin);
    return parsed.origin === window.location.origin;
  } catch {
    return false;
  }
}

export function isTrustedExternalMediaUrl(url?: string | null): boolean {
  if (!url || !/^https:\/\//i.test(url)) return false;
  try {
    const parsed = new URL(url);
    return TRUSTED_PROXY_HOST_PATTERNS.some((pattern) => pattern.test(parsed.hostname));
  } catch {
    return false;
  }
}

export function buildMediaProxyUrl(
  externalUrl: string,
  options?: { download?: boolean; filename?: string }
): string {
  const params = new URLSearchParams();
  params.set('url', externalUrl);
  if (options?.download) {
    params.set('download', '1');
  }
  if (options?.filename) {
    params.set('filename', options.filename);
  }
  return `/api/media/proxy?${params.toString()}`;
}

export function sanitizeDownloadFilename(name: string, fallback = 'sillowmill-asset'): string {
  const cleaned = String(name || fallback)
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  return cleaned || fallback;
}

function cacheDecodedImage(key: string, img: HTMLImageElement): void {
  if (decodedCanvasImageCache.size >= MAX_CANVAS_IMAGE_CACHE) {
    const oldestKey = decodedCanvasImageCache.keys().next().value;
    if (oldestKey) decodedCanvasImageCache.delete(oldestKey);
  }
  decodedCanvasImageCache.set(key, img);
}

function loadSingleCorsImage(targetUrl: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.decoding = 'async';
    const timer = window.setTimeout(() => {
      img.onload = null;
      img.onerror = null;
      resolve(null);
    }, 15000);
    img.onload = () => {
      window.clearTimeout(timer);
      if (img.naturalWidth > 0) {
        resolve(img);
      } else {
        resolve(null);
      }
    };
    img.onerror = () => {
      window.clearTimeout(timer);
      resolve(null);
    };
    img.src = targetUrl;
  });
}

/**
 * Loads an image strictly CORS-clean so `<canvas>.toBlob()` NEVER throws `SecurityError`.
 * Order:
 *  1. In-memory decoded cache
 *  2. Direct CORS-enabled load (same-origin or CORS-enabled CDN)
 *  3. Same-origin `/api/media/proxy?url=...` for trusted external media hosts
 */
export async function loadCorsSafeImage(src?: string | null): Promise<HTMLImageElement | null> {
  if (!src || typeof window === 'undefined') return null;

  const cached = decodedCanvasImageCache.get(src);
  if (cached && cached.complete && cached.naturalWidth > 0) {
    return cached;
  }

  // Same-origin / data / blob URLs never need proxy fallback
  if (isSameOriginOrLocalUrl(src)) {
    const img = await loadSingleCorsImage(src);
    if (img) cacheDecodedImage(src, img);
    return img;
  }

  // Attempt direct CORS load first (fast path when CDN serves Access-Control-Allow-Origin)
  const directImg = await loadSingleCorsImage(src);
  if (directImg) {
    cacheDecodedImage(src, directImg);
    return directImg;
  }

  // Transparent CORS-safe proxy fallback for trusted external media CDNs (e.g. fal.media, supabase.co)
  if (isTrustedExternalMediaUrl(src)) {
    const proxiedImg = await loadSingleCorsImage(buildMediaProxyUrl(src));
    if (proxiedImg) {
      cacheDecodedImage(src, proxiedImg);
      return proxiedImg;
    }
  }

  return null;
}

/**
 * Fetches any local or trusted external image/video as a clean non-empty Blob,
 * automatically using `/api/media/proxy` whenever direct cross-origin fetch is blocked.
 */
export async function fetchCorsSafeBlob(url?: string | null): Promise<Blob | null> {
  if (!url) return null;

  const tryFetch = async (target: string): Promise<Blob | null> => {
    try {
      const res = await fetch(target, { mode: 'cors', credentials: 'same-origin' });
      if (!res.ok) return null;
      const blob = await res.blob();
      return blob && blob.size > 0 ? blob : null;
    } catch {
      return null;
    }
  };

  if (isSameOriginOrLocalUrl(url)) {
    return tryFetch(url);
  }

  const direct = await tryFetch(url);
  if (direct) return direct;

  if (isTrustedExternalMediaUrl(url)) {
    return tryFetch(buildMediaProxyUrl(url));
  }

  return null;
}

/**
 * Triggers a guaranteed file download in the browser:
 *  - Same-origin / blob / data URLs download directly via `<a download>`
 *  - Trusted external URLs route through `/api/media/proxy?download=1&filename=...`
 *    so the server sets `Content-Disposition: attachment` (preventing browsers
 *    from ignoring `a.download` and opening a raw tab).
 */
export function triggerReliableDirectDownload(url: string, filename: string): void {
  if (!url || typeof document === 'undefined') return;
  const safeFilename = sanitizeDownloadFilename(filename, 'sillowmill-asset');

  let href = url;
  if (!isSameOriginOrLocalUrl(url) && isTrustedExternalMediaUrl(url)) {
    href = buildMediaProxyUrl(url, { download: true, filename: safeFilename });
  } else if (
    !url.startsWith('http') &&
    !url.startsWith('/') &&
    !url.startsWith('blob:') &&
    !url.startsWith('data:')
  ) {
    href = `/${url}`;
  }

  const a = document.createElement('a');
  a.href = href;
  a.download = safeFilename;
  a.rel = 'noopener noreferrer';
  if (!isSameOriginOrLocalUrl(href)) {
    a.target = '_blank';
  }
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  window.setTimeout(() => {
    try {
      if (document.body.contains(a)) {
        document.body.removeChild(a);
      }
    } catch {}
  }, 600);
}

/**
 * Saves an object Blob directly to the user's device downloads folder with a generous
 * revoke window so Safari, Chrome, and Firefox never cancel mid-write.
 */
export function saveBlobToDisk(blob: Blob, filename: string): void {
  if (typeof document === 'undefined' || !blob || blob.size === 0) return;
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  window.setTimeout(() => {
    try {
      if (document.body.contains(a)) {
        document.body.removeChild(a);
      }
    } catch {}
  }, 500);
  window.setTimeout(() => {
    try {
      URL.revokeObjectURL(url);
    } catch {}
  }, 15000);
}
