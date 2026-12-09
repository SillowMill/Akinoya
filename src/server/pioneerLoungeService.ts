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
import { sanitizeLinkPreview, type LinkPreview } from './linkPreview';

export type LoungeChatChannel = 'lounge' | 'visualizers-2d' | 'feedback';
export type LoungePostType = 'feedback' | 'question';
export type ShowcaseCategory = 'Visualizer 2D' | 'Remix' | 'Beat' | 'Vocals' | 'Visual Art' | 'Lore';
export type LoungeRoleBadge = 'FOUNDER · ODI' | 'PIONEER MEMBER' | 'ARTIST' | 'PIONEER';

export const VALID_LOUNGE_CHANNELS: ReadonlyArray<LoungeChatChannel> = [
  'lounge',
  'visualizers-2d',
  'feedback',
];

export const VALID_SHOWCASE_CATEGORIES: ReadonlyArray<ShowcaseCategory> = [
  'Visualizer 2D',
  'Remix',
  'Beat',
  'Vocals',
  'Visual Art',
  'Lore',
];

export function normalizeLoungeChannel(raw?: string | null): LoungeChatChannel {
  const clean = String(raw || '').trim().toLowerCase();
  if (clean === 'lounge' || clean === 'general-lounge' || clean === 'general') return 'lounge';
  if (clean === 'visualizers-2d' || clean === 'visualizers' || clean === '2d' || clean === 'remixes-collabs') {
    return 'visualizers-2d';
  }
  if (clean === 'feedback' || clean === 'wip-feedback' || clean === 'wip') return 'feedback';
  return 'lounge';
}

export interface LoungeAttachmentRecord {
  id: string;
  filename: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  kind: 'image' | 'audio' | 'video';
  url: string;
}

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
  postType: LoungePostType;
  authorId: string;
  authorName: string;
  authorEmail?: string;
  roleBadge: LoungeRoleBadge;
  planetTag?: string | null;
  isFounder: boolean;
  title: string;
  category: ShowcaseCategory;
  mediaUrl?: string | null;
  attachment?: LoungeAttachmentRecord | null;
  linkPreview?: LinkPreview | null;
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
  postType: LoungePostType;
  authorId: string;
  authorName: string;
  roleBadge: LoungeRoleBadge;
  planetTag?: string | null;
  isFounder: boolean;
  title: string;
  category: ShowcaseCategory;
  mediaUrl?: string | null;
  attachment?: LoungeAttachmentRecord | null;
  linkPreview?: LinkPreview | null;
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

// ─── Upload Validation & Storage Paths ────────────────────────────────────────
const DATA_DIR = path.resolve(process.cwd(), 'data');
const LOCAL_LOUNGE_FILE = path.join(DATA_DIR, 'pioneer_lounge_store.json');
const TMP_LOUNGE_FILE = '/tmp/sillow_pioneer_lounge_store.json';
const LOCAL_UPLOADS_DIR = path.join(DATA_DIR, 'lounge_uploads');
const TMP_UPLOADS_DIR = '/tmp/sillow_lounge_uploads';

const STORE_STAT_COALESCE_MS = 250;
const MAX_CHAT_MESSAGES = 360;
const MAX_SHOWCASE_POSTS = 140;
export const MAX_LOUNGE_UPLOAD_BYTES = 4 * 1024 * 1024; // 4 MB safe for both Node & Vercel Serverless

interface AllowedUploadSpec {
  ext: string;
  mime: string;
  kind: 'image' | 'audio' | 'video';
}

const ALLOWED_UPLOAD_MIME_MAP: Record<string, AllowedUploadSpec> = {
  'image/png': { ext: 'png', mime: 'image/png', kind: 'image' },
  'image/jpeg': { ext: 'jpg', mime: 'image/jpeg', kind: 'image' },
  'image/jpg': { ext: 'jpg', mime: 'image/jpeg', kind: 'image' },
  'image/webp': { ext: 'webp', mime: 'image/webp', kind: 'image' },
  'audio/mpeg': { ext: 'mp3', mime: 'audio/mpeg', kind: 'audio' },
  'audio/mp3': { ext: 'mp3', mime: 'audio/mpeg', kind: 'audio' },
  'audio/wav': { ext: 'wav', mime: 'audio/wav', kind: 'audio' },
  'audio/x-wav': { ext: 'wav', mime: 'audio/wav', kind: 'audio' },
  'audio/wave': { ext: 'wav', mime: 'audio/wav', kind: 'audio' },
  'video/mp4': { ext: 'mp4', mime: 'video/mp4', kind: 'video' },
};

