/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { isFounderEmail } from '../lib/vipTokens';
import { isOwnerAdminEmail, getSubmissionRecordByIdOrAccount, getUserByEmail } from './authVoteService';
import { atomicWriteFileSync, invalidateDossierCaches } from './resilience';
import { validateUserText } from '../utils/profanityFilter';

export type LoungeChatChannel = 'general-lounge' | 'wip-feedback' | 'remixes-collabs';
export type ShowcaseCategory = 'Remix' | 'Beat' | 'Vocals' | 'Visual Art' | 'Lore';
export type LoungeRoleBadge = 'FOUNDER · ODI' | 'PIONEER MEMBER' | 'ARTIST' | 'PIONEER';

export const VALID_LOUNGE_CHANNELS: ReadonlyArray<LoungeChatChannel> = [
  'general-lounge',
  'wip-feedback',
  'remixes-collabs',
];

export const VALID_SHOWCASE_CATEGORIES: ReadonlyArray<ShowcaseCategory> = [
  'Remix',
  'Beat',
  'Vocals',
  'Visual Art',
  'Lore',
];

export interface LoungeChatMessageRecord {
  id: string;
  channel: LoungeChatChannel;
  authorId: string;
  authorName: string;
  authorEmail?: string;
  roleBadge: LoungeRoleBadge;
  planetTag?: string | null;
  isFounder: boolean;
  body: string;
  createdAt: string;
}

export interface LoungeShowcaseReplyRecord {
  id: string;
  authorId: string;
  authorName: string;
  authorEmail?: string;
  roleBadge: LoungeRoleBadge;
  planetTag?: string | null;
  isFounder: boolean;
  body: string;
  createdAt: string;
}

export interface LoungeShowcasePostRecord {
  id: string;
  authorId: string;
  authorName: string;
  authorEmail?: string;
  roleBadge: LoungeRoleBadge;
  planetTag?: string | null;
  isFounder: boolean;
  title: string;
  category: ShowcaseCategory;
  mediaUrl?: string | null;
  pitch: string;
  feedbackQuestion: string;
  likedBy: string[];
  replies: LoungeShowcaseReplyRecord[];
  odiReplied: boolean;
  pinned?: boolean;
  createdAt: string;
  updatedAt: string;
}

interface PioneerLoungeStore {
  version: number;
  messages: LoungeChatMessageRecord[];
  showcase: LoungeShowcasePostRecord[];
  updatedAt: string;
}

export interface PublicLoungeChatMessage {
  id: string;
  channel: LoungeChatChannel;
  authorId: string;
  authorName: string;
  roleBadge: LoungeRoleBadge;
  planetTag?: string | null;
  isFounder: boolean;
  body: string;
  createdAt: string;
}

export interface PublicLoungeShowcaseReply {
  id: string;
  authorId: string;
  authorName: string;
  roleBadge: LoungeRoleBadge;
  planetTag?: string | null;
  isFounder: boolean;
  body: string;
  createdAt: string;
}

