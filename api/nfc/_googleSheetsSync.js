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
    const res = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: params,
    });
    if (!res.ok) {
      const errText = await res.text();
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
  const now = Date.now();
  if (_cachedAccessToken && now < _tokenExpiresAt - 60000) {
    return _cachedAccessToken;
  }

  const clientEmail = cleanEnvValue(process.env.GOOGLE_SHEETS_CLIENT_EMAIL);
  const privateKey = process.env.GOOGLE_SHEETS_PRIVATE_KEY;
  if (clientEmail && privateKey) {
    const saAuth = await getServiceAccountAccessToken(clientEmail, privateKey);
    if (saAuth?.accessToken) {
      _cachedAccessToken = saAuth.accessToken;
      _tokenExpiresAt = now + saAuth.expiresIn * 1000;
      return _cachedAccessToken;
    }
  }

  const { clientId, clientSecret, refreshToken } = getOAuthCredentials();
  if (!clientId || !clientSecret || !refreshToken) {
    console.warn('[MasterSheet] Missing Google Sheets OAuth credentials.');
    return null;
  }

  try {
    const params = new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      refresh_token: refreshToken,
      grant_type: 'refresh_token',
    });
    const res = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: params,
    });
    if (!res.ok) {
      const errText = await res.text();
      console.warn('[MasterSheet] OAuth token refresh failed:', res.status, errText);
      return null;
    }
    const data = await res.json();
    _cachedAccessToken = data.access_token;
    _tokenExpiresAt = now + (data.expires_in || 3600) * 1000;
    return _cachedAccessToken;
  } catch (err) {
    console.warn('[MasterSheet] OAuth refresh exception:', err);
    return null;
  }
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

async function sheetsGetValues(range, valueRenderOption = 'UNFORMATTED_VALUE') {
  const token = await getAccessToken();
  if (!token) return { ok: false, error: 'NO_ACCESS_TOKEN', values: [] };
  const spreadsheetId = getTargetSpreadsheetId();
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodeURIComponent(range)}?valueRenderOption=${valueRenderOption}`;
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) {
    const errText = await res.text();
    console.warn(`[MasterSheet] GET ${range} failed:`, res.status, errText);
    return { ok: false, status: res.status, error: errText, values: [] };
  }
  const data = await res.json();
  return { ok: true, values: Array.isArray(data.values) ? data.values : [] };
}

async function sheetsBatchUpdateValues(dataEntries, valueInputOption = 'USER_ENTERED') {
  const token = await getAccessToken();
  if (!token) return { ok: false, error: 'NO_ACCESS_TOKEN' };
  const spreadsheetId = getTargetSpreadsheetId();
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values:batchUpdate`;
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      valueInputOption,
      data: dataEntries,
    }),
  });
  if (!res.ok) {
    const errText = await res.text();
    console.warn('[MasterSheet] batchUpdate failed:', res.status, errText);
    return { ok: false, status: res.status, error: errText };
  }
  const data = await res.json();
  return { ok: true, data };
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
  const read = await sheetsGetValues(`${MASTER_TABS.CONTACTS}!A9:H5000`);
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
}

// =============================================================================
// 1. WORLD REGISTRATIONS TAB (`01_Wereldregistraties`, Rows 2..1000, Formulas N & O!)
// =============================================================================

/**
 * Checks Centrale Master Sheet `01_Wereldregistraties` for an ACTIVE world bound to `email`.
 * Ignores rows whose `Generatie_Status` starts with "Gereset" (admin reset) so reset accounts
 * can cleanly register 1 new world.
 */
export async function findWorldRegistrationByEmailInMasterSheet(email) {
  const normEmail = normalizeEmail(email);
  if (!normEmail) return null;

  const read = await sheetsGetValues(`${MASTER_TABS.WORLDS}!A2:U1000`);
  if (!read.ok) return null;

  for (let i = 0; i < read.values.length; i++) {
    const row = read.values[i] || [];
    const rEmail = normalizeEmail(row[3]);
    const rId = String(row[0] || '').trim();
    const rPlanet = String(row[5] || '').trim();
    const rStatus = String(row[15] || '').trim();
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
        status: rStatus || 'Wacht op generatie',
        costNote: String(row[19] || ''),
        segmentType: String(row[20] || computeSegmentType(row[1])),
      };
    }
  }
  return null;
}