const EXT_TO_MIME_FALLBACK: Record<string, string> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  mp3: 'audio/mpeg',
  wav: 'audio/wav',
  mp4: 'video/mp4',
};

function verifyFileMagicBytes(buf: Buffer, ext: string): boolean {
  if (!buf || buf.length < 4) return false;
  switch (ext) {
    case 'png':
      return buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
    case 'jpg':
      return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
    case 'webp':
      return (
        buf.length >= 12 &&
        buf.toString('ascii', 0, 4) === 'RIFF' &&
        buf.toString('ascii', 8, 12) === 'WEBP'
      );
    case 'wav':
      return (
        buf.length >= 12 &&
        buf.toString('ascii', 0, 4) === 'RIFF' &&
        buf.toString('ascii', 8, 12) === 'WAVE'
      );
    case 'mp3':
      return (
        buf.toString('ascii', 0, 3) === 'ID3' ||
        (buf[0] === 0xff && (buf[1] & 0xe0) === 0xe0)
      );
    case 'mp4':
      return buf.length >= 12 && buf.toString('ascii', 4, 8) === 'ftyp';
    default:
      return false;
  }
}

function atomicWriteBufferSync(targetFile: string, data: Buffer): boolean {
  const dir = path.dirname(targetFile);
  const tmpFile = `${targetFile}.${process.pid}.${Date.now()}.${Math.random().toString(36).slice(2, 7)}.tmp`;
  try {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(tmpFile, data);
    fs.renameSync(tmpFile, targetFile);
    return true;
  } catch {
    try {
      if (fs.existsSync(tmpFile)) fs.unlinkSync(tmpFile);
    } catch {}
    return false;
  }
}

