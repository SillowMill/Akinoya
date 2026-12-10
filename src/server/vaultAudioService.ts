/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import type { Request, Response } from 'express';
import { SlidingWindowRateLimiter } from './resilience';

export interface VaultUnreleasedTrackPublic {
  id: string;
  trackNumber: string;
  title: string;
  typeBadge: string;
  duration?: string;
  audioMeta?: string;
  waveform?: number[];
  description: string;
  streamOnly: true;
  locked: boolean;
  previewAvailable?: boolean;
  previewSeconds?: number;
}

interface VaultUnreleasedTrackInternal {
  id: string;
  trackNumber: string;
  title: string;
  typeBadge: string;
  duration: string;
  audioMeta: string;
  waveform: number[];
  description: string;
  /** Internal server-side relative file path only — NEVER sent to client */
  relativeFilePath: string;
  /** Optional server-clipped 28s guest preview path (Track #1 only) */
  previewRelativeFilePath?: string;
  previewSeconds?: number;
  mimeType: string;
}

const STREAM_TOKEN_TTL_MS = 60_000; // 60-second ephemeral full-track token (supports Safari/iOS multi-range reads)
const PREVIEW_TOKEN_TTL_MS = 45_000; // 45-second ephemeral preview token
const MAX_STREAM_CHUNK_BYTES = 2 * 1024 * 1024; // 2 MB per chunk for full tracks (safely below Vercel 4.5 MB response cap)

const VAULT_HMAC_SECRET =
  process.env.VAULT_STREAM_SECRET ||
  process.env.SESSION_SECRET ||
  process.env.ADMIN_KEY ||
  crypto.createHash('sha256').update(`sillow-mill-vault-stream:${process.cwd()}`).digest('hex');

// Strictly server-side unreleased track definitions (3 tracks; zero static URL exposure)
// Track #1 = One More Time (28s server-clipped preview)
// Track #2 = Thought That I (16s server-clipped preview)
// Track #3 = Right Now (100% Members Only — no preview)
const UNRELEASED_TRACKS_INTERNAL: ReadonlyArray<VaultUnreleasedTrackInternal> = [
  {
    id: 'unreleased-01',
    trackNumber: '01',
    title: 'One More Time',
    typeBadge: 'STREAM ONLY',
    duration: '02:29',
    audioMeta: '02:29 · 87 BPM',
    waveform: [22, 36, 54, 78, 66, 44, 60, 88, 92, 74, 56, 48, 82, 76, 62, 46, 34, 24],
    description:
      'Unreleased Sillow Mill studio master (87 BPM) — stream-only inside the protected vault player for active Pioneer Members.',
    relativeFilePath: 'private_vault/unreleased_02_one_more_time.m4a',
    previewRelativeFilePath: 'private_vault/unreleased_01_preview_28s.m4a',
    previewSeconds: 28,
    mimeType: 'audio/mp4',
  },
  {
    id: 'unreleased-02',
    trackNumber: '02',
    title: 'Thought That I',
    typeBadge: 'STREAM ONLY',
    duration: '01:41',
    audioMeta: '01:41 · 88 BPM',
    waveform: [30, 52, 68, 84, 72, 58, 90, 76, 62, 48, 80, 94, 66, 54, 74, 60, 44, 28],
    description:
      'Unreleased Sillow Mill studio master (88 BPM) — stream-only inside the protected vault player for active Pioneer Members.',
    relativeFilePath: 'private_vault/unreleased_thought_that_i.m4a',
    previewRelativeFilePath: 'private_vault/unreleased_02_preview_16s.m4a',
    previewSeconds: 16,
    mimeType: 'audio/mp4',
  },
  {
    id: 'unreleased-03',
    trackNumber: '03',
    title: 'Right Now',
    typeBadge: 'STREAM ONLY',
    duration: '02:09',
    audioMeta: '02:09 · Unreleased Master',
    waveform: [26, 48, 72, 58, 86, 64, 94, 78, 52, 88, 96, 70, 62, 84, 54, 68, 42, 30],
    description:
      'Unreleased Sillow Mill studio master — stream-only inside the protected vault player for active Pioneer Members.',
    relativeFilePath: 'private_vault/unreleased_01_right_now.m4a',
    mimeType: 'audio/mp4',
  },
];

