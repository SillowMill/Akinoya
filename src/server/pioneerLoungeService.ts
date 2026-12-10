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
import type { VerifiedSafeLink } from './safeLinkScanner';
import { PIONEER_NEWS_SEED_DROPS } from '../data/pioneerNewsFeed';

export type LoungeChatChannel = 'lounge' | 'visualizers-2d' | 'feedback' | 'news';
export type LoungePostType = 'feedback' | 'question';
export type ShowcaseCategory = 'Visualizer 2D' | 'Remix' | 'Beat' | 'Vocals' | 'Visual Art' | 'Lore';
export type LoungeRoleBadge =
  | 'FOUNDER · ODI'
  | 'AGENT · WEEKLY DROP'
  | 'PIONEER MEMBER'
  | 'ARTIST'
  | 'PIONEER';

export const VALID_LOUNGE_CHANNELS: ReadonlyArray<LoungeChatChannel> = [
  'lounge',
  'visualizers-2d',
  'feedback',
  'news',
];

export const VALID_SHOWCASE_CATEGORIES: ReadonlyArray<ShowcaseCategory> = [
  'Visualizer 2D',
  'Remix',
  'Beat',
  'Vocals',
  'Visual Art',
  'Lore',
];

export function sanitizeLoungeUserText(raw: unknown): string {
  let text = String(raw ?? '');
  text = text.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '');
  text = text.replace(/<(script|iframe|style|object|embed|svg|math)\b[^>]*>[\s\S]*?<\/\1>/gi, '');
  text = text.replace(/<\/?[a-z][a-z0-9-]*(\s+[^<>]*)?\/?>/gi, '');
  text = text.replace(/<\s*(script|iframe|img|svg|object|embed|link|meta|body|form)\b[^>]*/gi, '');
  text = text.replace(/\b(?:javascript|vbscript)\s*:/gi, '');
  text = text.replace(/\bdata\s*:\s*text\/html\b/gi, '');
  text = text.replace(/\bon[a-z]{2,20}\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '');
  return text.replace(/[ \t]{2,}/g, ' ').trim();
}

