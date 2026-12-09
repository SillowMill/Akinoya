import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

/**
 * EXCLUSIVE CENTRALE MASTER SHEET CONFIGURATION
 * Target: "Sillow Mill — Centrale Master Sheet (Werelden, Wallpapers & Boekhouding)"
 * All live website traffic (Worlds, Wallpapers, Bookkeeping/Stripe, Contacts) routes
 * exclusively to this single spreadsheet. Zero writes to legacy test spreadsheets.
 */
export const CENTRALE_MASTER_SPREADSHEET_ID =
  process.env.GOOGLE_SHEETS_SPREADSHEET_ID || '1n_bJyZPepcw7toPN4O43OE9wOrfazp-oFR5M0CPogA4';

// Legacy constant aliases all locked to the exclusive Centrale Master Sheet
export const SPREADSHEET_ID = CENTRALE_MASTER_SPREADSHEET_ID;
export const WHITELIST_SPREADSHEET_ID = CENTRALE_MASTER_SPREADSHEET_ID;
export const PRELAUNCH_SPREADSHEET_ID = CENTRALE_MASTER_SPREADSHEET_ID;
export const ORDERS_SHIPPING_SPREADSHEET_ID = CENTRALE_MASTER_SPREADSHEET_ID;

export const MASTER_TABS = {
  WORLDS: '01_Wereldregistraties',
  WALLPAPERS: '02_Wallpaper_Packs',
  ACCOUNTING: '03_Boekhouding_Verkopen',
  DASHBOARD: '04_Financieel_Dashboard',
  CONTACTS: '05_Alle_Contacten_Master',
};

export const CONTACT_SOURCES = {
  WORLD: 'Create Your World',
  WALLPAPER: 'Wallpaper Pack',
  SALE: 'Aankoop / Boekhouding',
};

export const OFFICIAL_RELEASE_CUTOFF_ISO = '2027-01-09T00:00:00Z';

/**
 * Classifies every registration/contact into:
 * - "Early Access / Friends & Family" before 2027-01-09T00:00:00Z
 * - "Publiek / Klant" from 2027-01-09T00:00:00Z onward
 */
export function computeSegmentType(dateInput, explicitSegment) {
  if (explicitSegment && String(explicitSegment).trim()) {
    return String(explicitSegment).trim();
  }
  const d = dateInput ? new Date(dateInput) : new Date();
  const cutoff = new Date(OFFICIAL_RELEASE_CUTOFF_ISO);
  if (!Number.isNaN(d.getTime()) && d.getTime() < cutoff.getTime()) {
    return 'Early Access / Friends & Family';
  }
  return 'Publiek / Klant';
}

function isAdminResetStatus(statusStr) {
  return String(statusStr || '').trim().toLowerCase().startsWith('gereset');
}

let _cachedAccessToken = null;
let _tokenExpiresAt = 0;
let _inFlightTokenPromise = null;

// ─── High-Volume Resilience: Concurrency Limiter, Tab Write Locks & Read Cache ─
const MAX_SHEETS_CONCURRENT = 4;
const MAX_SHEETS_QUEUE = 80;
const SHEETS_ACQUIRE_TIMEOUT_MS = 10000;
const SHEETS_HTTP_TIMEOUT_MS = 8000;
const SHEETS_READ_CACHE_TTL_MS = 8000;

let _sheetsActive = 0;
let _sheetsTotalRequests = 0;
let _sheetsTotalRetries = 0;
let _sheetsTotalRejected = 0;
let _sheetsCacheHits = 0;
let _sheetsCoalescedReads = 0;
const _sheetsWaitQueue = [];
const _tabWriteChains = new Map();
const _sheetReadCache = new Map(); // key -> { value, expiresAt }
const _sheetReadInFlight = new Map(); // key -> Promise
const _writeIdempotencyInFlight = new Map(); // key -> Promise

function _sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function _isRetryableSheetsStatus(status, errText = '') {
  if (status === 408 || status === 429 || status === 500 || status === 502 || status === 503 || status === 504) {
    return true;
  }
  const lower = String(errText || '').toLowerCase();
  return (
    lower.includes('quota') ||
    lower.includes('rate_limit') ||
    lower.includes('rate limit') ||
    lower.includes('resource_exhausted') ||
    lower.includes('backend error') ||
    lower.includes('internal error')
  );
}

function _acquireSheetsSlot() {
  if (_sheetsActive < MAX_SHEETS_CONCURRENT) {
    _sheetsActive++;
    return Promise.resolve();
  }
  if (_sheetsWaitQueue.length >= MAX_SHEETS_QUEUE) {
    _sheetsTotalRejected++;
    return Promise.reject(new Error('SHEETS_QUEUE_SATURATED'));
  }
  return new Promise((resolve, reject) => {
    const entry = {
      resolve,
      reject,
      timer: setTimeout(() => {
        const idx = _sheetsWaitQueue.indexOf(entry);
        if (idx >= 0) _sheetsWaitQueue.splice(idx, 1);
        _sheetsTotalRejected++;
        reject(new Error('SHEETS_QUEUE_TIMEOUT'));
      }, SHEETS_ACQUIRE_TIMEOUT_MS),
    };
    _sheetsWaitQueue.push(entry);
  });
}

function _releaseSheetsSlot() {
  _sheetsActive = Math.max(0, _sheetsActive - 1);
  const next = _sheetsWaitQueue.shift();
  if (next) {
    clearTimeout(next.timer);
    _sheetsActive++;
    next.resolve();
  }
}

async function _runWithSheetsLimiter(fn) {
  await _acquireSheetsSlot();
  _sheetsTotalRequests++;
  try {
    return await fn();
  } finally {
    _releaseSheetsSlot();
  }
}

/**
 * Serializes read-modify-write operations on a specific Master Sheet tab so
 * concurrent registrations/orders NEVER overwrite the same row or append duplicates.
 */
async function withTabWriteLock(tabName, fn) {
  const key = String(tabName || 'default');
  const prev = _tabWriteChains.get(key) || Promise.resolve();
  let releaseNext;
  const gate = new Promise((resolve) => {
    releaseNext = resolve;
  });
  const tail = prev.catch(() => undefined).then(() => gate);
  _tabWriteChains.set(key, tail);

  await prev.catch(() => undefined);
  try {
    return await fn();
  } finally {
    releaseNext();
    if (_tabWriteChains.get(key) === tail) {
      _tabWriteChains.delete(key);
    }
  }
}

/**
 * Coalesces identical concurrent writes (e.g., rapid double-click or webhook retry)
 * onto the same promise so we never write duplicate rows or burn double quota.
 */
async function withWriteIdempotency(key, fn) {
  if (!key) return fn();
  const existing = _writeIdempotencyInFlight.get(key);
  if (existing) {
    return existing;
  }
  const promise = (async () => {
    try {
      return await fn();
    } finally {
      if (_writeIdempotencyInFlight.get(key) === promise) {
        _writeIdempotencyInFlight.delete(key);
      }
    }
  })();
  _writeIdempotencyInFlight.set(key, promise);
  return promise;
}

function invalidateSheetReadCacheForTab(tabName) {
  if (!tabName) {
    _sheetReadCache.clear();
    return;
  }
  const prefix = `${tabName}!`;
  for (const key of Array.from(_sheetReadCache.keys())) {
    if (key.includes(prefix)) {
      _sheetReadCache.delete(key);
    }
  }
}

async function _fetchGoogleWithRetry(url, init = {}, label = 'sheets') {
  const maxRetries = 2;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), SHEETS_HTTP_TIMEOUT_MS);
    try {
      const res = await fetch(url, { ...init, signal: controller.signal });
      if (res.ok || attempt === maxRetries) {
        return res;
      }
      const errText = await res.text().catch(() => '');
      if (res.status === 401 && attempt === 0) {
        // Token expired/revoked mid-flight — invalidate token cache once and retry cleanly
        _cachedAccessToken = null;
        _tokenExpiresAt = 0;
        return new Response(errText, { status: 401, statusText: 'Unauthorized' });
      }
      if (!_isRetryableSheetsStatus(res.status, errText)) {
        return new Response(errText, { status: res.status, statusText: res.statusText });
      }
      _sheetsTotalRetries++;
      const delayMs = Math.min(2500, 350 * Math.pow(2, attempt) + Math.floor(Math.random() * 200));
      console.warn(
        `[MasterSheet:${label}] Transient HTTP ${res.status} (attempt ${attempt + 1}/${maxRetries + 1}); backing off ${delayMs}ms`
      );
      await _sleep(delayMs);
    } catch (err) {
      if (attempt === maxRetries) {
        throw err;
      }
      _sheetsTotalRetries++;
      const delayMs = Math.min(2500, 350 * Math.pow(2, attempt) + Math.floor(Math.random() * 200));
      console.warn(
        `[MasterSheet:${label}] Network/timeout (${err?.name || err?.message}) on attempt ${attempt + 1}/${maxRetries + 1}; retrying in ${delayMs}ms`
      );
      await _sleep(delayMs);
    } finally {
      clearTimeout(timer);
    }
  }
  throw new Error(`SHEETS_FETCH_EXHAUSTED:${label}`);
}

export function getMasterSheetResilienceStats() {
  return {
    activeRequests: _sheetsActive,
    queuedRequests: _sheetsWaitQueue.length,
    maxConcurrent: MAX_SHEETS_CONCURRENT,
    activeTabLocks: _tabWriteChains.size,
    readCacheEntries: _sheetReadCache.size,
    inFlightReads: _sheetReadInFlight.size,
    totalRequests: _sheetsTotalRequests,
    totalRetries: _sheetsTotalRetries,
    totalRejected: _sheetsTotalRejected,
    cacheHits: _sheetsCacheHits,
    coalescedReads: _sheetsCoalescedReads,
  };
}

function sanitizePrivateKey(rawKey) {
  if (!rawKey) return '';
  let key = String(rawKey).trim();
  if ((key.startsWith('"') && key.endsWith('"')) || (key.startsWith("'") && key.endsWith("'"))) {
    key = key.slice(1, -1);
  }
  return key.replace(/\\n/g, '\n');
}

function createServiceAccountJwt(clientEmail, privateKey) {
  const now = Math.floor(Date.now() / 1000);
  const header = { alg: 'RS256', typ: 'JWT' };
  const payload = {
    iss: clientEmail,
    scope: 'https://www.googleapis.com/auth/spreadsheets',
    aud: 'https://oauth2.googleapis.com/token',
    exp: now + 3600,
    iat: now,
  };
  const encodedHeader = Buffer.from(JSON.stringify(header)).toString('base64url');
  const encodedPayload = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const unsignedToken = `${encodedHeader}.${encodedPayload}`;
  const signer = crypto.createSign('RSA-SHA256');
  signer.update(unsignedToken);
  const signature = signer.sign(sanitizePrivateKey(privateKey), 'base64url');
  return `${unsignedToken}.${signature}`;
}

