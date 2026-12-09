import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { supabase, isSupabaseConfigured, type Profile, type UserRole } from '../lib/supabase';
import { isFounderEmail } from '../lib/vipTokens';
import { normalizeWorldSubmission } from '../utils/worldCanonical';
import { atomicWriteFileSync, invalidateDossierCaches } from './resilience';
const FOUNDING_PASS_ID = 'AKN-VIP-2027-X0914';

// ─── File Persistence Paths ───────────────────────────────────────────────────
const DATA_DIR = path.resolve(process.cwd(), 'data');
const TMP_DIR = '/tmp';

const LOCAL_USERS_FILE = path.join(DATA_DIR, 'auth_users.json');
const TMP_USERS_FILE = path.join(TMP_DIR, 'sillow_auth_users.json');

const LOCAL_VOTES_FILE = path.join(DATA_DIR, 'votes_store.json');
const TMP_VOTES_FILE = path.join(TMP_DIR, 'sillow_votes_store.json');

const LOCAL_SUBMISSIONS_FILE = path.join(DATA_DIR, 'submissions_store.json');
const TMP_SUBMISSIONS_FILE = path.join(TMP_DIR, 'sillow_submissions_store.json');

// Ensure directory exists
if (!fs.existsSync(DATA_DIR)) {
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  } catch {}
}

// ─── Interfaces ───────────────────────────────────────────────────────────────
export interface AuthUserRecord {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  fullName: string;
  salt: string;
  passwordHash: string;
  role: UserRole;
  hasVipPass: boolean;
  vipCodeRedeemed?: string | null;
  subscriptionStatus: string;
  isPioneer: boolean;
  pioneerBadge?: string;
  claimedSector?: string | null;
  stripeCustomerId?: string;
  stripeSubscriptionId?: string;
  subscriptionRenewalDate?: string;
  subscriptionCancelAtPeriodEnd?: boolean;
  worldPassCount?: number;
  worldCreationSlots?: number;
  hasWorldSynthesis?: boolean;
  hasVerifiedComicPurchase?: boolean;
  comicOrderId?: string | null;
  planetClaimed?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface VoteRecord {
  submissionId: string;
  voters: string[]; // List of voter identifiers (userId or email or voterId)
  baselineVotes?: number;
  votesCount: number;
  authorId?: string | null;
  authorEmail?: string | null;
  authorUsername?: string | null;
  updatedAt: string;
}

// In-memory caches synced to disk
interface AuthStore {
  users: Record<string, AuthUserRecord>; // Keyed by lowercase email
}

interface VoteStore {
  votes: Record<string, VoteRecord>; // Keyed by submissionId
}

export interface SubmissionStore {
  submissions: Record<string, any>; // Keyed by submissionId
}

// Secret for HMAC session token signing
const SESSION_SECRET = process.env.AUTH_SECRET || process.env.STRIPE_SECRET_KEY || 'sillow-mill-akinoya-secure-session-secret-2027';

// ─── Storage Helpers (mtime-cached in memory + crash-safe atomic writes) ─────
const STORE_STAT_COALESCE_MS = 250;

function getCombinedDiskSignature(files: string[]): string {
  return files
    .map((file) => {
      try {
        const st = fs.statSync(file);
        return `${st.mtimeMs}:${st.size}`;
      } catch {
        return 'missing';
      }
    })
    .join('|');
}

let _usersDiskSig = '';
let _usersLastStatAt = 0;
let _votesDiskSig = '';
let _votesLastStatAt = 0;
let _submissionsDiskSig = '';
let _submissionsLastStatAt = 0;
let _submissionsRevision = 0;
let _cachedNormalizedSubmissions: { revision: number; diskSig: string; list: any[] } | null = null;

function loadUsersStore(forceReload = false): AuthStore {
  const now = Date.now();
  if (!forceReload && _userStoreLoaded && now - _usersLastStatAt < STORE_STAT_COALESCE_MS) {
    return _userStore;
  }
  const sig = getCombinedDiskSignature([LOCAL_USERS_FILE, TMP_USERS_FILE]);
  _usersLastStatAt = now;
  if (!forceReload && _userStoreLoaded && sig === _usersDiskSig) {
    return _userStore;
  }

  const merged: AuthStore = { users: {} };
  let found = false;
  // Read local baseline file first, then /tmp file to take precedence on Vercel/serverless
  for (const file of [LOCAL_USERS_FILE, TMP_USERS_FILE]) {
    if (fs.existsSync(file)) {
      try {
        const raw = fs.readFileSync(file, 'utf8');
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed.users === 'object') {
          Object.assign(merged.users, parsed.users);
          found = true;
        }
      } catch {}
    }
  }
  _userStore = found ? merged : { users: {} };
  _usersDiskSig = sig;
  _userStoreLoaded = true;
  return _userStore;
}

function saveUsersStore(store: AuthStore): void {
  const json = JSON.stringify(store, null, 2);
  const targets = [TMP_USERS_FILE, LOCAL_USERS_FILE];
  for (const file of targets) {
    atomicWriteFileSync(file, json);
  }
  _userStore = store;
  _userStoreLoaded = true;
  _usersDiskSig = getCombinedDiskSignature([LOCAL_USERS_FILE, TMP_USERS_FILE]);
  _usersLastStatAt = Date.now();
}

