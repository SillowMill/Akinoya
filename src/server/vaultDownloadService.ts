/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import type { Request, Response } from 'express';
import { SlidingWindowRateLimiter } from './resilience';
import { applyHardenedVaultHeaders } from './vaultAudioService';
import {
  findVaultAsset,
  resolveVaultAssetFilePath,
  type VaultAssetManifestEntry,
} from './vaultAssetsManifest';

const DOWNLOAD_TICKET_TTL_MS = 30_000; // 30-second single-use ephemeral ticket
const DOWNLOAD_RATE_WINDOW_MS = 10 * 60_000; // 10 minutes
const DOWNLOAD_RATE_MAX_REQUESTS = 4; // Max 4 download ticket requests per 10 minutes

const VAULT_DOWNLOAD_HMAC_SECRET =
  process.env.VAULT_DOWNLOAD_SECRET ||
  process.env.VAULT_STREAM_SECRET ||
  process.env.SESSION_SECRET ||
  process.env.ADMIN_KEY ||
  crypto.createHash('sha256').update(`sillow-mill-vault-download:${process.cwd()}`).digest('hex');

const vaultDownloadTicketRateLimiter = new SlidingWindowRateLimiter({
  maxRequests: DOWNLOAD_RATE_MAX_REQUESTS,
  windowMs: DOWNLOAD_RATE_WINDOW_MS,
});

interface SingleUseTicketRecord {
  exp: number;
  consumed: boolean;
}

// Tracks issued single-use ticket IDs (jti) so each ticket can only be redeemed ONCE
const singleUseTicketRegistry = new Map<string, SingleUseTicketRecord>();

export interface VaultDownloadAuditEvent {
  timestamp: string;
  userId: string;
  assetId: string;
  fileName: string;
  ipHash: string;
  uaHash: string;
  bytes: number;
}

const recentDownloadAuditEvents: VaultDownloadAuditEvent[] = [];

function pruneExpiredTickets(now = Date.now()): void {
  if (singleUseTicketRegistry.size < 250) return;
  for (const [jti, rec] of singleUseTicketRegistry.entries()) {
    if (rec.exp <= now) {
      singleUseTicketRegistry.delete(jti);
    }
  }
}

function hashValue(raw: string): string {
  return crypto
    .createHash('sha256')
    .update(String(raw || '').trim())
    .digest('hex')
    .slice(0, 20);
}

export function checkVaultDownloadTicketRateLimit(
  userId: string,
  clientIp: string
): { allowed: boolean; retryAfterSeconds: number } {
  const ipCheck = vaultDownloadTicketRateLimiter.check(`dl-ip:${clientIp}`);
  if (!ipCheck.allowed) return ipCheck;
  return vaultDownloadTicketRateLimiter.check(`dl-user:${userId}`);
}

export function mintSingleUseDownloadTicket(params: {
  assetId: string;
  userId: string;
  userAgent: string;
}): { ticket: string; expiresAt: number; expiresInSeconds: number } {
  pruneExpiredTickets();
  const now = Date.now();
  const exp = now + DOWNLOAD_TICKET_TTL_MS;
  const jti = crypto.randomBytes(12).toString('hex');
  const uaHash = hashValue(params.userAgent);

  const payload = Buffer.from(
    JSON.stringify({
      jti,
      a: params.assetId,
      u: params.userId,
      uh: uaHash,
      exp,
    }),
    'utf8'
  ).toString('base64url');

  const sig = crypto
    .createHmac('sha256', VAULT_DOWNLOAD_HMAC_SECRET)
    .update(payload)
    .digest('base64url');

  singleUseTicketRegistry.set(jti, { exp, consumed: false });

  return {
    ticket: `${payload}.${sig}`,
    expiresAt: exp,
    expiresInSeconds: Math.round(DOWNLOAD_TICKET_TTL_MS / 1000),
  };
}