async function getServiceAccountAccessToken(clientEmail, privateKey) {
  try {
    const jwt = createServiceAccountJwt(clientEmail, privateKey);
    const params = new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion: jwt,
    });
    const res = await _fetchGoogleWithRetry(
      'https://oauth2.googleapis.com/token',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: params,
      },
      'sa-oauth'
    );
    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      console.warn('[MasterSheet] Service account auth failed:', res.status, errText);
      return null;
    }
    const data = await res.json();
    return { accessToken: data.access_token, expiresIn: data.expires_in || 3600 };
  } catch (err) {
    console.warn('[MasterSheet] Service account JWT error:', err);
    return null;
  }
}

function cleanEnvValue(val) {
  if (!val) return '';
  return String(val).replace(/^["']|["']$/g, '').trim();
}

function getOAuthCredentials() {
  let clientId = cleanEnvValue(process.env.GOOGLE_SHEETS_CLIENT_ID);
  let clientSecret = cleanEnvValue(process.env.GOOGLE_SHEETS_CLIENT_SECRET);
  let refreshToken = cleanEnvValue(process.env.GOOGLE_SHEETS_REFRESH_TOKEN);

  if (!clientId || !clientSecret || !refreshToken) {
    const envFiles = [
      path.resolve(process.cwd(), '.env.vercel'),
      path.resolve(process.cwd(), '.env.production.local'),
      path.resolve(process.cwd(), '.env.local'),
      path.resolve(process.cwd(), '.env'),
    ];
    for (const envPath of envFiles) {
      try {
        if (fs.existsSync(envPath)) {
          const content = fs.readFileSync(envPath, 'utf8');
          for (const line of content.split(/\r?\n/)) {
            const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
            if (!match) continue;
            const key = match[1];
            const val = cleanEnvValue(match[2]);
            if (key === 'GOOGLE_SHEETS_CLIENT_ID' && !clientId) clientId = val;
            if (key === 'GOOGLE_SHEETS_CLIENT_SECRET' && !clientSecret) clientSecret = val;
            if (key === 'GOOGLE_SHEETS_REFRESH_TOKEN' && !refreshToken) refreshToken = val;
          }
          if (clientId && clientSecret && refreshToken) break;
        }
      } catch {}
    }
  }

  return { clientId, clientSecret, refreshToken };
}

export async function getAccessToken() {
  if (process.env.DISABLE_GOOGLE_SHEETS_SYNC === 'true') {
    return null;
  }
  const now = Date.now();
  if (_cachedAccessToken && now < _tokenExpiresAt - 60000) {
    return _cachedAccessToken;
  }

  // Coalesce concurrent cold-start token refreshes so 50 requests trigger 1 OAuth call
  if (_inFlightTokenPromise) {
    return _inFlightTokenPromise;
  }

  _inFlightTokenPromise = (async () => {
    try {
      const clientEmail = cleanEnvValue(process.env.GOOGLE_SHEETS_CLIENT_EMAIL);
      const privateKey = process.env.GOOGLE_SHEETS_PRIVATE_KEY;
      if (clientEmail && privateKey) {
        const saAuth = await getServiceAccountAccessToken(clientEmail, privateKey);
        if (saAuth?.accessToken) {
          _cachedAccessToken = saAuth.accessToken;
          _tokenExpiresAt = Date.now() + saAuth.expiresIn * 1000;
          return _cachedAccessToken;
        }
      }

      const { clientId, clientSecret, refreshToken } = getOAuthCredentials();
      if (!clientId || !clientSecret || !refreshToken) {
        console.warn('[MasterSheet] Missing Google Sheets OAuth credentials.');
        return null;
      }

      const params = new URLSearchParams({
        client_id: clientId,
        client_secret: clientSecret,
        refresh_token: refreshToken,
        grant_type: 'refresh_token',
      });
      const res = await _fetchGoogleWithRetry(
        'https://oauth2.googleapis.com/token',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: params,
        },
        'oauth-refresh'
      );
      if (!res.ok) {
        const errText = await res.text().catch(() => '');
        console.warn('[MasterSheet] OAuth token refresh failed:', res.status, errText);
        return null;
      }
      const data = await res.json();
      _cachedAccessToken = data.access_token;
      _tokenExpiresAt = Date.now() + (data.expires_in || 3600) * 1000;
      return _cachedAccessToken;
    } catch (err) {
      console.warn('[MasterSheet] OAuth refresh exception:', err?.message || err);
      return null;
    } finally {
      _inFlightTokenPromise = null;
    }
  })();

  return _inFlightTokenPromise;
}

function getTargetSpreadsheetId() {
  return cleanEnvValue(process.env.GOOGLE_SHEETS_SPREADSHEET_ID) || CENTRALE_MASTER_SPREADSHEET_ID;
}

function formatReadableTimestamp(input) {
  const d = input ? new Date(input) : new Date();
  if (Number.isNaN(d.getTime())) return new Date().toISOString().replace('T', ' ').slice(0, 19);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())}`;
}

function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}

function safeCell(val, fallback = '') {
  if (val === null || val === undefined) return fallback;
  const s = String(val).trim();
  // Guard against accidental spreadsheet formula injection from untrusted user text
  if (s && /^[=+\-@]/.test(s)) {
    return `'${s}`;
  }
  return s || fallback;
}

async function sheetsGetValues(range, valueRenderOption = 'UNFORMATTED_VALUE', options = {}) {
  const bypassCache = Boolean(options?.bypassCache);
  const spreadsheetId = getTargetSpreadsheetId();
  const cacheKey = `${spreadsheetId}:${range}:${valueRenderOption}`;

  if (!bypassCache) {
    const cached = _sheetReadCache.get(cacheKey);
    if (cached && Date.now() < cached.expiresAt) {
      _sheetsCacheHits++;
      return cached.value;
    }
    const inFlight = _sheetReadInFlight.get(cacheKey);
    if (inFlight) {
      _sheetsCoalescedReads++;
      return inFlight;
    }
  }

  const execute = async () => {
    try {
      const token = await getAccessToken();
      if (!token) return { ok: false, error: 'NO_ACCESS_TOKEN', values: [] };
      const url = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodeURIComponent(range)}?valueRenderOption=${valueRenderOption}`;
      const res = await _runWithSheetsLimiter(() =>
        _fetchGoogleWithRetry(
          url,
          { headers: { Authorization: `Bearer ${token}` } },
          `GET:${range.split('!')[0]}`
        )
      );
      if (!res.ok) {
        const errText = await res.text().catch(() => '');
        console.warn(`[MasterSheet] GET ${range} failed:`, res.status, errText.slice(0, 220));
        return { ok: false, status: res.status, error: errText || `HTTP_${res.status}`, values: [] };
      }
      const data = await res.json();
      const result = { ok: true, values: Array.isArray(data.values) ? data.values : [] };
      _sheetReadCache.set(cacheKey, { value: result, expiresAt: Date.now() + SHEETS_READ_CACHE_TTL_MS });
      return result;
    } catch (err) {
      console.warn(`[MasterSheet] GET ${range} exception:`, err?.message || err);
      return { ok: false, error: err?.message || 'SHEETS_GET_ERROR', values: [] };
    }
  };

  if (bypassCache) {
    return execute();
  }

  const promise = execute().finally(() => {
    if (_sheetReadInFlight.get(cacheKey) === promise) {
      _sheetReadInFlight.delete(cacheKey);
    }
  });
  _sheetReadInFlight.set(cacheKey, promise);
  return promise;
}

async function sheetsBatchUpdateValues(dataEntries, valueInputOption = 'USER_ENTERED') {
  try {
    const token = await getAccessToken();
    if (!token) return { ok: false, error: 'NO_ACCESS_TOKEN' };
    const spreadsheetId = getTargetSpreadsheetId();
    const url = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values:batchUpdate`;
    const res = await _runWithSheetsLimiter(() =>
      _fetchGoogleWithRetry(
        url,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            valueInputOption,
            data: dataEntries,
          }),
        },
        'batchUpdate'
      )
    );
    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      console.warn('[MasterSheet] batchUpdate failed:', res.status, errText.slice(0, 220));
      return { ok: false, status: res.status, error: errText || `HTTP_${res.status}` };
    }
    const data = await res.json();

    // Immediately invalidate cached reads for every tab modified in this batch
    const touchedTabs = new Set(
      (dataEntries || [])
        .map((entry) => String(entry?.range || '').split('!')[0])
        .filter(Boolean)
    );
    for (const tab of touchedTabs) {
      invalidateSheetReadCacheForTab(tab);
    }

    return { ok: true, data };
  } catch (err) {
    console.warn('[MasterSheet] batchUpdate exception:', err?.message || err);
    return { ok: false, error: err?.message || 'SHEETS_BATCH_UPDATE_ERROR' };
  }
}

// =============================================================================
// 5. MASTER CONTACTS TAB (`05_Alle_Contacten_Master`, Header Row 8, Data Row 9+)
// Cols: A:Contact_ID, B:Datum, C:Naam, D:Email, E:Bron_Type, F:Product_Of_Planeet, G:Status, H:Segment_Type
// =============================================================================
export async function upsertContactToMasterSheet({
  contactId,
  date,
  name,
  email,
  sourceType,
  productOrPlanet,
  status,
  segmentType,
} = {}) {
  const normEmail = normalizeEmail(email);
  if (!normEmail) return { success: false, skipped: true, reason: 'MISSING_EMAIL' };

  const bronType = String(sourceType || CONTACT_SOURCES.WORLD).trim();
  const idempotencyKey = `contact:${normEmail}:${bronType}:${String(status || 'Actief').trim()}`;

  return withWriteIdempotency(idempotencyKey, () =>
    withTabWriteLock(MASTER_TABS.CONTACTS, async () => {
      const read = await sheetsGetValues(`${MASTER_TABS.CONTACTS}!A9:H5000`, 'UNFORMATTED_VALUE', {
        bypassCache: true,
      });
      if (!read.ok) return { success: false, error: read.error };

      const rows = read.values;
      let targetRow = -1;
      let existingId = '';

      for (let i = 0; i < rows.length; i++) {
        const row = rows[i] || [];
        const rEmail = normalizeEmail(row[3]);
        const rBron = String(row[4] || '').trim();
        if (rEmail === normEmail && rBron === bronType) {
          targetRow = 9 + i;
          existingId = String(row[0] || '').trim();
          break;
        }
      }

      if (targetRow === -1) {
        // First empty row starting from Row 9
        let firstEmptyIdx = rows.length;
        for (let i = 0; i < rows.length; i++) {
          const row = rows[i] || [];
          if (!String(row[0] || '').trim() && !String(row[3] || '').trim()) {
            firstEmptyIdx = i;
            break;
          }
        }
        targetRow = 9 + firstEmptyIdx;
      }

      const finalId = existingId || contactId || `CNT-${Date.now().toString(36).toUpperCase()}`;
      const resolvedSegment = computeSegmentType(date, segmentType);
      const rowValues = [
        safeCell(finalId),
        formatReadableTimestamp(date),
        safeCell(name || normEmail.split('@')[0]),
        normEmail,
        bronType,
        safeCell(productOrPlanet || '-'),
        safeCell(status || 'Actief'),
        safeCell(resolvedSegment),
      ];

      const write = await sheetsBatchUpdateValues([
        {
          range: `${MASTER_TABS.CONTACTS}!A${targetRow}:H${targetRow}`,
          values: [rowValues],
        },
      ]);

      return {
        success: write.ok,
        spreadsheetId: getTargetSpreadsheetId(),
        tab: MASTER_TABS.CONTACTS,
        rowNumber: targetRow,
        contactId: finalId,
        segmentType: resolvedSegment,
        deduplicated: Boolean(existingId),
        error: write.error,
      };
    })
  );
}

