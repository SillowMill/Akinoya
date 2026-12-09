/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import fs from 'fs';
import path from 'path';

/**
 * High-Volume Server Resilience, Concurrency Control & Caching Engine
 *
 * Zero-dependency primitives engineered to keep `sillowmill.com` responsive and
 * fault-tolerant under 50+ simultaneous requests and burst traffic:
 *  - ConcurrencyLimiter: bounded semaphore + queue ceiling + acquire timeout
 *  - KeyedMutex: per-key serialized execution (eliminates read-modify-write races)
 *  - InFlightCoalescer: single-flight deduplication for concurrent identical queries
 *  - TtlCache: bounded LRU + TTL cache with exact/prefix invalidation
 *  - SlidingWindowRateLimiter: lightweight per-IP/route burst protection
 *  - fetchWithTimeoutAndRetry: AbortController timeouts + jittered exponential backoff
 *  - atomicWriteJsonFileSync: crash-safe temp-file rename writes
 */

export class QueueSaturatedError extends Error {
  readonly code = 'QUEUE_SATURATED';
  readonly httpStatus = 503;
  readonly retryAfterSeconds: number;

  constructor(name: string, retryAfterSeconds = 2) {
    super(`[Resilience:${name}] Service temporarily at capacity; please retry shortly.`);
    this.name = 'QueueSaturatedError';
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

export class OperationTimeoutError extends Error {
  readonly code = 'OPERATION_TIMEOUT';
  readonly httpStatus = 504;

  constructor(label: string, timeoutMs: number) {
    super(`[Resilience:${label}] Timed out after ${timeoutMs}ms.`);
    this.name = 'OperationTimeoutError';
  }
}

export interface ConcurrencyLimiterStats {
  name: string;
  active: number;
  queued: number;
  maxConcurrent: number;
  maxQueue: number;
  totalExecuted: number;
  totalRejected: number;
}

/**
 * Bounded concurrency semaphore with queue cap and acquire timeout.
 * Prevents external APIs (Google Sheets, Resend, Fal CDN proxy, Supabase) from being
 * overwhelmed when 50+ requests arrive simultaneously.
 */
export class ConcurrencyLimiter {
  private readonly name: string;
  private readonly maxConcurrent: number;
  private readonly maxQueue: number;
  private readonly acquireTimeoutMs: number;
  private active = 0;
  private totalExecuted = 0;
  private totalRejected = 0;
  private readonly queue: Array<{
    resolve: () => void;
    reject: (err: Error) => void;
    timer: ReturnType<typeof setTimeout>;
  }> = [];

  constructor(options: {
    name: string;
    maxConcurrent: number;
    maxQueue?: number;
    acquireTimeoutMs?: number;
  }) {
    this.name = options.name;
    this.maxConcurrent = Math.max(1, options.maxConcurrent);
    this.maxQueue = Math.max(1, options.maxQueue ?? 100);
    this.acquireTimeoutMs = Math.max(250, options.acquireTimeoutMs ?? 12000);
  }

  private acquire(): Promise<void> {
    if (this.active < this.maxConcurrent) {
      this.active++;
      return Promise.resolve();
    }

    if (this.queue.length >= this.maxQueue) {
      this.totalRejected++;
      return Promise.reject(new QueueSaturatedError(this.name, 2));
    }

    return new Promise<void>((resolve, reject) => {
      const entry: {
        resolve: () => void;
        reject: (err: Error) => void;
        timer: ReturnType<typeof setTimeout>;
      } = {
        resolve,
        reject,
        timer: setTimeout(() => {
          const idx = this.queue.indexOf(entry);
          if (idx >= 0) this.queue.splice(idx, 1);
          this.totalRejected++;
          reject(new QueueSaturatedError(this.name, 2));
        }, this.acquireTimeoutMs),
      };
      this.queue.push(entry);
    });
  }

  private release(): void {
    this.active = Math.max(0, this.active - 1);
    const next = this.queue.shift();
    if (next) {
      clearTimeout(next.timer);
      this.active++;
      next.resolve();
    }
  }

  async run<T>(fn: () => Promise<T>): Promise<T> {
    await this.acquire();
    this.totalExecuted++;
    try {
      return await fn();
    } finally {
      this.release();
    }
  }

  getStats(): ConcurrencyLimiterStats {
    return {
      name: this.name,
      active: this.active,
      queued: this.queue.length,
      maxConcurrent: this.maxConcurrent,
      maxQueue: this.maxQueue,
      totalExecuted: this.totalExecuted,
      totalRejected: this.totalRejected,
    };
  }
}

/**
 * Per-key asynchronous mutex / write queue.
 * Guarantees operations sharing the same key (e.g. a Google Sheet tab or a user account email)
 * execute strictly serially with zero read-modify-write races or duplicate row insertions.
 */
export class KeyedMutex {
  private readonly chains = new Map<string, Promise<unknown>>();

  async run<T>(key: string, fn: () => Promise<T>): Promise<T> {
    const normKey = String(key || 'default');
    const prev = this.chains.get(normKey) || Promise.resolve();

    let releaseNext!: () => void;
    const gate = new Promise<void>((resolve) => {
      releaseNext = resolve;
    });

    const tail = prev.catch(() => undefined).then(() => gate);
    this.chains.set(normKey, tail);

    await prev.catch(() => undefined);
    try {
      return await fn();
    } finally {
      releaseNext();
      if (this.chains.get(normKey) === tail) {
        this.chains.delete(normKey);
      }
    }
  }

  getActiveKeysCount(): number {
    return this.chains.size;
  }
}

/**
 * Single-flight in-flight request coalescer.
 * When 50 simultaneous requests ask for the same key (e.g. `/api/dossier/submissions`
 * or `/api/media/proxy?url=...`), only ONE underlying fetch/computation runs and all 50
 * await the shared promise.
 */
export class InFlightCoalescer {
  private readonly inFlight = new Map<string, Promise<unknown>>();
  private totalCoalesced = 0;

  async run<T>(key: string, fn: () => Promise<T>): Promise<T> {
    const existing = this.inFlight.get(key) as Promise<T> | undefined;
    if (existing) {
      this.totalCoalesced++;
      return existing;
    }

    let promise!: Promise<T>;
    promise = (async () => {
      try {
        return await fn();
      } finally {
        if (this.inFlight.get(key) === promise) {
          this.inFlight.delete(key);
        }
      }
    })();

    this.inFlight.set(key, promise);
    return promise;
  }

  getStats() {
    return {
      inFlightCount: this.inFlight.size,
      totalCoalesced: this.totalCoalesced,
    };
  }
}

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
  sizeBytes: number;
}

/**
 * Bounded LRU + TTL in-memory cache with optional byte ceiling and prefix invalidation.
 */
export class TtlCache<T = unknown> {
  private readonly store = new Map<string, CacheEntry<T>>();
  private readonly maxEntries: number;
  private readonly maxBytes: number;
  private readonly defaultTtlMs: number;
  private currentBytes = 0;
  private hits = 0;
  private misses = 0;