function loadVotesStore(forceReload = false): VoteStore {
  const now = Date.now();
  if (!forceReload && _voteStoreLoaded && now - _votesLastStatAt < STORE_STAT_COALESCE_MS) {
    return _voteStore;
  }
  const sig = getCombinedDiskSignature([LOCAL_VOTES_FILE, TMP_VOTES_FILE]);
  _votesLastStatAt = now;
  if (!forceReload && _voteStoreLoaded && sig === _votesDiskSig) {
    return _voteStore;
  }

  const merged: VoteStore = { votes: {} };
  let found = false;
  // Read local baseline file first, then overlay /tmp file
  for (const file of [LOCAL_VOTES_FILE, TMP_VOTES_FILE]) {
    if (fs.existsSync(file)) {
      try {
        const raw = fs.readFileSync(file, 'utf8');
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed.votes === 'object') {
          for (const [key, val] of Object.entries(parsed.votes as Record<string, VoteRecord>)) {
            if (!merged.votes[key]) {
              merged.votes[key] = val;
            } else {
              const existing = merged.votes[key];
              const combinedVoters = Array.from(new Set([...(existing.voters || []), ...(val.voters || [])]));
              merged.votes[key] = {
                ...existing,
                ...val,
                voters: combinedVoters,
                votesCount: Math.max(val.votesCount || 0, existing.votesCount || 0),
                updatedAt: val.updatedAt || existing.updatedAt,
              };
            }
          }
          found = true;
        }
      } catch {}
    }
  }
  _voteStore = found ? merged : { votes: {} };
  _votesDiskSig = sig;
  _voteStoreLoaded = true;
  return _voteStore;
}

function saveVotesStore(store: VoteStore): void {
  const json = JSON.stringify(store, null, 2);
  const targets = [TMP_VOTES_FILE, LOCAL_VOTES_FILE];
  for (const file of targets) {
    atomicWriteFileSync(file, json);
  }
  _voteStore = store;
  _voteStoreLoaded = true;
  _votesDiskSig = getCombinedDiskSignature([LOCAL_VOTES_FILE, TMP_VOTES_FILE]);
  _votesLastStatAt = Date.now();
  invalidateDossierCaches('votes');
}

function loadSubmissionsStore(forceReload = false): SubmissionStore {
  const now = Date.now();
  if (!forceReload && _submissionsStoreLoaded && now - _submissionsLastStatAt < STORE_STAT_COALESCE_MS) {
    return _submissionsStore;
  }
  const sig = getCombinedDiskSignature([LOCAL_SUBMISSIONS_FILE, TMP_SUBMISSIONS_FILE]);
  _submissionsLastStatAt = now;
  if (!forceReload && _submissionsStoreLoaded && sig === _submissionsDiskSig) {
    return _submissionsStore;
  }

  const merged: SubmissionStore = { submissions: {} };
  let found = false;
  for (const file of [LOCAL_SUBMISSIONS_FILE, TMP_SUBMISSIONS_FILE]) {
    if (fs.existsSync(file)) {
      try {
        const raw = fs.readFileSync(file, 'utf8');
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed.submissions === 'object') {
          Object.assign(merged.submissions, parsed.submissions);
          found = true;
        }
      } catch {}
    }
  }
  _submissionsStore = found ? merged : { submissions: {} };
  _submissionsDiskSig = sig;
  _submissionsStoreLoaded = true;
  _cachedNormalizedSubmissions = null;
  return _submissionsStore;
}

function saveSubmissionsStore(store: SubmissionStore): void {
  const json = JSON.stringify(store, null, 2);
  const targets = [TMP_SUBMISSIONS_FILE, LOCAL_SUBMISSIONS_FILE];
  for (const file of targets) {
    atomicWriteFileSync(file, json);
  }
  _submissionsStore = store;
  _submissionsStoreLoaded = true;
  _submissionsRevision++;
  _submissionsDiskSig = getCombinedDiskSignature([LOCAL_SUBMISSIONS_FILE, TMP_SUBMISSIONS_FILE]);
  _submissionsLastStatAt = Date.now();
  _cachedNormalizedSubmissions = null;
  invalidateDossierCaches('submissions');
}

let _userStoreLoaded = false;
let _voteStoreLoaded = false;
let _submissionsStoreLoaded = false;
let _userStore: AuthStore = { users: {} };
let _voteStore: VoteStore = { votes: {} };
let _submissionsStore: SubmissionStore = { submissions: {} };
_userStore = loadUsersStore(true);
_voteStore = loadVotesStore(true);
_submissionsStore = loadSubmissionsStore(true);

/**
 * Resets test accounts (e.g. Hanna RB / hanna.meers@gmail.com / Aethelgard)
 * to state zero in user and submission stores so onboarding can be cleanly tested.
 */
export function resetTestAccountData(email = 'hanna.meers@gmail.com'): void {
  const normEmail = email.toLowerCase().trim();
  _userStore = loadUsersStore();
  if (_userStore.users[normEmail]) {
    _userStore.users[normEmail].claimedSector = null;
    saveUsersStore(_userStore);
  }
  _submissionsStore = loadSubmissionsStore();
  let changed = false;
  for (const [key, sub] of Object.entries(_submissionsStore.submissions || {})) {
    const subEmail = String((sub as any)?.authorEmail || '').toLowerCase();
    const subName = String((sub as any)?.planetName || '').toLowerCase();
    if (subEmail === normEmail || subName === 'aethelgard' || key.toLowerCase().includes('aethelgard')) {
      delete _submissionsStore.submissions[key];
      changed = true;
    }
  }
  if (changed) {
    saveSubmissionsStore(_submissionsStore);
  }
}

// ─── Submissions Operations ───────────────────────────────────────────────────
export function findExistingSubmissionByAccount(userId?: string | null, email?: string | null): any | null {
  const normUid = String(userId || '').trim();
  const normEmail = String(email || '').trim().toLowerCase();
  if (!normUid && !normEmail) return null;

  _submissionsStore = loadSubmissionsStore();
  for (const sub of Object.values(_submissionsStore.submissions || {})) {
    const s = sub as any;
    const subUid = String(s?.userId || s?.user_id || '').trim();
    const subEmail = String(s?.authorEmail || s?.author_email || s?.humanAnswers?.email || '')
      .trim()
      .toLowerCase();
    if ((normUid && subUid && subUid === normUid) || (normEmail && subEmail && subEmail === normEmail)) {
      return s;
    }
  }
  return null;
}