export function normalizeLoungeChannel(raw?: string | null): LoungeChatChannel {
  const clean = String(raw || '').trim().toLowerCase();
  if (clean === 'lounge' || clean === 'general-lounge' || clean === 'general') return 'lounge';
  if (clean === 'visualizers-2d' || clean === 'visualizers' || clean === '2d' || clean === 'remixes-collabs') {
    return 'visualizers-2d';
  }
  if (clean === 'feedback' || clean === 'wip-feedback' || clean === 'wip') return 'feedback';
  if (clean === 'news' || clean === 'weekly-drops' || clean === 'drops') return 'news';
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
  safeLinks?: VerifiedSafeLink[];
  newsTitle?: string;
  newsCategoryTag?: string;
  newsHighlights?: string[];
  relatedVaultFolder?: string;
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
  safeLinks?: VerifiedSafeLink[];
  newsTitle?: string;
  newsCategoryTag?: string;
  newsHighlights?: string[];
  relatedVaultFolder?: string;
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
const CURRENT_LOUNGE_STORE_VERSION = 3;

const LEGACY_V2_SEED_MESSAGE_IDS = new Set([
  'msg-odi-pulse-lounge-02',
  'msg-odi-welcome-visualizers-01',
  'msg-odi-welcome-feedback-01',
]);

const LEGACY_V2_SEED_SHOWCASE_IDS = new Set(['showcase-odi-2d-visualizer-qa-01']);

let _loungeStoreLoaded = false;
let _loungeDiskSig = '';
let _loungeLastStatAt = 0;
let _loungeStore: PioneerLoungeStore = createSeedLoungeStore();

function buildSeedNewsMessages(): LoungeChatMessageRecord[] {
  return PIONEER_NEWS_SEED_DROPS.map((drop) => ({
    id: drop.id,
    channel: 'news' as const,
    authorId: drop.authorId,
    authorName: drop.authorName,
    roleBadge: drop.roleBadge,
    planetTag: null,
    isFounder: drop.roleBadge === 'FOUNDER · ODI',
    body: drop.summary,
    newsTitle: drop.title,
    newsCategoryTag: drop.categoryTag,
    newsHighlights: [...drop.highlights],
    relatedVaultFolder: drop.relatedVaultFolder,
    createdAt: drop.createdAt,
  }));
}

function createSeedLoungeStore(): PioneerLoungeStore {
  return {
    version: CURRENT_LOUNGE_STORE_VERSION,
    updatedAt: '2026-12-08T18:20:00.000Z',
    messages: [
      // #lounge
      {
        id: 'msg-odi-welcome-lounge-01',
        channel: 'lounge',
        authorId: 'user-odi-founder',
        authorName: 'Odi Selis',
        roleBadge: 'FOUNDER · ODI',
        planetTag: 'Ämlemi',
        isFounder: true,
        body: "Welcome home to the Pioneer Lounge! Thank you from the bottom of my heart for being a Pioneer Member and supporting Äkinoya early. Say hello, share what you're working on, and make yourself at home here.",
        createdAt: '2026-12-02T10:00:00.000Z',
      },
      {
        id: 'msg-sander-lounge-02',
        channel: 'lounge',
        authorId: 'user-pioneer-sander-v',
        authorName: 'Sander V.',
        roleBadge: 'PIONEER',
        planetTag: null,
        isFounder: false,
        body: 'Just downloaded the Folder 02 Logic Pro Recording & Vocal chain Template — the pre-routed harmony busses and wide cosmic delay throws saved me hours on a late-night vocal session. Excited to be here early!',
        createdAt: '2026-12-05T19:14:00.000Z',
      },
      {
        id: 'msg-mila-lounge-03',
        channel: 'lounge',
        authorId: 'user-pioneer-mila-k',
        authorName: 'Mila K.',
        roleBadge: 'PIONEER',
        planetTag: null,
        isFounder: false,
        body: 'Hey everyone! Visual artist & producer here — huge fan of the hand-inked 2D silhouette world and already counting down to January 9, 2027.',
        createdAt: '2026-12-06T11:32:00.000Z',
      },
      {
        id: 'msg-odi-welcome-sander-mila-04',
        channel: 'lounge',
        authorId: 'user-odi-founder',
        authorName: 'Odi Selis',
        roleBadge: 'FOUNDER · ODI',
        planetTag: 'Ämlemi',
        isFounder: true,
        body: 'So glad to have both of you in the inner circle, Sander & Mila! Sander — drop a SoundCloud link in #feedback whenever that vocal bounce is ready. Mila — would love to see your 2D test frames in #visualizers-2d anytime.',
        createdAt: '2026-12-06T14:05:00.000Z',
      },

      // #visualizers-2d
      {
        id: 'msg-tariq-vis-01',
        channel: 'visualizers-2d',
        authorId: 'user-pioneer-tariq-b',
        authorName: 'Tariq B.',
        roleBadge: 'PIONEER',
        planetTag: null,
        isFounder: false,
        body: 'Quick question for anyone animating 2D music loops in Higgsfield: are you relying on character seed values, or locking clean start/end keyframes first to stop line weight from shifting?',
        createdAt: '2026-12-07T15:20:00.000Z',
      },
      {
        id: 'msg-odi-vis-02',
        channel: 'visualizers-2d',
        authorId: 'user-odi-founder',
        authorName: 'Odi Selis',
        roleBadge: 'FOUNDER · ODI',
        planetTag: 'Ämlemi',
        isFounder: true,
        body: 'Always lock clean 2D start/end keyframes first rather than chasing seed numbers, Tariq. Keep the camera move restrained (slow push-in or gentle parallax), and grade the final shot back to your twilight palette so it stays 100% 2D.',
        createdAt: '2026-12-07T16:08:00.000Z',
      },

      // #feedback
      {
        id: 'msg-odi-feedback-intro-01',
        channel: 'feedback',
        authorId: 'user-odi-founder',
        authorName: 'Odi Selis',
        roleBadge: 'FOUNDER · ODI',
        planetTag: 'Ämlemi',
        isFounder: true,
        body: 'Share verified https:// links (SoundCloud, YouTube, Drive) to rough bounces, vocal takes, or loop tests here. Nothing has to be finished — honest, supportive studio notes only.',
        createdAt: '2026-12-04T12:00:00.000Z',
      },
      {
        id: 'msg-nora-feedback-02',
        channel: 'feedback',
        authorId: 'user-pioneer-nora-d',
        authorName: 'Nora D.',
        roleBadge: 'PIONEER',
        planetTag: null,
        isFounder: false,
        body: 'Working on a 30-second nocturnal synth + vocal bounce — would love honest feedback on whether the stacked harmonies sit cleanly behind the lead: https://soundcloud.com/sillowmill/nocturnal-synth-vocal-bounce-preview',
        safeLinks: [
          {
            url: 'https://soundcloud.com/sillowmill/nocturnal-synth-vocal-bounce-preview',
            domain: 'soundcloud.com',
            label: 'SoundCloud',
            trusted: true,
          },
        ],
        createdAt: '2026-12-08T17:40:00.000Z',
      },

      // #news (member-only weekly drops)
      ...buildSeedNewsMessages(),
    ],
    showcase: [
      {
        id: 'showcase-tariq-2d-consistency-01',
        postType: 'question',
        authorId: 'user-pioneer-tariq-b',
        authorName: 'Tariq B.',
        roleBadge: 'PIONEER',
        planetTag: null,
        isFounder: false,
        title: 'How Do You Keep 2D Character Proportions & Line Weight Consistent Across Scenes?',
        category: 'Visualizer 2D',
        mediaUrl: null,
        attachment: null,
        linkPreview: null,
        pitch:
          'When I animate two or three connected shots for a track visualizer, the character silhouette starts out crisp and hand-inked on shot 1, then drifts slightly thinner or more 3D-shaded by shot 3.',
        feedbackQuestion:
          'How do you lock character proportions and 2D contour weight across multiple Higgsfield scenes without repainting every frame?',
        likedBy: ['user-odi-founder', 'user-pioneer-mila-k', 'user-pioneer-sander-v'],
        replies: [
          {
            id: 'reply-odi-tariq-01',
            authorId: 'user-odi-founder',
            authorName: 'Odi Selis',
            roleBadge: 'FOUNDER · ODI',
            planetTag: 'Ämlemi',
            isFounder: true,
            body: 'Start every scene from one locked 2D character turnaround sheet (front + three-quarter views with identical ink weight and flat twilight cel values) before touching motion. Use clean start/end keyframes in Higgsfield, keep camera motion subtle (slow dolly push-in or gentle parallax — never heavy orbits), and finish with a unified nocturnal color grade + 2–3% film grain so every shot snaps into the same 2D world. Full breakdown is in the Folder 01 2D Production Workflow Dossier too.',
            createdAt: '2026-12-07T18:10:00.000Z',
          },
        ],
        odiReplied: true,
        pinned: true,
        createdAt: '2026-12-07T16:30:00.000Z',
        updatedAt: '2026-12-07T18:10:00.000Z',
      },
      {
        id: 'showcase-sander-logic-baritone-02',
        postType: 'question',
        authorId: 'user-pioneer-sander-v',
        authorName: 'Sander V.',
        roleBadge: 'PIONEER',
        planetTag: null,
        isFounder: false,
        title: 'Best Way to Dial In the Folder 02 Logic Pro Vocal Chain for Darker Baritone Vocals?',
        category: 'Vocals',
        mediaUrl: null,
        attachment: null,
        linkPreview: null,
        pitch:
          'Loaded SillowTemplate.logicx from Folder 02 today and the harmony busses + cosmic reverb throws already sound massive. My lead vocal sits a bit lower in the chest range than the default demo take.',
        feedbackQuestion:
          'Which EQ and de-esser moves do you adjust first on the lead strip when tracking a darker baritone voice?',
        likedBy: ['user-odi-founder', 'user-pioneer-nora-d'],
        replies: [
          {
            id: 'reply-odi-sander-01',
            authorId: 'user-odi-founder',
            authorName: 'Odi Selis',
            roleBadge: 'FOUNDER · ODI',
            planetTag: 'Ämlemi',
            isFounder: true,
            body: 'Great question, Sander! On lower baritone leads, pull the high-pass filter gently down to around 90–100 Hz so you keep chest warmth, scoop 1.5–2 dB wide around 240–300 Hz to clear mud, and keep dynamic de-essing active right before the air shelf so the top end stays silky. Also nudge the sidechain ducking on the cosmic reverb bus a touch deeper so the low-mids never cloud the groove.',
            createdAt: '2026-12-06T17:20:00.000Z',
          },
        ],
        odiReplied: true,
        pinned: false,
        createdAt: '2026-12-06T14:40:00.000Z',
        updatedAt: '2026-12-06T17:20:00.000Z',
      },
      {
        id: 'showcase-mila-bpm-loop-03',
        postType: 'question',
        authorId: 'user-pioneer-mila-k',
        authorName: 'Mila K.',
        roleBadge: 'PIONEER',
        planetTag: null,
        isFounder: false,
        title: 'How Do You Time a 4-Bar 2D Visualizer Loop to BPM Without a Visible Cut on Spotify Canvas?',
        category: 'Visualizer 2D',
        mediaUrl: null,
        attachment: null,
        linkPreview: null,
        pitch:
          'I am building a vertical 9:16 2D loop for a 92 BPM ambient-pop track and the wraparound frame still has a slight jump right on bar 1.',
        feedbackQuestion:
          'What exact bar-to-seconds math and seam trick do you use so a 9:16 canvas loops invisibly?',
        likedBy: ['user-odi-founder', 'user-pioneer-tariq-b'],
        replies: [
          {
            id: 'reply-odi-mila-01',
            authorId: 'user-odi-founder',
            authorName: 'Odi Selis',
            roleBadge: 'FOUNDER · ODI',
            planetTag: 'Ämlemi',
            isFounder: true,
            body: 'At 92 BPM, 4 bars (16 beats) is (60 / 92) × 16 = 10.43s — for Spotify Canvas (3–8s limit), cut cleanly to 2 bars = 5.22s. Keep the character silhouette locked in the exact same resting pose on frame 1 and the final frame, let only atmosphere (mist, rim light, particles) breathe, and run a 6–8 frame cross-dissolve at the midpoint rather than at the loop seam. Finish at 1080×1920 with 2–3% film grain so dark twilight gradients never band.',
            createdAt: '2026-12-07T11:45:00.000Z',
          },
        ],
        odiReplied: true,
        pinned: false,
        createdAt: '2026-12-07T09:15:00.000Z',
        updatedAt: '2026-12-07T11:45:00.000Z',
      },
      {
        id: 'showcase-nora-nocturnal-bounce-04',
        postType: 'feedback',
        authorId: 'user-pioneer-nora-d',
        authorName: 'Nora D.',
        roleBadge: 'PIONEER',
        planetTag: null,
        isFounder: false,
        title: 'Nocturnal Synth + Vocal Sketch (30s Bounce) — Do the Harmonies Sit Too Wide?',
        category: 'Remix',
        mediaUrl: 'https://soundcloud.com/sillowmill/nocturnal-synth-vocal-bounce-preview',
        attachment: null,
        linkPreview: {
          url: 'https://soundcloud.com/sillowmill/nocturnal-synth-vocal-bounce-preview',
          domain: 'soundcloud.com',
          kind: 'soundcloud',
          title: 'Nocturnal Synth + Vocal Sketch (30s Bounce)',
          description: 'Work-in-progress 30-second vocal & twilight synth sketch shared for Pioneer Lounge mix feedback.',
          imageUrl: null,
          siteName: 'SoundCloud',
          status: 'ok',
          fetchedAt: '2026-12-08T17:45:00.000Z',
        },
        pitch:
          'Tracked three layered harmony takes over a twilight modular pad at 94 BPM using the parallel vocal sends inspired by Folder 02. Loving the mood, just not sure if the stereo chorus pulls focus away from the main vocal hook.',
        feedbackQuestion:
          'Would you pull the harmony stacks down 2 dB or narrow the panning slightly during the verse?',
        likedBy: ['user-odi-founder', 'user-pioneer-sander-v'],
        replies: [
          {
            id: 'reply-odi-nora-01',
            authorId: 'user-odi-founder',
            authorName: 'Odi Selis',
            roleBadge: 'FOUNDER · ODI',
            planetTag: 'Ämlemi',
            isFounder: true,
            body: 'The nocturnal synth texture is gorgeous, Nora — huge Äkinoya energy! Keep the wide panning for the chorus hook, tuck the verse harmony doubles down ~2 dB, and high-pass the reverb send around 350 Hz so your lead vocal stays anchored dead-center. Drop the updated bounce whenever you tweak it!',
            createdAt: '2026-12-08T18:20:00.000Z',
          },
        ],
        odiReplied: true,
        pinned: false,
        createdAt: '2026-12-08T17:45:00.000Z',
        updatedAt: '2026-12-08T18:20:00.000Z',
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
  let messages = Array.isArray(store.messages) && store.messages.length > 0 ? store.messages : seed.messages;
  let showcase = Array.isArray(store.showcase) && store.showcase.length > 0 ? store.showcase : seed.showcase;

  // Seamless upgrade from v2 store (removes legacy self-replied seed and injects v3 traction & #news drops while keeping any user posts)
  if ((store.version || 0) < CURRENT_LOUNGE_STORE_VERSION) {
    const msgMap = new Map<string, LoungeChatMessageRecord>();
    for (const m of seed.messages) msgMap.set(m.id, m);
    for (const m of messages) {
      if (m?.id && !LEGACY_V2_SEED_MESSAGE_IDS.has(m.id)) {
        msgMap.set(m.id, m);
      }
    }
    messages = Array.from(msgMap.values()).sort((a, b) => a.createdAt.localeCompare(b.createdAt));

    const postMap = new Map<string, LoungeShowcasePostRecord>();
    for (const s of seed.showcase) postMap.set(s.id, s);
    for (const s of showcase) {
      if (s?.id && !LEGACY_V2_SEED_SHOWCASE_IDS.has(s.id)) {
        postMap.set(s.id, s);
      }
    }
    showcase = Array.from(postMap.values()).sort((a, b) => {
      if (a.pinned && !b.pinned) return -1;
      if (!a.pinned && b.pinned) return 1;
      return b.createdAt.localeCompare(a.createdAt);
    });
  } else {
    // Always ensure #news has at least the weekly seed drops
    const hasNews = messages.some((m) => normalizeLoungeChannel(m.channel) === 'news');
    if (!hasNews) {
      messages = [...messages, ...buildSeedNewsMessages()].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    }
  }

  return {
    version: CURRENT_LOUNGE_STORE_VERSION,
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
  let maxVersion = 0;

  for (const file of [LOCAL_LOUNGE_FILE, TMP_LOUNGE_FILE]) {
    if (!fs.existsSync(file)) continue;
    try {
      const raw = fs.readFileSync(file, 'utf8');
      const parsed = JSON.parse(raw) as Partial<PioneerLoungeStore>;
      if (typeof parsed?.version === 'number' && parsed.version > maxVersion) {
        maxVersion = parsed.version;
      }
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
      version: maxVersion || 2,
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

export function isFounderActor(actor: LoungeActor): boolean {
  const email = String(actor.email || '').trim().toLowerCase();
  const role = String(actor.role || '').trim().toUpperCase();
  return Boolean((email && (isFounderEmail(email) || isOwnerAdminEmail(email))) || role === 'CREATOR');
}

export function isMemberActor(actor: LoungeActor): boolean {
  if (isFounderActor(actor)) return true;
  if (actor.isMember) return true;
  const cleanEmail = String(actor.email || '').trim().toLowerCase();
  const storedUser = cleanEmail ? getUserByEmail(cleanEmail) : null;
  const normalizedRole = String(storedUser?.role || actor.role || '').trim().toUpperCase();
  return Boolean(
    storedUser?.hasVipPass ||
      storedUser?.subscriptionStatus === 'active' ||
      normalizedRole === 'ANNUAL_PASS' ||
      normalizedRole === 'VIP_GUEST' ||
      normalizedRole === 'SUBSCRIBER' ||
      normalizedRole === 'CREATOR'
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
    safeLinks: Array.isArray(m.safeLinks) && m.safeLinks.length > 0 ? m.safeLinks : undefined,
    newsTitle: m.newsTitle,
    newsCategoryTag: m.newsCategoryTag,
    newsHighlights: Array.isArray(m.newsHighlights) && m.newsHighlights.length > 0 ? m.newsHighlights : undefined,
    relatedVaultFolder: m.relatedVaultFolder,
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
  includeMemberNews?: boolean;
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
  const includeMemberNews = Boolean(options?.includeMemberNews);
  const filterChannel = options?.channel ? normalizeLoungeChannel(options.channel) : null;

  const channelCounts: Record<LoungeChatChannel, number> = {
    lounge: 0,
    'visualizers-2d': 0,
    feedback: 0,
    news: 0,
  };
  const contributors = new Set<string>();

  for (const m of store.messages) {
    const ch = normalizeLoungeChannel(m.channel);
    if (channelCounts[ch] !== undefined) {
      channelCounts[ch]++;
    }
    if (ch !== 'news') {
      contributors.add(m.authorId || m.authorName);
    }
  }
  for (const s of store.showcase) {
    contributors.add(s.authorId || s.authorName);
    for (const r of s.replies || []) {
      contributors.add(r.authorId || r.authorName);
    }
  }

  let visibleMessages = filterChannel
    ? store.messages.filter((m) => normalizeLoungeChannel(m.channel) === filterChannel)
    : store.messages;

  // Strictly strip #news payloads for non-members
  if (!includeMemberNews) {
    visibleMessages = visibleMessages.filter((m) => normalizeLoungeChannel(m.channel) !== 'news');
  }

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

export function getPioneerNewsDrops(): PublicLoungeChatMessage[] {
  const store = loadLoungeStore();
  return store.messages
    .filter((m) => normalizeLoungeChannel(m.channel) === 'news')
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map(toPublicMessage);
}

export function postPioneerNewsDrop(params: {
  title: string;
  summary: string;
  highlights?: string[];
  categoryTag?: string;
  relatedVaultFolder?: string;
  authorName?: string;
  isFounder?: boolean;
}): { success: boolean; drop?: PublicLoungeChatMessage; error?: string; code?: string } {
  const title = String(params.title || '').trim().slice(0, 180);
  const summary = String(params.summary || '').trim().slice(0, 900);
  if (title.length < 4 || summary.length < 8) {
    return { success: false, code: 'INVALID_NEWS_DROP', error: 'Title and summary are required for a #news drop.' };
  }
  const highlights = Array.isArray(params.highlights)
    ? params.highlights.map((h) => String(h || '').trim().slice(0, 280)).filter(Boolean).slice(0, 6)
    : undefined;

  const store = loadLoungeStore();
  const isFounder = Boolean(params.isFounder);
  const record: LoungeChatMessageRecord = {
    id: `news-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
    channel: 'news',
    authorId: isFounder ? 'user-odi-founder' : 'agent-akinoya-workflow',
    authorName: String(params.authorName || (isFounder ? 'Odi Selis' : 'Äkinoya Workflow Agent')).trim().slice(0, 64),
    roleBadge: isFounder ? 'FOUNDER · ODI' : 'AGENT · WEEKLY DROP',
    planetTag: isFounder ? 'Ämlemi' : null,
    isFounder,
    body: summary,
    newsTitle: title,
    newsCategoryTag: String(params.categoryTag || 'WEEKLY WORKFLOW DROP').trim().toUpperCase().slice(0, 48),
    newsHighlights: highlights,
    relatedVaultFolder: params.relatedVaultFolder ? String(params.relatedVaultFolder).trim().slice(0, 64) : undefined,
    createdAt: new Date().toISOString(),
  };

  store.messages.push(record);
  saveLoungeStore(store);
  return { success: true, drop: toPublicMessage(record) };
}

export function postLoungeChatMessage(params: {
  channel: string;
  body: string;
  actor: LoungeActor;
  safeLinks?: VerifiedSafeLink[];
  authorizedAgent?: boolean;
}): { success: boolean; message?: PublicLoungeChatMessage; error?: string; code?: string } {
  const channel = normalizeLoungeChannel(params.channel);

  if (!params.authorizedAgent && !isMemberActor(params.actor)) {
    return {
      success: false,
      code: 'MEMBERSHIP_REQUIRED',
      error: 'Pioneer Membership is required to post in Live Pioneer Chat.',
    };
  }

  if (channel === 'news' && !params.authorizedAgent && !isFounderActor(params.actor)) {
    return {
      success: false,
      code: 'NEWS_POST_RESTRICTED',
      error: 'Posting in #news is reserved for Odi Selis & weekly studio drops.',
    };
  }

  const cleanBody = sanitizeLoungeUserText(params.body);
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
    safeLinks: Array.isArray(params.safeLinks) && params.safeLinks.length > 0 ? params.safeLinks : undefined,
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
  if (!isMemberActor(params.actor)) {
    return {
      success: false,
      code: 'MEMBERSHIP_REQUIRED',
      error: 'Pioneer Membership is required to share work or post a production question.',
    };
  }
  const postType: LoungePostType = params.postType === 'question' ? 'question' : 'feedback';
  const title = sanitizeLoungeUserText(params.title);
  const pitch = sanitizeLoungeUserText(params.pitch);
  const feedbackQuestion = sanitizeLoungeUserText(params.feedbackQuestion);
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
  if (!isMemberActor(params.actor)) {
    return {
      success: false,
      code: 'MEMBERSHIP_REQUIRED',
      error: 'Pioneer Membership is required to reply on the Work Feedback & Q&A wall.',
    };
  }
  const postId = String(params.postId || '').trim();
  const cleanBody = sanitizeLoungeUserText(params.body);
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