function resolveProtectedRelativePath(relativeFilePath: string): string | null {
  const roots = [process.cwd(), path.resolve(process.cwd(), '..')];
  for (const root of roots) {
    const candidate = path.resolve(root, relativeFilePath);
    try {
      if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
        return candidate;
      }
    } catch {
      // Try next candidate
    }
  }
  return null;
}

function resolveProtectedTrackFilePath(track: VaultUnreleasedTrackInternal): string | null {
  return resolveProtectedRelativePath(track.relativeFilePath);
}

// Known automated scrapers, CLI downloaders, headless automation & AI crawlers
const BLOCKED_SCRAPER_UA_PATTERNS: ReadonlyArray<RegExp> = [
  /gptbot/i,
  /chatgpt-user/i,
  /oai-searchbot/i,
  /google-extended/i,
  /ccbot/i,
  /claudebot/i,
  /claude-web/i,
  /anthropic-ai/i,
  /perplexitybot/i,
  /bytespider/i,
  /amazonbot/i,
  /applebot-extended/i,
  /omgilibot/i,
  /facebookbot/i,
  /scrapy/i,
  /\bcurl\b/i,
  /\bwget\b/i,
  /python-requests/i,
  /python-urllib/i,
  /aiohttp/i,
  /\bhttpx\b/i,
  /go-http-client/i,
  /headlesschrome/i,
  /playwright/i,
  /puppeteer/i,
  /phantomjs/i,
  /selenium/i,
  /libwww-perl/i,
  /\bnode-fetch\b/i,
  /\bundici\b/i,
  /\baxios\b/i,
  /\bhttrack\b/i,
  /\byoutube-dl\b/i,
  /\byt-dlp\b/i,
  /\bffmpeg\b/i,
];

const vaultTokenRateLimiter = new SlidingWindowRateLimiter({
  maxRequests: 20,
  windowMs: 60_000,
});

const vaultStreamRateLimiter = new SlidingWindowRateLimiter({
  maxRequests: 90,
  windowMs: 60_000,
});

const vaultPreviewRateLimiter = new SlidingWindowRateLimiter({
  maxRequests: 15,
  windowMs: 60_000,
});

export function applyHardenedVaultHeaders(res: Response): void {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private, max-age=0');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow, noarchive, nosnippet, noai, noimageai');
  res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
}

export function isBlockedScraperUserAgent(uaRaw?: string | null): { blocked: boolean; matched?: string } {
  const ua = String(uaRaw || '').trim();
  if (!ua || ua.length < 10) {
    return { blocked: true, matched: 'empty-user-agent' };
  }
  for (const rx of BLOCKED_SCRAPER_UA_PATTERNS) {
    if (rx.test(ua)) {
      return { blocked: true, matched: rx.source };
    }
  }
  return { blocked: false };
}

export function isSameOriginVaultRequest(req: Request): boolean {
  const secFetchSite = String(req.headers['sec-fetch-site'] || '').trim().toLowerCase();
  if (secFetchSite && secFetchSite !== 'same-origin') {
    return false;
  }
  const origin = String(req.headers.origin || '').trim().toLowerCase();
  if (origin) {
    const host = String(req.headers.host || '').trim().toLowerCase();
    try {
      const parsedOrigin = new URL(origin);
      const originHost = parsedOrigin.host.toLowerCase();
      const isAllowed =
        originHost === host ||
        originHost === 'sillowmill.com' ||
        originHost === 'www.sillowmill.com' ||
        originHost.endsWith('.sillowmill.com') ||
        originHost.startsWith('localhost:') ||
        originHost.startsWith('127.0.0.1:');
      if (!isAllowed) return false;
    } catch {
      return false;
    }
  }
  return true;
}

export function fingerprintUserAgent(uaRaw?: string | null): string {
  return crypto
    .createHash('sha256')
    .update(String(uaRaw || '').trim().toLowerCase())
    .digest('hex')
    .slice(0, 16);
}

