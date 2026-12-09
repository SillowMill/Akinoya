/**
 * PIONEER LOUNGE & MEMBER HUB — SINGLE SOURCE OF TRUTH
 * ----------------------------------------------------
 * Curated, asynchronous VIP Member Hub for Sillow Mill / Äkinoya.
 * Zero pricing clutter — pure studio value, monthly drops, vault shortcuts & direct creative access.
 *
 * WEEKLY ROUTINE (≈ 1 hour):
 *   1. Review new #community-feedback submissions and pin 1–3 standouts in FEATURED_FEEDBACK.
 *   2. (Optional) Add a short studio update to ANNOUNCEMENTS.
 *
 * DROP WORKFLOW:
 *   1. Upload files to Drive Asset Vault / share link and paste into `downloadUrl` or `vaultFolderId`.
 *   2. Add one short update to ANNOUNCEMENTS.
 */

import { VAULT_FOLDER_IDS, type VaultFolderId } from '../utils/drive';

export const PIONEER_MEMBERSHIP = {
  name: 'Pioneer Membership',
  launchDate: '2027-01-09',
};

export interface LoungePrinciple {
  number: string;
  title: string;
  description: string;
  icon: 'drops' | 'feedback' | 'calm' | 'license';
}

export const LOUNGE_WELCOME = {
  title: 'Welcome to the Pioneer Lounge',
  subtitle:
    'Quality over quantity — an exclusive, quiet studio sanctuary for monthly drops, uncompressed stems, lore & direct creative access.',
  quote:
    'The Pioneer Lounge is not a noisy chatbox. It is a calm, curated creative space where real studio craft drops directly into your Vault.',
  principles: [
    {
      number: '01',
      title: 'Curated Monthly Drops',
      description: 'Stems, workfiles, concept art, and private listening sessions released with care.',
      icon: 'drops',
    },
    {
      number: '02',
      title: 'High-Signal Feedback',
      description: 'Share one remix or creation per day so every piece receives focused studio attention.',
      icon: 'feedback',
    },
    {
      number: '03',
      title: 'Calm & Asynchronous',
      description: 'Odi reviews submissions weekly and pins standout work — zero chat noise or notification spam.',
      icon: 'calm',
    },
    {
      number: '04',
      title: 'Personal & Remix Use',
      description: 'All stems, templates, and studio files are cleared for personal learning and creative remixes.',
      icon: 'license',
    },
  ] as LoungePrinciple[],
};

export type LoungeChannelId = 'announcements' | 'community-feedback';

/* ───────────────── EXCLUSIVE VAULT & STUDIO DROPS ───────────────── */

export interface ExclusiveStudioDrop {
  id: string;
  title: string;
  tagline: string;
  description: string;
  statusPill: string;
  cadencePill: string;
  accent: 'cyan' | 'purple' | 'amber' | 'emerald';
  icon: 'audio' | 'production' | 'artbook' | 'session';
  highlights: string[];
  actionLabel: string;
  vaultFolderId: VaultFolderId;
}

export const EXCLUSIVE_STUDIO_DROPS: ExclusiveStudioDrop[] = [
  {
    id: 'vocal-acapella-remix-pack',
    title: 'Vocal Acapella & Remix Pack',
    tagline: '24-BIT UNCOMPRESSED STEMS',
    description:
      'Studio-ready dry and wet vocal stems, harmonies, and remix material from the full “Dream of Äkinoya” tracklist — engineered for instant DAW import.',
    statusPill: 'UNLOCKING JAN 9, 2027',
    cadencePill: 'INCLUDED IN MEMBERSHIP',
    accent: 'cyan',
    icon: 'audio',
    highlights: ['Dry & wet 24-bit WAV acapellas', 'BPM & key-labeled vocal stems', 'Cleared for personal & community remixes'],
    actionLabel: 'Open in Stem & Asset Vault',
    vaultFolderId: VAULT_FOLDER_IDS.ACAPPELLA_STEMS,
  },
  {
    id: 'workfiles-production-breakdowns',
    title: 'Workfiles & Production Breakdowns',
    tagline: 'DAW TEMPLATES & SOUND ARCHITECTURE',
    description:
      'Exclusive Logic Pro project templates, signature vocal chains, synth presets, 2D/3D visualizer workflows, and transparent mixing breakdowns from inside the studio.',
    statusPill: 'INCLUDED IN MEMBERSHIP',
    cadencePill: 'STUDIO WORKFLOW',
    accent: 'purple',
    icon: 'production',
    highlights: ['Logic Pro master template & vocal chains', 'Sound design presets & routing notes', 'End-to-end Sillow Mill visual pipeline'],
    actionLabel: 'Open in Stem & Asset Vault',
    vaultFolderId: VAULT_FOLDER_IDS.PRODUCTION_WORKFLOW,
  },
  {
    id: 'digital-art-book-sketches',
    title: 'Digital Art Book & Unreleased Sketches',
    tagline: 'CONCEPT ART & WORLD ARCHIVES',
    description:
      'High-resolution concept art, character design sheets, annotated storyboard frames, and early planetary sketches documenting the visual evolution of Äkinoya.',
    statusPill: 'MONTHLY DROP',
    cadencePill: 'INCLUDED IN MEMBERSHIP',
    accent: 'amber',
    icon: 'artbook',
    highlights: ['Character sheets & silhouette studies', 'Early Äkinoya biome & world sketches', 'DRM-free 4K digital archive editions'],
    actionLabel: 'Open in Stem & Asset Vault',
    vaultFolderId: VAULT_FOLDER_IDS.DIGITAL_COMIC,
  },
  {
    id: 'pioneer-listening-qa-sessions',
    title: 'Pioneer-Only Listening & Q&A Sessions',
    tagline: 'PRIVATE PREVIEWS & STUDIO ACCESS',
    description:
      'Intimate member-only listening previews, unreleased studio demos, behind-the-scenes Q&A dispatches, and direct community feedback ahead of public releases.',
    statusPill: 'MONTHLY DROP',
    cadencePill: 'PIONEER EXCLUSIVE',
    accent: 'emerald',
    icon: 'session',
    highlights: ['Unreleased vault tracks & early mixes', 'Direct creative Q&A with Odi Selis', 'Early preview access before public drops'],
    actionLabel: 'Open Unreleased Vault',
    vaultFolderId: VAULT_FOLDER_IDS.UNRELEASED_MUSIC,
  },
];