/**
 * Finds ONE specific active world row in `01_Wereldregistraties` by `registratieId` OR `email`
 * (returning evaluated formula prompts in columns N & O) for strict 1-planet-at-a-time generation.
 */
export async function findSingleWorldRowInMasterSheet({ registratieId = '', email = '' } = {}) {
  const targetId = String(registratieId || '').trim().toLowerCase();
  const targetEmail = normalizeEmail(email);
  if (!targetId && !targetEmail) {
    return { success: false, error: 'MISSING_IDENTIFIER', world: null };
  }

  const read = await sheetsGetValues(`${MASTER_TABS.WORLDS}!A2:U1000`, 'FORMATTED_VALUE');
  if (!read.ok) return { success: false, error: read.error, world: null };

  for (let i = 0; i < read.values.length; i++) {
    const row = read.values[i] || [];
    const rId = String(row[0] || '').trim();
    const rEmail = normalizeEmail(row[3]);
    const rStatus = String(row[15] || '').trim();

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
          sheetVideoPrompt: String(row[14] || ''),
          generationStatus: rStatus || 'Wacht op generatie',
          fotoUrls: String(row[16] || ''),
          videoUrl: String(row[17] || ''),
          notificationMail: String(row[18] || 'NEE'),
          costNote: String(row[19] || ''),
          segmentType: String(row[20] || computeSegmentType(row[1])),
        },
      };
    }
  }

  return { success: true, world: null };
}

/**
 * Marks active world row(s) for `email` as "Gereset (Admin)" in `01_Wereldregistraties`
 * (and updates `05_Alle_Contacten_Master`), preserving audit history while freeing the account
 * to create 1 fresh world.
 */
export async function markWorldResetByAdminInMasterSheet(email, reason = 'Admin reset op verzoek') {
  const normEmail = normalizeEmail(email);
  if (!normEmail) return { success: false, error: 'MISSING_EMAIL', resetRows: [] };

  const read = await sheetsGetValues(`${MASTER_TABS.WORLDS}!A2:U1000`);
  if (!read.ok) return { success: false, error: read.error, resetRows: [] };

  const updates = [];
  const resetRows = [];
  const stamp = formatReadableTimestamp();

  for (let i = 0; i < read.values.length; i++) {
    const row = read.values[i] || [];
    const rEmail = normalizeEmail(row[3]);
    const rStatus = String(row[15] || '').trim();
    if (rEmail === normEmail && !isAdminResetStatus(rStatus)) {
      const r = 2 + i;
      const existingNote = String(row[19] || '').trim();
      const note = existingNote ? `${existingNote} | Reset ${stamp}: ${reason}` : `Reset ${stamp}: ${reason}`;
      const seg = String(row[20] || computeSegmentType(row[1]));
      updates.push({
        range: `${MASTER_TABS.WORLDS}!P${r}:P${r}`,
        values: [['Gereset (Admin)']],
      });
      updates.push({
        range: `${MASTER_TABS.WORLDS}!T${r}:U${r}`,
        values: [[safeCell(note), safeCell(seg)]],
      });
      resetRows.push({ rowNumber: r, registrationId: String(row[0] || ''), planetName: String(row[5] || '') });
    }
  }

  if (updates.length > 0) {
    const write = await sheetsBatchUpdateValues(updates);
    if (!write.ok) return { success: false, error: write.error, resetRows: [] };
  }

  await upsertContactToMasterSheet({
    email: normEmail,
    sourceType: CONTACT_SOURCES.WORLD,
    productOrPlanet: resetRows[0]?.planetName || 'World Reset',
    status: 'Gereset (Admin)',
  }).catch(() => {});

  return { success: true, resetRows, timestamp: stamp };
}

/**
 * Idempotent upsert of a world registration into `01_Wereldregistraties`.
 * STRICTLY writes ONLY A{r}:M{r} and P{r}:U{r} so formula columns N & O stay intact!
 */