// =============================================================================
// 1. WORLD REGISTRATIONS TAB (`01_Wereldregistraties`, 26 Cols A..Z, Rows 2..1000)
// Cols:
//   A(0):  Registratie ID
//   B(1):  Datum & Tijd
//   C(2):  Deelnemer Naam
//   D(3):  E-mailadres
//   E(4):  Order ID Ref
//   F(5):  Toegewezen Wereld
//   G(6):  Primary_Planetary_Biome
//   H(7):  QR Scan Locatie / Gate
//   I(8):  Vraag 1 — Landschap & Biome
//   J(9):  Vraag 2 — Natuurkracht & Element
//   K(10): Vraag 3 — Kleurenpalet & Spectra
//   L(11): Vraag 4 — Wildlife & Fauna
//   M(12): Vraag 5 — Levensmotto & Creed
//   N(13): Samengestelde_Foto_Prompt
//   O(14): Prompt_01_Main_Planet_View
//   P(15): Prompt_02_Elemental_Core
//   Q(16): Prompt_03_Atmospheric_Palette
//   R(17): Prompt_04_Fauna_Flora_Sanctuary
//   S(18): Prompt_05_Lore_Creed_Monument
//   T(19): Prompt_Video_16x9_Drone_Flight
//   U(20): Generatie_Status
//   V(21): Foto_URLs
//   W(22): Video_16x9_URL
//   X(23): Notificatie_Mail
//   Y(24): Generatie_Kost_Notitie
//   Z(25): Segment_Type
// =============================================================================

const BIOME_FALLBACK_PROFILES = [
  {
    match: ['bioluminescent', 'crystal', 'forest', 'canopy', '🍄'],
    q1Landscape:
      'Expansive terraced canyons of towering translucent crystal trees and luminous bioluminescent forest canopies stretching toward misty, star-veiled horizons',
    q2Element:
      'Flowing bioluminescent spore currents, resonant crystalline mineral ley-lines, and mist-woven rivers of radiant organic energy',
    q3Palette:
      'Deep midnight indigo, luminous cyan-emerald crystal glow, soft ultraviolet twilight mist, and subtle warm copper-amber highlights',
    q4Fauna:
      'Thriving alien sanctuary of delicate translucent winged creatures, drifting luminous spores, ancient glowing mega-flora, and crystalline botanical arches (zero humans or structures)',
    q5Creed:
      'In quiet luminescence, every horizon awakens.',
  },
  {
    match: ['obsidian', 'tidal', 'archipelago', 'ocean', 'water', '🌊'],
    q1Landscape:
      'Dramatic volcanic obsidian sea-stacks and mirrored tidal archipelagos rising from endless dark-glass oceans beneath towering cosmic storm clouds',
    q2Element:
      'Colossal gravitational tidal surges, ionized ocean spray, and liquid geothermal currents carving glowing channels through black basalt',
    q3Palette:
      'Deep obsidian charcoal, electric pelagic turquoise, moonlit silver foam, and warm volcanic amber reflections across wet stone',
    q4Fauna:
      'Majestic deep-sea bioluminescent leviathans gliding beneath glassy swells, coral-crystal tide pools, and windswept cliffside flora sanctuaries (zero humans)',
    q5Creed:
      'Power flows through stillness and tide alike.',
  },
  {
    match: ['inverted', 'gravity', 'sky', 'sanctuary', 'floating', '🪐'],
    q1Landscape:
      'Vast drifting monolith islands and suspended terraced valleys floating effortlessly above an infinite sea of sunlit stratospheric clouds',
    q2Element:
      'Inverted magnetic gravity streams, floating cosmic boulders, cascading sky-waterfalls dissolving into vapor, and silent orbital wind currents',
    q3Palette:
      'High-altitude cerulean and deep steel-blue, radiant solar gold rim-light, pearl-white cloud strata, and ethereal lavender-violet zenith tones',
    q4Fauna:
      'Graceful soaring sky-mantas and iridescent wind-drifting creatures weaving between hanging root-gardens and floating crystal sanctuaries (zero humans)',
    q5Creed:
      'Rise beyond gravity, always chasing the horizon.',
  },
  {
    match: ['amber', 'singularity', 'desert', 'dune', 'sand', '🏜'],
    q1Landscape:
      'Infinite sculpted amber glass dunes and towering wind-carved sandstone monoliths curving beneath a luminous ringed horizon',
    q2Element:
      'Shifting electromagnetic sand-streams, shimmering heat-mirage plasma ribbons, and subterranean crystalline wind tunnels humming across the desert',
    q3Palette:
      'Rich burnished amber and warm molten copper, deep bronze-ochre shadows, twilight violet skies, and crystalline gold horizon glow',
    q4Fauna:
      'Contemplative desert sanctuary with rare armored crystal-shelled nomads, iridescent desert blooms emerging along mineral oases, and colossal ancient wind-arches (zero humans)',
    q5Creed:
      'Patience carves eternity out of dust and light.',
  },
  {
    match: ['volcanic', 'caldera', 'magma', '🌋'],
    q1Landscape:
      'Colossal obsidian volcanic calderas and stepped basalt plateaus laced with glowing subterranean fissure networks under ash-gold skies',
    q2Element:
      'Slow-moving incandescent magma rivers, ionized volcanic lightning arcs, and rising geothermal mineral plumes',
    q3Palette:
      'Smoked obsidian black, glowing molten copper-orange, deep ember crimson, and cool slate-blue stratospheric twilight',
    q4Fauna:
      'Resilient heat-born crystalline flora thriving along warm mineral terraces and obsidian-winged thermal gliders soaring above the caldera (zero humans)',
    q5Creed:
      'Forged in fire, tempered into calm.',
  },
  {
    match: ['glacial', 'aurora', 'ice', 'frost', '❄'],
    q1Landscape:
      'Cathedral-scale translucent sapphire glaciers, frozen mirror lakes, and jagged frost-crystal peaks stretching beneath shimmering polar skies',
    q2Element:
      'Cascading geomagnetic aurora curtains, singing sub-glacial ice currents, and diamond-dust crystalline windstorms',
    q3Palette:
      'Glacial sapphire and arctic silver-white, luminous emerald-teal aurora ribbons, deep polar indigo, and crisp violet ice refractions',
    q4Fauna:
      'Serene frost-adapted bioluminescent snow-creatures, ice-crystal coral groves, and quiet crystalline caverns glowing from within (zero humans)',
    q5Creed:
      'Clarity shines brightest in the deepest silence.',
  },
];

function getBiomeFallbackProfile(primaryBiome, customBiome = '') {
  const hay = `${primaryBiome || ''} ${customBiome || ''}`.toLowerCase();
  for (const profile of BIOME_FALLBACK_PROFILES) {
    if (profile.match.some((kw) => hay.includes(kw))) {
      return profile;
    }
  }
  const customLabel = String(customBiome || primaryBiome || 'Alien Frontier Biome')
    .replace(/^✨\s*Choose Your Own:?\s*/i, '')
    .trim();
  return {
    q1Landscape: `Sweeping extraterrestrial vistas shaped by ${customLabel}, featuring monumental geological formations and expansive atmospheric horizons`,
    q2Element: `Elemental planetary currents, resonant cosmic mineral flows, and dynamic atmospheric forces native to ${customLabel}`,
    q3Palette: `Deep ionized steel-blue, luminous celestial cyan, warm burnished copper highlights, and rich cinematic twilight gradients`,
    q4Fauna: `Living extraterrestrial ecosystem of elusive bioluminescent wildlife, sculptural alien flora, and serene natural sanctuaries thriving across ${customLabel} (zero humans)`,
    q5Creed: 'Always chasing the horizon in the silence of the cosmos.',
  };
}

function isPlaceholderAnswer(val) {
  const s = String(val || '').trim();
  if (!s || s.length < 3) return true;
  if (/^calibrated to /i.test(s)) return true;
  if (/^pending/i.test(s)) return true;
  return false;
}

/**
 * Extracts and guarantees all 5 rich answers (Columns I..M) for any world registration,
 * whether submitted through the 5-question Mill chat or directly via Planet Name + Biome.
 */