export function checkVaultTokenRateLimit(ip: string, sessionId: string): { allowed: boolean; retryAfterSeconds: number } {
  const ipCheck = vaultTokenRateLimiter.check(`ip:${ip}`);
  if (!ipCheck.allowed) return ipCheck;
  return vaultTokenRateLimiter.check(`sid:${sessionId}`);
}

export function checkVaultStreamRateLimit(ip: string, sessionId: string): { allowed: boolean; retryAfterSeconds: number } {
  const ipCheck = vaultStreamRateLimiter.check(`ip:${ip}`);
  if (!ipCheck.allowed) return ipCheck;
  return vaultStreamRateLimiter.check(`sid:${sessionId}`);
}

export function checkVaultPreviewRateLimit(ip: string): { allowed: boolean; retryAfterSeconds: number } {
  return vaultPreviewRateLimiter.check(`preview-ip:${ip}`);
}

/**
 * Returns Folder 04 catalog:
 * - Non-members receive ONLY server-side redacted placeholders (zero real titles, BPM/key, waveforms, or paths).
 *   Track #1 carries previewAvailable: true (28s hard-clipped server preview); Track #2 is members-only.
 * - Active members receive the 2 stream-only track entries (still zero static URLs or download links).
 */
export function getVaultUnreleasedCatalog(isMember: boolean): VaultUnreleasedTrackPublic[] {
  if (!isMember) {
    return UNRELEASED_TRACKS_INTERNAL.map((track) => ({
      id: track.id,
      trackNumber: track.trackNumber,
      title: `Track ${track.trackNumber} · Locked`,
      typeBadge: track.previewRelativeFilePath && track.previewSeconds ? `${track.previewSeconds}S PREVIEW` : 'STREAM ONLY',
      description:
        track.previewRelativeFilePath && track.previewSeconds
          ? `Listen to a ${track.previewSeconds}-second studio preview or unlock the Membership Pass for full stream access.`
          : 'Unlock the Membership Pass to stream this unreleased studio cut inside the vault player.',
      streamOnly: true,
      locked: true,
      previewAvailable: Boolean(track.previewRelativeFilePath),
      previewSeconds: track.previewSeconds,
    }));
  }

  return UNRELEASED_TRACKS_INTERNAL.map((track) => ({
    id: track.id,
    trackNumber: track.trackNumber,
    title: track.title,
    typeBadge: track.typeBadge,
    duration: track.duration,
    audioMeta: track.audioMeta,
    waveform: [...track.waveform],
    description: track.description,
    streamOnly: true,
    locked: false,
    previewAvailable: Boolean(track.previewRelativeFilePath),
    previewSeconds: track.previewSeconds,
  }));
}

export function findVaultUnreleasedTrack(trackId: string): VaultUnreleasedTrackInternal | null {
  const clean = String(trackId || '').trim();
  return UNRELEASED_TRACKS_INTERNAL.find((t) => t.id === clean) || null;
}

interface StreamTokenPayload {
  tid: string;
  sid: string;
  ua: string;
  exp: number;
  n: string;
  sc?: 'full' | 'preview';
}

