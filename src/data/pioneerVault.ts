/**
 * PIONEER LOUNGE — CONTENT & DROP SCHEDULE CONFIG
 * ------------------------------------------------
 * Warm, human VIP Community Lounge configuration for Sillow Mill / Äkinoya.
 * Written authentically from Odi Selis — zero pricing clutter, focused on gratitude,
 * live conversation, real member uploads, 2D visualizer Q&A & personal studio feedback.
 */

import { VAULT_FOLDER_IDS, type VaultFolderId } from '../utils/drive';

export const PIONEER_MEMBERSHIP = {
  name: 'Pioneer Membership',
  launchDate: '2027-01-09',
};

export const ODI_STUDIO_PULSE = {
  author: 'Odi Selis',
  roleLabel: 'FOUNDER · STUDIO PULSE',
  statusLabel: 'IN THE STUDIO · COUNTDOWN TO JAN 9, 2027',
  headline: '2D Production Workflow Dossier Updated + Studio Q&A Open',
  note: 'I just updated my 2D Production Workflow dossier in Folder 01 with my latest Higgsfield and 2D motion pipeline notes translated into Sillow Mill’s 2D style. Say hello in the chat, upload a test frame, audio bounce, or clip, or ask any production question — like how to build and loop your own 2D visualizer. I read and reply personally.',
  updatedLabel: 'Pinned Studio Note',
};

export type LoungeChatChannelId = 'lounge' | 'visualizers-2d' | 'feedback' | 'news';
export type LoungePostType = 'feedback' | 'question';

export interface LoungeChatChannelMeta {
  id: LoungeChatChannelId;
  label: string;
  shortLabel: string;
  description: string;
  placeholder: string;
  memberOnly?: boolean;
  readOnlyForMembers?: boolean;
}

export const LOUNGE_CHAT_CHANNELS: LoungeChatChannelMeta[] = [
  {
    id: 'lounge',
    label: 'lounge',
    shortLabel: 'lounge',
    description: 'Say hello, hang out & talk Äkinoya with Odi & Pioneers',
    placeholder: 'Say hello or paste a safe https:// link in #lounge...',
  },
  {
    id: 'visualizers-2d',
    label: 'visualizers-2d',
    shortLabel: 'visualizers-2d',
    description: '2D visualizers, Higgsfield motion, loops & style locking',
    placeholder: 'Ask about 2D visualizers or share a safe https:// reference link...',
  },
  {
    id: 'feedback',
    label: 'feedback',
    shortLabel: 'feedback',
    description: 'Share verified links to WIP tracks, vocal bounces & loop tests',
    placeholder: 'Share a verified https:// link (SoundCloud, YouTube, Drive) for feedback...',
  },
  {
    id: 'news',
    label: 'news',
    shortLabel: 'news',
    description: 'Weekly Tools & Workflow Drops — Pioneer Members Only',
    placeholder: 'Publish a weekly studio & workflow drop to #news...',
    memberOnly: true,
    readOnlyForMembers: true,
  },
];

export type ShowcaseCategoryType =
  | 'Visualizer 2D'
  | 'Remix'
  | 'Beat'
  | 'Vocals'
  | 'Visual Art'
  | 'Lore';

export const SHOWCASE_CATEGORIES: ReadonlyArray<ShowcaseCategoryType> = [
  'Visualizer 2D',
  'Remix',
  'Beat',
  'Vocals',
  'Visual Art',
  'Lore',
];

export const LOUNGE_UPLOAD_ACCEPT =
  '.png,.jpg,.jpeg,.webp,.mp3,.wav,.mp4,image/png,image/jpeg,image/webp,audio/mpeg,audio/wav,video/mp4';

export const LOUNGE_MAX_UPLOAD_MB = 4;
export const LOUNGE_MAX_UPLOAD_BYTES = LOUNGE_MAX_UPLOAD_MB * 1024 * 1024;

/* ───────────────── COMPACT 4-WEEK DROP ROADMAP (JAN 2027) ───────────────── */

export interface RoadmapDrop {
  id: string;
  weekNumber: number;
  weekBadge: string;
  releaseDate: string;
  title: string;
  shortDetail: string;
  kind: 'audio' | 'video' | 'art' | 'session';
  vaultFolderId: VaultFolderId;
}

export const DROP_SCHEDULE: RoadmapDrop[] = [
  {
    id: 'week-01-vocal-stems',
    weekNumber: 1,
    weekBadge: 'WEEK 01 · JAN 9',
    releaseDate: '2027-01-09',
    title: 'Vocal Acapella & Stems',
    shortDetail: '24-bit dry & wet studio stems',
    kind: 'audio',
    vaultFolderId: VAULT_FOLDER_IDS.ACAPPELLA_STEMS,
  },
  {
    id: 'week-02-production-breakdown',
    weekNumber: 2,
    weekBadge: 'WEEK 02 · JAN 16',
    releaseDate: '2027-01-16',
    title: '2D Workflow & Breakdown',
    shortDetail: 'Updated 2D dossier & studio notes',
    kind: 'video',
    vaultFolderId: VAULT_FOLDER_IDS.PRODUCTION_WORKFLOW,
  },
  {
    id: 'week-03-art-sketches',
    weekNumber: 3,
    weekBadge: 'WEEK 03 · JAN 23',
    releaseDate: '2027-01-23',
    title: 'Art Book & Sketches',
    shortDetail: 'Character sheets & early lore',
    kind: 'art',
    vaultFolderId: VAULT_FOLDER_IDS.DIGITAL_COMIC,
  },
  {
    id: 'week-04-listening-qa',
    weekNumber: 4,
    weekBadge: 'WEEK 04 · JAN 30',
    releaseDate: '2027-01-30',
    title: 'Listening & Studio Q&A',
    shortDetail: 'Private demos & member Q&A',
    kind: 'session',
    vaultFolderId: VAULT_FOLDER_IDS.UNRELEASED_MUSIC,
  },
];

export const isDropLive = (drop: RoadmapDrop, now: Date = new Date()): boolean =>
  now.getTime() >= new Date(`${drop.releaseDate}T00:00:00`).getTime();