  constructor(options?: { maxEntries?: number; maxBytes?: number; defaultTtlMs?: number }) {
    this.maxEntries = Math.max(1, options?.maxEntries ?? 250);
    this.maxBytes = Math.max(0, options?.maxBytes ?? 0);
    this.defaultTtlMs = Math.max(250, options?.defaultTtlMs ?? 10000);
  }

  get(key: string): T | undefined {
    const entry = this.store.get(key);
    if (!entry) {
      this.misses++;
      return undefined;
    }
    if (Date.now() > entry.expiresAt) {
      this.delete(key);
      this.misses++;
      return undefined;
    }
    // Refresh LRU order
    this.store.delete(key);
    this.store.set(key, entry);
    this.hits++;
    return entry.value;
  }

  set(key: string, value: T, ttlMs?: number, sizeBytes = 0): void {
    if (this.maxBytes > 0 && sizeBytes > this.maxBytes) {
      return;
    }
    if (this.store.has(key)) {
      this.delete(key);
    }

    while (
      this.store.size >= this.maxEntries ||
      (this.maxBytes > 0 && this.currentBytes + sizeBytes > this.maxBytes && this.store.size > 0)
    ) {
      const oldestKey = this.store.keys().next().value;
      if (oldestKey === undefined) break;
      this.delete(oldestKey);
    }

    const ttl = Math.max(250, ttlMs ?? this.defaultTtlMs);
    this.store.set(key, {
      value,
      expiresAt: Date.now() + ttl,
      sizeBytes,
    });
    this.currentBytes += sizeBytes;
  }