export function mintEphemeralStreamToken(params: {
  trackId: string;
  sessionId: string;
  userAgent: string;
}): { token: string; expiresAt: number; ttlSeconds: number } {
  const expiresAt = Date.now() + STREAM_TOKEN_TTL_MS;
  const payload: StreamTokenPayload = {
    tid: params.trackId,
    sid: params.sessionId,
    ua: fingerprintUserAgent(params.userAgent),
    exp: expiresAt,
    n: crypto.randomBytes(8).toString('hex'),
    sc: 'full',
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', VAULT_HMAC_SECRET).update(encoded).digest('base64url');
  return {
    token: `${encoded}.${sig}`,
    expiresAt,
    ttlSeconds: Math.round(STREAM_TOKEN_TTL_MS / 1000),
  };
}

export function mintEphemeralPreviewToken(params: {
  trackId: string;
  clientIp: string;
  userAgent: string;
}): { token: string; expiresAt: number; ttlSeconds: number } {
  const expiresAt = Date.now() + PREVIEW_TOKEN_TTL_MS;
  const payload: StreamTokenPayload = {
    tid: params.trackId,
    sid: `guest:${fingerprintUserAgent(params.clientIp)}`,
    ua: fingerprintUserAgent(params.userAgent),
    exp: expiresAt,
    n: crypto.randomBytes(8).toString('hex'),
    sc: 'preview',
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', VAULT_HMAC_SECRET).update(encoded).digest('base64url');
  return {
    token: `${encoded}.${sig}`,
    expiresAt,
    ttlSeconds: Math.round(PREVIEW_TOKEN_TTL_MS / 1000),
  };
}

function verifyScopedStreamToken(params: {
  token: string;
  trackId: string;
  userAgent: string;
  expectedScope: 'full' | 'preview';
}): { valid: boolean; sessionId?: string; reason?: string } {
  const raw = String(params.token || '').trim();
  const dotIdx = raw.indexOf('.');
  if (dotIdx <= 0) {
    return { valid: false, reason: 'Malformed stream token.' };
  }
  const encoded = raw.slice(0, dotIdx);
  const sig = raw.slice(dotIdx + 1);
  const expectedSig = crypto.createHmac('sha256', VAULT_HMAC_SECRET).update(encoded).digest('base64url');

  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return { valid: false, reason: 'Invalid stream token signature.' };
  }

  let payload: StreamTokenPayload;
  try {
    payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as StreamTokenPayload;
  } catch {
    return { valid: false, reason: 'Corrupt stream token payload.' };
  }

  const tokenScope = payload.sc || 'full';
  if (tokenScope !== params.expectedScope) {
    return { valid: false, reason: 'Stream token scope mismatch.' };
  }
  if (!payload || payload.tid !== params.trackId) {
    return { valid: false, reason: 'Stream token track mismatch.' };
  }
  if (!payload.exp || Date.now() > payload.exp) {
    return { valid: false, reason: 'Stream token expired.' };
  }
  const currentUa = fingerprintUserAgent(params.userAgent);
  if (payload.ua !== currentUa) {
    return { valid: false, reason: 'Stream token session binding mismatch.' };
  }

  return { valid: true, sessionId: payload.sid };
}

export function verifyEphemeralStreamToken(params: {
  token: string;
  trackId: string;
  userAgent: string;
}): { valid: boolean; sessionId?: string; reason?: string } {
  return verifyScopedStreamToken({ ...params, expectedScope: 'full' });
}

export function verifyEphemeralPreviewToken(params: {
  token: string;
  trackId: string;
  userAgent: string;
}): { valid: boolean; sessionId?: string; reason?: string } {
  return verifyScopedStreamToken({ ...params, expectedScope: 'preview' });
}

function serveProtectedFileRange(
  req: Request,
  res: Response,
  resolvedPath: string,
  mimeType: string,
  options: { allowFull200WithoutRange?: boolean; maxChunkBytes?: number | null } = {}
): void {
  const stat = fs.statSync(resolvedPath);
  const totalSize = stat.size;
  const rangeHeader = String(req.headers.range || '').trim();
  const maxChunk = options.maxChunkBytes ?? null;

  // Full 200 OK response when no Range header is sent (e.g. fetch-to-Blob for server-clipped guest previews)
  if (!rangeHeader && options.allowFull200WithoutRange) {
    applyHardenedVaultHeaders(res);
    res.setHeader('Content-Type', mimeType);
    res.setHeader('Content-Disposition', 'inline');
    res.setHeader('Accept-Ranges', 'bytes');
    res.setHeader('Content-Length', String(totalSize));
    res.status(200);

    const stream = fs.createReadStream(resolvedPath);
    stream.on('error', () => {
      if (!res.headersSent) {
        res.status(500).end();
      } else {
        res.end();
      }
    });
    req.on('close', () => {
      stream.destroy();
    });
    stream.pipe(res);
    return;
  }

  let start = 0;
  let end = maxChunk ? Math.min(totalSize - 1, maxChunk - 1) : totalSize - 1;

  if (rangeHeader) {
    const standardMatch = rangeHeader.match(/^bytes=(\d*)-(\d*)$/i);
    if (!standardMatch || (!standardMatch[1] && !standardMatch[2])) {
      applyHardenedVaultHeaders(res);
      res.setHeader('Content-Range', `bytes */${totalSize}`);
      res.status(416).end();
      return;
    }

    if (!standardMatch[1] && standardMatch[2]) {
      // Suffix range: bytes=-N (last N bytes, used by Safari/iOS to read trailing MP4 moov atoms)
      const suffixLen = parseInt(standardMatch[2], 10);
      if (Number.isNaN(suffixLen) || suffixLen <= 0) {
        applyHardenedVaultHeaders(res);
        res.setHeader('Content-Range', `bytes */${totalSize}`);
        res.status(416).end();
        return;
      }
      start = Math.max(0, totalSize - suffixLen);
      end = totalSize - 1;
    } else {
      start = parseInt(standardMatch[1], 10);
      const requestedEnd = standardMatch[2]
        ? parseInt(standardMatch[2], 10)
        : maxChunk
          ? start + maxChunk - 1
          : totalSize - 1;
      if (Number.isNaN(start) || start >= totalSize) {
        applyHardenedVaultHeaders(res);
        res.setHeader('Content-Range', `bytes */${totalSize}`);
        res.status(416).end();
        return;
      }
      end = maxChunk
        ? Math.min(totalSize - 1, requestedEnd, start + maxChunk - 1)
        : Math.min(totalSize - 1, requestedEnd);
      if (end < start) end = start;
    }
  }

  const chunkLength = end - start + 1;
  applyHardenedVaultHeaders(res);
  res.setHeader('Content-Type', mimeType);
  res.setHeader('Content-Disposition', 'inline');
  res.setHeader('Accept-Ranges', 'bytes');
  res.setHeader('Content-Range', `bytes ${start}-${end}/${totalSize}`);
  res.setHeader('Content-Length', String(chunkLength));
  res.status(206);

  const stream = fs.createReadStream(resolvedPath, { start, end });
  stream.on('error', () => {
    if (!res.headersSent) {
      res.status(500).end();
    } else {
      res.end();
    }
  });
  req.on('close', () => {
    stream.destroy();
  });
  stream.pipe(res);
}

export function serveProtectedAudioChunk(req: Request, res: Response, track: VaultUnreleasedTrackInternal): void {
  const resolvedPath = resolveProtectedTrackFilePath(track);
  if (!resolvedPath) {
    applyHardenedVaultHeaders(res);
    res.status(404).json({ success: false, code: 'AUDIO_NOT_FOUND', error: 'Track master is temporarily unavailable.' });
    return;
  }
  serveProtectedFileRange(req, res, resolvedPath, track.mimeType, {
    allowFull200WithoutRange: false,
    maxChunkBytes: MAX_STREAM_CHUNK_BYTES,
  });
}

export function serveProtectedPreviewChunk(req: Request, res: Response, track: VaultUnreleasedTrackInternal): void {
  if (!track.previewRelativeFilePath) {
    applyHardenedVaultHeaders(res);
    res.status(403).json({
      success: false,
      code: 'MEMBERSHIP_REQUIRED',
      error: 'Preview is not available for this track. Unlock the Vault to stream.',
    });
    return;
  }
  const resolvedPath = resolveProtectedRelativePath(track.previewRelativeFilePath);
  if (!resolvedPath) {
    applyHardenedVaultHeaders(res);
    res.status(404).json({ success: false, code: 'PREVIEW_NOT_FOUND', error: 'Preview clip is temporarily unavailable.' });
    return;
  }
  // Serve complete hard-clipped 28s / 16s preview file without 512 KB truncation
  serveProtectedFileRange(req, res, resolvedPath, track.mimeType, {
    allowFull200WithoutRange: true,
    maxChunkBytes: null,
  });
}