export function extractFiveWorldAnswers(record = {}, existingRow = null) {
  const ha = record.humanAnswers || record.answers || {};
  const planetName = String(
    record.worldName ||
      record.planetName ||
      ha.planetName ||
      (existingRow && existingRow[5]) ||
      'Äkinoya Frontier'
  ).trim();

  const customBiome = String(record.customBiome || ha.customBiome || '').trim();
  const rawBiome = String(
    record.biome || ha.biome || (existingRow && existingRow[6]) || ''
  ).trim();
  const primaryBiome =
    rawBiome && customBiome && !rawBiome.includes(customBiome)
      ? `${rawBiome}: ${customBiome}`
      : rawBiome ||
        (customBiome ? `✨ Choose Your Own: ${customBiome}` : '🍄 Bioluminescent Crystal Forest');

  const fallback = getBiomeFallbackProfile(primaryBiome, customBiome);

  const rawQ1 =
    record.q1 ||
    ha.q1 ||
    ha.naturalEnvironment ||
    record.naturalEnvironment ||
    (existingRow && existingRow[8]) ||
    '';
  const cleanRawQ1 = String(rawQ1 || '').trim();
  let q1;
  if (!isPlaceholderAnswer(cleanRawQ1)) {
    const hasPlanet = cleanRawQ1.toLowerCase().includes(planetName.toLowerCase());
    const biomeCore = primaryBiome.replace(/^[^\w]+/, '').trim().toLowerCase();
    const hasBiome = biomeCore && cleanRawQ1.toLowerCase().includes(biomeCore);
    q1 =
      hasPlanet && hasBiome
        ? cleanRawQ1
        : hasPlanet
        ? `${cleanRawQ1} (${primaryBiome})`
        : `${planetName} — ${primaryBiome}: ${cleanRawQ1}`;
  } else {
    q1 = `${planetName} — ${primaryBiome}: ${fallback.q1Landscape}`;
  }

  const rawQ2 =
    record.q2 ||
    ha.q2 ||
    ha.creativeExpression ||
    record.creativeExpression ||
    (existingRow && existingRow[9]) ||
    '';
  const q2 = !isPlaceholderAnswer(rawQ2) ? String(rawQ2).trim() : fallback.q2Element;

  const rawQ3 =
    record.q3 ||
    ha.q3 ||
    ha.colorPalette ||
    record.colorPalette ||
    (existingRow && existingRow[10]) ||
    '';
  const q3 = !isPlaceholderAnswer(rawQ3) ? String(rawQ3).trim() : fallback.q3Palette;

  const rawQ4 =
    record.q4 ||
    ha.q4 ||
    ha.admiredCreature ||
    record.admiredCreature ||
    (existingRow && existingRow[11]) ||
    '';
  const q4 = !isPlaceholderAnswer(rawQ4) ? String(rawQ4).trim() : fallback.q4Fauna;

  const rawQ5 =
    record.q5 ||
    ha.q5 ||
    ha.futurePromise ||
    ha.lifePhilosophy ||
    record.futurePromise ||
    record.lifePhilosophy ||
    (existingRow && existingRow[12]) ||
    '';
  const q5 = !isPlaceholderAnswer(rawQ5) ? String(rawQ5).trim() : fallback.q5Creed;

  return { planetName, primaryBiome, customBiome, q1, q2, q3, q4, q5 };
}

/**
 * Generates all 7 cohesive production prompts for Columns N..T of `01_Wereldregistraties`
 * (and consumed directly by `api/_generatePlanet.ts` for 5x 16:9 stills + 1x 16:9 1080p drone film).
 * Strictly enforces Sillow Mill High-Resolution Cinematic Sci-Fi aesthetic with ZERO humans or cockpits.
 */
export function buildWorldPromptsForSheet({
  planetName,
  primaryBiome,
  biome,
  q1,
  q2,
  q3,
  q4,
  q5,
} = {}) {
  const planet = String(planetName || 'Äkinoya Frontier').trim();
  const resolvedBiome = String(primaryBiome || biome || '🍄 Bioluminescent Crystal Forest').trim();
  const ans = extractFiveWorldAnswers({ planetName: planet, biome: resolvedBiome, q1, q2, q3, q4, q5 });

  const aestheticAnchor =
    `Sillow Mill High-Resolution Cinematic Sci-Fi aesthetic, photorealistic 4K 16:9 widescreen film still, ` +
    `natural physical atmospheric scattering, rich volumetric depth, unified planetary geology and palette (${ans.q3}). ` +
    `Strictly NO humans, NO people, NO silhouettes, NO astronauts, NO pilots, NO spaceship cockpits, NO dashboards, NO text overlays, NO UI elements.`;

  const compositePhotoPrompt =
    `[Master World Bible — ${planet}] Primary Planetary Biome: ${ans.primaryBiome} | ` +
    `Q1 Landscape: ${ans.q1} | Q2 Elemental Force: ${ans.q2} | Q3 Light & Spectra: ${ans.q3} | ` +
    `Q4 Sanctuary & Wildlife: ${ans.q4} | Q5 Planetary Creed: "${ans.q5}" | ${aestheticAnchor} --ar 16:9`;

  const prompt01MainPlanetView =
    `[01_Main_Planet_View] Hero orbital and sweeping planetary horizon establishing shot of Planet ${planet} (${ans.primaryBiome}). ` +
    `High-altitude celestial curvature revealing the vast terrain of ${ans.q1}, luminous atmospheric limb glowing in ${ans.q3}, ` +
    `monumental planetary scale, crystal-clear horizon depth, epic establishing composition. ${aestheticAnchor} --ar 16:9`;

  const prompt02ElementalCore =
    `[02_Elemental_Core] Cinematic wide-to-close environmental shot on Planet ${planet} (${ans.primaryBiome}) capturing its raw elemental force: ${ans.q2}. ` +
    `Dynamic natural motion, intricate geological and crystalline surface textures, radiant particle atmosphere illuminated by ${ans.q3}, ` +
    `immersive low-angle lens framing raw planetary power. ${aestheticAnchor} --ar 16:9`;

  const prompt03AtmosphericPalette =
    `[03_Atmospheric_Palette] High-altitude atmospheric lighting and color-spectrum study over Planet ${planet} (${ans.primaryBiome}). ` +
    `Sweeping volumetric god rays, layered twilight cloud strata, celestial light refraction and atmospheric luminescence defined by ${ans.q3}, ` +
    `casting dramatic reflections across ${ans.q1}. ${aestheticAnchor} --ar 16:9`;

  const prompt04FaunaFloraSanctuary =
    `[04_Fauna_Flora_Sanctuary] Intimate-to-wide environmental wildlife and botanical sanctuary shot on Planet ${planet} (${ans.primaryBiome}). ` +
    `Living alien ecosystem featuring ${ans.q4}, interwoven with organic flora and luminous terrain shaped by ${ans.q2} under ${ans.q3}. ` +
    `Natural National Geographic sci-fi depth of field, serene alien biodiversity. ${aestheticAnchor} --ar 16:9`;

  const prompt05LoreCreedMonument =
    `[05_Lore_Creed_Monument] Awe-inspiring architectural and geological landmark shot deep inside ${ans.primaryBiome} on Planet ${planet}: ` +
    `an ancient, weathered cosmic monolith and sacred planetary shrine visually embodying the creed "${ans.q5}". ` +
    `Subtle bioluminescent mineral carvings (abstract geometric glyphs, no readable typography), quiet reverent atmosphere bathed in ${ans.q3}. ${aestheticAnchor} --ar 16:9`;

  const promptVideo16x9DroneFlight =
    `[16:9 1080p Cinematic Drone Sequence — ${planet}] Seamless single-take 16:9 1080p Sillow Mill trailer film anchored to the 5 planetary stills of ${planet} (${ans.primaryBiome}): ` +
    `Opens with a majestic full orbital planet view from deep space showing the glowing atmospheric rim of ${planet}, ` +
    `followed by a smooth continuous hyper-zoom descent piercing through luminous cloud strata (${ans.q3}) down to planetary surface level, ` +
    `transitioning seamlessly into a low-altitude cinematic FPV drone flight sweeping smoothly across ${ans.q1}, ` +
    `gliding through dynamic elemental energy (${ans.q2}), banking gently past indigenous alien flora and wildlife (${ans.q4}), ` +
    `and ascending toward the ancient cosmic monument embodying "${ans.q5}". ` +
    `Fluid 24fps cinema drone physics, rich natural parallax, Sillow Mill High-Resolution Cinematic Sci-Fi trailer aesthetic, 1920x1080 16:9 horizontal framing. ` +
    `Strictly NO humans, NO pilots, NO spaceship cockpits, NO HUD frames, NO cuts, NO text overlays --ar 16:9`;

  return {
    compositePhotoPrompt,
    prompt01MainPlanetView,
    prompt02ElementalCore,
    prompt03AtmosphericPalette,
    prompt04FaunaFloraSanctuary,
    prompt05LoreCreedMonument,
    promptVideo16x9DroneFlight,
  };
}

/**
 * Checks Centrale Master Sheet `01_Wereldregistraties` for an ACTIVE world bound to `email`.
 * Ignores rows whose `Generatie_Status` (Col U / index 20) starts with "Gereset" (admin reset)
 * so reset accounts can cleanly register 1 new world.
 */
export async function findWorldRegistrationByEmailInMasterSheet(email) {
  const normEmail = normalizeEmail(email);
  if (!normEmail) return null;

  const read = await sheetsGetValues(`${MASTER_TABS.WORLDS}!A2:Z1000`);
  if (!read.ok) return null;

  for (let i = 0; i < read.values.length; i++) {
    const row = read.values[i] || [];
    const rEmail = normalizeEmail(row[3]);
    const rId = String(row[0] || '').trim();
    const rPlanet = String(row[5] || '').trim();
    const rStatus = String(row[20] || '').trim();
    if (
      rEmail === normEmail &&
      (rId || rPlanet) &&
      rPlanet.toLowerCase() !== 'pending worldbuilding protocol' &&
      !isAdminResetStatus(rStatus)
    ) {
      return {
        rowNumber: 2 + i,
        id: rId || `ROW-${2 + i}`,
        createdAt: String(row[1] || ''),
        authorName: String(row[2] || ''),
        email: rEmail,
        orderRef: String(row[4] || ''),
        planetName: rPlanet,
        biome: String(row[6] || ''),
        gate: String(row[7] || ''),
        q1: String(row[8] || ''),
        q2: String(row[9] || ''),
        q3: String(row[10] || ''),
        q4: String(row[11] || ''),
        q5: String(row[12] || ''),
        status: rStatus || 'Wacht op generatie',
        costNote: String(row[24] || ''),
        segmentType: String(row[25] || computeSegmentType(row[1])),
      };
    }
  }
  return null;
}

/**
 * Finds ONE specific active world row in `01_Wereldregistraties` by `registratieId` OR `email`
 * (returning all 5 answers I..M and all 7 prompts N..T) for strict 1-planet-at-a-time generation.
 */