export async function upsertWorldRegistrationToMasterSheet(record = {}) {
  const ha = record.humanAnswers || record.answers || {};
  const normEmail = normalizeEmail(record.email || record.authorEmail || ha.email || '');
  const registrationId = String(
    record.registrationId || record.id || record.submissionId || `PLN-${Date.now().toString(36).toUpperCase()}`
  ).trim();

  const read = await sheetsGetValues(`${MASTER_TABS.WORLDS}!A2:U1000`);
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
    const rStatus = String(row[15] || '').trim();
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
  const planetName =
    record.worldName ||
    record.planetName ||
    ha.planetName ||
    (existingRow && existingRow[5]) ||
    'Äkinoya Frontier';

  const customBiome = String(record.customBiome || ha.customBiome || '').trim();
  const rawBiome = String(record.biome || ha.biome || (existingRow && existingRow[6]) || '').trim();
  const primaryBiome =
    rawBiome && customBiome && !rawBiome.includes(customBiome)
      ? `${rawBiome}: ${customBiome}`
      : rawBiome || (customBiome ? `✨ Choose Your Own: ${customBiome}` : '🍄 Bioluminescent Crystal Forest');

  const segmentType = computeSegmentType(
    record.createdAt || record.timestamp || (existingRow && existingRow[1]),
    record.segmentType || (existingRow && existingRow[20])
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

  const q1 =
    record.q1 ||
    ha.naturalEnvironment ||
    record.naturalEnvironment ||
    record.atmosphere ||
    (existingRow && existingRow[8]) ||
    '';
  const q2 =
    record.q2 ||
    ha.creativeExpression ||
    record.creativeExpression ||
    record.flora ||
    (existingRow && existingRow[9]) ||
    '';
  const q3 =
    record.q3 ||
    ha.colorPalette ||
    record.colorPalette ||
    record.landmark ||
    (existingRow && existingRow[10]) ||
    '';
  const q4 =
    record.q4 ||
    ha.admiredCreature ||
    record.admiredCreature ||
    record.fauna ||
    (existingRow && existingRow[11]) ||
    '';
  const q5 =
    record.q5 ||
    ha.futurePromise ||
    ha.lifePhilosophy ||
    record.futurePromise ||
    record.lifePhilosophy ||
    (existingRow && existingRow[12]) ||
    '';

  const existingGenStatus = existingRow ? String(existingRow[15] || '').trim() : '';
  const generationStatus =
    record.generationStatus ||
    (existingGenStatus === 'Klaar' ? 'Klaar' : 'Wacht op generatie');
  const existingFotos = existingRow ? String(existingRow[16] || '').trim() : '';
  const existingVideo = existingRow ? String(existingRow[17] || '').trim() : '';
  const existingNotif = existingRow ? String(existingRow[18] || '').trim() : '';
  const existingCostNote = existingRow ? String(existingRow[19] || '').trim() : '';

  const fotoUrls = record.fotoUrls || existingFotos || '';
  const videoUrl = record.videoUrl || existingVideo || '';
  const notifMail = record.notificationMail || (existingNotif === 'JA' ? 'JA' : 'NEE');
  const costNote = record.costNote || existingCostNote || 'Wacht op handmatige 1-planeet generatie (na 9 jan 2027)';

  const colsAtoM = [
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
  ];

  const colsPtoU = [
    safeCell(generationStatus),
    safeCell(fotoUrls),
    safeCell(videoUrl),
    safeCell(notifMail),
    safeCell(costNote),
    safeCell(segmentType),
  ];

  // CRITICAL: Batch-update ONLY A:M and P:U so formula columns N & O remain untouched!
  const write = await sheetsBatchUpdateValues([
    { range: `${MASTER_TABS.WORLDS}!A${targetRow}:M${targetRow}`, values: [colsAtoM] },
    { range: `${MASTER_TABS.WORLDS}!P${targetRow}:U${targetRow}`, values: [colsPtoU] },
  ]);

  if (write.ok && normEmail) {
    await upsertContactToMasterSheet({
      name: authorName,
      email: normEmail,
      sourceType: CONTACT_SOURCES.WORLD,
      productOrPlanet: planetName,
      status: generationStatus,
      segmentType,
    }).catch((e) => console.warn('[MasterSheet] Contact sync warning (world):', e?.message));
  }

  return {
    success: write.ok,
    spreadsheetId: getTargetSpreadsheetId(),
    tab: MASTER_TABS.WORLDS,
    rowNumber: targetRow,
    registrationId: finalId,
    planetName,
    biome: primaryBiome,
    generationStatus,
    segmentType,
    costNote,
    deduplicated: Boolean(existingRow),
    error: write.error,
  };
}

/**
 * Reads queued worlds (`Generatie_Status === "Wacht op generatie"`) from `01_Wereldregistraties`,
 * including evaluated formula prompts in columns N & O.
 */
export async function readQueuedWorldsFromMasterSheet(limit = 5) {
  const read = await sheetsGetValues(`${MASTER_TABS.WORLDS}!A2:S1000`, 'FORMATTED_VALUE');
  if (!read.ok) return { success: false, error: read.error, worlds: [] };

  const cap = Math.max(1, Math.min(Number(limit) || 5, 25));
  const worlds = [];

  for (let i = 0; i < read.values.length; i++) {
    const row = read.values[i] || [];
    const regId = String(row[0] || '').trim();
    const email = normalizeEmail(row[3]);
    const planetName = String(row[5] || '').trim();
    const genStatus = String(row[15] || '').trim();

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
      sheetVideoPrompt: String(row[14] || ''),
      generationStatus: genStatus,
      fotoUrls: String(row[16] || ''),
      videoUrl: String(row[17] || ''),
      notificationMail: String(row[18] || 'NEE'),
    });

    if (worlds.length >= cap) break;
  }

  return { success: true, worlds };
}