export interface PublicLoungeShowcasePost {
  id: string;
  authorId: string;
  authorName: string;
  roleBadge: LoungeRoleBadge;
  planetTag?: string | null;
  isFounder: boolean;
  title: string;
  category: ShowcaseCategory;
  mediaUrl?: string | null;
  pitch: string;
  feedbackQuestion: string;
  likesCount: number;
  hasLiked: boolean;
  replies: PublicLoungeShowcaseReply[];
  odiReplied: boolean;
  pinned?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface LoungeActor {
  userId?: string | null;
  email?: string | null;
  displayName?: string | null;
  role?: string | null;
  isMember?: boolean;
  isArtist?: boolean;
  planetTag?: string | null;
}

// ─── Persistence Paths & mtime Cache ──────────────────────────────────────────
const DATA_DIR = path.resolve(process.cwd(), 'data');
const LOCAL_LOUNGE_FILE = path.join(DATA_DIR, 'pioneer_lounge_store.json');
const TMP_LOUNGE_FILE = '/tmp/sillow_pioneer_lounge_store.json';
const STORE_STAT_COALESCE_MS = 250;
const MAX_CHAT_MESSAGES = 360;
const MAX_SHOWCASE_POSTS = 120;

let _loungeStoreLoaded = false;
let _loungeDiskSig = '';
let _loungeLastStatAt = 0;
let _loungeStore: PioneerLoungeStore = createSeedLoungeStore();

function createSeedLoungeStore(): PioneerLoungeStore {
  const seedTime1 = '2026-12-08T10:00:00.000Z';
  const seedTime2 = '2026-12-08T10:05:00.000Z';
  const seedTime3 = '2026-12-08T10:12:00.000Z';
  const seedTime4 = '2026-12-08T10:18:00.000Z';

  return {
    version: 1,
    updatedAt: seedTime4,
    messages: [
      {
        id: 'msg-odi-welcome-general-01',
        channel: 'general-lounge',
        authorId: 'user-odi-founder',
        authorName: 'Odi Selis',
        roleBadge: 'FOUNDER · ODI',
        planetTag: 'Ämlemi',
        isFounder: true,
        body: "Welcome home to the Pioneer Lounge! Seriously — thank you for being part of this inner circle and believing in Äkinoya from the ground up. Say hello, tell us where you're tuning in from, and let us know what you love creating.",
        createdAt: seedTime1,
      },
      {
        id: 'msg-odi-pulse-general-02',
        channel: 'general-lounge',
        authorId: 'user-odi-founder',
        authorName: 'Odi Selis',
        roleBadge: 'FOUNDER · ODI',
        planetTag: 'Ämlemi',
        isFounder: true,
        body: "Quick studio pulse heading into January 9, 2027: I'm finalizing the 24-bit Dream of Äkinoya vocal stems, cleaning up the Logic Pro vocal chains, and putting finishing touches on the visualizers. Drop a WIP or track on the Showcase wall anytime — I listen personally every week.",
        createdAt: seedTime2,
      },
      {
        id: 'msg-odi-welcome-wip-01',
        channel: 'wip-feedback',
        authorId: 'user-odi-founder',
        authorName: 'Odi Selis',
        roleBadge: 'FOUNDER · ODI',
        planetTag: 'Ämlemi',
        isFounder: true,
        body: "Got a rough demo, vocal take, synth patch, or visual concept you're still shaping? Drop it here — it never needs to be polished. Honest, supportive studio notes from me and fellow Pioneers.",
        createdAt: seedTime3,
      },
      {
        id: 'msg-odi-welcome-collabs-01',
        channel: 'remixes-collabs',
        authorId: 'user-odi-founder',
        authorName: 'Odi Selis',
        roleBadge: 'FOUNDER · ODI',
        planetTag: 'Ämlemi',
        isFounder: true,
        body: "Looking for a producer, vocalist, visual artist, or worldbuilder to team up with? Introduce your craft and what kind of remix or collab sparks your energy right here.",
        createdAt: seedTime4,
      },
    ],
    showcase: [
      {
        id: 'showcase-odi-studio-checkin-01',
        authorId: 'user-odi-founder',
        authorName: 'Odi Selis',
        roleBadge: 'FOUNDER · ODI',
        planetTag: 'Ämlemi',
        isFounder: true,
        title: 'Studio Check-In: Dream of Äkinoya — Stem & Visualizer Prep',
        category: 'Vocals',
        mediaUrl: null,
        pitch:
          'Putting the final sheen on the dry & wet vocal stems, Logic Pro bus routing, and 4K planetary loops for our January 9 launch drop. This Feedback Wall is our dedicated creative table — share your remixes, beats, vocal takes, concept art, or lore sketches anytime.',
        feedbackQuestion:
          'Which Dream of Äkinoya track stems or production breakdowns are you most excited to flip or dive into first?',
        likedBy: ['user-odi-founder'],
        replies: [
          {
            id: 'reply-odi-welcome-01',
            authorId: 'user-odi-founder',
            authorName: 'Odi Selis',
            roleBadge: 'FOUNDER · ODI',
            planetTag: 'Ämlemi',
            isFounder: true,
            body: "Drop your own track, remix, or visual sketch using the 'Share Your Work' button above — every piece gets thoughtful notes, and when I review your drop you'll see the golden Studio Feedback highlight right on your card.",
            createdAt: seedTime4,
          },
        ],
        odiReplied: true,
        pinned: true,
        createdAt: seedTime2,
        updatedAt: seedTime4,
      },
    ],
  };
}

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

function mergeSeedIfEmpty(store: PioneerLoungeStore): PioneerLoungeStore {
  const seed = createSeedLoungeStore();
  const messages = Array.isArray(store.messages) && store.messages.length > 0 ? store.messages : seed.messages;
  const showcase = Array.isArray(store.showcase) && store.showcase.length > 0 ? store.showcase : seed.showcase;
  return {
    version: store.version || 1,
    messages,
    showcase,
    updatedAt: store.updatedAt || new Date().toISOString(),
  };
}

function loadLoungeStore(forceReload = false): PioneerLoungeStore {
  const now = Date.now();
  if (!forceReload && _loungeStoreLoaded && now - _loungeLastStatAt < STORE_STAT_COALESCE_MS) {
    return _loungeStore;
  }

  const sig = getCombinedDiskSignature([LOCAL_LOUNGE_FILE, TMP_LOUNGE_FILE]);
  _loungeLastStatAt = now;
  if (!forceReload && _loungeStoreLoaded && sig === _loungeDiskSig) {
    return _loungeStore;
  }

  const msgById = new Map<string, LoungeChatMessageRecord>();
  const postById = new Map<string, LoungeShowcasePostRecord>();
  let found = false;
  let latestUpdated = '';

  for (const file of [LOCAL_LOUNGE_FILE, TMP_LOUNGE_FILE]) {
    if (!fs.existsSync(file)) continue;
    try {
      const raw = fs.readFileSync(file, 'utf8');
      const parsed = JSON.parse(raw) as Partial<PioneerLoungeStore>;
      if (parsed && Array.isArray(parsed.messages)) {
        for (const m of parsed.messages) {
          if (m?.id) msgById.set(m.id, m);
        }
        found = true;
      }
      if (parsed && Array.isArray(parsed.showcase)) {
        for (const s of parsed.showcase) {
          if (s?.id) postById.set(s.id, s);
        }
        found = true;
      }
      if (parsed?.updatedAt && parsed.updatedAt > latestUpdated) {
        latestUpdated = parsed.updatedAt;
      }
    } catch {}
  }

  if (!found) {
    _loungeStore = createSeedLoungeStore();
  } else {
    const messages = Array.from(msgById.values()).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    const showcase = Array.from(postById.values()).sort((a, b) => {
      if (a.pinned && !b.pinned) return -1;
      if (!a.pinned && b.pinned) return 1;
      return b.createdAt.localeCompare(a.createdAt);
    });
    _loungeStore = mergeSeedIfEmpty({
      version: 1,
      messages,
      showcase,
      updatedAt: latestUpdated || new Date().toISOString(),
    });
  }

  _loungeDiskSig = sig;
  _loungeStoreLoaded = true;
  return _loungeStore;
}

function saveLoungeStore(store: PioneerLoungeStore): void {
  store.updatedAt = new Date().toISOString();
  const json = JSON.stringify(store, null, 2);
  for (const file of [TMP_LOUNGE_FILE, LOCAL_LOUNGE_FILE]) {
    atomicWriteFileSync(file, json);
  }
  _loungeStore = store;
  _loungeStoreLoaded = true;
  _loungeDiskSig = getCombinedDiskSignature([LOCAL_LOUNGE_FILE, TMP_LOUNGE_FILE]);
  _loungeLastStatAt = Date.now();
  invalidateDossierCaches('lounge');
}

// Hydrate once on module load
_loungeStore = loadLoungeStore(true);

function isFounderActor(actor: LoungeActor): boolean {
  const email = String(actor.email || '').trim().toLowerCase();
  const role = String(actor.role || '').trim().toUpperCase();
  return Boolean(
    (email && (isFounderEmail(email) || isOwnerAdminEmail(email))) ||
      role === 'CREATOR'
  );
}

function resolveActorIdentity(actor: LoungeActor): {
  authorId: string;
  authorName: string;
  authorEmail: string;
  roleBadge: LoungeRoleBadge;
  planetTag: string | null;
  isFounder: boolean;
} {
  const cleanEmail = String(actor.email || '').trim().toLowerCase();
  const storedUser = cleanEmail ? getUserByEmail(cleanEmail) : null;
  const founder = isFounderActor({
    ...actor,
    role: storedUser?.role || actor.role,
  });

  const authorId = String(storedUser?.id || actor.userId || (cleanEmail ? `email:${cleanEmail}` : '')).trim();

  const rawName = String(
    actor.displayName ||
      storedUser?.fullName ||
      (cleanEmail ? cleanEmail.split('@')[0] : '') ||
      'Pioneer Member'
  )
    .trim()
    .slice(0, 64);
  const authorName = founder && (!rawName || rawName.toLowerCase().includes('patron')) ? 'Odi Selis' : rawName;

  const normalizedRole = String(storedUser?.role || actor.role || '').trim().toUpperCase();
  const hasMembership = Boolean(
    actor.isMember ||
      storedUser?.hasVipPass ||
      storedUser?.subscriptionStatus === 'active' ||
      normalizedRole === 'ANNUAL_PASS' ||
      normalizedRole === 'VIP_GUEST' ||
      normalizedRole === 'SUBSCRIBER'
  );

  let roleBadge: LoungeRoleBadge = 'PIONEER';
  if (founder) {
    roleBadge = 'FOUNDER · ODI';
  } else if (actor.isArtist || normalizedRole === 'ARTIST') {
    roleBadge = 'ARTIST';
  } else if (hasMembership) {
    roleBadge = 'PIONEER MEMBER';
  }

  // Resolve planet tag from actor, stored user profile, or submission record
  let planetTag: string | null = String(actor.planetTag || storedUser?.claimedSector || '').trim() || null;
  if (!planetTag && founder) {
    planetTag = 'Ämlemi';
  }
  if (!planetTag && (authorId || cleanEmail)) {
    const ownedWorld = getSubmissionRecordByIdOrAccount({ userId: authorId, email: cleanEmail });
    if (ownedWorld?.planetName) {
      planetTag = String(ownedWorld.planetName).trim();
    }
  }
  if (planetTag) {
    planetTag = planetTag.slice(0, 40);
  }

  return {
    authorId: authorId || `usr_${crypto.randomBytes(4).toString('hex')}`,
    authorName,
    authorEmail: cleanEmail,
    roleBadge,
    planetTag,
    isFounder: founder,
  };
}

function sanitizeOptionalHttpUrl(raw?: string | null): { valid: boolean; url: string | null; error?: string } {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return { valid: true, url: null };
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return { valid: false, url: null, error: 'Links must start with https:// or http://' };
    }
    return { valid: true, url: parsed.toString().slice(0, 500) };
  } catch {
    return { valid: false, url: null, error: 'Please enter a valid URL (SoundCloud, YouTube, Drive, Instagram, etc.).' };
  }
}