export function resetUserWorldByEmail(email: string): {
  userUpdated: boolean;
  submissionsRemoved: number;
  removedIds: string[];
} {
  const normEmail = String(email || '').trim().toLowerCase();
  if (!normEmail) return { userUpdated: false, submissionsRemoved: 0, removedIds: [] };

  let userUpdated = false;
  let matchedUserId = '';
  _userStore = loadUsersStore();
  if (_userStore.users[normEmail]) {
    matchedUserId = _userStore.users[normEmail].id || '';
    _userStore.users[normEmail].planetClaimed = false;
    _userStore.users[normEmail].claimedSector = null;
    _userStore.users[normEmail].updatedAt = new Date().toISOString();
    saveUsersStore(_userStore);
    userUpdated = true;
  }

  _submissionsStore = loadSubmissionsStore();
  const removedIds: string[] = [];
  for (const [key, sub] of Object.entries(_submissionsStore.submissions || {})) {
    const s = sub as any;
    const subEmail = String(s?.authorEmail || s?.author_email || s?.humanAnswers?.email || '')
      .trim()
      .toLowerCase();
    const subUid = String(s?.userId || s?.user_id || '').trim();
    if (subEmail === normEmail || (matchedUserId && subUid && subUid === matchedUserId)) {
      delete _submissionsStore.submissions[key];
      removedIds.push(key);
    }
  }
  if (removedIds.length > 0) {
    saveSubmissionsStore(_submissionsStore);
  }

  return { userUpdated, submissionsRemoved: removedIds.length, removedIds };
}

export function purgeTestRecordsByMarker(marker: string): { usersRemoved: number; submissionsRemoved: number } {
  const m = String(marker || '').trim().toLowerCase();
  if (!m || m.length < 4) return { usersRemoved: 0, submissionsRemoved: 0 };

  let usersRemoved = 0;
  let submissionsRemoved = 0;

  _userStore = loadUsersStore();
  for (const key of Object.keys(_userStore.users || {})) {
    if (key.toLowerCase().includes(m)) {
      delete _userStore.users[key];
      usersRemoved++;
    }
  }
  if (usersRemoved > 0) saveUsersStore(_userStore);

  _submissionsStore = loadSubmissionsStore();
  for (const [key, sub] of Object.entries(_submissionsStore.submissions || {})) {
    const s = sub as any;
    const hay = `${key} ${s?.authorEmail || ''} ${s?.planetName || ''}`.toLowerCase();
    if (hay.includes(m)) {
      delete _submissionsStore.submissions[key];
      submissionsRemoved++;
    }
  }
  if (submissionsRemoved > 0) saveSubmissionsStore(_submissionsStore);

  return { usersRemoved, submissionsRemoved };
}

export function saveSubmissionRecord(sub: any): { success: boolean; conflict?: boolean; error?: string; existing?: any; submission: any } {
  if (!sub || !sub.id) {
    return { success: false, submission: sub };
  }
  _submissionsStore = loadSubmissionsStore();
  const existingList = Object.values(_submissionsStore.submissions || {});

  // Enforce strict 1 world per account (userId AND normalized email) unless updating same submission id
  const subUid = String(sub.userId || sub.user_id || '').trim();
  const subEmail = String(sub.authorEmail || sub.author_email || sub.humanAnswers?.email || '')
    .trim()
    .toLowerCase();
  const existingById = _submissionsStore.submissions[sub.id] || null;

  if (!sub.adminPreview && !sub.isPioneer && !existingById) {
    const existing = findExistingSubmissionByAccount(subUid, subEmail);
    if (existing && existing.id !== sub.id) {
      return {
        success: false,
        conflict: true,
        error: 'You have already created a world with this account. Only one world per account is allowed.',
        existing,
        submission: sub,
      };
    }
  }

  // Canonicalize & merge cleanly with any prior record so EVERY saved world
  // has complete 5-slot renders, deterministic coords, sequential editionNumber,
  // 9:16 Story Card metadata, and 9:16 Trailer template metadata.
  const normalized = normalizeWorldSubmission(sub, {
    existingRecord: existingById,
    existingList,
  });

  _submissionsStore.submissions[normalized.id] = normalized;
  saveSubmissionsStore(_submissionsStore);

  // Initialize or anchor author in votes store to enforce self-voting prevention permanently
  _voteStore = loadVotesStore();
  const existingVote = _voteStore.votes[normalized.id];
  const authorEmail = (normalized.authorEmail || (normalized.humanAnswers as any)?.email || '').trim().toLowerCase();
  const authorUsername = (normalized.authorUsername || '').trim().toLowerCase().replace(/^@/, '');
  const authorId = normalized.userId || null;

  if (existingVote) {
    if (authorId) existingVote.authorId = authorId;
    if (authorEmail) existingVote.authorEmail = authorEmail;
    if (authorUsername) existingVote.authorUsername = authorUsername;
    existingVote.updatedAt = new Date().toISOString();
    _voteStore.votes[normalized.id] = existingVote;
  } else {
    _voteStore.votes[normalized.id] = {
      submissionId: normalized.id,
      voters: [],
      baselineVotes: normalized.id === 'planet-amlemi-genesis-01' ? 3 : 1,
      votesCount: normalized.id === 'planet-amlemi-genesis-01' ? 3 : Math.max(1, normalized.votesCount || 1),
      authorId,
      authorEmail: authorEmail || null,
      authorUsername: authorUsername || null,
      updatedAt: new Date().toISOString(),
    };
  }
  saveVotesStore(_voteStore);

  return { success: true, submission: normalized };
}