/**
 * Updates ONLY P{r}:T{r} after generation completes (preserving N & O formulas and U segment).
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
  const write = await sheetsBatchUpdateValues([
    {
      range: `${MASTER_TABS.WORLDS}!P${rowNumber}:T${rowNumber}`,
      values: [[safeCell(status), safeCell(serializedUrls), safeCell(videoUrl), safeCell(notifCell), safeCell(costNote)]],
    },
  ]);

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

  const read = await sheetsGetValues(`${MASTER_TABS.WALLPAPERS}!A2:M2000`);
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

  if (write.ok) {
    await upsertContactToMasterSheet({
      name: finalName,
      email: normEmail,
      sourceType: CONTACT_SOURCES.WALLPAPER,
      productOrPlanet: packName,
      status: finalStatus,
    }).catch((e) => console.warn('[MasterSheet] Contact sync warning (wallpaper):', e?.message));
  }

  return {
    success: write.ok,
    spreadsheetId: getTargetSpreadsheetId(),
    tab: MASTER_TABS.WALLPAPERS,
    rowNumber: targetRow,
    requestId: finalId,
    alreadySent,
    status: finalStatus,
    error: write.error,
  };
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

  // Read ONLY Rows 2..500 so Row 501 (TOTAAL OVERZICHT) is NEVER touched!
  const read = await sheetsGetValues(`${MASTER_TABS.ACCOUNTING}!A2:V500`);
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

  const category =
    sale.category ||
    (isBook ? 'Boek / Fysiek' : isMembership ? 'Membership' : 'Digitaal');

  const sku =
    sale.skuCode ||
    (isBook ? 'SM-BINGAA-COMIC' : isMembership ? 'SM-ANNUAL-PASS' : 'SM-DIGITAL-ASSET');

  const quantity = Number(sale.quantity ?? 1) || 1;
  const grossAmountEur = Number(Number(sale.grossAmountEur ?? sale.amount ?? 0).toFixed(2));
  // Sheet formula L2 = ROUND(J2-(J2/(1+K2)), 2) expects decimal rate: 0.09 (books) or 0.21 (digital/membership)
  const vatRate =
    typeof sale.vatRate === 'number'
      ? sale.vatRate
      : isBook
      ? 0.09
      : 0.21;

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
    sale.fulfillmentStatus || (isBook ? 'Betaald / Gelato Verzonden' : 'Betaald / Digitaal')
  ).trim();
  const qrActivation = String(
    sale.qrActivation || (isBook && grossAmountEur > 0 ? 'JA — Comic QR Unlocked' : 'NEE')
  ).trim();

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
  const colsStoV = [
    safeCell(paymentMethod),
    safeCell(paymentIntentRef || orderId),
    safeCell(fulfillmentStatus),
    safeCell(qrActivation),
  ];

  // CRITICAL: Batch-update ONLY A:K, N:O, S:V so formula columns L, M, P, Q, R and Row 501 remain intact!
  const write = await sheetsBatchUpdateValues([
    { range: `${MASTER_TABS.ACCOUNTING}!A${targetRow}:K${targetRow}`, values: [colsAtoK] },
    { range: `${MASTER_TABS.ACCOUNTING}!N${targetRow}:O${targetRow}`, values: [colsNtoO] },
    { range: `${MASTER_TABS.ACCOUNTING}!S${targetRow}:V${targetRow}`, values: [colsStoV] },
  ]);

  if (write.ok && normEmail) {
    await upsertContactToMasterSheet({
      name: customerName,
      email: normEmail,
      sourceType: CONTACT_SOURCES.SALE,
      productOrPlanet: productDesc,
      status: fulfillmentStatus,
    }).catch((e) => console.warn('[MasterSheet] Contact sync warning (sale):', e?.message));
  }

  return {
    success: write.ok,
    spreadsheetId: getTargetSpreadsheetId(),
    tab: MASTER_TABS.ACCOUNTING,
    rowNumber: targetRow,
    orderId,
    grossAmountEur,
    vatRate,
    stripeFeeEur,
    podCostEur,
    deduplicated: Boolean(existingRow),
    error: write.error,
  };
}

// =============================================================================
// TEST-ROW CLEANUP HELPER (Preserves ALL pre-filled formulas!)
// =============================================================================

/**
 * Safely removes test rows matching `markerSubstring` (e.g. an E2E test email/prefix)
 * across all 4 data tabs WITHOUT touching any formula columns or Row 501 totals.
 */
