/**
 * PIONEER LOUNGE — CONTENT & DROP SCHEDULE CONFIG
 * ------------------------------------------------
 * Warm, human VIP Community Lounge configuration for Sillow Mill / Äkinoya.
 * Zero pricing clutter — focused on gratitude, live conversation, work-sharing & studio feedback.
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
  headline: 'Finalizing the January 9 Launch Stems & Visualizers',
  note: 'Right now I am bouncing the dry & wet 24-bit Dream of Äkinoya vocal stems, cleaning up the Logic Pro vocal chains for easy import, and putting the final cinematic polish on the upcoming visualizers. Say hello in the chat or drop a track/WIP on the Feedback Wall — I check in personally every week.',
  updatedLabel: 'Pinned Studio Note',
};

export type LoungeChatChannelId = 'general-lounge' | 'wip-feedback' | 'remixes-collabs';

export interface LoungeChatChannelMeta {
  id: LoungeChatChannelId;
  label: string;
  shortLabel: string;
  description: string;
  placeholder: string;
}

export const LOUNGE_CHAT_CHANNELS: LoungeChatChannelMeta[] = [
  {
    id: 'general-lounge',
    label: 'general-lounge',
    shortLabel: 'general',
    description: 'Say hello, hang out & talk Äkinoya',
    placeholder: 'Say hello to Odi & fellow Pioneers in #general-lounge...',
  },
  {
    id: 'wip-feedback',
    label: 'wip-feedback',
    shortLabel: 'wip-feedback',
    description: 'Rough demos, vocal takes & quick studio notes',
    placeholder: 'Share a quick WIP note or production question in #wip-feedback...',
  },
  {
    id: 'remixes-collabs',
    label: 'remixes-collabs',
    shortLabel: 'remixes',
    description: 'Stem flips, remixes & creative collaborations',
    placeholder: 'Pitch a remix idea or find a collaborator in #remixes-collabs...',
  },
];

export type ShowcaseCategoryType = 'Remix' | 'Beat' | 'Vocals' | 'Visual Art' | 'Lore';

export const SHOWCASE_CATEGORIES: ReadonlyArray<ShowcaseCategoryType> = [
  'Remix',
  'Beat',
  'Vocals',
  'Visual Art',
  'Lore',
];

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
    title: 'Workfiles & Breakdown',
    shortDetail: 'Logic chains & synth presets',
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