export async function findSingleWorldRowInMasterSheet({ registratieId = '', email = '' } = {}) {
  const targetId = String(registratieId || '').trim().toLowerCase();
  const targetEmail = normalizeEmail(email);
  if (!targetId && !targetEmail) {
    return { success: false, error: 'MISSING_IDENTIFIER', world: null };
  }

  const read = await sheetsGetValues(`${MASTER_TABS.WORLDS}!A2:Z1000`, 'FORMATTED_VALUE');
  if (!read.ok) return { success: false, error: read.error, world: null };

  for (let i = 0; i < read.values.length; i++) {
    const row = read.values[i] || [];
    const rId = String(row[0] || '').trim();
    const rEmail = normalizeEmail(row[3]);
    const rStatus = String(row[20] || '').trim();

    if (!rId && !rEmail) continue;
    if (isAdminResetStatus(rStatus)) continue;

    const idMatches = Boolean(targetId && rId.toLowerCase() === targetId);
    const emailMatches = Boolean(targetEmail && rEmail === targetEmail);
    if (idMatches || emailMatches) {
      return {
        success: true,
        world: {
          rowNumber: 2 + i,
          registrationId: rId,
          createdAt: String(row[1] || ''),
          authorName: String(row[2] || 'Pioneer Architect'),
          email: rEmail,
          orderRef: String(row[4] || ''),
          planetName: String(row[5] || 'Äkinoya Frontier'),
          biome: String(row[6] || '🍄 Bioluminescent Crystal Forest'),
          gate: String(row[7] || ''),
          q1: String(row[8] || ''),
          q2: String(row[9] || ''),
          q3: String(row[10] || ''),
          q4: String(row[11] || ''),
          q5: String(row[12] || ''),
          sheetPhotoPrompt: String(row[13] || ''),
          prompt01MainPlanetView: String(row[14] || ''),
          prompt02ElementalCore: String(row[15] || ''),
          prompt03AtmosphericPalette: String(row[16] || ''),
          prompt04FaunaFloraSanctuary: String(row[17] || ''),
          prompt05LoreCreedMonument: String(row[18] || ''),
          sheetVideoPrompt: String(row[19] || ''),
          generationStatus: rStatus || 'Wacht op generatie',
          fotoUrls: String(row[21] || ''),
          videoUrl: String(row[22] || ''),
          notificationMail: String(row[23] || 'NEE'),
          costNote: String(row[24] || ''),
          segmentType: String(row[25] || computeSegmentType(row[1])),
        },
      };
    }
  }

  return { success: true, world: null };
}

/**
 * Marks active world row(s) for `email` as "Gereset (Admin)" in `01_Wereldregistraties`
 * (Col U = Generatie_Status, Col Y = Generatie_Kost_Notitie, Col Z = Segment_Type)
 * preserving audit history while freeing the account to create 1 fresh world.
 */
export async function markWorldResetByAdminInMasterSheet(email, reason = 'Admin reset op verzoek') {
  const normEmail = normalizeEmail(email);
  if (!normEmail) return { success: false, error: 'MISSING_EMAIL', resetRows: [] };

  const lockResult = await withTabWriteLock(MASTER_TABS.WORLDS, async () => {
    const read = await sheetsGetValues(`${MASTER_TABS.WORLDS}!A2:Z1000`, 'UNFORMATTED_VALUE', {
      bypassCache: true,
    });
    if (!read.ok) return { success: false, error: read.error, resetRows: [] };

    const updates = [];
    const resetRows = [];
    const stamp = formatReadableTimestamp();

    for (let i = 0; i < read.values.length; i++) {
      const row = read.values[i] || [];
      const rEmail = normalizeEmail(row[3]);
      const rStatus = String(row[20] || '').trim();
      if (rEmail === normEmail && !isAdminResetStatus(rStatus)) {
        const r = 2 + i;
        const existingNote = String(row[24] || '').trim();
        const note = existingNote ? `${existingNote} | Reset ${stamp}: ${reason}` : `Reset ${stamp}: ${reason}`;
        const seg = String(row[25] || computeSegmentType(row[1]));
        updates.push({
          range: `${MASTER_TABS.WORLDS}!U${r}:U${r}`,
          values: [['Gereset (Admin)']],
        });
        updates.push({
          range: `${MASTER_TABS.WORLDS}!Y${r}:Z${r}`,
          values: [[safeCell(note), safeCell(seg)]],
        });
        resetRows.push({ rowNumber: r, registrationId: String(row[0] || ''), planetName: String(row[5] || '') });
      }
    }

    if (updates.length > 0) {
      const write = await sheetsBatchUpdateValues(updates);
      if (!write.ok) return { success: false, error: write.error, resetRows: [] };
    }

    return { success: true, resetRows, timestamp: stamp };
  });

  if (!lockResult.success) {
    return lockResult;
  }

  // Contact sync runs AFTER releasing WORLDS lock to eliminate any cross-tab lock ordering risk
  await upsertContactToMasterSheet({
    email: normEmail,
    sourceType: CONTACT_SOURCES.WORLD,
    productOrPlanet: lockResult.resetRows[0]?.planetName || 'World Reset',
    status: 'Gereset (Admin)',
  }).catch(() => {});

  return lockResult;
}

/**
 * Idempotent upsert of a world registration into `01_Wereldregistraties` (26 columns A..Z).
 * Always populates all 5 Q&A columns (I..M), generates & stores all 5 photo prompts +
 * composite prompt + 16:9 drone-flight prompt in Columns N..T, and preserves status/segment
 * fields in Columns U..Z.
 */
export async function upsertWorldRegistrationToMasterSheet(record = {}) {
  const ha = record.humanAnswers || record.answers || {};
  const normEmail = normalizeEmail(record.email || record.authorEmail || ha.email || '');
  const registrationId = String(
    record.registrationId || record.id || record.submissionId || `PLN-${Date.now().toString(36).toUpperCase()}`
  ).trim();
  const idempotencyKey = normEmail ? `world:${normEmail}` : `world:${registrationId}`;

  return withWriteIdempotency(idempotencyKey, async () => {
    const primary = await withTabWriteLock(MASTER_TABS.WORLDS, async () => {
      const read = await sheetsGetValues(`${MASTER_TABS.WORLDS}!A2:Z1000`, 'UNFORMATTED_VALUE', {
        bypassCache: true,
      });
      if (!read.ok) {
        return { success: false, error: read.error || 'SHEET_READ_FAILED' };
      }

      const rows = read.values;
      let targetRow = -1;
      let existingRow = null;

      for (let i = 0; i < rows.length; i++) {
        const row = rows[i] || [];
        const rId = String(row[0] || '').trim();
        const rEmail = normalizeEmail(row[3]);
        const rStatus = String(row[20] || '').trim();
        // Skip rows previously marked "Gereset (Admin)" so reset users get a clean new row
        if (isAdminResetStatus(rStatus)) continue;
        if ((registrationId && rId === registrationId) || (normEmail && rEmail === normEmail)) {
          targetRow = 2 + i;
          existingRow = row;
          break;
        }
      }

      if (targetRow === -1) {
        let firstEmptyIdx = -1;
        for (let i = 0; i < rows.length; i++) {
          const row = rows[i] || [];
          if (!String(row[0] || '').trim() && !String(row[3] || '').trim()) {
            firstEmptyIdx = i;
            break;
          }
        }
        targetRow = firstEmptyIdx >= 0 ? 2 + firstEmptyIdx : 2 + rows.length;
      }

      if (targetRow > 1000) {
        console.warn(`[MasterSheet] 01_Wereldregistraties reached row ${targetRow} (>1000).`);
      }

      const finalId = (existingRow && String(existingRow[0] || '').trim()) || registrationId;
      const authorName =
        record.userName ||
        record.authorName ||
        record.fullName ||
        record.name ||
        (existingRow && existingRow[2]) ||
        (normEmail ? normEmail.split('@')[0] : 'Pioneer Architect');

      const extracted = extractFiveWorldAnswers(record, existingRow);
      const { planetName, primaryBiome, q1, q2, q3, q4, q5 } = extracted;

      const prompts = buildWorldPromptsForSheet({
        planetName,
        primaryBiome,
        q1,
        q2,
        q3,
        q4,
        q5,
      });

      const segmentType = computeSegmentType(
        record.createdAt || record.timestamp || (existingRow && existingRow[1]),
        record.segmentType || (existingRow && existingRow[25])
      );

      const accessType =
        record.comicOrderId ||
        record.orderRef ||
        (record.claimSource === 'verified_comic_purchase'
          ? 'Verified Physical Comic'
          : record.claimSource === 'qr_open_early_access'
          ? segmentType
          : record.accessType || (existingRow && existingRow[4]) || segmentType);

      const gateLabel =
        record.gate ||
        record.status ||
        (record.claimSource === 'verified_comic_purchase'
          ? 'QR Synthesis Gate · Physical Comic'
          : `QR Synthesis Gate · ${segmentType}`);

      const existingGenStatus = existingRow ? String(existingRow[20] || '').trim() : '';
      const generationStatus =
        record.generationStatus ||
        (existingGenStatus === 'Klaar' ? 'Klaar' : existingGenStatus || 'Wacht op generatie');
      const existingFotos = existingRow ? String(existingRow[21] || '').trim() : '';
      const existingVideo = existingRow ? String(existingRow[22] || '').trim() : '';
      const existingNotif = existingRow ? String(existingRow[23] || '').trim() : '';
      const existingCostNote = existingRow ? String(existingRow[24] || '').trim() : '';

      const fotoUrls = record.fotoUrls || existingFotos || '';
      const videoUrl = record.videoUrl || existingVideo || '';
      const notifMail = record.notificationMail || (existingNotif.toUpperCase().startsWith('JA') ? existingNotif : 'NEE');
      const costNote = record.costNote || existingCostNote || 'Wacht op handmatige 1-planeet generatie (na 9 jan 2027)';

      const fullRowAtoZ = [
        safeCell(finalId),
        (existingRow && String(existingRow[1] || '').trim()) || formatReadableTimestamp(record.createdAt || record.timestamp),
        safeCell(authorName),
        normEmail,
        safeCell(accessType),
        safeCell(planetName),
        safeCell(primaryBiome),
        safeCell(gateLabel),
        safeCell(q1),
        safeCell(q2),
        safeCell(q3),
        safeCell(q4),
        safeCell(q5),
        safeCell(prompts.compositePhotoPrompt),
        safeCell(prompts.prompt01MainPlanetView),
        safeCell(prompts.prompt02ElementalCore),
        safeCell(prompts.prompt03AtmosphericPalette),
        safeCell(prompts.prompt04FaunaFloraSanctuary),
        safeCell(prompts.prompt05LoreCreedMonument),
        safeCell(prompts.promptVideo16x9DroneFlight),
        safeCell(generationStatus),
        safeCell(fotoUrls),
        safeCell(videoUrl),
        safeCell(notifMail),
        safeCell(costNote),
        safeCell(segmentType),
      ];

      const write = await sheetsBatchUpdateValues([
        { range: `${MASTER_TABS.WORLDS}!A${targetRow}:Z${targetRow}`, values: [fullRowAtoZ] },
      ]);

      return {
        success: write.ok,
        spreadsheetId: getTargetSpreadsheetId(),
        tab: MASTER_TABS.WORLDS,
        rowNumber: targetRow,
        registrationId: finalId,
        authorName,
        planetName,
        biome: primaryBiome,
        answers: { q1, q2, q3, q4, q5 },
        prompts,
        generationStatus,
        segmentType,
        costNote,
        deduplicated: Boolean(existingRow),
        error: write.error,
      };
    });

    // Sync contact AFTER releasing WORLDS tab lock
    if (primary.success && normEmail) {
      await upsertContactToMasterSheet({
        name: primary.authorName,
        email: normEmail,
        sourceType: CONTACT_SOURCES.WORLD,
        productOrPlanet: primary.planetName,
        status: primary.generationStatus,
        segmentType: primary.segmentType,
      }).catch((e) => console.warn('[MasterSheet] Contact sync warning (world):', e?.message));
    }

    return primary;
  });
}