function toPublicMessage(m: LoungeChatMessageRecord): PublicLoungeChatMessage {
  return {
    id: m.id,
    channel: m.channel,
    authorId: m.authorId,
    authorName: m.authorName,
    roleBadge: m.roleBadge,
    planetTag: m.planetTag || null,
    isFounder: Boolean(m.isFounder),
    body: m.body,
    createdAt: m.createdAt,
  };
}

function toPublicShowcase(post: LoungeShowcasePostRecord, viewerKey?: string): PublicLoungeShowcasePost {
  const likedBy = Array.isArray(post.likedBy) ? post.likedBy : [];
  const normViewer = String(viewerKey || '').trim().toLowerCase();
  const hasLiked = Boolean(normViewer && likedBy.some((k) => k.toLowerCase() === normViewer));

  return {
    id: post.id,
    authorId: post.authorId,
    authorName: post.authorName,
    roleBadge: post.roleBadge,
    planetTag: post.planetTag || null,
    isFounder: Boolean(post.isFounder),
    title: post.title,
    category: post.category,
    mediaUrl: post.mediaUrl || null,
    pitch: post.pitch,
    feedbackQuestion: post.feedbackQuestion,
    likesCount: likedBy.length,
    hasLiked,
    replies: (Array.isArray(post.replies) ? post.replies : []).map((r) => ({
      id: r.id,
      authorId: r.authorId,
      authorName: r.authorName,
      roleBadge: r.roleBadge,
      planetTag: r.planetTag || null,
      isFounder: Boolean(r.isFounder),
      body: r.body,
      createdAt: r.createdAt,
    })),
    odiReplied: Boolean(post.odiReplied || post.replies?.some((r) => r.isFounder)),
    pinned: Boolean(post.pinned),
    createdAt: post.createdAt,
    updatedAt: post.updatedAt,
  };
}