export function getAllSubmissionRecords(): any[] {
  _submissionsStore = loadSubmissionsStore();
  if (
    _cachedNormalizedSubmissions &&
    _cachedNormalizedSubmissions.revision === _submissionsRevision &&
    _cachedNormalizedSubmissions.diskSig === _submissionsDiskSig
  ) {
    return _cachedNormalizedSubmissions.list;
  }
  const rawList = Object.values(_submissionsStore.submissions || {});
  const normalizedList = rawList
    .filter((item) => item && (item as any).id)
    .map((item) => normalizeWorldSubmission(item as Record<string, any>, { existingList: rawList }));
  _cachedNormalizedSubmissions = {
    revision: _submissionsRevision,
    diskSig: _submissionsDiskSig,
    list: normalizedList,
  };
  return normalizedList;
}

export function getSubmissionRecordByIdOrAccount(params: {
  id?: string | null;
  userId?: string | null;
  email?: string | null;
}): any | null {
  const all = getAllSubmissionRecords();
  const id = String(params.id || '').trim();
  const uid = String(params.userId || '').trim();
  const email = String(params.email || '').trim().toLowerCase();

  if (id) {
    const byId = all.find((s) => s.id === id);
    if (byId) return byId;
  }
  if (uid || email) {
    const byAccount = all.find((s) => {
      const sUid = String(s.userId || '').trim();
      const sEmail = String(s.authorEmail || (s.humanAnswers as any)?.email || '').trim().toLowerCase();
      return (uid && sUid && sUid === uid) || (email && sEmail && sEmail === email);
    });
    if (byAccount) return byAccount;
  }
  return null;
}

/**
 * Deploys a batch of custom world submissions to the live Galaxy Navigator.
 * Part of the Monday morning administrator batch routine.
 */
export function deployMondayBatchRecords(planetIds?: string[]): { deployedCount: number; deployedPlanets: any[] } {
  _submissionsStore = loadSubmissionsStore();
  const existingList = Object.values(_submissionsStore.submissions || {});
  const idSet = planetIds && planetIds.length > 0 ? new Set(planetIds.map((id) => String(id).trim())) : null;
  const deployedPlanets: any[] = [];
  const nowIso = new Date().toISOString();

  for (const [key, sub] of Object.entries(_submissionsStore.submissions || {})) {
    const s = sub as any;
    const shouldDeploy = idSet
      ? idSet.has(key) || idSet.has(s.id) || idSet.has(s.planetName)
      : !s.adminApproved;

    if (shouldDeploy) {
      const normalized = normalizeWorldSubmission(
        {
          ...s,
          adminApproved: true,
          isActivated: true,
          status: 'LIVE_GALAXY',
          deploymentBatchDate: nowIso,
          batchLabel: 'Monday Batch Deployment',
        },
        { existingRecord: s, existingList }
      );
      _submissionsStore.submissions[key] = normalized;
      deployedPlanets.push(normalized);
    }
  }

  if (deployedPlanets.length > 0) {
    saveSubmissionsStore(_submissionsStore);
  }

  return { deployedCount: deployedPlanets.length, deployedPlanets };
}

// ─── Password Cryptography ───────────────────────────────────────────────────
export function hashPassword(password: string): { salt: string; hash: string } {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return { salt, hash };
}

export function verifyPassword(password: string, salt: string, expectedHash: string): boolean {
  try {
    const derivedHash = crypto.scryptSync(password, salt, 64);
    const expectedBuf = Buffer.from(expectedHash, 'hex');
    return crypto.timingSafeEqual(derivedHash, expectedBuf);
  } catch {
    return false;
  }
}

// ─── Session Token Management ─────────────────────────────────────────────────
export function createSessionToken(userId: string, email: string): string {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const exp = Math.floor(Date.now() / 1000) + 30 * 24 * 60 * 60; // 30 days
  const payload = Buffer.from(JSON.stringify({ sub: userId, email, exp })).toString('base64url');
  const signature = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(`${header}.${payload}`)
    .digest('base64url');
  return `${header}.${payload}.${signature}`;
}

export function verifySessionToken(token: string): { valid: boolean; userId?: string; email?: string } {
  if (!token || typeof token !== 'string') return { valid: false };
  const parts = token.split('.');
  if (parts.length !== 3) return { valid: false };

  const [header, payload, signature] = parts;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(`${header}.${payload}`)
    .digest('base64url');

  try {
    const a = Buffer.from(signature);
    const b = Buffer.from(expectedSig);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      return { valid: false };
    }
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (data.exp && data.exp < Math.floor(Date.now() / 1000)) {
      return { valid: false }; // Expired
    }
    return { valid: true, userId: data.sub, email: data.email };
  } catch {
    return { valid: false };
  }
}

// ─── User Profile Transformer ─────────────────────────────────────────────────
function recordToProfile(u: AuthUserRecord): Profile {
  return {
    id: u.id,
    first_name: u.firstName,
    last_name: u.lastName,
    full_name: u.fullName,
    email: u.email,
    role: u.role,
    has_vip_pass: u.hasVipPass,
    subscription_status: u.subscriptionStatus,
    vip_code_redeemed: u.vipCodeRedeemed || null,
    is_vip: u.hasVipPass || u.role === 'VIP_GUEST' || u.role === 'CREATOR',
    is_subscriber: u.subscriptionStatus === 'active' || u.role === 'SUBSCRIBER' || u.role === 'ANNUAL_PASS' || u.role === 'CREATOR',
    is_annual_member: u.role === 'ANNUAL_PASS' || (u.subscriptionStatus === 'active' && u.role !== 'FREE'),
    stripe_customer_id: u.stripeCustomerId,
    stripe_subscription_id: u.stripeSubscriptionId,
    subscription_renewal_date: u.subscriptionRenewalDate,
    subscription_cancel_at_period_end: u.subscriptionCancelAtPeriodEnd,
    is_pioneer: u.isPioneer,
    pioneer_badge: u.pioneerBadge || (u.hasVipPass || u.role === 'VIP_GUEST' || u.role === 'CREATOR' ? '[VIP-PIONEER-2027]' : '[PIONEER-2027]'),
    claimed_sector: u.claimedSector || null,
    world_creation_slots: u.worldCreationSlots || u.worldPassCount || 0,
    has_world_synthesis: Boolean(u.hasWorldSynthesis || (u.worldCreationSlots && u.worldCreationSlots > 0)),
    has_verified_comic_purchase: Boolean(u.hasVerifiedComicPurchase),
    comic_order_id: u.comicOrderId || null,
    planet_claimed: Boolean(u.planetClaimed),
    created_at: u.createdAt,
    updated_at: u.updatedAt,
  };
}