export function consumeSingleUseDownloadTicket(params: {
  ticket: string;
  expectedAssetId: string;
  userAgent: string;
}): { valid: boolean; reason?: string; userId?: string; uaHash?: string } {
  const raw = String(params.ticket || '').trim();
  const parts = raw.split('.');
  if (parts.length !== 2) {
    return { valid: false, reason: 'INVALID_OR_EXPIRED_TICKET' };
  }
  const [payload, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', VAULT_DOWNLOAD_HMAC_SECRET)
    .update(payload)
    .digest('base64url');

  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return { valid: false, reason: 'INVALID_OR_EXPIRED_TICKET' };
  }

  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (!parsed || typeof parsed !== 'object') {
      return { valid: false, reason: 'INVALID_OR_EXPIRED_TICKET' };
    }
    const now = Date.now();
    if (!parsed.exp || Number(parsed.exp) < now) {
      if (parsed.jti) singleUseTicketRegistry.delete(String(parsed.jti));
      return { valid: false, reason: 'INVALID_OR_EXPIRED_TICKET' };
    }
    if (String(parsed.a || '') !== params.expectedAssetId) {
      return { valid: false, reason: 'INVALID_OR_EXPIRED_TICKET' };
    }
    const currentUaHash = hashValue(params.userAgent);
    if (String(parsed.uh || '') !== currentUaHash) {
      return { valid: false, reason: 'INVALID_OR_EXPIRED_TICKET' };
    }

    const jti = String(parsed.jti || '');
    if (!jti) {
      return { valid: false, reason: 'INVALID_OR_EXPIRED_TICKET' };
    }

    const existing = singleUseTicketRegistry.get(jti);
    if (existing?.consumed) {
      return { valid: false, reason: 'INVALID_OR_EXPIRED_TICKET' };
    }
    // Atomically mark consumed BEFORE streaming bytes so replays fail immediately
    singleUseTicketRegistry.set(jti, { exp: Number(parsed.exp), consumed: true });
    pruneExpiredTickets(now);

    return {
      valid: true,
      userId: String(parsed.u || 'member'),
      uaHash: currentUaHash,
    };
  } catch {
    return { valid: false, reason: 'INVALID_OR_EXPIRED_TICKET' };
  }
}

export function recordVaultDownloadAudit(params: {
  userId: string;
  asset: VaultAssetManifestEntry;
  clientIp: string;
  uaHash: string;
  bytes: number;
}): void {
  const event: VaultDownloadAuditEvent = {
    timestamp: new Date().toISOString(),
    userId: params.userId,
    assetId: params.asset.assetId,
    fileName: params.asset.downloadFileName,
    ipHash: hashValue(params.clientIp),
    uaHash: params.uaHash,
    bytes: params.bytes,
  };

  recentDownloadAuditEvents.push(event);
  if (recentDownloadAuditEvents.length > 200) {
    recentDownloadAuditEvents.splice(0, recentDownloadAuditEvents.length - 200);
  }

  console.info('[VaultDownloadAudit]', JSON.stringify(event));

  // Best-effort local audit log append (non-fatal on read-only serverless filesystems)
  try {
    const logPath = path.resolve(process.cwd(), 'data/vault_download_audit.log');
    if (fs.existsSync(path.dirname(logPath))) {
      fs.appendFile(logPath, `${JSON.stringify(event)}\n`, () => {});
    }
  } catch {
    // Ignore on read-only serverless runtime
  }
}

export function streamProtectedVaultDownload(
  req: Request,
  res: Response,
  asset: VaultAssetManifestEntry,
  auditContext: { userId: string; clientIp: string; uaHash: string }
): void {
  applyHardenedVaultHeaders(res);

  const filePath = resolveVaultAssetFilePath(asset);
  if (!filePath) {
    res.status(404).json({
      success: false,
      code: 'ASSET_NOT_FOUND',
      error: 'Requested vault asset is temporarily unavailable.',
    });
    return;
  }

  let stat: fs.Stats;
  try {
    stat = fs.statSync(filePath);
  } catch {
    res.status(404).json({
      success: false,
      code: 'ASSET_NOT_FOUND',
      error: 'Requested vault asset is temporarily unavailable.',
    });
    return;
  }

  recordVaultDownloadAudit({
    userId: auditContext.userId,
    asset,
    clientIp: auditContext.clientIp,
    uaHash: auditContext.uaHash,
    bytes: stat.size,
  });

  const safeDownloadName = asset.downloadFileName.replace(/[^A-Za-z0-9._-]/g, '_');
  res.status(200);
  res.setHeader('Content-Type', asset.mimeType);
  res.setHeader('Content-Length', String(stat.size));
  res.setHeader('Content-Disposition', `attachment; filename="${safeDownloadName}"`);

  const readStream = fs.createReadStream(filePath);
  readStream.on('error', () => {
    if (!res.headersSent) {
      res.status(500).json({
        success: false,
        code: 'STREAM_ERROR',
        error: 'Unable to deliver protected vault download.',
      });
    } else {
      res.destroy();
    }
  });
  req.on('close', () => {
    readStream.destroy();
  });
  readStream.pipe(res);
}

export { findVaultAsset, resolveVaultAssetFilePath };