// ─── Public Read & Write Operations ───────────────────────────────────────────

export function getPioneerLoungeState(options?: {
  channel?: string | null;
  viewerId?: string | null;
}): {
  messages: PublicLoungeChatMessage[];
  showcase: PublicLoungeShowcasePost[];
  channelCounts: Record<LoungeChatChannel, number>;
  stats: {
    totalMessages: number;
    totalShowcasePosts: number;
    studioFeedbackCount: number;
    uniqueContributors: number;
  };
  updatedAt: string;
} {
  const store = loadLoungeStore();
  const filterChannel = VALID_LOUNGE_CHANNELS.includes(options?.channel as LoungeChatChannel)
    ? (options?.channel as LoungeChatChannel)
    : null;

  const channelCounts: Record<LoungeChatChannel, number> = {
    'general-lounge': 0,
    'wip-feedback': 0,
    'remixes-collabs': 0,
  };
  const contributors = new Set<string>();

  for (const m of store.messages) {
    if (channelCounts[m.channel] !== undefined) {
      channelCounts[m.channel]++;
    }
    contributors.add(m.authorId || m.authorName);
  }
  for (const s of store.showcase) {
    contributors.add(s.authorId || s.authorName);
    for (const r of s.replies || []) {
      contributors.add(r.authorId || r.authorName);
    }
  }

  const visibleMessages = filterChannel
    ? store.messages.filter((m) => m.channel === filterChannel)
    : store.messages;

  const showcase = store.showcase.map((p) => toPublicShowcase(p, options?.viewerId || undefined));
  const studioFeedbackCount = showcase.filter((p) => p.odiReplied).length;

  return {
    messages: visibleMessages.map(toPublicMessage),
    showcase,
    channelCounts,
    stats: {
      totalMessages: store.messages.length,
      totalShowcasePosts: showcase.length,
      studioFeedbackCount,
      uniqueContributors: contributors.size,
    },
    updatedAt: store.updatedAt,
  };
}