  delete(key: string): void {
    const entry = this.store.get(key);
    if (entry) {
      this.currentBytes = Math.max(0, this.currentBytes - entry.sizeBytes);
      this.store.delete(key);
    }
  }

  invalidatePrefix(prefix: string): void {
    for (const key of Array.from(this.store.keys())) {
      if (key.startsWith(prefix)) {
        this.delete(key);
      }
    }
  }

  clear(): void {
    this.store.clear();
    this.currentBytes = 0;
  }

  getStats() {
    return {
      entries: this.store.size,
      bytes: this.currentBytes,
      hits: this.hits,
      misses: this.misses,
    };
  }
}

/**
 * Lightweight sliding-window rate limiter per client IP / route bucket.
 * Protects against abusive floods while allowing legitimate 50+ concurrent bursts cleanly.
 */
export class SlidingWindowRateLimiter {
  private readonly buckets = new Map<string, number[]>();
  private readonly maxRequests: number;
  private readonly windowMs: number;
  private readonly maxTrackedKeys: number;

  constructor(options: { maxRequests: number; windowMs: number; maxTrackedKeys?: number }) {
    this.maxRequests = Math.max(1, options.maxRequests);
    this.windowMs = Math.max(1000, options.windowMs);
    this.maxTrackedKeys = Math.max(50, options.maxTrackedKeys ?? 2000);
  }

  check(key: string): { allowed: boolean; remaining: number; retryAfterSeconds: number } {
    const now = Date.now();
    const cutoff = now - this.windowMs;
    const prev = this.buckets.get(key) || [];
    const recent = prev.filter((ts) => ts > cutoff);

    if (recent.length >= this.maxRequests) {
      this.buckets.set(key, recent);
      const oldest = recent[0] || now;
      const retryAfterMs = Math.max(1000, oldest + this.windowMs - now);
      return {
        allowed: false,
        remaining: 0,
        retryAfterSeconds: Math.ceil(retryAfterMs / 1000),
      };
    }

    recent.push(now);
    this.buckets.set(key, recent);

    if (this.buckets.size > this.maxTrackedKeys) {
      const oldestKey = this.buckets.keys().next().value;
      if (oldestKey) this.buckets.delete(oldestKey);
    }

    return {
      allowed: true,
      remaining: Math.max(0, this.maxRequests - recent.length),
      retryAfterSeconds: 0,
    };
  }
}

/**
 * Races an async operation against a hard timeout without leaking dangling timers.
 */
export async function withTimeout<T>(
  promise: Promise<T>,
  timeoutMs: number,
  label = 'operation'
): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<T>((_resolve, reject) => {
        timer = setTimeout(() => reject(new OperationTimeoutError(label, timeoutMs)), timeoutMs);
      }),
    ]);
  } finally {
    if (timer !== undefined) clearTimeout(timer);
  }
}

function isTransientHttpStatus(status: number): boolean {
  return status === 408 || status === 425 || status === 429 || status === 500 || status === 502 || status === 503 || status === 504;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Fetch wrapper with strict per-attempt AbortController timeout and exponential
 * jittered backoff retries on transient HTTP errors (429 / 5xx) or network aborts.
 */
export async function fetchWithTimeoutAndRetry(
  url: string,
  init: RequestInit = {},
  options?: {
    timeoutMs?: number;
    maxRetries?: number;
    baseDelayMs?: number;
    maxDelayMs?: number;
    label?: string;
  }
): Promise<Response> {
  const timeoutMs = Math.max(500, options?.timeoutMs ?? 8000);
  const maxRetries = Math.max(0, options?.maxRetries ?? 2);
  const baseDelayMs = Math.max(50, options?.baseDelayMs ?? 300);
  const maxDelayMs = Math.max(baseDelayMs, options?.maxDelayMs ?? 3000);
  const label = options?.label || 'fetch';

  let lastError: unknown = null;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetch(url, {
        ...init,
        signal: controller.signal,
      });

      if (!isTransientHttpStatus(response.status) || attempt === maxRetries) {
        return response;
      }

      // Respect Retry-After header when upstream signals rate-limit backoff (capped cleanly)
      const retryAfterHeader = response.headers.get('retry-after');
      const retryAfterSec = retryAfterHeader ? Number(retryAfterHeader) : NaN;
      const computedDelay = Number.isFinite(retryAfterSec) && retryAfterSec > 0
        ? Math.min(maxDelayMs, retryAfterSec * 1000)
        : Math.min(maxDelayMs, baseDelayMs * Math.pow(2, attempt) + Math.floor(Math.random() * 180));

      // Drain body cleanly so underlying socket can be reused
      await response.text().catch(() => '');
      console.warn(
        `[Resilience:${label}] Transient HTTP ${response.status} on attempt ${attempt + 1}/${maxRetries + 1}; retrying in ${computedDelay}ms`
      );
      await sleep(computedDelay);
    } catch (err: any) {
      lastError = err;
      if (attempt === maxRetries) {
        throw err;
      }
      const delay = Math.min(maxDelayMs, baseDelayMs * Math.pow(2, attempt) + Math.floor(Math.random() * 180));
      console.warn(
        `[Resilience:${label}] Transient error (${err?.name || err?.message || 'network'}) on attempt ${attempt + 1}/${maxRetries + 1}; retrying in ${delay}ms`
      );
      await sleep(delay);
    } finally {
      clearTimeout(timer);
    }
  }

  throw lastError instanceof Error ? lastError : new Error(`[Resilience:${label}] Request failed`);
}