export function getUserByEmail(email: string): AuthUserRecord | null {
  const cleanEmail = (email || '').trim().toLowerCase();
  if (!cleanEmail) return null;
  _userStore = loadUsersStore();
  return _userStore.users[cleanEmail] || null;
}

export function getUserByStripeCustomerId(customerId: string): AuthUserRecord | null {
  if (!customerId) return null;
  _userStore = loadUsersStore();
  for (const user of Object.values(_userStore.users)) {
    if (user.stripeCustomerId === customerId) {
      return user;
    }
  }
  return null;
}

export function updateUserSubscription(
  email: string,
  updates: {
    role?: UserRole;
    subscriptionStatus: string;
    stripeCustomerId?: string;
    stripeSubscriptionId?: string;
    subscriptionRenewalDate?: string;
    subscriptionCancelAtPeriodEnd?: boolean;
    hasVipPass?: boolean;
  }
): boolean {
  const cleanEmail = (email || '').trim().toLowerCase();
  if (!cleanEmail) return false;

  _userStore = loadUsersStore();
  let user = _userStore.users[cleanEmail];

  const now = new Date().toISOString();

  if (!user) {
    const userId = `usr_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
    const namePart = cleanEmail.split('@')[0] || 'Collector';
    const { salt, hash } = hashPassword(crypto.randomBytes(16).toString('hex'));

    user = {
      id: userId,
      email: cleanEmail,
      firstName: namePart,
      lastName: '',
      fullName: namePart,
      salt,
      passwordHash: hash,
      role: updates.role || 'ANNUAL_PASS',
      hasVipPass: updates.hasVipPass ?? true,
      subscriptionStatus: updates.subscriptionStatus,
      isPioneer: true,
      pioneerBadge: '[VIP-PIONEER-2027]',
      stripeCustomerId: updates.stripeCustomerId,
      stripeSubscriptionId: updates.stripeSubscriptionId,
      subscriptionRenewalDate: updates.subscriptionRenewalDate,
      subscriptionCancelAtPeriodEnd: updates.subscriptionCancelAtPeriodEnd ?? false,
      createdAt: now,
      updatedAt: now,
    };
  } else {
    if (updates.role) user.role = updates.role;
    user.subscriptionStatus = updates.subscriptionStatus;
    if (updates.stripeCustomerId) user.stripeCustomerId = updates.stripeCustomerId;
    if (updates.stripeSubscriptionId) user.stripeSubscriptionId = updates.stripeSubscriptionId;
    if (updates.subscriptionRenewalDate !== undefined) user.subscriptionRenewalDate = updates.subscriptionRenewalDate;
    if (updates.subscriptionCancelAtPeriodEnd !== undefined) user.subscriptionCancelAtPeriodEnd = updates.subscriptionCancelAtPeriodEnd;
    if (updates.hasVipPass !== undefined) user.hasVipPass = updates.hasVipPass;
    if (user.role === 'ANNUAL_PASS' || updates.subscriptionStatus === 'active') {
      user.hasVipPass = true;
      user.pioneerBadge = '[VIP-PIONEER-2027]';
    }
    user.updatedAt = now;
  }

  _userStore.users[cleanEmail] = user;
  saveUsersStore(_userStore);
  return true;
}

/**
 * Grants an official Äkinoya Pioneer World Pass creation slot to a user profile upon verified payment (€14.99).
 * Users are allowed to craft, mint, and retain unlimited custom worlds under a single account profile.
 */
export function grantWorldCreationSlot(email: string, passReference?: string): boolean {
  const cleanEmail = (email || '').trim().toLowerCase();
  if (!cleanEmail) return false;

  _userStore = loadUsersStore();
  let user = _userStore.users[cleanEmail];
  const now = new Date().toISOString();

  if (!user) {
    const userId = `usr_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
    const namePart = cleanEmail.split('@')[0] || 'Collector';
    const { salt, hash } = hashPassword(crypto.randomBytes(16).toString('hex'));

    user = {
      id: userId,
      email: cleanEmail,
      firstName: namePart,
      lastName: '',
      fullName: namePart,
      salt,
      passwordHash: hash,
      role: 'VIP_GUEST',
      hasVipPass: true,
      subscriptionStatus: 'active',
      isPioneer: true,
      pioneerBadge: '[VIP-PIONEER-2027]',
      worldCreationSlots: 1,
      worldPassCount: 1,
      hasWorldSynthesis: true,
      createdAt: now,
      updatedAt: now,
    };
  } else {
    user.worldCreationSlots = (user.worldCreationSlots || 0) + 1;
    user.worldPassCount = (user.worldPassCount || 0) + 1;
    user.hasWorldSynthesis = true;
    user.updatedAt = now;
  }

  _userStore.users[cleanEmail] = user;
  saveUsersStore(_userStore);
  return true;
}

/**
 * Consumes 1 world creation slot when a user mints a world into the system.
 */
export function consumeWorldCreationSlot(email: string): boolean {
  const cleanEmail = (email || '').trim().toLowerCase();
  if (!cleanEmail) return false;

  _userStore = loadUsersStore();
  const user = _userStore.users[cleanEmail];
  if (!user) return false;

  if (user.worldCreationSlots && user.worldCreationSlots > 0) {
    user.worldCreationSlots -= 1;
    user.updatedAt = new Date().toISOString();
    _userStore.users[cleanEmail] = user;
    saveUsersStore(_userStore);
    return true;
  }
  return false;
}

/**
 * Returns available world creation slots for a user.
 */