/**
 * Reads queued worlds (`Generatie_Status === "Wacht op generatie"`) from `01_Wereldregistraties`,
 * including all 5 answers (I..M) and all 7 prompts (N..T).
 */
export async function readQueuedWorldsFromMasterSheet(limit = 5) {
  const read = await sheetsGetValues(`${MASTER_TABS.WORLDS}!A2:Z1000`, 'FORMATTED_VALUE');
  if (!read.ok) return { success: false, error: read.error, worlds: [] };

  const cap = Math.max(1, Math.min(Number(limit) || 5, 25));
  const worlds = [];

  for (let i = 0; i < read.values.length; i++) {
    const row = read.values[i] || [];
    const regId = String(row[0] || '').trim();
    const email = normalizeEmail(row[3]);
    const planetName = String(row[5] || '').trim();
    const genStatus = String(row[20] || '').trim();

    if (!regId && !email) continue;
    if (genStatus.toLowerCase() !== 'wacht op generatie') continue;

    worlds.push({
      rowNumber: 2 + i,
      registrationId: regId,
      createdAt: String(row[1] || ''),
      authorName: String(row[2] || 'Pioneer Architect'),
      email,
      orderRef: String(row[4] || ''),
      planetName: planetName || 'Äkinoya Frontier',
      biome: String(row[6] || '🍄 Bioluminescent Crystal Forest'),
      gate: String(row[7] || ''),
      q1: String(row[8] || ''),
      q2: String(row[9] || ''),
      q3: String(row[10] || ''),
      q4: String(row[11] || ''),
      q5: String(row[12] || ''),
      sheetPhotoPrompt: String(row[13] || ''),
      prompt01MainPlanetView: String(row[14] || ''),
      prompt02ElementalCore: String(row[15] || ''),
      prompt03AtmosphericPalette: String(row[16] || ''),
      prompt04FaunaFloraSanctuary: String(row[17] || ''),
      prompt05LoreCreedMonument: String(row[18] || ''),
      sheetVideoPrompt: String(row[19] || ''),
      generationStatus: genStatus,
      fotoUrls: String(row[21] || ''),
      videoUrl: String(row[22] || ''),
      notificationMail: String(row[23] || 'NEE'),
      costNote: String(row[24] || ''),
      segmentType: String(row[25] || computeSegmentType(row[1])),
    });

    if (worlds.length >= cap) break;
  }

  return { success: true, worlds };
}

/**
 * Updates ONLY U{r}:Y{r} after generation completes (preserving A..T answers/prompts and Z segment).
 * @param {number} rowNumber
 * @param {{ status?: string; fotoUrls?: string | string[]; videoUrl?: string; notificationSent?: boolean; notificationLabel?: string; costNote?: string; email?: string; authorName?: string; planetName?: string }} [opts]
 */
export async function updateWorldGenerationResultInMasterSheet(
  rowNumber,
  { status = 'Klaar', fotoUrls = '', videoUrl = '', notificationSent = false, notificationLabel = '', costNote = '', email = '', authorName = '', planetName = '' } = {}
) {
  if (!rowNumber || rowNumber < 2) {
    return { success: false, error: 'INVALID_ROW_NUMBER' };
  }
  const serializedUrls = Array.isArray(fotoUrls) ? fotoUrls.filter(Boolean).join('\n') : String(fotoUrls || '');
  const notifCell =
    notificationLabel ||
    (notificationSent ? `JA (${formatReadableTimestamp()})` : 'NEE');
  const write = await withTabWriteLock(MASTER_TABS.WORLDS, () =>
    sheetsBatchUpdateValues([
      {
        range: `${MASTER_TABS.WORLDS}!U${rowNumber}:Y${rowNumber}`,
        values: [[safeCell(status), safeCell(serializedUrls), safeCell(videoUrl), safeCell(notifCell), safeCell(costNote)]],
      },
    ])
  );

  if (write.ok && email) {
    await upsertContactToMasterSheet({
      name: authorName,
      email,
      sourceType: CONTACT_SOURCES.WORLD,
      productOrPlanet: planetName,
      status,
    }).catch(() => {});
  }

  return { success: write.ok, rowNumber, status, error: write.error };
}

/**
 * Lists rows in `01_Wereldregistraties` where `Generatie_Status` (Col U) === "Klaar"
 * AND `Notificatie_Mail` (Col X) === "NEE" (or empty / not starting with "JA").
 * Ideal for notifying users whose worlds were manually uploaded (e.g. via Higgsfield).
 */