export function postLoungeChatMessage(params: {
  channel: string;
  body: string;
  actor: LoungeActor;
}): { success: boolean; message?: PublicLoungeChatMessage; error?: string; code?: string } {
  const channel = VALID_LOUNGE_CHANNELS.includes(params.channel as LoungeChatChannel)
    ? (params.channel as LoungeChatChannel)
    : 'general-lounge';

  const cleanBody = String(params.body || '').trim();
  if (!cleanBody) {
    return { success: false, code: 'EMPTY_MESSAGE', error: 'Write a message before sending.' };
  }
  if (cleanBody.length > 800) {
    return { success: false, code: 'MESSAGE_TOO_LONG', error: 'Messages can be up to 800 characters.' };
  }

  const profanity = validateUserText(cleanBody, 'chat message', { required: true, minLength: 1, maxLength: 800 });
  if (!profanity.isValid) {
    return { success: false, code: 'PROFANITY_BLOCKED', error: profanity.error };
  }

  const identity = resolveActorIdentity(params.actor);
  const store = loadLoungeStore();
  const record: LoungeChatMessageRecord = {
    id: `msg-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
    channel,
    authorId: identity.authorId,
    authorName: identity.authorName,
    authorEmail: identity.authorEmail || undefined,
    roleBadge: identity.roleBadge,
    planetTag: identity.planetTag,
    isFounder: identity.isFounder,
    body: cleanBody,
    createdAt: new Date().toISOString(),
  };

  store.messages.push(record);
  if (store.messages.length > MAX_CHAT_MESSAGES) {
    // Preserve pinned/seed welcome messages while trimming oldest overflow
    const seedIds = new Set(createSeedLoungeStore().messages.map((m) => m.id));
    const seeds = store.messages.filter((m) => seedIds.has(m.id));
    const nonSeeds = store.messages.filter((m) => !seedIds.has(m.id)).slice(-(MAX_CHAT_MESSAGES - seeds.length));
    store.messages = [...seeds, ...nonSeeds].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  }

  saveLoungeStore(store);
  return { success: true, message: toPublicMessage(record) };
}

export function createLoungeShowcasePost(params: {
  title: string;
  category: string;
  mediaUrl?: string | null;
  pitch?: string | null;
  feedbackQuestion: string;
  actor: LoungeActor;
}): { success: boolean; post?: PublicLoungeShowcasePost; error?: string; code?: string } {
  const title = String(params.title || '').trim();
  const pitch = String(params.pitch || '').trim();
  const feedbackQuestion = String(params.feedbackQuestion || '').trim();
  const category = VALID_SHOWCASE_CATEGORIES.includes(params.category as ShowcaseCategory)
    ? (params.category as ShowcaseCategory)
    : 'Remix';

  if (title.length < 3 || title.length > 100) {
    return { success: false, code: 'INVALID_TITLE', error: 'Title should be between 3 and 100 characters.' };
  }
  if (!pitch && !params.mediaUrl) {
    return {
      success: false,
      code: 'MISSING_WORK',
      error: 'Add a link to your work (SoundCloud, YouTube, Drive, etc.) or a short pitch.',
    };
  }
  if (feedbackQuestion.length < 4 || feedbackQuestion.length > 400) {
    return {
      success: false,
      code: 'INVALID_QUESTION',
      error: 'Tell the lounge what kind of feedback you are looking for (4–400 characters).',
    };
  }

  const urlCheck = sanitizeOptionalHttpUrl(params.mediaUrl);
  if (!urlCheck.valid) {
    return { success: false, code: 'INVALID_URL', error: urlCheck.error };
  }

  for (const [label, text] of [
    ['title', title],
    ['pitch', pitch],
    ['feedback question', feedbackQuestion],
  ] as const) {
    if (!text) continue;
    const check = validateUserText(text, label, { required: false, minLength: 0, maxLength: 600 });
    if (!check.isValid) {
      return { success: false, code: 'PROFANITY_BLOCKED', error: check.error };
    }
  }

  const identity = resolveActorIdentity(params.actor);
  const store = loadLoungeStore();
  const nowIso = new Date().toISOString();

  const record: LoungeShowcasePostRecord = {
    id: `show-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
    authorId: identity.authorId,
    authorName: identity.authorName,
    authorEmail: identity.authorEmail || undefined,
    roleBadge: identity.roleBadge,
    planetTag: identity.planetTag,
    isFounder: identity.isFounder,
    title,
    category,
    mediaUrl: urlCheck.url,
    pitch: pitch.slice(0, 600),
    feedbackQuestion,
    likedBy: [],
    replies: [],
    odiReplied: false,
    pinned: false,
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  // Insert right after pinned posts
  const pinned = store.showcase.filter((p) => p.pinned);
  const regular = store.showcase.filter((p) => !p.pinned);
  store.showcase = [...pinned, record, ...regular].slice(0, MAX_SHOWCASE_POSTS);

  saveLoungeStore(store);
  return { success: true, post: toPublicShowcase(record, identity.authorId) };
}

export function addLoungeShowcaseReply(params: {
  postId: string;
  body: string;
  actor: LoungeActor;
}): {
  success: boolean;
  post?: PublicLoungeShowcasePost;
  reply?: PublicLoungeShowcaseReply;
  error?: string;
  code?: string;
} {
  const postId = String(params.postId || '').trim();
  const cleanBody = String(params.body || '').trim();
  if (!postId) {
    return { success: false, code: 'MISSING_POST_ID', error: 'Showcase post ID is required.' };
  }
  if (!cleanBody || cleanBody.length > 600) {
    return { success: false, code: 'INVALID_REPLY', error: 'Feedback reply should be 1–600 characters.' };
  }

  const check = validateUserText(cleanBody, 'feedback comment', { required: true, minLength: 1, maxLength: 600 });
  if (!check.isValid) {
    return { success: false, code: 'PROFANITY_BLOCKED', error: check.error };
  }

  const store = loadLoungeStore();
  const target = store.showcase.find((p) => p.id === postId);
  if (!target) {
    return { success: false, code: 'NOT_FOUND', error: 'Showcase submission not found.' };
  }

  const identity = resolveActorIdentity(params.actor);
  const nowIso = new Date().toISOString();
  const reply: LoungeShowcaseReplyRecord = {
    id: `rep-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
    authorId: identity.authorId,
    authorName: identity.authorName,
    authorEmail: identity.authorEmail || undefined,
    roleBadge: identity.roleBadge,
    planetTag: identity.planetTag,
    isFounder: identity.isFounder,
    body: cleanBody,
    createdAt: nowIso,
  };

  if (!Array.isArray(target.replies)) target.replies = [];
  target.replies.push(reply);
  if (identity.isFounder) {
    target.odiReplied = true;
  }
  target.updatedAt = nowIso;

  saveLoungeStore(store);
  return {
    success: true,
    post: toPublicShowcase(target, identity.authorId),
    reply: {
      id: reply.id,
      authorId: reply.authorId,
      authorName: reply.authorName,
      roleBadge: reply.roleBadge,
      planetTag: reply.planetTag || null,
      isFounder: reply.isFounder,
      body: reply.body,
      createdAt: reply.createdAt,
    },
  };
}

export function toggleLoungeShowcaseLike(params: {
  postId: string;
  actor: LoungeActor;
}): {
  success: boolean;
  postId: string;
  likesCount: number;
  hasLiked: boolean;
  error?: string;
  code?: string;
} {
  const postId = String(params.postId || '').trim();
  const store = loadLoungeStore();
  const target = store.showcase.find((p) => p.id === postId);
  if (!target) {
    return { success: false, postId, likesCount: 0, hasLiked: false, code: 'NOT_FOUND', error: 'Post not found.' };
  }

  const identity = resolveActorIdentity(params.actor);
  const voterKey = identity.authorEmail ? `email:${identity.authorEmail}` : identity.authorId;
  if (!Array.isArray(target.likedBy)) target.likedBy = [];

  const existingIdx = target.likedBy.findIndex((k) => k.toLowerCase() === voterKey.toLowerCase());
  let hasLiked = false;
  if (existingIdx >= 0) {
    target.likedBy.splice(existingIdx, 1);
    hasLiked = false;
  } else {
    target.likedBy.push(voterKey);
    hasLiked = true;
  }
  target.updatedAt = new Date().toISOString();

  saveLoungeStore(store);
  return {
    success: true,
    postId,
    likesCount: target.likedBy.length,
    hasLiked,
  };
}