/* ───────────────── 4-WEEK DROP ROADMAP (JAN 2027 & BEYOND) ───────────────── */

export interface RoadmapDrop {
  id: string;
  weekNumber: number;
  weekBadge: string;
  releaseDate: string;
  title: string;
  subtitle: string;
  description: string;
  kind: 'audio' | 'video' | 'art' | 'session';
  downloadUrl?: string;
  vaultFolderId?: VaultFolderId;
}

export const DROP_SCHEDULE: RoadmapDrop[] = [
  {
    id: 'week-01-vocal-stems',
    weekNumber: 1,
    weekBadge: 'WEEK 01 · JAN 9',
    releaseDate: '2027-01-09',
    title: 'Vocal Acapella & Stem Drop',
    subtitle: 'Opening Launch Release',
    description:
      'Dry and wet 24-bit studio acapellas from the opening tracks of “Dream of Äkinoya”, unlocked directly in the Stem & Asset Vault.',
    kind: 'audio',
    vaultFolderId: VAULT_FOLDER_IDS.ACAPPELLA_STEMS,
  },
  {
    id: 'week-02-production-breakdown',
    weekNumber: 2,
    weekBadge: 'WEEK 02 · JAN 16',
    releaseDate: '2027-01-16',
    title: 'Workfiles & Studio Breakdown',
    subtitle: 'Vocal Chains & Presets',
    description:
      'Focused studio breakdown walkthrough covering vocal chains, Logic Pro bus routing, synth presets, and downloadable template files.',
    kind: 'video',
    vaultFolderId: VAULT_FOLDER_IDS.PRODUCTION_WORKFLOW,
  },
  {
    id: 'week-03-art-sketches',
    weekNumber: 3,
    weekBadge: 'WEEK 03 · JAN 23',
    releaseDate: '2027-01-23',
    title: 'Art Book & Unreleased Sketches',
    subtitle: 'Visual Lore Archive',
    description:
      'First archival drop of early character sheets, world concepts, and unseen sketches from the next Äkinoya graphic novel chapter.',
    kind: 'art',
    vaultFolderId: VAULT_FOLDER_IDS.DIGITAL_COMIC,
  },
  {
    id: 'week-04-listening-qa',
    weekNumber: 4,
    weekBadge: 'WEEK 04 · JAN 30',
    releaseDate: '2027-01-30',
    title: 'Pioneer Listening & Q&A Session',
    subtitle: 'Private Preview & Community Pulse',
    description:
      'Exclusive Pioneer listening preview of unreleased studio cuts paired with curated answers to member production and lore questions.',
    kind: 'session',
    vaultFolderId: VAULT_FOLDER_IDS.UNRELEASED_MUSIC,
  },
];

export const isDropLive = (drop: RoadmapDrop, now: Date = new Date()): boolean =>
  now.getTime() >= new Date(`${drop.releaseDate}T00:00:00`).getTime();

/* ───────────────────────────── ANNOUNCEMENTS ───────────────────────────── */

export interface LoungeAnnouncement {
  id: string;
  date: string;
  title: string;
  body: string;
  pinned?: boolean;
}

export const ANNOUNCEMENTS: LoungeAnnouncement[] = [
  {
    id: 'ann-launch',
    date: '2027-01-09',
    title: 'The Pioneer Lounge Launch Cycle Begins January 9, 2027',
    body:
      'Every week of our opening launch month brings a curated studio release straight into your Drive Asset Vault — starting with uncompressed vocal stems, followed by production workfiles, unreleased concept art, and our first private Pioneer listening session.',
    pinned: true,
  },
];

/* ─────────────────────────── FEATURED FEEDBACK ─────────────────────────── */

export interface FeaturedFeedback {
  id: string;
  author: string;
  title: string;
  url: string;
  note?: string;
}

/** Odi pins standout community remixes/creations here during the weekly review. */
export const FEATURED_FEEDBACK: FeaturedFeedback[] = [];