export async function listReadyUnnotifiedWorldsFromMasterSheet(limit = 50) {
  const read = await sheetsGetValues(`${MASTER_TABS.WORLDS}!A2:Z1000`, 'FORMATTED_VALUE');
  if (!read.ok) return { success: false, error: read.error, worlds: [] };

  const cap = Math.max(1, Math.min(Number(limit) || 50, 200));
  const worlds = [];

  for (let i = 0; i < read.values.length; i++) {
    const row = read.values[i] || [];
    const regId = String(row[0] || '').trim();
    const email = normalizeEmail(row[3]);
    const planetName = String(row[5] || '').trim();
    const genStatus = String(row[20] || '').trim();
    const notifMail = String(row[23] || '').trim();

    if (!email || !planetName) continue;
    if (genStatus.toLowerCase() !== 'klaar') continue;
    if (notifMail.toUpperCase().startsWith('JA')) continue;

    const rawFotoUrls = String(row[21] || '').trim();
    const firstHeroUrl = rawFotoUrls
      .split(/[\r\n,]+/)
      .map((s) => s.trim())
      .find((u) => /^https?:\/\//i.test(u)) || '';

    worlds.push({
      rowNumber: 2 + i,
      registrationId: regId,
      authorName: String(row[2] || email.split('@')[0] || 'Explorer'),
      email,
      planetName,
      biome: String(row[6] || ''),
      fotoUrls: rawFotoUrls,
      heroImageUrl: firstHeroUrl,
      videoUrl: String(row[22] || '').trim(),
      generationStatus: genStatus,
      notificationMail: notifMail || 'NEE',
    });

    if (worlds.length >= cap) break;
  }

  return { success: true, worlds };
}

/**
 * Updates ONLY Column X (`Notificatie_Mail`) of `01_Wereldregistraties` to "JA (timestamp)"
 * without touching any manually uploaded Foto_URLs, Video_16x9_URL, prompts, or status columns.
 */
export async function markWorldNotificationSentInMasterSheet(rowNumber, notificationLabel = '') {
  if (!rowNumber || rowNumber < 2) {
    return { success: false, error: 'INVALID_ROW_NUMBER' };
  }
  const stamp = formatReadableTimestamp();
  const label = notificationLabel || `JA (${stamp})`;
  const write = await sheetsBatchUpdateValues([
    {
      range: `${MASTER_TABS.WORLDS}!X${rowNumber}:X${rowNumber}`,
      values: [[safeCell(label)]],
    },
  ]);
  return { success: write.ok, rowNumber, notificationLabel: label, error: write.error };
}

// =============================================================================
// 2. WALLPAPER PACKS TAB (`02_Wallpaper_Packs`, Header Row 1, Data Row 2+)
// =============================================================================

/**
 * @param {{ requestId?: string; timestamp?: string; customerName?: string; email?: string; requestType?: string; packName?: string; resolutionFormat?: string; dispatchStatus?: string; mailerIntegration?: string; downloadOpened?: string; downloadCount?: number; expiryDate?: string; campaignRef?: string }} [params]
 */
export async function upsertWallpaperPackToMasterSheet({
  requestId,
  timestamp,
  customerName,
  email,
  requestType = 'Gratis Signup',
  packName = 'Äkinoya Official Wallpaper Pack (Mobile, Tablet & Desktop)',
  resolutionFormat = 'Mobile 1290x2796 · Tablet 2048x1536 · Desktop 3840x2160 (4K)',
  dispatchStatus = 'Te versturen',
  mailerIntegration = 'Resend API',
  downloadOpened = 'NEE',
  downloadCount = 0,
  expiryDate = 'Geen vervaldatum (Vault)',
  campaignRef = 'Free Wallpaper Pack Modal',
} = {}) {
  const normEmail = normalizeEmail(email);
  if (!normEmail) return { success: false, error: 'MISSING_EMAIL' };

  const idempotencyKey = `wallpaper:${normEmail}:${String(packName).trim().toLowerCase()}`;

  return withWriteIdempotency(idempotencyKey, async () => {
    const primary = await withTabWriteLock(MASTER_TABS.WALLPAPERS, async () => {
      const read = await sheetsGetValues(`${MASTER_TABS.WALLPAPERS}!A2:M2000`, 'UNFORMATTED_VALUE', {
        bypassCache: true,
      });
      if (!read.ok) return { success: false, error: read.error };

      const rows = read.values;
      let targetRow = -1;
      let existingRow = null;

      for (let i = 0; i < rows.length; i++) {
        const row = rows[i] || [];
        const rId = String(row[0] || '').trim();
        const rEmail = normalizeEmail(row[3]);
        const rPack = String(row[5] || '').trim();
        if (
          (requestId && rId === requestId) ||
          (rEmail === normEmail && (!rPack || rPack.toLowerCase() === String(packName).toLowerCase()))
        ) {
          targetRow = 2 + i;
          existingRow = row;
          break;
        }
      }

      if (targetRow === -1) {
        let firstEmptyIdx = rows.length;
        for (let i = 0; i < rows.length; i++) {
          const row = rows[i] || [];
          if (!String(row[0] || '').trim() && !String(row[3] || '').trim()) {
            firstEmptyIdx = i;
            break;
          }
        }
        targetRow = 2 + firstEmptyIdx;
      }

      const existingStatus = existingRow ? String(existingRow[7] || '').trim() : '';
      const alreadySent = existingStatus.toLowerCase().startsWith('verzonden');
      const finalId = (existingRow && String(existingRow[0] || '').trim()) || requestId || `WP-${Date.now().toString(36).toUpperCase()}`;
      const finalStatus = alreadySent ? existingStatus : dispatchStatus;
      const finalName = customerName || (existingRow && existingRow[2]) || normEmail.split('@')[0];

      const rowValues = [
        safeCell(finalId),
        (existingRow && String(existingRow[1] || '').trim()) || formatReadableTimestamp(timestamp),
        safeCell(finalName),
        normEmail,
        safeCell(requestType),
        safeCell(packName),
        safeCell(resolutionFormat),
        safeCell(finalStatus),
        safeCell(mailerIntegration),
        safeCell((existingRow && existingRow[9]) || downloadOpened),
        Number((existingRow && existingRow[10]) || downloadCount) || 0,
        safeCell((existingRow && existingRow[11]) || expiryDate),
        safeCell(campaignRef),
      ];

      const write = await sheetsBatchUpdateValues([
        { range: `${MASTER_TABS.WALLPAPERS}!A${targetRow}:M${targetRow}`, values: [rowValues] },
      ]);

      return {
        success: write.ok,
        spreadsheetId: getTargetSpreadsheetId(),
        tab: MASTER_TABS.WALLPAPERS,
        rowNumber: targetRow,
        requestId: finalId,
        finalName,
        alreadySent,
        status: finalStatus,
        error: write.error,
      };
    });

    if (primary.success) {
      await upsertContactToMasterSheet({
        name: primary.finalName,
        email: normEmail,
        sourceType: CONTACT_SOURCES.WALLPAPER,
        productOrPlanet: packName,
        status: primary.status,
      }).catch((e) => console.warn('[MasterSheet] Contact sync warning (wallpaper):', e?.message));
    }

    return primary;
  });
}

/**
 * @param {number} rowNumber
 * @param {{ status?: string; mailerIntegration?: string; email?: string; customerName?: string; packName?: string }} [params]
 */
export async function updateWallpaperDispatchStatusInMasterSheet(
  rowNumber,
  { status, mailerIntegration = 'Resend API', email = '', customerName = '', packName = '' } = {}
) {
  if (!rowNumber || rowNumber < 2) return { success: false, error: 'INVALID_ROW_NUMBER' };
  const write = await sheetsBatchUpdateValues([
    {
      range: `${MASTER_TABS.WALLPAPERS}!H${rowNumber}:I${rowNumber}`,
      values: [[safeCell(status), safeCell(mailerIntegration)]],
    },
  ]);

  if (write.ok && email) {
    await upsertContactToMasterSheet({
      name: customerName,
      email,
      sourceType: CONTACT_SOURCES.WALLPAPER,
      productOrPlanet: packName || 'Äkinoya Official Wallpaper Pack',
      status,
    }).catch(() => {});
  }

  return { success: write.ok, rowNumber, status, error: write.error };
}

export async function listPendingWallpapersFromMasterSheet(limit = 50) {
  const read = await sheetsGetValues(`${MASTER_TABS.WALLPAPERS}!A2:M2000`);
  if (!read.ok) return { success: false, error: read.error, items: [] };

  const items = [];
  for (let i = 0; i < read.values.length; i++) {
    const row = read.values[i] || [];
    const email = normalizeEmail(row[3]);
    const status = String(row[7] || '').trim();
    if (!email) continue;
    if (status.toLowerCase() !== 'te versturen') continue;

    items.push({
      rowNumber: 2 + i,
      requestId: String(row[0] || ''),
      timestamp: String(row[1] || ''),
      customerName: String(row[2] || email.split('@')[0]),
      email,
      requestType: String(row[4] || 'Gratis Signup'),
      packName: String(row[5] || 'Äkinoya Official Wallpaper Pack (Mobile, Tablet & Desktop)'),
      resolutionFormat: String(row[6] || 'Mobile 1290x2796 · Tablet 2048x1536 · Desktop 3840x2160 (4K)'),
      status,
      campaignRef: String(row[12] || ''),
    });
    if (items.length >= limit) break;
  }

  return { success: true, items };
}

// =============================================================================
// 3. ACCOUNTING / SALES TAB (`03_Boekhouding_Verkopen`, Rows 2..500, Formulas L,M,P,Q,R, Totals Row 501!)
// =============================================================================

export async function upsertAccountingSaleToMasterSheet(sale = {}) {
  const orderId = String(sale.orderId || sale.id || `ORD-${Date.now().toString(36).toUpperCase()}`).trim();
  const paymentIntentRef = String(sale.paymentIntentId || sale.invoiceRef || '').trim();
  const normEmail = normalizeEmail(sale.email || sale.customerEmail || '');
  const idempotencyKey = `sale:${orderId || paymentIntentRef}`;

  return withWriteIdempotency(idempotencyKey, async () => {
    const primary = await withTabWriteLock(MASTER_TABS.ACCOUNTING, async () => {
      // Read ONLY Rows 2..500 so Row 501 (TOTAAL OVERZICHT) is NEVER touched!
      const read = await sheetsGetValues(`${MASTER_TABS.ACCOUNTING}!A2:W500`, 'UNFORMATTED_VALUE', {
        bypassCache: true,
      });
      if (!read.ok) return { success: false, error: read.error };

      const rows = read.values;
      let targetRow = -1;
      let existingRow = null;

      for (let i = 0; i < rows.length; i++) {
        const row = rows[i] || [];
        const rOrderId = String(row[0] || '').trim();
        const rPi = String(row[19] || '').trim();
        if ((orderId && rOrderId === orderId) || (paymentIntentRef && rPi === paymentIntentRef && !orderId.startsWith('REFUND-'))) {
          targetRow = 2 + i;
          existingRow = row;
          break;
        }
      }

      if (targetRow === -1) {
        let firstEmptyIdx = -1;
        for (let i = 0; i < rows.length; i++) {
          const row = rows[i] || [];
          if (!String(row[0] || '').trim() && !String(row[3] || '').trim()) {
            firstEmptyIdx = i;
            break;
          }
        }
        targetRow = firstEmptyIdx >= 0 ? 2 + firstEmptyIdx : 2 + rows.length;
      }

      // Hard guardrail: NEVER overwrite Row 501 totals!
      if (targetRow >= 501) {
        console.error('[MasterSheet] 03_Boekhouding_Verkopen reached Row 500 capacity; refusing to touch Row 501 totals.');
        return { success: false, error: 'ACCOUNTING_TAB_CAPACITY_REACHED' };
      }

      const customerName = sale.customerName || sale.name || (normEmail ? normEmail.split('@')[0] : 'Customer');
      const country = String(sale.country || 'BE').trim().toUpperCase();
      const productDesc = String(sale.productTitle || sale.productDescription || sale.productType || 'Sillow Mill Product').trim();
      const rawSku = String(sale.sku || sale.product || '').trim().toLowerCase();

      const isBook =
        sale.isBook === true ||
        rawSku.includes('comic') ||
        rawSku.includes('book') ||
        rawSku.includes('bingaa') ||
        productDesc.toLowerCase().includes('comic') ||
        productDesc.toLowerCase().includes('graphic novel') ||
        productDesc.toLowerCase().includes('boek');

      const isMembership =
        rawSku.includes('membership') ||
        rawSku.includes('annual') ||
        productDesc.toLowerCase().includes('membership') ||
        productDesc.toLowerCase().includes('annual');

      // Strict category policy: ONLY "Fysiek Boek" or "Membership" (never "Digitaal Pack" / "Digitaal" / "Boek / Fysiek")
      const rawRequestedCat = String(sale.category || '').trim().toLowerCase();
      let category;
      if (rawRequestedCat === 'fysiek boek' || rawRequestedCat === 'boek / fysiek' || isBook) {
        category = 'Fysiek Boek';
      } else if (rawRequestedCat === 'membership' || isMembership) {
        category = 'Membership';
      } else {
        category = isBook ? 'Fysiek Boek' : 'Membership';
      }

      const sku =
        sale.skuCode ||
        (isBook ? 'SIL-BK-BINGAA-01' : 'SM-ANNUAL-PASS');

      const quantity = Number(sale.quantity ?? 1) || 1;
      const grossAmountEur = Number(Number(sale.grossAmountEur ?? sale.amount ?? 0).toFixed(2));

      // MANDATORY 21% VAT RULE: all sales prices are ALWAYS inclusive of 21% BTW
      // Sheet formulas L = ROUND(J-(J/(1+K)), 2) and M = ROUND(J/(1+K), 2)
      const vatRate = 0.21;
      const netAmountEur = Number((grossAmountEur / (1 + vatRate)).toFixed(2));
      const vatAmountEur = Number((grossAmountEur - netAmountEur).toFixed(2));

      const stripeFeeEur =
        typeof sale.stripeFeeEur === 'number'
          ? Number(sale.stripeFeeEur.toFixed(2))
          : grossAmountEur > 0
          ? Number((grossAmountEur * 0.015 + 0.25).toFixed(2))
          : 0;

      const podCostEur =
        typeof sale.podCostEur === 'number'
          ? Number(sale.podCostEur.toFixed(2))
          : isBook && grossAmountEur > 0
          ? Number((Number(process.env.GELATO_DEFAULT_UNIT_COST_EUR) || 6.5).toFixed(2))
          : 0;

      const paymentMethod = String(sale.paymentMethod || 'Stripe').trim();
      const fulfillmentStatus = String(
        sale.fulfillmentStatus || (isBook ? 'Betaald / In Production' : 'Betaald / Digitaal')
      ).trim();
      const qrActivation = String(
        sale.qrActivation || (isBook && grossAmountEur > 0 ? 'JA — Comic QR Unlocked' : 'NEE')
      ).trim();
      const shippingAddress = String(sale.shippingAddress || (existingRow && existingRow[22]) || '').trim();

      const colsAtoK = [
        safeCell(orderId),
        (existingRow && String(existingRow[1] || '').trim()) || formatReadableTimestamp(sale.date || sale.timestamp),
        safeCell(customerName),
        normEmail,
        safeCell(country),
        safeCell(sku),
        safeCell(productDesc),
        safeCell(category),
        quantity,
        grossAmountEur,
        vatRate,
      ];
      const colsNtoO = [stripeFeeEur, podCostEur];
      const colsStoW = [
        safeCell(paymentMethod),
        safeCell(paymentIntentRef || orderId),
        safeCell(fulfillmentStatus),
        safeCell(qrActivation),
        safeCell(shippingAddress),
      ];

      // CRITICAL: Batch-update ONLY A:K, N:O, S:W so formula columns L, M, P, Q, R and Row 501 remain intact!
      const write = await sheetsBatchUpdateValues([
        { range: `${MASTER_TABS.ACCOUNTING}!A${targetRow}:K${targetRow}`, values: [colsAtoK] },
        { range: `${MASTER_TABS.ACCOUNTING}!N${targetRow}:O${targetRow}`, values: [colsNtoO] },
        { range: `${MASTER_TABS.ACCOUNTING}!S${targetRow}:W${targetRow}`, values: [colsStoW] },
      ]);

      return {
        success: write.ok,
        spreadsheetId: getTargetSpreadsheetId(),
        tab: MASTER_TABS.ACCOUNTING,
        rowNumber: targetRow,
        orderId,
        customerName,
        productDesc,
        fulfillmentStatus,
        category,
        grossAmountEur,
        netAmountEur,
        vatAmountEur,
        vatRate,
        stripeFeeEur,
        podCostEur,
        deduplicated: Boolean(existingRow),
        error: write.error,
      };
    });

    // Contact sync runs AFTER releasing ACCOUNTING lock
    if (primary.success && normEmail) {
      await upsertContactToMasterSheet({
        name: primary.customerName,
        email: normEmail,
        sourceType: CONTACT_SOURCES.SALE,
        productOrPlanet: primary.productDesc,
        status: primary.fulfillmentStatus,
      }).catch((e) => console.warn('[MasterSheet] Contact sync warning (sale):', e?.message));
    }

    return primary;
  });
}

// =============================================================================
// TEST-ROW CLEANUP HELPER (Preserves ALL pre-filled formulas!)
// =============================================================================

/**
 * Safely removes test rows matching `markerSubstring` (e.g. an E2E test email/prefix)
 * across all 4 data tabs WITHOUT touching Row 501 totals or accounting formulas.
 */
export async function cleanupMasterSheetTestRows(markerSubstring) {
  const marker = String(markerSubstring || '').trim().toLowerCase();
  if (!marker || marker.length < 4) {
    return { success: false, error: 'REFUSING_BROAD_CLEANUP' };
  }

  const updates = [];
  const summary = { worlds: 0, wallpapers: 0, accounting: 0, contacts: 0 };

  // 1. 01_Wereldregistraties (clear full A:Z for test rows so no stale prompts remain)
  const wRead = await sheetsGetValues(`${MASTER_TABS.WORLDS}!A2:Z1000`);
  if (wRead.ok) {
    for (let i = 0; i < wRead.values.length; i++) {
      const row = wRead.values[i] || [];
      const hay = `${row[0] || ''} ${row[2] || ''} ${row[3] || ''} ${row[5] || ''}`.toLowerCase();
      if (hay.includes(marker)) {
        const r = 2 + i;
        updates.push({ range: `${MASTER_TABS.WORLDS}!A${r}:Z${r}`, values: [Array(26).fill('')] });
        summary.worlds++;
      }
    }
  }

  // 2. 02_Wallpaper_Packs (clear A:M)
  const wpRead = await sheetsGetValues(`${MASTER_TABS.WALLPAPERS}!A2:M2000`);
  if (wpRead.ok) {
    for (let i = 0; i < wpRead.values.length; i++) {
      const row = wpRead.values[i] || [];
      const hay = `${row[0] || ''} ${row[2] || ''} ${row[3] || ''} ${row[12] || ''}`.toLowerCase();
      if (hay.includes(marker)) {
        const r = 2 + i;
        updates.push({ range: `${MASTER_TABS.WALLPAPERS}!A${r}:M${r}`, values: [Array(13).fill('')] });
        summary.wallpapers++;
      }
    }
  }

  // 3. 03_Boekhouding_Verkopen (clear A:K, N:O, S:W ONLY — keep L, M, P, Q, R formulas & Row 501!)
  const aRead = await sheetsGetValues(`${MASTER_TABS.ACCOUNTING}!A2:W500`);
  if (aRead.ok) {
    for (let i = 0; i < aRead.values.length; i++) {
      const row = aRead.values[i] || [];
      const hay = `${row[0] || ''} ${row[2] || ''} ${row[3] || ''} ${row[19] || ''}`.toLowerCase();
      if (hay.includes(marker)) {
        const r = 2 + i;
        updates.push({ range: `${MASTER_TABS.ACCOUNTING}!A${r}:K${r}`, values: [Array(11).fill('')] });
        updates.push({ range: `${MASTER_TABS.ACCOUNTING}!N${r}:O${r}`, values: [Array(2).fill('')] });
        updates.push({ range: `${MASTER_TABS.ACCOUNTING}!S${r}:W${r}`, values: [Array(5).fill('')] });
        summary.accounting++;
      }
    }
  }

  // 4. 05_Alle_Contacten_Master (clear A:H from Row 9+)
  const cRead = await sheetsGetValues(`${MASTER_TABS.CONTACTS}!A9:H5000`);
  if (cRead.ok) {
    for (let i = 0; i < cRead.values.length; i++) {
      const row = cRead.values[i] || [];
      const hay = `${row[0] || ''} ${row[2] || ''} ${row[3] || ''} ${row[5] || ''}`.toLowerCase();
      if (hay.includes(marker)) {
        const r = 9 + i;
        updates.push({ range: `${MASTER_TABS.CONTACTS}!A${r}:H${r}`, values: [Array(8).fill('')] });
        summary.contacts++;
      }
    }
  }

  if (updates.length === 0) {
    return { success: true, cleaned: summary };
  }

  const write = await sheetsBatchUpdateValues(updates, 'RAW');
  return { success: write.ok, cleaned: summary, error: write.error };
}

// =============================================================================
// BACKWARD-COMPATIBLE ADAPTER EXPORTS (ALL ROUTED EXCLUSIVELY TO CENTRALE MASTER SHEET)
// =============================================================================

export async function appendPrelaunchWorldSubmissionToGoogleSheets(record = {}) {
  return upsertWorldRegistrationToMasterSheet(record);
}

export async function appendWaitlistSubmissionToGoogleSheets(record = {}) {
  return upsertWorldRegistrationToMasterSheet({
    ...record,
    userName: `${record.firstName || ''} ${record.lastInitial || ''}`.trim() || record.email,
    humanAnswers: record.questionnaireResponses || record.answers || {},
    gate: 'Waitlist World Submission',
  });
}

export async function appendWhitelistEmailToGoogleSheets({
  email,
  name,
  source = 'Free Wallpaper Pack Modal',
  chapter = '',
  notes = '',
  timestamp,
} = {}) {
  return upsertWallpaperPackToMasterSheet({
    timestamp,
    customerName: name || (email ? String(email).split('@')[0] : 'Explorer'),
    email,
    requestType: String(source).toLowerCase().includes('purchase') ? 'Aankoop' : 'Gratis Signup',
    packName: chapter || 'Äkinoya Official Wallpaper Pack (Mobile, Tablet & Desktop)',
    campaignRef: `${source}${notes ? ` · ${notes}` : ''}`,
    dispatchStatus: 'Te versturen',
  });
}

export async function appendOrderShippingToGoogleSheets(orderData = {}) {
  return upsertAccountingSaleToMasterSheet({
    orderId: orderData.orderId || orderData.stripePaymentIntentId,
    date: orderData.orderDate,
    customerName: orderData.customerName,
    email: orderData.email,
    country: orderData.country || 'BE',
    productTitle: orderData.productType || orderData.productTitle,
    sku: orderData.product || orderData.sku || orderData.productType,
    quantity: orderData.quantity || 1,
    grossAmountEur: orderData.amountEur ?? orderData.amount ?? 0,
    vatRate: orderData.vatRate,
    stripeFeeEur: orderData.stripeFeeEur,
    podCostEur: orderData.podCostEur,
    paymentMethod: orderData.paymentMethod || 'Stripe',
    paymentIntentId: orderData.stripePaymentIntentId || orderData.invoiceRef || orderData.orderId,
    fulfillmentStatus: orderData.fulfillmentStatus || orderData.status || 'Betaald',
    qrActivation: orderData.qrActivation,
  });
}

export async function updateMondayBatchDeploymentInSheets(identifiers = [], batchLabel = '') {
  // Routes status updates to 01_Wereldregistraties (Col U = Generatie_Status) without ever touching legacy spreadsheets
  const idSet = new Set((identifiers || []).map((v) => String(v || '').trim().toLowerCase()).filter(Boolean));
  if (idSet.size === 0) return { success: true, updated: 0 };

  return withTabWriteLock(MASTER_TABS.WORLDS, async () => {
    const read = await sheetsGetValues(`${MASTER_TABS.WORLDS}!A2:Z1000`, 'UNFORMATTED_VALUE', {
      bypassCache: true,
    });
    if (!read.ok) return { success: false, error: read.error };

    const updates = [];
    for (let i = 0; i < read.values.length; i++) {
      const row = read.values[i] || [];
      const rId = String(row[0] || '').trim().toLowerCase();
      const rEmail = normalizeEmail(row[3]);
      const rPlanet = String(row[5] || '').trim().toLowerCase();
      if (idSet.has(rId) || idSet.has(rEmail) || idSet.has(rPlanet)) {
        const r = 2 + i;
        updates.push({
          range: `${MASTER_TABS.WORLDS}!U${r}:U${r}`,
          values: [[batchLabel || 'Klaar']],
        });
      }
    }
    if (updates.length === 0) return { success: true, updated: 0 };
    const write = await sheetsBatchUpdateValues(updates);
    return { success: write.ok, updated: updates.length, error: write.error };
  });
}

export async function syncPassClaimToGoogleSheets(passId, holderName, holderEmail = '') {
  if (!holderEmail) return { success: true, skipped: true };
  return upsertContactToMasterSheet({
    contactId: passId,
    name: holderName,
    email: holderEmail,
    sourceType: CONTACT_SOURCES.WORLD,
    productOrPlanet: `Pass ${passId}`,
    status: 'Pass Gekoppeld',
  });
}

export async function resetPassInGoogleSheets(_passId) {
  // Legacy test-sheet reset intentionally disabled so no old test sheet is ever touched
  return { success: true, skipped: true, reason: 'EXCLUSIVE_CENTRALE_MASTER_SHEET_ACTIVE' };
}

export async function appendVipGuestRecordToSheets({ fullName, email, worldName } = {}) {
  if (!email) return { success: true, skipped: true };
  return upsertContactToMasterSheet({
    name: fullName,
    email,
    sourceType: CONTACT_SOURCES.WORLD,
    productOrPlanet: worldName || 'VIP Guest',
    status: 'VIP Geregistreerd',
  });
}

export async function syncSubscriberRowToGoogleSheets({ email, fullName, worldName } = {}) {
  if (!email) return { success: true, skipped: true };
  return upsertContactToMasterSheet({
    name: fullName,
    email,
    sourceType: CONTACT_SOURCES.WORLD,
    productOrPlanet: worldName || 'Subscriber',
    status: 'Actief',
  });
}