export function getUserWorldCreationSlots(email: string): number {
  const cleanEmail = (email || '').trim().toLowerCase();
  if (!cleanEmail) return 0;
  _userStore = loadUsersStore();
  const user = _userStore.users[cleanEmail];
  return user?.worldCreationSlots || 0;
}

/**
 * Checks if an email belongs to an authorized Sillow Mill owner / admin account
 * (used for admin-only self-testing on /qr-synthesis-gate).
 */
export function isOwnerAdminEmail(email?: string | null): boolean {
  const clean = (email || '').trim().toLowerCase();
  if (!clean) return false;
  return (
    isFounderEmail(clean) ||
    clean === 'odi@sillowmill.com' ||
    clean === 'sillowmill@gmail.com' ||
    clean === 'odi.selis3@gmail.com'
  );
}

/**
 * Marks a user account as having a verified physical Bingäa comic purchase
 * (unlocks the exclusive 1-slot planet creator on /qr-synthesis-gate).
 */
export function markUserVerifiedComicPurchase(email: string, orderId?: string): boolean {
  const cleanEmail = (email || '').trim().toLowerCase();
  if (!cleanEmail) return false;

  _userStore = loadUsersStore();
  let user = _userStore.users[cleanEmail];
  const now = new Date().toISOString();

  if (!user) {
    const userId = `usr_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
    const namePart = cleanEmail.split('@')[0] || 'Collector';
    const { salt, hash } = hashPassword(crypto.randomBytes(16).toString('hex'));

    user = {
      id: userId,
      email: cleanEmail,
      firstName: namePart,
      lastName: '',
      fullName: namePart,
      salt,
      passwordHash: hash,
      role: 'FREE',
      hasVipPass: false,
      subscriptionStatus: 'inactive',
      isPioneer: true,
      pioneerBadge: '[PIONEER-2027]',
      hasVerifiedComicPurchase: true,
      comicOrderId: orderId || null,
      planetClaimed: false,
      createdAt: now,
      updatedAt: now,
    };
  } else {
    user.hasVerifiedComicPurchase = true;
    if (orderId) user.comicOrderId = orderId;
    if (user.planetClaimed === undefined) user.planetClaimed = false;
    user.updatedAt = now;
  }

  _userStore.users[cleanEmail] = user;
  saveUsersStore(_userStore);
  return true;
}

/**
 * Marks a user's planet slot as claimed and binds the planet name.
 * Pass `isVerifiedComicPurchase = false` for Open Early-Access claims so strict
 * post-launch comic ownership tracking remains accurate.
 */
export function markUserPlanetClaimed(
  email: string,
  planetName: string,
  isVerifiedComicPurchase: boolean = true
): boolean {
  const cleanEmail = (email || '').trim().toLowerCase();
  if (!cleanEmail) return false;

  _userStore = loadUsersStore();
  const user = _userStore.users[cleanEmail];
  const now = new Date().toISOString();

  if (user) {
    user.planetClaimed = true;
    user.claimedSector = planetName || user.claimedSector || null;
    if (isVerifiedComicPurchase) {
      user.hasVerifiedComicPurchase = true;
    }
    user.updatedAt = now;
    _userStore.users[cleanEmail] = user;
    saveUsersStore(_userStore);
    return true;
  }

  // Create minimal record if user only existed in Supabase auth
  const userId = `usr_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
  const namePart = cleanEmail.split('@')[0] || 'Collector';
  const { salt, hash } = hashPassword(crypto.randomBytes(16).toString('hex'));
  _userStore.users[cleanEmail] = {
    id: userId,
    email: cleanEmail,
    firstName: namePart,
    lastName: '',
    fullName: namePart,
    salt,
    passwordHash: hash,
    role: 'FREE',
    hasVipPass: false,
    subscriptionStatus: 'inactive',
    isPioneer: true,
    pioneerBadge: '[PIONEER-2027]',
    hasVerifiedComicPurchase: isVerifiedComicPurchase,
    planetClaimed: true,
    claimedSector: planetName || null,
    createdAt: now,
    updatedAt: now,
  };
  saveUsersStore(_userStore);
  return true;
}


// ─── Authentication Operations ────────────────────────────────────────────────
export async function registerUserCredentials(params: {
  email: string;
  password: string;
  firstName: string;
  lastName?: string;
  role?: UserRole;
  passCode?: string;
}): Promise<{ success: boolean; user?: any; profile?: Profile; sessionToken?: string; error?: string }> {
  const cleanEmail = params.email.trim().toLowerCase();
  const cleanFirst = params.firstName.trim();
  const cleanLast = (params.lastName || '').trim();

  if (!cleanEmail || !cleanEmail.includes('@')) {
    return { success: false, error: 'Please enter a valid email address.' };
  }
  if (!params.password || params.password.length < 6) {
    return { success: false, error: 'Password must be at least 6 characters.' };
  }
  if (!cleanFirst) {
    return { success: false, error: 'First name is required.' };
  }

  _userStore = loadUsersStore();

  if (_userStore.users[cleanEmail]) {
    return { success: false, error: 'An account with this email already exists. Please sign in.' };
  }

  const { salt, hash } = hashPassword(params.password);
  const isFounder = isFounderEmail(cleanEmail);
  const role: UserRole = isFounder ? 'CREATOR' : params.role || 'FREE';
  const hasVipPass = Boolean(isFounder || role === 'VIP_GUEST' || role === 'CREATOR' || params.passCode);
  const now = new Date().toISOString();
  const userId = `usr_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;

  const newRecord: AuthUserRecord = {
    id: userId,
    email: cleanEmail,
    firstName: cleanFirst,
    lastName: cleanLast,
    fullName: `${cleanFirst} ${cleanLast}`.trim(),
    salt,
    passwordHash: hash,
    role,
    hasVipPass,
    vipCodeRedeemed: isFounder ? FOUNDING_PASS_ID : params.passCode || null,
    subscriptionStatus: isFounder ? 'active' : 'inactive',
    isPioneer: true,
    pioneerBadge: hasVipPass || role === 'VIP_GUEST' || role === 'CREATOR' ? '[VIP-PIONEER-2027]' : '[PIONEER-2027]',
    claimedSector: isFounder ? 'Ämlemi' : null,
    createdAt: now,
    updatedAt: now,
  };

  _userStore.users[cleanEmail] = newRecord;
  saveUsersStore(_userStore);

  const profile = recordToProfile(newRecord);
  const sessionToken = createSessionToken(newRecord.id, newRecord.email);
  const user = {
    id: newRecord.id,
    email: newRecord.email,
    user_metadata: {
      first_name: newRecord.firstName,
      last_name: newRecord.lastName,
      full_name: newRecord.fullName,
    },
  };

  return {
    success: true,
    user,
    profile,
    sessionToken,
  };
}

export async function loginUserCredentials(
  email: string,
  password: string
): Promise<{ success: boolean; user?: any; profile?: Profile; sessionToken?: string; error?: string }> {
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail || !cleanEmail.includes('@')) {
    return { success: false, error: 'Please enter a valid email address.' };
  }
  if (!password) {
    return { success: false, error: 'Please enter your password.' };
  }

  _userStore = loadUsersStore();
  const existing = _userStore.users[cleanEmail];

  if (!existing) {
    return { success: false, error: 'Invalid email or password.' };
  }

  const isMatch = verifyPassword(password, existing.salt, existing.passwordHash);
  if (!isMatch) {
    return { success: false, error: 'Invalid email or password.' };
  }

  const profile = recordToProfile(existing);
  const sessionToken = createSessionToken(existing.id, existing.email);
  const user = {
    id: existing.id,
    email: existing.email,
    user_metadata: {
      first_name: existing.firstName,
      last_name: existing.lastName,
      full_name: existing.fullName,
    },
  };

  return {
    success: true,
    user,
    profile,
    sessionToken,
  };
}

export async function updateUserPassword(
  email: string,
  newPassword: string
): Promise<{ success: boolean; error?: string }> {
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail || !cleanEmail.includes('@')) {
    return { success: false, error: 'Please enter a valid email address.' };
  }
  if (!newPassword || newPassword.length < 6) {
    return { success: false, error: 'Password must be at least 6 characters.' };
  }

  _userStore = loadUsersStore();
  const existing = _userStore.users[cleanEmail];

  const { salt, hash } = hashPassword(newPassword);

  if (!existing) {
    const isFounder = isFounderEmail(cleanEmail);
    const role: UserRole = isFounder ? 'CREATOR' : 'FREE';
    const now = new Date().toISOString();
    const userId = `usr_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
    const newRecord: AuthUserRecord = {
      id: userId,
      email: cleanEmail,
      firstName: cleanEmail.split('@')[0],
      lastName: '',
      fullName: cleanEmail.split('@')[0],
      salt,
      passwordHash: hash,
      role,
      hasVipPass: isFounder,
      subscriptionStatus: isFounder ? 'active' : 'inactive',
      isPioneer: true,
      pioneerBadge: isFounder ? '[VIP-PIONEER-2027]' : '[PIONEER-2027]',
      createdAt: now,
      updatedAt: now,
    };
    _userStore.users[cleanEmail] = newRecord;
    saveUsersStore(_userStore);
    return { success: true };
  }

  existing.salt = salt;
  existing.passwordHash = hash;
  existing.updatedAt = new Date().toISOString();

  _userStore.users[cleanEmail] = existing;
  saveUsersStore(_userStore);

  return { success: true };
}