export function saveLoungeUploadedFile(params: {
  buffer: Buffer;
  contentType?: string | null;
  originalName?: string | null;
}): { success: boolean; attachment?: LoungeAttachmentRecord; error?: string; code?: string } {
  const { buffer } = params;
  if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
    return { success: false, code: 'EMPTY_FILE', error: 'Uploaded file is empty.' };
  }
  if (buffer.length > MAX_LOUNGE_UPLOAD_BYTES) {
    return {
      success: false,
      code: 'FILE_TOO_LARGE',
      error: 'Direct uploads are limited to 4 MB. For larger files, paste a Drive, SoundCloud, or YouTube link.',
    };
  }

  const rawName = String(params.originalName || 'upload').trim();
  const safeOriginalName =
    rawName
      .replace(/[^a-zA-Z0-9._ -]+/g, '')
      .trim()
      .slice(0, 96) || 'member-upload';
  const extFromName = (safeOriginalName.split('.').pop() || '').toLowerCase();

  const normalizedMime = String(params.contentType || '')
    .split(';')[0]
    .trim()
    .toLowerCase();

  const resolvedMime =
    ALLOWED_UPLOAD_MIME_MAP[normalizedMime]
      ? normalizedMime
      : EXT_TO_MIME_FALLBACK[extFromName] || '';

  const spec = ALLOWED_UPLOAD_MIME_MAP[resolvedMime];
  if (!spec) {
    return {
      success: false,
      code: 'UNSUPPORTED_FILE_TYPE',
      error: 'Unsupported format. Allowed direct uploads: PNG, JPG, WebP, MP3, WAV, or short MP4 (max 4 MB).',
    };
  }

  if (!verifyFileMagicBytes(buffer, spec.ext)) {
    return {
      success: false,
      code: 'INVALID_FILE_SIGNATURE',
      error: `File contents do not match a valid .${spec.ext} file.`,
    };
  }

  const id = `upl_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
  const filename = `${id}.${spec.ext}`;
  let stored = false;
  for (const dir of [TMP_UPLOADS_DIR, LOCAL_UPLOADS_DIR]) {
    if (atomicWriteBufferSync(path.join(dir, filename), buffer)) {
      stored = true;
    }
  }
  if (!stored) {
    return { success: false, code: 'STORAGE_ERROR', error: 'Unable to store uploaded file right now.' };
  }

  return {
    success: true,
    attachment: {
      id,
      filename,
      originalName: safeOriginalName,
      mimeType: spec.mime,
      sizeBytes: buffer.length,
      kind: spec.kind,
      url: `/api/lounge/uploads/${filename}`,
    },
  };
}

export function readLoungeUploadedFile(filename: string): {
  found: boolean;
  buffer?: Buffer;
  mimeType?: string;
} {
  const clean = String(filename || '').trim();
  // Strict filename allowlist preventing path traversal
  if (!/^upl_[a-zA-Z0-9_-]+\.(png|jpg|webp|mp3|wav|mp4)$/.test(clean)) {
    return { found: false };
  }
  const ext = clean.split('.').pop()!.toLowerCase();
  const mimeType = EXT_TO_MIME_FALLBACK[ext] || 'application/octet-stream';

  for (const dir of [TMP_UPLOADS_DIR, LOCAL_UPLOADS_DIR]) {
    const fullPath = path.join(dir, clean);
    try {
      if (fs.existsSync(fullPath)) {
        return { found: true, buffer: fs.readFileSync(fullPath), mimeType };
      }
    } catch {}
  }
  return { found: false };
}

// ─── Store Persistence & Seed ─────────────────────────────────────────────────
let _loungeStoreLoaded = false;
let _loungeDiskSig = '';
let _loungeLastStatAt = 0;
let _loungeStore: PioneerLoungeStore = createSeedLoungeStore();

function createSeedLoungeStore(): PioneerLoungeStore {
  const t1 = '2026-12-08T10:00:00.000Z';
  const t2 = '2026-12-08T10:06:00.000Z';
  const t3 = '2026-12-08T10:12:00.000Z';
  const t4 = '2026-12-08T10:18:00.000Z';

  return {
    version: 2,
    updatedAt: t4,
    messages: [
      {
        id: 'msg-odi-welcome-lounge-01',
        channel: 'lounge',
        authorId: 'user-odi-founder',
        authorName: 'Odi Selis',
        roleBadge: 'FOUNDER · ODI',
        planetTag: 'Ämlemi',
        isFounder: true,
        body: "Welcome home to the Pioneer Lounge! Thank you from the bottom of my heart for being a Pioneer Member and supporting Äkinoya early. Say hello, share what you're working on, and make yourself at home here.",
        createdAt: t1,
      },
      {
        id: 'msg-odi-pulse-lounge-02',
        channel: 'lounge',
        authorId: 'user-odi-founder',
        authorName: 'Odi Selis',
        roleBadge: 'FOUNDER · ODI',
        planetTag: 'Ämlemi',
        isFounder: true,
        body: "Studio note heading toward January 9, 2027: I just updated my 2D Production Workflow dossier in Folder 01 with my latest Higgsfield-to-2D-style loop notes. If you have questions about building your own visualizer, drop them in #visualizers-2d or on the Q&A wall!",
        createdAt: t2,
      },
      {
        id: 'msg-odi-welcome-visualizers-01',
        channel: 'visualizers-2d',
        authorId: 'user-odi-founder',
        authorName: 'Odi Selis',
        roleBadge: 'FOUNDER · ODI',
        planetTag: 'Ämlemi',
        isFounder: true,
        body: "Building your own 2D music visualizer? Ask anything here — style-locking characters, translating Higgsfield motion into a hand-crafted 2D look, looping cleanly to BPM, or 16:9 / 9:16 exports. Useful answers go right into the next update of my workflow dossier.",
        createdAt: t3,
      },
      {
        id: 'msg-odi-welcome-feedback-01',
        channel: 'feedback',
        authorId: 'user-odi-founder',
        authorName: 'Odi Selis',
        roleBadge: 'FOUNDER · ODI',
        planetTag: 'Ämlemi',
        isFounder: true,
        body: "Drop your rough frames, audio previews, vocal takes, or loop tests — upload a file or share a link on the wall to the right. Nothing has to be finished; honest, supportive feedback only.",
        createdAt: t4,
      },
    ],
    showcase: [
      {
        id: 'showcase-odi-2d-visualizer-qa-01',
        postType: 'question',
        authorId: 'user-odi-founder',
        authorName: 'Odi Selis',
        roleBadge: 'FOUNDER · ODI',
        planetTag: 'Ämlemi',
        isFounder: true,
        title: 'How I Keep My 2D Visualizers Consistent Across Scenes (Higgsfield → 2D Style)',
        category: 'Visualizer 2D',
        mediaUrl: null,
        attachment: null,
        pitch:
          'A lot of Pioneers ask how to keep 2D line weight, twilight palettes, and character silhouettes locked when animating shots with Higgsfield and 2D motion tools. I break down my full keyframe-anchor method inside the 2D Production Workflow dossier in Folder 01, and you can ask follow-up questions right here.',
        feedbackQuestion:
          'What part of building your own 2D music visualizer would you like me to break down next — style locking, seamless looping, or beat-synced export?',
        likedBy: ['user-odi-founder'],
        replies: [
          {
            id: 'reply-odi-workflow-01',
            authorId: 'user-odi-founder',
            authorName: 'Odi Selis',
            roleBadge: 'FOUNDER · ODI',
            planetTag: 'Ämlemi',
            isFounder: true,
            body: "Quick tip from my desk: lock one clean 2D reference keyframe first, keep camera motion subtle (slow push-in or gentle parallax), and grade the final clip back to your cover palette so every frame feels unmistakably 2D. Upload a test frame or short MP4 above anytime if you want me to review it!",
            createdAt: t4,
          },
        ],
        odiReplied: true,
        pinned: true,
        createdAt: t2,
        updatedAt: t4,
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

function normalizeStoredMessage(m: any): LoungeChatMessageRecord {
  return {
    ...m,
    channel: normalizeLoungeChannel(m.channel),
  };
}

function normalizeStoredShowcase(s: any): LoungeShowcasePostRecord {
  return {
    ...s,
    postType: s.postType === 'question' ? 'question' : 'feedback',
    category: VALID_SHOWCASE_CATEGORIES.includes(s.category) ? s.category : 'Remix',
    attachment: s.attachment || null,
    linkPreview: s.linkPreview || null,
  };
}

function mergeSeedIfEmpty(store: PioneerLoungeStore): PioneerLoungeStore {
  const seed = createSeedLoungeStore();
  const messages = Array.isArray(store.messages) && store.messages.length > 0 ? store.messages : seed.messages;
  const showcase = Array.isArray(store.showcase) && store.showcase.length > 0 ? store.showcase : seed.showcase;
  return {
    version: store.version || 2,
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
          if (m?.id) msgById.set(m.id, normalizeStoredMessage(m));
        }
        found = true;
      }
      if (parsed && Array.isArray(parsed.showcase)) {
        for (const s of parsed.showcase) {
          if (s?.id) postById.set(s.id, normalizeStoredShowcase(s));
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
      version: 2,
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

_loungeStore = loadLoungeStore(true);

function isFounderActor(actor: LoungeActor): boolean {
  const email = String(actor.email || '').trim().toLowerCase();
  const role = String(actor.role || '').trim().toUpperCase();
  return Boolean((email && (isFounderEmail(email) || isOwnerAdminEmail(email))) || role === 'CREATOR');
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

export function sanitizeOptionalHttpUrl(raw?: string | null): { valid: boolean; url: string | null; error?: string } {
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

function sanitizeAttachmentInput(raw?: any): LoungeAttachmentRecord | null {
  if (!raw || typeof raw !== 'object') return null;
  const filename = String(raw.filename || '').trim();
  if (!/^upl_[a-zA-Z0-9_-]+\.(png|jpg|webp|mp3|wav|mp4)$/.test(filename)) {
    return null;
  }
  const ext = filename.split('.').pop()!.toLowerCase();
  const mime = EXT_TO_MIME_FALLBACK[ext] || 'application/octet-stream';
  const kind: 'image' | 'audio' | 'video' =
    mime.startsWith('image/') ? 'image' : mime.startsWith('audio/') ? 'audio' : 'video';

  return {
    id: String(raw.id || filename.replace(/\.[^.]+$/, '')),
    filename,
    originalName: String(raw.originalName || filename).replace(/[^a-zA-Z0-9._ -]+/g, '').slice(0, 96) || filename,
    mimeType: mime,
    sizeBytes: Math.max(0, Math.min(MAX_LOUNGE_UPLOAD_BYTES, Number(raw.sizeBytes) || 0)),
    kind,
    url: `/api/lounge/uploads/${filename}`,
  };
}

function toPublicMessage(m: LoungeChatMessageRecord): PublicLoungeChatMessage {
  return {
    id: m.id,
    channel: normalizeLoungeChannel(m.channel),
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
    postType: post.postType === 'question' ? 'question' : 'feedback',
    authorId: post.authorId,
    authorName: post.authorName,
    roleBadge: post.roleBadge,
    planetTag: post.planetTag || null,
    isFounder: Boolean(post.isFounder),
    title: post.title,
    category: post.category,
    mediaUrl: post.mediaUrl || null,
    attachment: post.attachment || null,
    linkPreview: post.linkPreview || null,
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
    answeredQuestionsCount: number;
    uniqueContributors: number;
  };
  updatedAt: string;
} {
  const store = loadLoungeStore();
  const filterChannel = options?.channel ? normalizeLoungeChannel(options.channel) : null;

  const channelCounts: Record<LoungeChatChannel, number> = {
    lounge: 0,
    'visualizers-2d': 0,
    feedback: 0,
  };
  const contributors = new Set<string>();

  for (const m of store.messages) {
    const ch = normalizeLoungeChannel(m.channel);
    if (channelCounts[ch] !== undefined) {
      channelCounts[ch]++;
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
    ? store.messages.filter((m) => normalizeLoungeChannel(m.channel) === filterChannel)
    : store.messages;

  const showcase = store.showcase.map((p) => toPublicShowcase(p, options?.viewerId || undefined));
  const studioFeedbackCount = showcase.filter((p) => p.odiReplied).length;
  const answeredQuestionsCount = showcase.filter((p) => p.postType === 'question' && p.odiReplied).length;

  return {
    messages: visibleMessages.map(toPublicMessage),
    showcase,
    channelCounts,
    stats: {
      totalMessages: store.messages.length,
      totalShowcasePosts: showcase.length,
      studioFeedbackCount,
      answeredQuestionsCount,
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
  const channel = normalizeLoungeChannel(params.channel);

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
    const seedIds = new Set(createSeedLoungeStore().messages.map((m) => m.id));
    const seeds = store.messages.filter((m) => seedIds.has(m.id));
    const nonSeeds = store.messages.filter((m) => !seedIds.has(m.id)).slice(-(MAX_CHAT_MESSAGES - seeds.length));
    store.messages = [...seeds, ...nonSeeds].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  }

  saveLoungeStore(store);
  return { success: true, message: toPublicMessage(record) };
}

export function createLoungeShowcasePost(params: {
  postType?: string | null;
  title: string;
  category: string;
  mediaUrl?: string | null;
  attachment?: any;
  linkPreview?: any;
  pitch?: string | null;
  feedbackQuestion: string;
  actor: LoungeActor;
}): { success: boolean; post?: PublicLoungeShowcasePost; error?: string; code?: string } {
  const postType: LoungePostType = params.postType === 'question' ? 'question' : 'feedback';
  const title = String(params.title || '').trim();
  const pitch = String(params.pitch || '').trim();
  const feedbackQuestion = String(params.feedbackQuestion || '').trim();
  const category = VALID_SHOWCASE_CATEGORIES.includes(params.category as ShowcaseCategory)
    ? (params.category as ShowcaseCategory)
    : postType === 'question'
    ? 'Visualizer 2D'
    : 'Remix';

  const attachment = sanitizeAttachmentInput(params.attachment);

  if (title.length < 3 || title.length > 110) {
    return { success: false, code: 'INVALID_TITLE', error: 'Title should be between 3 and 110 characters.' };
  }
  if (postType === 'feedback' && !pitch && !params.mediaUrl && !attachment) {
    return {
      success: false,
      code: 'MISSING_WORK',
      error: 'Upload a file (PNG/JPG/WebP/MP3/WAV/MP4), add an external link, or write a short pitch.',
    };
  }
  if (feedbackQuestion.length < 4 || feedbackQuestion.length > 450) {
    return {
      success: false,
      code: 'INVALID_QUESTION',
      error:
        postType === 'question'
          ? 'Describe your production question clearly (4–450 characters).'
          : 'Tell Odi & the Pioneers what feedback would help most (4–450 characters).',
    };
  }

  const urlCheck = sanitizeOptionalHttpUrl(params.mediaUrl);
  if (!urlCheck.valid) {
    return { success: false, code: 'INVALID_URL', error: urlCheck.error };
  }

  for (const [label, text] of [
    ['title', title],
    ['pitch', pitch],
    ['question', feedbackQuestion],
  ] as const) {
    if (!text) continue;
    const check = validateUserText(text, label, { required: false, minLength: 0, maxLength: 700 });
    if (!check.isValid) {
      return { success: false, code: 'PROFANITY_BLOCKED', error: check.error };
    }
  }

  const identity = resolveActorIdentity(params.actor);
  const store = loadLoungeStore();
  const nowIso = new Date().toISOString();

  const record: LoungeShowcasePostRecord = {
    id: `show-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
    postType,
    authorId: identity.authorId,
    authorName: identity.authorName,
    authorEmail: identity.authorEmail || undefined,
    roleBadge: identity.roleBadge,
    planetTag: identity.planetTag,
    isFounder: identity.isFounder,
    title,
    category,
    mediaUrl: urlCheck.url,
    attachment,
    linkPreview: sanitizeLinkPreview(params.linkPreview, urlCheck.url),
    pitch: pitch.slice(0, 700),
    feedbackQuestion,
    likedBy: [],
    replies: [],
    odiReplied: false,
    pinned: false,
    createdAt: nowIso,
    updatedAt: nowIso,
  };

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
    return { success: false, code: 'MISSING_POST_ID', error: 'Post ID is required.' };
  }
  if (!cleanBody || cleanBody.length > 800) {
    return { success: false, code: 'INVALID_REPLY', error: 'Reply should be 1–800 characters.' };
  }

  const check = validateUserText(cleanBody, 'feedback comment', { required: true, minLength: 1, maxLength: 800 });
  if (!check.isValid) {
    return { success: false, code: 'PROFANITY_BLOCKED', error: check.error };
  }

  const store = loadLoungeStore();
  const target = store.showcase.find((p) => p.id === postId);
  if (!target) {
    return { success: false, code: 'NOT_FOUND', error: 'Submission not found.' };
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

/**
 * Safely purges E2E test messages, showcase posts, and uploaded files matching `marker` (>= 6 chars).
 */
export function purgeLoungeTestDataByMarker(marker: string): {
  messagesRemoved: number;
  postsRemoved: number;
  filesRemoved: number;
} {
  const m = String(marker || '').trim().toLowerCase();
  if (!m || m.length < 6) {
    return { messagesRemoved: 0, postsRemoved: 0, filesRemoved: 0 };
  }

  const store = loadLoungeStore(true);
  const beforeMsgs = store.messages.length;
  store.messages = store.messages.filter(
    (msg) => !`${msg.body} ${msg.authorName} ${msg.authorEmail || ''}`.toLowerCase().includes(m)
  );
  const messagesRemoved = beforeMsgs - store.messages.length;

  const filesToDelete: string[] = [];
  const beforePosts = store.showcase.length;
  store.showcase = store.showcase.filter((post) => {
    const hay = `${post.title} ${post.pitch} ${post.feedbackQuestion} ${post.authorName} ${post.authorEmail || ''}`.toLowerCase();
    if (hay.includes(m)) {
      if (post.attachment?.filename) filesToDelete.push(post.attachment.filename);
      return false;
    }
    return true;
  });
  const postsRemoved = beforePosts - store.showcase.length;

  let filesRemoved = 0;
  for (const fname of filesToDelete) {
    for (const dir of [TMP_UPLOADS_DIR, LOCAL_UPLOADS_DIR]) {
      try {
        const fp = path.join(dir, fname);
        if (fs.existsSync(fp)) {
          fs.unlinkSync(fp);
          filesRemoved++;
        }
      } catch {}
    }
  }

  if (messagesRemoved > 0 || postsRemoved > 0) {
    saveLoungeStore(store);
  }

  return { messagesRemoved, postsRemoved, filesRemoved };
}