export async function cleanupMasterSheetTestRows(markerSubstring) {
  const marker = String(markerSubstring || '').trim().toLowerCase();
  if (!marker || marker.length < 4) {
    return { success: false, error: 'REFUSING_BROAD_CLEANUP' };
  }

  const updates = [];
  const summary = { worlds: 0, wallpapers: 0, accounting: 0, contacts: 0 };

  // 1. 01_Wereldregistraties (clear A:M and P:U ONLY — keep N & O formulas!)
  const wRead = await sheetsGetValues(`${MASTER_TABS.WORLDS}!A2:U1000`);
  if (wRead.ok) {
    for (let i = 0; i < wRead.values.length; i++) {
      const row = wRead.values[i] || [];
      const hay = `${row[0] || ''} ${row[2] || ''} ${row[3] || ''} ${row[5] || ''}`.toLowerCase();
      if (hay.includes(marker)) {
        const r = 2 + i;
        updates.push({ range: `${MASTER_TABS.WORLDS}!A${r}:M${r}`, values: [Array(13).fill('')] });
        updates.push({ range: `${MASTER_TABS.WORLDS}!P${r}:U${r}`, values: [Array(6).fill('')] });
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

  // 3. 03_Boekhouding_Verkopen (clear A:K, N:O, S:V ONLY — keep L, M, P, Q, R formulas & Row 501!)
  const aRead = await sheetsGetValues(`${MASTER_TABS.ACCOUNTING}!A2:V500`);
  if (aRead.ok) {
    for (let i = 0; i < aRead.values.length; i++) {
      const row = aRead.values[i] || [];
      const hay = `${row[0] || ''} ${row[2] || ''} ${row[3] || ''} ${row[19] || ''}`.toLowerCase();
      if (hay.includes(marker)) {
        const r = 2 + i;
        updates.push({ range: `${MASTER_TABS.ACCOUNTING}!A${r}:K${r}`, values: [Array(11).fill('')] });
        updates.push({ range: `${MASTER_TABS.ACCOUNTING}!N${r}:O${r}`, values: [Array(2).fill('')] });
        updates.push({ range: `${MASTER_TABS.ACCOUNTING}!S${r}:V${r}`, values: [Array(4).fill('')] });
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
  // Routes status updates to 01_Wereldregistraties without ever touching legacy spreadsheets
  const idSet = new Set((identifiers || []).map((v) => String(v || '').trim().toLowerCase()).filter(Boolean));
  if (idSet.size === 0) return { success: true, updated: 0 };

  const read = await sheetsGetValues(`${MASTER_TABS.WORLDS}!A2:S1000`);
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
        range: `${MASTER_TABS.WORLDS}!P${r}:P${r}`,
        values: [[batchLabel || 'Klaar']],
      });
    }
  }
  if (updates.length === 0) return { success: true, updated: 0 };
  const write = await sheetsBatchUpdateValues(updates);
  return { success: write.ok, updated: updates.length, error: write.error };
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