export async function getUserFromSessionToken(
  token: string
): Promise<{ success: boolean; user?: any; profile?: Profile; error?: string }> {
  const verified = verifySessionToken(token);
  if (!verified.valid || !verified.email) {
    return { success: false, error: 'Invalid or expired session token.' };
  }

  _userStore = loadUsersStore();
  const existing = _userStore.users[verified.email.toLowerCase()];
  if (!existing) {
    return { success: false, error: 'User record not found.' };
  }

  return {
    success: true,
    user: {
      id: existing.id,
      email: existing.email,
      user_metadata: {
        first_name: existing.firstName,
        last_name: existing.lastName,
        full_name: existing.fullName,
      },
    },
    profile: recordToProfile(existing),
  };
}

// ─── Voting & Self-Vote Prevention ────────────────────────────────────────────
export function castSubmissionVote(params: {
  submissionId: string;
  voterId: string;
  voterEmail?: string;
  voterUsername?: string;
  submissionAuthorId?: string;
  submissionAuthorEmail?: string;
  submissionAuthorUsername?: string;
  baseVotes?: number;
}): { success: boolean; newVotesCount: number; hasVoted: boolean; error?: string } {
  const {
    submissionId,
    voterId,
    voterEmail,
    voterUsername,
    submissionAuthorId,
    submissionAuthorEmail,
    submissionAuthorUsername,
    baseVotes,
  } = params;

  if (!submissionId) {
    return { success: false, newVotesCount: 1, hasVoted: false, error: 'Missing submission ID.' };
  }
  if (!voterId) {
    return { success: false, newVotesCount: 1, hasVoted: false, error: 'Voter identification required.' };
  }

  _voteStore = loadVotesStore();
  _submissionsStore = loadSubmissionsStore();

  const storedSub = _submissionsStore.submissions[submissionId];
  const existingVote = _voteStore.votes[submissionId] || {
    submissionId,
    voters: [],
    baselineVotes: submissionId === 'planet-amlemi-genesis-01' ? 3 : 1,
    votesCount: submissionId === 'planet-amlemi-genesis-01' ? 3 : Math.max(1, baseVotes || 1),
    authorId: submissionAuthorId || storedSub?.userId || null,
    authorEmail: submissionAuthorEmail || storedSub?.authorEmail || storedSub?.humanAnswers?.email || null,
    authorUsername: submissionAuthorUsername || storedSub?.authorUsername || null,
    updatedAt: new Date().toISOString(),
  };

  // ─── Strict Self-Vote Prevention ──────────────────────────────────────────
  const cleanVoterEmail = voterEmail?.trim().toLowerCase();
  const cleanAuthorEmail = (
    submissionAuthorEmail ||
    existingVote.authorEmail ||
    storedSub?.authorEmail ||
    storedSub?.humanAnswers?.email ||
    ''
  ).trim().toLowerCase();

  const cleanVoterUser = voterUsername?.trim().toLowerCase().replace(/^@/, '');
  const cleanAuthorUser = (
    submissionAuthorUsername ||
    existingVote.authorUsername ||
    storedSub?.authorUsername ||
    ''
  ).trim().toLowerCase().replace(/^@/, '');

  const effectiveAuthorId = submissionAuthorId || existingVote.authorId || storedSub?.userId;
  const voterUserRecord = cleanVoterEmail ? _userStore.users[cleanVoterEmail] : null;

  const isSelfById = Boolean(effectiveAuthorId && voterId && (effectiveAuthorId === voterId || effectiveAuthorId === `id:${voterId}`));
  const isSelfByEmail = Boolean(cleanVoterEmail && cleanAuthorEmail && cleanVoterEmail === cleanAuthorEmail);
  const isSelfByUsername = Boolean(cleanVoterUser && cleanAuthorUser && cleanVoterUser === cleanAuthorUser);
  const isSelfByRegisteredId = Boolean(voterUserRecord?.id && effectiveAuthorId && voterUserRecord.id === effectiveAuthorId);
  const isSelfByAuthorUser = Boolean(cleanAuthorEmail && voterUserRecord && voterUserRecord.email === cleanAuthorEmail);

  if (isSelfById || isSelfByEmail || isSelfByUsername || isSelfByRegisteredId || isSelfByAuthorUser) {
    return {
      success: false,
      newVotesCount: existingVote.votesCount || baseVotes || 1,
      hasVoted: false,
      error: 'Self-voting is not allowed: You cannot vote for your own world submission.',
    };
  }

  // Define voter match predicate
  const isVoterMatch = (entry: string) => {
    if (!entry) return false;
    if (entry === voterId || entry === `id:${voterId}`) return true;
    if (cleanVoterEmail && (entry === cleanVoterEmail || entry === `email:${cleanVoterEmail}`)) return true;
    if (voterUserRecord?.id && (entry === voterUserRecord.id || entry === `id:${voterUserRecord.id}`)) return true;
    return false;
  };

  const hasAlreadyVoted = existingVote.voters.some(isVoterMatch);
  let hasVoted = false;

  if (hasAlreadyVoted) {
    // Un-vote: purge all matching keys for this voter
    existingVote.voters = existingVote.voters.filter((v) => !isVoterMatch(v));
    hasVoted = false;
  } else {
    // Cast vote: add single canonical key for this voter
    const canonicalKey = cleanVoterEmail ? `email:${cleanVoterEmail}` : `id:${voterId}`;
    existingVote.voters.push(canonicalKey);
    hasVoted = true;
  }

  // Calculate clean, deterministic vote count
  const isAmlemi = submissionId === 'planet-amlemi-genesis-01';
  const baseline = isAmlemi ? 3 : (existingVote.baselineVotes || 1);
  existingVote.baselineVotes = baseline;

  const calculatedVotes = baseline + existingVote.voters.length;
  existingVote.votesCount = calculatedVotes;
  existingVote.updatedAt = new Date().toISOString();

  if (submissionAuthorId) existingVote.authorId = submissionAuthorId;
  if (cleanAuthorEmail) existingVote.authorEmail = cleanAuthorEmail;
  if (cleanAuthorUser) existingVote.authorUsername = cleanAuthorUser;

  _voteStore.votes[submissionId] = existingVote;
  saveVotesStore(_voteStore);

  // Sync vote directly to Supabase if database connection is live
  if (isSupabaseConfigured) {
    Promise.resolve(
      supabase
        .from('user_dossiers')
        .update({ votes_count: calculatedVotes })
        .eq('id', submissionId)
    ).catch((err: unknown) => console.warn('[Vote] Supabase sync notice:', err));
  }

  return {
    success: true,
    newVotesCount: calculatedVotes,
    hasVoted,
  };
}