/**
 * Crash-safe atomic file write via unique temp sibling + renameSync.
 * Eliminates truncated/corrupted JSON stores under rapid concurrent writes.
 */
export function atomicWriteFileSync(targetFile: string, content: string): boolean {
  const dir = path.dirname(targetFile);
  const tmpFile = `${targetFile}.${process.pid}.${Date.now()}.${Math.random().toString(36).slice(2, 8)}.tmp`;
  try {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(tmpFile, content, 'utf8');
    fs.renameSync(tmpFile, targetFile);
    return true;
  } catch {
    try {
      if (fs.existsSync(tmpFile)) fs.unlinkSync(tmpFile);
    } catch {}
    return false;
  }
}

// ─── Shared Server Singletons ─────────────────────────────────────────────────
export const dossierReadCache = new TtlCache<unknown>({ maxEntries: 300, defaultTtlMs: 10000 });
export const dossierReadCoalescer = new InFlightCoalescer();
export const accountWriteMutex = new KeyedMutex();

export const mediaProxyLimiter = new ConcurrencyLimiter({
  name: 'media-proxy',
  maxConcurrent: 12,
  maxQueue: 80,
  acquireTimeoutMs: 10000,
});
export const mediaProxyCoalescer = new InFlightCoalescer();
export const mediaProxyByteCache = new TtlCache<{
  contentType: string;
  buffer: Buffer;
}>({
  maxEntries: 64,
  maxBytes: 24 * 1024 * 1024, // 24 MB ceiling for hot Story Card / 4K images
  defaultTtlMs: 5 * 60 * 1000,
});

export const resendApiLimiter = new ConcurrencyLimiter({
  name: 'resend-email',
  maxConcurrent: 5,
  maxQueue: 60,
  acquireTimeoutMs: 8000,
});

export const stripeReadLimiter = new ConcurrencyLimiter({
  name: 'stripe-read',
  maxConcurrent: 6,
  maxQueue: 60,
  acquireTimeoutMs: 8000,
});
export const stripeVerifyCache = new TtlCache<{ verified: boolean; orderId?: string; source?: string }>({
  maxEntries: 300,
  defaultTtlMs: 15000,
});
export const stripeVerifyCoalescer = new InFlightCoalescer();

export const loungeReadCache = new TtlCache<unknown>({ maxEntries: 120, defaultTtlMs: 4000 });
export const loungeReadCoalescer = new InFlightCoalescer();
export const loungeWriteMutex = new KeyedMutex();

/**
 * Invalidates all dossier / vote / inventory / lounge read caches immediately upon state mutation.
 */
export function invalidateDossierCaches(scope: 'all' | 'submissions' | 'votes' | 'inventory' | 'lounge' = 'all'): void {
  if (scope === 'lounge') {
    loungeReadCache.clear();
    return;
  }
  if (scope === 'all') {
    dossierReadCache.clear();
    loungeReadCache.clear();
    return;
  }
  dossierReadCache.invalidatePrefix(`${scope}:`);
}