export function getVotesSummary(voterId?: string, voterEmail?: string, persistentVoterId?: string): {
  votesCountByDossier: Record<string, number>;
  userVotedIds: string[];
} {
  _voteStore = loadVotesStore();
  const cleanVoterEmail = voterEmail?.trim().toLowerCase();
  const voterUser = cleanVoterEmail ? _userStore.users[cleanVoterEmail] : null;

  const isVoterMatch = (entry: string) => {
    if (!entry) return false;
    if (voterId && (entry === voterId || entry === `id:${voterId}`)) return true;
    if (persistentVoterId && (entry === persistentVoterId || entry === `id:${persistentVoterId}`)) return true;
    if (cleanVoterEmail && (entry === cleanVoterEmail || entry === `email:${cleanVoterEmail}`)) return true;
    if (voterUser && (entry === voterUser.id || entry === `id:${voterUser.id}`)) return true;
    return false;
  };

  const votesCountByDossier: Record<string, number> = {};
  const userVotedIds: string[] = [];

  for (const [subId, record] of Object.entries(_voteStore.votes)) {
    votesCountByDossier[subId] = record.votesCount;
    if (record.voters.some(isVoterMatch)) {
      userVotedIds.push(subId);
    }
  }

  // Ensure Ämlemi default baseline of at least 3
  if (votesCountByDossier['planet-amlemi-genesis-01'] === undefined) {
    votesCountByDossier['planet-amlemi-genesis-01'] = 3;
  }

  return { votesCountByDossier, userVotedIds };
}
