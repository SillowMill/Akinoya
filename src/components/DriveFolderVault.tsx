/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'motion/react';
import {
  Folder,
  FolderOpen,
  FileText,
  Film,
  Music,
  Download,
  Lock,
  Unlock,
  Eye,
  ChevronRight,
  Search,
  Grid,
  List,
  Sliders,
  Sparkles,
  ShieldCheck,
  Crown,
  Play,
  Pause,
  ArrowLeft,
  X,
  File,
  HardDrive,
  Box,
  CalendarClock,
  BookOpen,
  MicVocal,
  Headphones,
  Gift,
  CheckCircle2,
  AudioLines,
} from 'lucide-react';
import { soundManager } from '../utils/audio';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { openFreeWallpaperPackModal } from '../utils/wallpaperModal';
import { VAULT_FOLDER_IDS, type VaultFolderId } from '../utils/drive';
import { BINGAA_PDF_URL, BINGAA_PDF_FILENAME, BINGAA_COVER_URL, BINGAA_COVER_FILENAME } from '../utils/certificate';

import stage01Img from '../assets/images/stage_01_storyboard_blueprint.webp';
import stage03Img from '../assets/images/stage_03_cockpit_previs_wireframe.webp';
import stage04Img from '../assets/images/stage_04_cybernetic_prompt_datastream.webp';
import vocalAcapellaImg from '../assets/images/vocal_acapella_remix_pack.webp';
import bingaaComicCover from '../assets/images/bingaa_comic_cover.webp';
import workflowDossierCover from '../assets/images/workflow_dossier_cover.png';
import akinoyaPassCard from '../assets/images/akinoya_pass_card_1790852652003.webp';

export interface DriveFolderVaultProps {
  isMember?: boolean;
  onOpenAuthModal?: () => void;
  initialFolderId?: string | null;
  onFolderChange?: (folderId: VaultFolderId | null) => void;
}

const VAULT_FOLDER_SLUGS: Record<VaultFolderId, string> = {
  [VAULT_FOLDER_IDS.PRODUCTION_WORKFLOW]: '2d-workflow',
  [VAULT_FOLDER_IDS.LOGIC_TEMPLATE]: 'logic-template',
  [VAULT_FOLDER_IDS.ACAPPELLA_STEMS]: 'acapella-stems',
  [VAULT_FOLDER_IDS.UNRELEASED_MUSIC]: 'unreleased-music',
  [VAULT_FOLDER_IDS.DIGITAL_COMIC]: 'digital-comic',
};

export function getVaultFolderSlug(folderId: VaultFolderId): string {
  return VAULT_FOLDER_SLUGS[folderId] || folderId;
}

export function resolveVaultFolderId(raw?: string | null): VaultFolderId | null {
  if (!raw) return null;
  const trimmed = String(raw).trim();
  if (!trimmed || trimmed === 'root') return null;

  const exactValues = Object.values(VAULT_FOLDER_IDS) as VaultFolderId[];
  if (exactValues.includes(trimmed as VaultFolderId)) {
    return trimmed as VaultFolderId;
  }

  const q = trimmed.toLowerCase();
  for (const [id, slug] of Object.entries(VAULT_FOLDER_SLUGS)) {
    if (slug === q) return id as VaultFolderId;
  }

  if (q.includes('workflow') || q.includes('stage-01') || q.includes('stage-02') || q.includes('stage-03') || q.includes('stage-04') || q === 'folder-01') {
    return VAULT_FOLDER_IDS.PRODUCTION_WORKFLOW;
  }
  if (q.includes('logic') || q.includes('vocal-chain') || q.includes('stage-05')) {
    return VAULT_FOLDER_IDS.LOGIC_TEMPLATE;
  }
  if (q.includes('acapella') || q.includes('vocal') || q.includes('stem') || q === 'folder-02') {
    return VAULT_FOLDER_IDS.ACAPPELLA_STEMS;
  }
  if (q.includes('unreleased') || q.includes('music')) {
    return VAULT_FOLDER_IDS.UNRELEASED_MUSIC;
  }
  if (q.includes('comic') || q.includes('bingaa') || q === 'folder-03') {
    return VAULT_FOLDER_IDS.DIGITAL_COMIC;
  }
  return null;
}

export interface DriveFile {
  id: string;
  name: string;
  title: string;
  extension: string;
  size: string;
  typeBadge: string;
  badgeColor: string;
  modified: string;
  downloadUrl?: string;
  downloadFileName?: string;
  /** Opaque server-side Vault Asset ID for single-use signed ticket downloads */
  vaultAssetId?: string;
  /** Optional stem count tag for A Cappella drop cards (e.g. "7 STEMS") */
  stemCountLabel?: string;
  previewImg?: string;
  previewAlt?: string;
  isAudio?: boolean;
  audioSrc?: string;
  streamOnly?: boolean;
  /** Optional guest preview cap in seconds (e.g. 28s on Track #1, 16s on Track #2) */
  previewSeconds?: number;
  /** Optional guest preview fade-out start second (e.g. 25.5s on Track #1, 14.0s on Track #2) */
  previewFadeStartSeconds?: number;
  description: string;
  /** Optional monthly release date (ISO YYYY-MM-DD) for scheduled drops such as A Cappella Stems */
  unlockIsoDate?: string;
  unlockDateLabel?: string;
  songTitle?: string;
  /** Optional track metadata for Folder 04 Unreleased Music Library */
  trackNumber?: string;
  duration?: string;
  audioMeta?: string;
  waveform?: number[];
  /** Short highlights for the Folder 01 dossier widget */
  bullets?: string[];
}

export interface DriveFolder {
  id: VaultFolderId;
  numberLabel: string;
  name: string;
  displayName: string;
  subtitleTag: string;
  description: string;
  accentClass: string;
  iconBgClass: string;
  itemCount: number;
  totalSize: string;
  isAcapellaSchedule?: boolean;
  isMusicLibrary?: boolean;
  previewHighlights?: string[];
  files: DriveFile[];
}

const VAULT_FOLDERS: DriveFolder[] = [
  // =========================================================================
  // FOLDER 1 — 2D Production Workflow (one living studio dossier)
  // =========================================================================
  {
    id: VAULT_FOLDER_IDS.PRODUCTION_WORKFLOW,
    numberLabel: 'FOLDER 01',
    name: '01_Production_Workflow',
    displayName: '2D Production Workflow',
    subtitleTag: 'Studio Dossier · v3.1',
    description:
      "My living 2D Production Workflow dossier: the way I build 2D music visualizers for Sillow Mill and Äkinoya, from my four 2D pillars to exact BPM-to-frame loop math and the export checklist. One document, kept up to date by me.",
    accentClass: 'border-cyan-400/40 hover:border-cyan-300/75',
    iconBgClass: 'bg-cyan-950/80 border-cyan-400/45 text-cyan-300',
    itemCount: 1,
    totalSize: '1 PDF · v3.1',
    previewHighlights: ['6-page studio dossier', '2D pillars & 5-stage pipeline', 'BPM frame math & export checklist'],
    files: [
      {
        id: 'wf-dossier',
        name: 'Sillow_Mill_2D_Production_Workflow.pdf',
        title: 'Sillow Mill 2D Production Workflow',
        extension: 'PDF',
        size: '6 pages',
        typeBadge: 'STUDIO DOSSIER · v3.1',
        badgeColor: 'bg-cyan-500/20 text-cyan-200 border-cyan-400/45',
        modified: 'Updated Dec 2026',
        downloadUrl: '/assets/workflows/Sillow_Mill_2D_Production_Workflow.pdf',
        downloadFileName: 'Sillow_Mill_2D_Production_Workflow.pdf',
        vaultAssetId: 'workflow-dossier-v3',
        previewImg: workflowDossierCover,
        bullets: [
          'My four 2D pillars and the five-stage visualizer pipeline',
          'Character consistency, camera rules and my Higgsfield translation',
          '16:9 & 9:16 faststart export specs, BPM frame math and release checklist',
        ],
        description:
          "Odi's complete 2D Production Workflow in one dossier: silhouette-first 2D, nocturnal palette, exact BPM-to-frame loops, character and camera rules, and the export and release checklist.",
      },
    ],
  },

  // =========================================================================
  // FOLDER 2 — Logic Template & Vocal Chain
  // =========================================================================
  {
    id: VAULT_FOLDER_IDS.LOGIC_TEMPLATE,
    numberLabel: 'FOLDER 02',
    name: '02_Logic_Template_Vocal_Chain',
    displayName: 'Logic Template & Vocal Chain',
    subtitleTag: 'Logic Pro DAW',
    description:
      "Download Odi's complete Logic Pro production template, pre-routed mix busses, and signature lead & harmony vocal chain presets.",
    accentClass: 'border-indigo-400/40 hover:border-indigo-300/75',
    iconBgClass: 'bg-indigo-950/80 border-indigo-400/45 text-indigo-300',
    itemCount: 1,
    totalSize: '133 MB',
    previewHighlights: ['Logic Pro Template (.logicx)', 'Pre-Routed Vocal Chains', '133 MB Studio Master'],
    files: [
      {
        id: 'sillow-mill-logic-pro-recording-vocal-chain-template',
        name: 'SillowTemplate.logicx.zip',
        title: "Sillow Mill's Logic Pro Recording & Vocal chain Template",
        extension: 'LOGICX',
        size: '133 MB',
        typeBadge: 'LOGIC PRO TEMPLATE',
        badgeColor: 'bg-indigo-500/20 text-indigo-200 border-indigo-400/45',
        modified: 'Studio Master',
        previewImg: '/logic-vocal-chain-preview.png',
        previewAlt: "Sillow Mill's Logic Pro Recording & Vocal chain Template DAW screenshot",
        vaultAssetId: 'logic-vocal-chain-v1',
        downloadFileName: 'SillowTemplate.logicx.zip',
        description:
          'Complete Logic Pro X recording & vocal chain project template (SillowTemplate.logicx) featuring pre-routed lead vocal strips, stacked harmonies, ad-lib busses, parallel compression sends, and wide cosmic delay/reverb throws.',
      },
    ],
  },

  // =========================================================================
  // FOLDER 3 — A Cappella Stems (Monthly Unlock Schedule — 4 Songs)
  // =========================================================================
  {
    id: VAULT_FOLDER_IDS.ACAPPELLA_STEMS,
    numberLabel: 'FOLDER 03',
    name: '03_A_Cappella_Stems',
    displayName: 'A Cappella Stems',
    subtitleTag: 'Drop 01 Live Now · 4 Songs',
    description:
      'Studio dry & wet A Cappella vocal stems — Drop 01 ("Don\'t Need") is live now, with new drops unlocking on the 9th of each month.',
    accentClass: 'border-amber-400/45 hover:border-amber-300/80',
    iconBgClass: 'bg-amber-950/75 border-amber-400/45 text-amber-300',
    itemCount: 4,
    totalSize: '478 MB',
    isAcapellaSchedule: true,
    previewHighlights: ['LIVE: Don\'t Need (7 Stems)', 'Feb 9: Could Forget', 'Mar 9: Memories', 'Apr 9: Bingäa'],
    files: [
      {
        id: 'acapella-01-dont-need',
        songTitle: "Don't Need",
        name: 'Dont_Need_Vocals.zip',
        title: `"Don't Need" — A Cappella Stems`,
        extension: 'ZIP',
        size: '39.6 MB',
        stemCountLabel: '7 STEMS',
        typeBadge: 'LIVE NOW',
        badgeColor: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/50',
        modified: 'Available Now',
        unlockDateLabel: 'LIVE NOW',
        vaultAssetId: 'dont-need-stems-v1',
        downloadFileName: 'Dont_Need_Vocals.zip',
        previewImg: vocalAcapellaImg,
        description:
          '7 uncompressed 24-bit WAV studio stems for "Don\'t Need" (Intro, Verse, Hook 1, Hook 2, Bridge, End Guitar & Outro) — zipped cleanly at 39.6 MB and remix ready.',
      },
      {
        id: 'acapella-02-could-forget',
        songTitle: 'Could Forget',
        name: '02_Could_Forget_ACappella_Stems_24bit.zip',
        title: `"Could Forget" — A Cappella Stems`,
        extension: 'WAV',
        size: '138 MB',
        typeBadge: 'FEB 9 DROP',
        badgeColor: 'bg-cyan-500/20 text-cyan-200 border-cyan-400/45',
        modified: 'Feb 9 Release',
        unlockIsoDate: '2027-02-09T00:00:00Z',
        unlockDateLabel: 'Feb 9',
        isAudio: true,
        audioSrc: '/audio/bws.wav',
        previewImg: vocalAcapellaImg,
        description:
          'Studio dry & wet lead vocals, stacked chorus doubles, and atmospheric vocal tails for "Could Forget" — unlocks February 9.',
      },
      {
        id: 'acapella-03-memories',
        songTitle: 'Memories',
        name: '03_Memories_ACappella_Stems_24bit.zip',
        title: `"Memories" — A Cappella Stems`,
        extension: 'WAV',
        size: '148 MB',
        typeBadge: 'MAR 9 DROP',
        badgeColor: 'bg-purple-500/20 text-purple-200 border-purple-400/45',
        modified: 'Mar 9 Release',
        unlockIsoDate: '2027-03-09T00:00:00Z',
        unlockDateLabel: 'Mar 9',
        isAudio: true,
        audioSrc: '/audio/bws.wav',
        previewImg: vocalAcapellaImg,
        description:
          'Complete studio vocal stem pack for "Memories" including dry leads, ambient chops, and harmonic layers — unlocks March 9.',
      },
      {
        id: 'acapella-04-bingaa',
        songTitle: 'Bingäa',
        name: '04_Bingaa_ACappella_Stems_24bit.zip',
        title: `"Bingäa" — A Cappella Stems`,
        extension: 'WAV',
        size: '152 MB',
        typeBadge: 'APR 9 DROP',
        badgeColor: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/45',
        modified: 'Apr 9 Release',
        unlockIsoDate: '2027-04-09T00:00:00Z',
        unlockDateLabel: 'Apr 9',
        isAudio: true,
        audioSrc: '/audio/bws.wav',
        previewImg: vocalAcapellaImg,
        description:
          'Signature flagship vocal stems for "Bingäa" — full dry/wet lead vocal, ad-libs, and tempo-mapped MIDI reference — unlocks April 9.',
      },
    ],
  },

  // =========================================================================
  // FOLDER 4 — Unreleased Music (3 Stream-Only Tracks — Zero Client Metadata Leak)
  // =========================================================================
  {
    id: VAULT_FOLDER_IDS.UNRELEASED_MUSIC,
    numberLabel: 'FOLDER 04',
    name: '04_Unreleased_Music',
    displayName: 'Unreleased Music',
    subtitleTag: '3 Exclusive Tracks',
    description:
      'Stream 3 exclusive unreleased Sillow Mill / Äkinoya studio cuts inside the vault player. Stream-only — downloads are disabled to protect unreleased masters.',
    accentClass: 'border-emerald-400/40 hover:border-emerald-300/75',
    iconBgClass: 'bg-emerald-950/80 border-emerald-400/45 text-emerald-300',
    itemCount: 3,
    totalSize: 'Stream Only',
    isMusicLibrary: true,
    previewHighlights: ['3 Exclusive Tracks', 'Protected Vault Stream', 'Stream-Only Access'],
    // Redacted placeholder slots only — real titles, BPM/key, waveforms, and ephemeral
    // stream URLs are strictly served from authenticated `/api/vault/*` endpoints.
    files: [
      {
        id: 'unreleased-01',
        trackNumber: '01',
        name: 'Track_01_Locked',
        title: 'Track 01 · Locked',
        extension: 'STREAM',
        size: 'Stream Only',
        typeBadge: 'STREAM ONLY',
        badgeColor: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/45',
        modified: 'Vault Exclusive',
        isAudio: true,
        streamOnly: true,
        previewSeconds: 16,
        previewFadeStartSeconds: 14.0,
        description:
          'Exclusive unreleased Sillow Mill studio cut — 16-second guest preview available, full stream unlocked for Pioneer Members.',
      },
      {
        id: 'unreleased-02',
        trackNumber: '02',
        name: 'Track_02_Locked',
        title: 'Track 02 · Locked',
        extension: 'STREAM',
        size: 'Stream Only',
        typeBadge: 'STREAM ONLY',
        badgeColor: 'bg-teal-500/20 text-teal-200 border-teal-400/45',
        modified: 'Vault Exclusive',
        isAudio: true,
        streamOnly: true,
        previewSeconds: 28,
        previewFadeStartSeconds: 25.5,
        description:
          'Exclusive unreleased Sillow Mill studio cut — 28-second guest preview available, full stream unlocked for Pioneer Members.',
      },
      {
        id: 'unreleased-03',
        trackNumber: '03',
        name: 'Track_03_Locked',
        title: 'Track 03 · Locked',
        extension: 'STREAM',
        size: 'Stream Only',
        typeBadge: 'STREAM ONLY',
        badgeColor: 'bg-cyan-500/20 text-cyan-200 border-cyan-400/45',
        modified: 'Vault Exclusive',
        isAudio: true,
        streamOnly: true,
        description:
          'Exclusive unreleased Äkinoya late-night studio cut — stream-only inside the protected vault player for active Pioneer Members.',
      },
    ],
  },

  // =========================================================================
  // FOLDER 5 — Digital Comic Book
  // =========================================================================
  {
    id: VAULT_FOLDER_IDS.DIGITAL_COMIC,
    numberLabel: 'FOLDER 05',
    name: '05_Digital_Comic_Book',
    displayName: 'Digital Comic Book',
    subtitleTag: 'Direct Vault Download',
    description:
      'Download the complete full-color Digital Copy of the Bingäa Comic Book in crisp high-resolution PDF format right from the vault.',
    accentClass: 'border-sky-400/45 hover:border-sky-300/80',
    iconBgClass: 'bg-sky-950/80 border-sky-400/45 text-sky-300',
    itemCount: 2,
    totalSize: '198 MB',
    previewHighlights: ['Complete Bingäa PDF', '4K Cover Artwork Master', 'Offline Reader Ready'],
    files: [
      {
        id: 'digital-comic-pdf',
        name: 'Bingaa_Digital_Comic_Book_Issue01_Master.pdf',
        title: 'Bingäa — Digital Comic Book (Complete PDF)',
        extension: 'PDF',
        size: '184 MB',
        typeBadge: 'DIGITAL COMIC PDF',
        badgeColor: 'bg-sky-500/20 text-sky-200 border-sky-400/45',
        modified: 'Complete Edition',
        downloadUrl: BINGAA_PDF_URL,
        downloadFileName: BINGAA_PDF_FILENAME,
        vaultAssetId: 'bingaa-comic-pdf-v1',
        previewImg: bingaaComicCover,
        description:
          'The complete digital copy of the Bingäa graphic novel—formatted cleanly for desktop, iPad/tablet, and mobile offline reading.',
      },
      {
        id: 'digital-comic-cover',
        name: 'Bingaa_Official_Cover_Master.png',
        title: 'Bingäa Official Cover Art Master',
        extension: 'PNG',
        size: '14.0 MB',
        typeBadge: '4K COVER ART',
        badgeColor: 'bg-purple-500/20 text-purple-200 border-purple-400/40',
        modified: 'Complete Edition',
        downloadUrl: BINGAA_COVER_URL,
        downloadFileName: BINGAA_COVER_FILENAME,
        vaultAssetId: 'bingaa-cover-v1',
        previewImg: bingaaComicCover,
        description:
          'High-resolution official cover illustration of Bingäa Issue #01 included alongside your digital comic copy.',
      },
    ],
  },
];

function renderFolderIcon(folderId: VaultFolderId) {
  switch (folderId) {
    case VAULT_FOLDER_IDS.PRODUCTION_WORKFLOW:
      return <FileText className="w-5 h-5 sm:w-6 sm:h-6" />;
    case VAULT_FOLDER_IDS.LOGIC_TEMPLATE:
      return <Sliders className="w-5 h-5 sm:w-6 sm:h-6" />;
    case VAULT_FOLDER_IDS.ACAPPELLA_STEMS:
      return <MicVocal className="w-5 h-5 sm:w-6 sm:h-6" />;
    case VAULT_FOLDER_IDS.UNRELEASED_MUSIC:
      return <Headphones className="w-5 h-5 sm:w-6 sm:h-6" />;
    case VAULT_FOLDER_IDS.DIGITAL_COMIC:
      return <BookOpen className="w-5 h-5 sm:w-6 sm:h-6" />;
    default:
      return <Folder className="w-5 h-5 sm:w-6 sm:h-6" />;
  }
}

function isReleaseDateUnlocked(unlockIsoDate?: string): boolean {
  if (!unlockIsoDate) return true;
  const target = new Date(unlockIsoDate).getTime();
  if (Number.isNaN(target)) return true;
  return Date.now() >= target;
}

export const DriveFolderVault: React.FC<DriveFolderVaultProps> = ({
  isMember = false,
  onOpenAuthModal,
  initialFolderId,
  onFolderChange,
}) => {
  const [selectedFolderId, setSelectedFolderId] = useState<VaultFolderId | null>(() => {
    const fromProp = resolveVaultFolderId(initialFolderId);
    if (fromProp) return fromProp;
    if (typeof window !== 'undefined') {
      const folderParam = new URLSearchParams(window.location.search).get('folder');
      return resolveVaultFolderId(folderParam);
    }
    return null;
  });
  const hasManuallyToggledViewRef = useRef<boolean>(false);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>(() => {
    if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
      return window.matchMedia('(max-width: 1023px)').matches ? 'list' : 'grid';
    }
    if (typeof window !== 'undefined') {
      return window.innerWidth < 1024 ? 'list' : 'grid';
    }
    return 'grid';
  });

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(max-width: 1023px)');
    const handleBreakpointChange = (e: MediaQueryListEvent) => {
      if (!hasManuallyToggledViewRef.current) {
        setViewMode(e.matches ? 'list' : 'grid');
      }
    };
    mq.addEventListener?.('change', handleBreakpointChange);
    return () => mq.removeEventListener?.('change', handleBreakpointChange);
  }, []);

  const handleSelectViewMode = (mode: 'grid' | 'list') => {
    hasManuallyToggledViewRef.current = true;
    setViewMode(mode);
  };
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedFileForPreview, setSelectedFileForPreview] = useState<DriveFile | null>(null);
  const [lockedAudioPromptTrack, setLockedAudioPromptTrack] = useState<DriveFile | null>(null);
  const [playingAudioId, setPlayingAudioId] = useState<string | null>(null);
  const [isAudioPaused, setIsAudioPaused] = useState<boolean>(false);
  const [isGuestPreviewActive, setIsGuestPreviewActive] = useState<boolean>(false);
  const [audioCurrentTime, setAudioCurrentTime] = useState<number>(0);
  const [audioDurationSec, setAudioDurationSec] = useState<number>(0);
  const [loadingStreamId, setLoadingStreamId] = useState<string | null>(null);
  const [audioPlaybackError, setAudioPlaybackError] = useState<string | null>(null);
  const [downloadingAssetId, setDownloadingAssetId] = useState<string | null>(null);
  const [memberUnreleasedMap, setMemberUnreleasedMap] = useState<
    Record<string, { title: string; duration?: string; audioMeta?: string; waveform?: number[]; description?: string }>
  >({});
  const [vaultToast, setVaultToast] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const activeBlobUrlRef = useRef<string | null>(null);
  const guestPreviewEndingRef = useRef<boolean>(false);

  const formatAudioTime = useCallback((sec: number): string => {
    if (!Number.isFinite(sec) || sec < 0) return '0:00';
    const whole = Math.floor(sec);
    const m = Math.floor(whole / 60);
    const s = whole % 60;
    return `${m}:${String(s).padStart(2, '0')}`;
  }, []);

  const getVaultBearerToken = useCallback(async (): Promise<string> => {
    if (typeof window === 'undefined') return '';
    let token = localStorage.getItem('akinoya_session_token') || '';
    if (!token && isSupabaseConfigured) {
      try {
        const { data } = await supabase.auth.getSession();
        if (data?.session?.access_token) token = data.session.access_token;
      } catch {}
    }
    return token;
  }, []);

  const clearProtectedAudio = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      try {
        audioRef.current.volume = 1.0;
      } catch {}
      audioRef.current.removeAttribute('src');
      audioRef.current.load();
    }
    if (activeBlobUrlRef.current) {
      try {
        URL.revokeObjectURL(activeBlobUrlRef.current);
      } catch {}
      activeBlobUrlRef.current = null;
    }
    setPlayingAudioId(null);
    setIsAudioPaused(false);
    setIsGuestPreviewActive(false);
    setAudioCurrentTime(0);
    setAudioDurationSec(0);
    guestPreviewEndingRef.current = false;
    if (typeof navigator !== 'undefined' && 'mediaSession' in navigator) {
      try {
        navigator.mediaSession.playbackState = 'none';
      } catch {}
    }
  }, []);

  const updateLockscreenMediaSession = useCallback(
    (title: string) => {
      if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
      try {
        if (typeof MediaMetadata !== 'undefined') {
          const logoUrl =
            typeof window !== 'undefined'
              ? `${window.location.origin}/Sillowmilllogo.png`
              : '/Sillowmilllogo.png';
          navigator.mediaSession.metadata = new MediaMetadata({
            title,
            artist: 'Sillow Mill',
            album: 'Äkinoya Vault',
            artwork: [
              { src: logoUrl, sizes: '512x512', type: 'image/png' },
            ],
          });
        }
        navigator.mediaSession.playbackState = 'playing';
        navigator.mediaSession.setActionHandler('play', () => {
          const el = audioRef.current;
          if (el && el.src) {
            el.play().catch(() => {});
          }
        });
        navigator.mediaSession.setActionHandler('pause', () => {
          const el = audioRef.current;
          if (el) el.pause();
        });
        navigator.mediaSession.setActionHandler('stop', () => {
          clearProtectedAudio();
        });
      } catch {
        // Ignore on unsupported browsers
      }
    },
    [clearProtectedAudio]
  );

  const ownedProductsSet = useMemo(() => {
    try {
      const owned = localStorage.getItem('akinoya_owned_products');
      if (owned) return new Set<string>(JSON.parse(owned));
    } catch {}
    return new Set<string>();
  }, []);

  const hasVaultMembership = useMemo(
    () => Boolean(isMember || ownedProductsSet.has('membership') || ownedProductsSet.has('all-inclusive')),
    [isMember, ownedProductsSet]
  );

  // Cleanup ONLY on component unmount (never pause on visibilitychange / mobile lockscreen sleep)
  useEffect(() => {
    return () => {
      clearProtectedAudio();
    };
  }, [clearProtectedAudio]);

  const unreleasedPrefetchedRef = useRef<boolean>(false);
  const unreleasedFetchPromiseRef = useRef<Promise<void> | null>(null);

  const prefetchUnreleasedCatalog = useCallback(
    async (force = false) => {
      if (!force && (unreleasedPrefetchedRef.current || unreleasedFetchPromiseRef.current)) {
        return unreleasedFetchPromiseRef.current || undefined;
      }
      const run = (async () => {
        try {
          const headers: Record<string, string> = {};
          if (hasVaultMembership) {
            const token = await getVaultBearerToken();
            if (token) headers.Authorization = `Bearer ${token}`;
          }
          const res = await fetch('/api/vault/unreleased', { headers });
          if (!res.ok) return;
          const json = await res.json().catch(() => null);
          unreleasedPrefetchedRef.current = true;
          if (hasVaultMembership && json?.success && json.memberUnlocked && Array.isArray(json.tracks)) {
            const map: Record<string, { title: string; duration?: string; audioMeta?: string; waveform?: number[]; description?: string }> = {};
            for (const t of json.tracks) {
              if (t?.id && !t.locked) {
                map[t.id] = {
                  title: t.title,
                  duration: t.duration,
                  audioMeta: t.audioMeta,
                  waveform: t.waveform,
                  description: t.description,
                };
              }
            }
            setMemberUnreleasedMap(map);
          }
        } catch {
          // Non-fatal prefetch error
        } finally {
          unreleasedFetchPromiseRef.current = null;
        }
      })();
      unreleasedFetchPromiseRef.current = run;
      return run;
    },
    [hasVaultMembership, getVaultBearerToken]
  );

  // Reset cached Folder 04 metadata whenever membership status changes
  useEffect(() => {
    unreleasedPrefetchedRef.current = false;
    if (!hasVaultMembership) {
      setMemberUnreleasedMap({});
    }
  }, [hasVaultMembership]);

  // Fetch real Folder 04 track metadata strictly for authenticated active members
  useEffect(() => {
    if (!hasVaultMembership || selectedFolderId !== VAULT_FOLDER_IDS.UNRELEASED_MUSIC) {
      return;
    }
    void prefetchUnreleasedCatalog(Object.keys(memberUnreleasedMap).length === 0);
  }, [hasVaultMembership, selectedFolderId, prefetchUnreleasedCatalog]);

  // Escape-to-close & scroll lock for Member-Only Audio Lock Modal
  useEffect(() => {
    if (!lockedAudioPromptTrack || typeof document === 'undefined') return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLockedAudioPromptTrack(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [lockedAudioPromptTrack]);

  // Sync with explicit parent initialFolderId updates (never defaults to Folder 01)
  useEffect(() => {
    const resolved = resolveVaultFolderId(initialFolderId);
    setSelectedFolderId(resolved);
  }, [initialFolderId]);

  const currentFolder = useMemo(
    () => (selectedFolderId ? VAULT_FOLDERS.find((f) => f.id === selectedFolderId) || null : null),
    [selectedFolderId]
  );

  const syncFolderPersistence = useCallback(
    (folderId: VaultFolderId | null) => {
      if (typeof window !== 'undefined') {
        try {
          const url = new URL(window.location.href);
          if (folderId) {
            url.searchParams.set('folder', getVaultFolderSlug(folderId));
            sessionStorage.setItem('akinoya_hub_vault_folder', folderId);
          } else {
            url.searchParams.delete('folder');
            sessionStorage.removeItem('akinoya_hub_vault_folder');
          }
          if (!url.hash || url.hash === '#') {
            url.hash = 'downloads';
          }
          window.history.replaceState(null, '', url.toString());
        } catch {}
      }
      onFolderChange?.(folderId);
    },
    [onFolderChange]
  );

  const showToast = useCallback((msg: string) => {
    setVaultToast(msg);
    window.setTimeout(() => {
      setVaultToast((prev) => (prev === msg ? null : prev));
    }, 3600);
  }, []);

  const handleUnlockVaultCheckout = useCallback(() => {
    soundManager.playTone(660, 0.08);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('akinoya-open-checkout', {
          detail: {
            id: 'membership',
            title: 'Sillow Mill — The Membership Pass',
            subtitle: 'All-Access Vault · All 5 Community Hub Drive Asset Vault Folders',
            badge: 'ALL-ACCESS VAULT · €60/YR',
            priceValue: '60.00',
            isPhysical: true,
            image: akinoyaPassCard,
            allocationNotice:
              'Production Workflow PDF, Logic Pro Template & Vocal Chain, Monthly A Cappella Stems, Unreleased Music & Digital Comic Book',
            deliveryNotice: 'Instant Digital Access • Incl. VAT',
          },
        })
      );
    }
  }, []);

  const handleOpenFolder = (folder: DriveFolder) => {
    soundManager.playTone(540, 0.05);
    setSelectedFolderId(folder.id);
    setSearchQuery('');
    syncFolderPersistence(folder.id);
  };

  const handleReturnToRoot = () => {
    soundManager.playTone(480, 0.04);
    setSelectedFolderId(null);
    setSearchQuery('');
    syncFolderPersistence(null);
  };

  const handleToggleAudio = async (file: DriveFile) => {
    setAudioPlaybackError(null);

    // Non-members: Track #1 (28s) & Track #2 (16s) fetch-to-Blob server-clipped fade-out previews; Track #3 locked
    if (!hasVaultMembership) {
      if (file.streamOnly && file.previewSeconds) {
        if (playingAudioId === file.id && isGuestPreviewActive) {
          clearProtectedAudio();
          soundManager.playTone(380, 0.04);
          return;
        }
        clearProtectedAudio();
        setLoadingStreamId(file.id);
        try {
          const res = await fetch('/api/vault/preview-token', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ trackId: file.id }),
          });
          const json = await res.json().catch(() => null);
          if (!res.ok || !json?.success || !json?.streamUrl) {
            clearProtectedAudio();
            if (res.status === 403) {
              setLockedAudioPromptTrack(file);
            } else {
              const msg = json?.error || 'Unable to load preview right now. Please tap Play again.';
              setAudioPlaybackError(msg);
              showToast(msg);
            }
            return;
          }

          const audioRes = await fetch(json.streamUrl, {
            method: 'GET',
            credentials: 'same-origin',
            cache: 'no-store',
          });
          if (!audioRes.ok) {
            clearProtectedAudio();
            const msg = 'Unable to stream track preview right now. Please tap Play again.';
            setAudioPlaybackError(msg);
            showToast(msg);
            return;
          }

          const blob = await audioRes.blob();
          const blobUrl = URL.createObjectURL(blob);
          const el = audioRef.current;
          if (!el) {
            URL.revokeObjectURL(blobUrl);
            return;
          }

          activeBlobUrlRef.current = blobUrl;
          guestPreviewEndingRef.current = false;
          try {
            el.volume = 1.0;
          } catch {}
          el.src = blobUrl;
          el.currentTime = 0;

          await el.play();

          setIsGuestPreviewActive(true);
          setPlayingAudioId(file.id);
          setIsAudioPaused(false);
          setAudioCurrentTime(0);
          setAudioDurationSec(file.previewSeconds);
          // Never leak real track title to OS lockscreen for non-members
          updateLockscreenMediaSession(`Unreleased Preview #${file.trackNumber || '01'}`);
        } catch {
          clearProtectedAudio();
          const msg = 'Audio playback was blocked or interrupted — tap Play again to start the preview.';
          setAudioPlaybackError(msg);
          showToast(msg);
        } finally {
          setLoadingStreamId(null);
        }
        return;
      }

      clearProtectedAudio();
      setLockedAudioPromptTrack(file);
      return;
    }

    if (playingAudioId === file.id) {
      const el = audioRef.current;
      if (el && el.src) {
        if (el.paused) {
          try {
            await el.play();
            setIsAudioPaused(false);
          } catch {
            clearProtectedAudio();
            const msg = 'Unable to resume playback — tap Play again.';
            setAudioPlaybackError(msg);
            showToast(msg);
          }
        } else {
          el.pause();
          setIsAudioPaused(true);
          soundManager.playTone(380, 0.04);
        }
      } else {
        clearProtectedAudio();
        soundManager.playTone(380, 0.04);
      }
      return;
    }

    clearProtectedAudio();

    // Hardened ephemeral signed-token streaming for Folder 04 stream-only tracks (Active Members)
    if (file.streamOnly) {
      setLoadingStreamId(file.id);
      try {
        const token = await getVaultBearerToken();
        const headers: Record<string, string> = { 'Content-Type': 'application/json' };
        if (token) headers.Authorization = `Bearer ${token}`;
        const res = await fetch('/api/vault/stream-token', {
          method: 'POST',
          headers,
          body: JSON.stringify({ trackId: file.id }),
        });
        const json = await res.json().catch(() => null);
        if (!res.ok || !json?.success || !json?.streamUrl) {
          clearProtectedAudio();
          const msg = json?.error || 'Sign in with your active Pioneer Member account to stream this track.';
          setAudioPlaybackError(msg);
          showToast(msg);
          return;
        }
        const el = audioRef.current;
        if (!el) return;
        try {
          el.volume = 1.0;
        } catch {}
        el.src = json.streamUrl;
        el.currentTime = 0;

        await el.play();

        setIsGuestPreviewActive(false);
        setPlayingAudioId(file.id);
        setIsAudioPaused(false);
        setAudioCurrentTime(0);
        const memberTitle = memberUnreleasedMap[file.id]?.title || `Unreleased Track ${file.trackNumber || ''}`.trim();
        updateLockscreenMediaSession(memberTitle);
      } catch {
        clearProtectedAudio();
        const msg = 'Unable to start protected vault stream right now — tap Play to retry.';
        setAudioPlaybackError(msg);
        showToast(msg);
      } finally {
        setLoadingStreamId(null);
      }
      return;
    }

    if (!file.audioSrc) {
      showToast(`"${file.title}" is queued for playback as soon as the studio master finishes syncing.`);
      return;
    }

    if (audioRef.current) {
      try {
        audioRef.current.volume = 1.0;
      } catch {}
      audioRef.current.src = file.audioSrc;
      try {
        await audioRef.current.play();
        setPlayingAudioId(file.id);
        setIsAudioPaused(false);
      } catch {
        clearProtectedAudio();
        showToast('Unable to start audio playback right now.');
      }
    }
  };

  const handleDownloadFile = async (file: DriveFile) => {
    // Folder 04 Unreleased Music is strictly stream-only for everyone
    if (file.streamOnly) {
      soundManager.playTone(380, 0.04);
      showToast('Unreleased Music is stream-only — downloads are disabled to protect unreleased masters.');
      return;
    }

    if (!hasVaultMembership) {
      if (file.isAudio) {
        setLockedAudioPromptTrack(file);
      } else {
        handleUnlockVaultCheckout();
      }
      return;
    }

    if (file.unlockIsoDate && !isReleaseDateUnlocked(file.unlockIsoDate)) {
      soundManager.playTone(420, 0.05);
      showToast(`"${file.songTitle || file.title}" unlocks on ${file.unlockDateLabel} inside your Vault.`);
      return;
    }

    if (downloadingAssetId) return;

    // Universal hardened single-use ticket download gateway for all registered Vault assets
    if (file.vaultAssetId) {
      setDownloadingAssetId(file.id);
      soundManager.playTone(700, 0.07);
      showToast('Preparing secure download...');
      try {
        const token = await getVaultBearerToken();
        const headers: Record<string, string> = { 'Content-Type': 'application/json' };
        if (token) headers.Authorization = `Bearer ${token}`;

        const res = await fetch('/api/vault/download-ticket', {
          method: 'POST',
          headers,
          body: JSON.stringify({ assetId: file.vaultAssetId }),
        });
        const json = await res.json().catch(() => null);

        if (!res.ok || !json?.success || !json?.downloadUrl) {
          if (res.status === 403 && onOpenAuthModal) {
            showToast(json?.error || 'Sign in with your active Pioneer Member account to download this file.');
          } else {
            showToast(json?.error || 'Unable to prepare secure download right now. Please retry shortly.');
          }
          return;
        }

        const a = document.createElement('a');
        a.href = json.downloadUrl;
        a.download = json.fileName || file.downloadFileName || file.name;
        a.rel = 'noopener noreferrer';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        showToast(`Starting secure download: ${json.fileName || file.downloadFileName || file.title}…`);
      } catch {
        showToast('Network error while preparing secure download. Please try again.');
      } finally {
        setDownloadingAssetId(null);
      }
      return;
    }

    if (file.previewImg) {
      setSelectedFileForPreview(file);
      showToast(`Opened ${file.title} in QuickLook — master bundle sync active.`);
    }
  };

  const allFiles = useMemo(() => VAULT_FOLDERS.flatMap((f) => f.files), []);

  const playingTrack = useMemo(
    () => (playingAudioId ? allFiles.find((f) => f.id === playingAudioId) || null : null),
    [playingAudioId, allFiles]
  );

  const filteredFolders = useMemo(() => {
    if (currentFolder) return [];
    const q = searchQuery.trim().toLowerCase();
    if (!q) return VAULT_FOLDERS;
    return VAULT_FOLDERS.filter(
      (f) =>
        f.displayName.toLowerCase().includes(q) ||
        f.subtitleTag.toLowerCase().includes(q) ||
        f.description.toLowerCase().includes(q) ||
        f.files.some(
          (file) =>
            file.title.toLowerCase().includes(q) ||
            file.name.toLowerCase().includes(q) ||
            file.typeBadge.toLowerCase().includes(q) ||
            (file.songTitle || '').toLowerCase().includes(q)
        )
    );
  }, [currentFolder, searchQuery]);

  const filteredFiles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (currentFolder) {
      if (!q) return currentFolder.files;
      return currentFolder.files.filter(
        (file) =>
          file.title.toLowerCase().includes(q) ||
          file.name.toLowerCase().includes(q) ||
          file.extension.toLowerCase().includes(q) ||
          file.typeBadge.toLowerCase().includes(q) ||
          (file.audioMeta || '').toLowerCase().includes(q) ||
          (file.songTitle || '').toLowerCase().includes(q)
      );
    }
    if (!q) return [];
    return allFiles.filter(
      (file) =>
        file.title.toLowerCase().includes(q) ||
        file.name.toLowerCase().includes(q) ||
        file.extension.toLowerCase().includes(q) ||
        file.typeBadge.toLowerCase().includes(q) ||
        (file.audioMeta || '').toLowerCase().includes(q) ||
        (file.songTitle || '').toLowerCase().includes(q)
    );
  }, [currentFolder, searchQuery, allFiles]);

  const renderFileExtensionIcon = (extension: string) => {
    switch (extension) {
      case 'PDF':
        return <FileText className="w-5 h-5 text-red-400" />;
      case 'PNG':
      case 'MP4':
        return <Film className="w-5 h-5 text-cyan-400" />;
      case 'WAV':
        return <Music className="w-5 h-5 text-teal-400" />;
      case 'LOGICX':
      case 'CST':
        return <Sliders className="w-5 h-5 text-indigo-400" />;
      case 'ZIP':
        return <Box className="w-5 h-5 text-amber-400" />;
      default:
        return <File className="w-5 h-5 text-white/60" />;
    }
  };

  return (
    <div className="relative w-full text-white font-sans space-y-5">
      {/* Persistent native HTML5 <audio> element for uninterrupted mobile lockscreen / background playback */}
      <audio
        ref={(el) => {
          audioRef.current = el;
          if (el) {
            (el as HTMLAudioElement & { disableRemotePlayback?: boolean }).disableRemotePlayback = true;
            el.setAttribute('disableremoteplayback', '');
            el.setAttribute('playsinline', '');
          }
        }}
        playsInline
        preload="metadata"
        controlsList="nodownload noplaybackrate"
        onContextMenu={(e) => e.preventDefault()}
        onError={() => {
          if (playingAudioId) {
            clearProtectedAudio();
            setAudioPlaybackError('Audio stream interrupted — tap Play to restart.');
          }
        }}
        onLoadedMetadata={(e) => {
          const el = e.currentTarget;
          const previewCap = playingTrack?.previewSeconds || 28;
          if (Number.isFinite(el.duration) && el.duration > 0) {
            setAudioDurationSec(isGuestPreviewActive ? Math.min(previewCap, el.duration) : el.duration);
          }
        }}
        onPlay={() => {
          setIsAudioPaused(false);
          if (typeof navigator !== 'undefined' && 'mediaSession' in navigator) {
            try {
              navigator.mediaSession.playbackState = 'playing';
            } catch {}
          }
        }}
        onPause={() => {
          setIsAudioPaused(true);
          if (typeof navigator !== 'undefined' && 'mediaSession' in navigator) {
            try {
              navigator.mediaSession.playbackState = 'paused';
            } catch {}
          }
        }}
        onTimeUpdate={(e) => {
          const el = e.currentTarget;
          const t = el.currentTime || 0;
          if (isGuestPreviewActive) {
            const cap = playingTrack?.previewSeconds || 28.0;
            const fadeStart = playingTrack?.previewFadeStartSeconds || Math.max(0, cap - 2.5);
            setAudioCurrentTime(Math.min(cap, t));
            if (t >= cap) {
              if (!guestPreviewEndingRef.current) {
                guestPreviewEndingRef.current = true;
                const finishedTrack = playingTrack || VAULT_FOLDERS.find((f) => f.isMusicLibrary)?.files[0] || null;
                clearProtectedAudio();
                if (finishedTrack) {
                  setLockedAudioPromptTrack(finishedTrack);
                }
              }
              return;
            }
            if (t >= fadeStart) {
              const progress = Math.min(1, Math.max(0, (t - fadeStart) / Math.max(0.1, cap - fadeStart)));
              const smoothVol = Math.max(0, Math.min(1, Math.pow(1 - progress, 1.8)));
              try {
                el.volume = smoothVol;
              } catch {}
            } else if (el.volume !== 1) {
              try {
                el.volume = 1.0;
              } catch {}
            }
          } else {
            setAudioCurrentTime(t);
          }
        }}
        onEnded={() => {
          if (isGuestPreviewActive) {
            if (!guestPreviewEndingRef.current) {
              guestPreviewEndingRef.current = true;
              const finishedTrack = playingTrack || VAULT_FOLDERS.find((f) => f.isMusicLibrary)?.files[0] || null;
              clearProtectedAudio();
              if (finishedTrack) {
                setLockedAudioPromptTrack(finishedTrack);
              }
            }
            return;
          }
          clearProtectedAudio();
        }}
        className="sr-only"
      />

      {/* ======================================================== */}
      {/* FREE FOR EVERYONE: ÄKINOYA WALLPAPER PACK STRIP          */}
      {/* ======================================================== */}
      <div className="rounded-2xl bg-gradient-to-r from-emerald-950/75 via-[#071624]/95 to-cyan-950/75 border border-emerald-400/40 px-4 py-3.5 sm:px-5 sm:py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-[0_8px_28px_rgba(0,0,0,0.55),0_0_20px_rgba(16,185,129,0.14)]">
        <div className="flex items-start sm:items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-400/50 flex items-center justify-center text-emerald-300 shrink-0">
            <Gift className="w-5 h-5" />
          </div>
          <div className="min-w-0 space-y-0.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[10px] font-mono font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-400/20 border border-emerald-400/50 text-emerald-300">
                100% FREE · NO MEMBERSHIP NEEDED
              </span>
              <span className="text-[10px] font-mono text-cyan-200/80 uppercase">
                MOBILE · TABLET · DESKTOP
              </span>
            </div>
            <h3 className="text-xs sm:text-sm font-display font-bold text-white leading-snug">
              Free Äkinoya Wallpaper Pack — Open Access for Every Visitor
            </h3>
          </div>
        </div>

        <button
          type="button"
          onClick={openFreeWallpaperPackModal}
          className="shrink-0 min-h-[44px] px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-400 to-cyan-400 hover:from-emerald-300 hover:to-cyan-300 text-black font-mono font-black text-xs tracking-wide transition-all cursor-pointer flex items-center justify-center gap-1.5 shadow-[0_0_20px_rgba(16,185,129,0.3)] touch-manipulation"
        >
          <Gift className="w-4 h-4 shrink-0" />
          <span>Wallpaper Pack</span>
        </button>
      </div>

      {/* ======================================================== */}
      {/* MACOS FINDER WINDOW FRAME · 5-FOLDER DRIVE ASSET VAULT   */}
      {/* ======================================================== */}
      <div
        className="w-full max-w-full box-border rounded-3xl bg-gradient-to-b from-[#0f1424]/95 via-[#0b0f1a]/95 to-[#070912]/98 border border-cyan-500/30 shadow-[0_10px_50px_rgba(0,0,0,0.8),0_0_30px_rgba(0,242,254,0.12)] overflow-hidden"
        style={{
          WebkitMaskImage: '-webkit-radial-gradient(white, black)',
          transform: 'translateZ(0)',
        }}
      >
        {/* Window Title Bar */}
        <div className="px-3 sm:px-5 py-2.5 sm:py-3.5 bg-black/60 border-b border-white/10 flex flex-wrap items-center justify-between gap-2 sm:gap-4 min-w-0">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <span className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full bg-[#ff5f56] border border-[#e0443e] inline-block shadow-sm" />
              <span className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full bg-[#ffbd2e] border border-[#dea123] inline-block shadow-sm" />
              <span className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full bg-[#27c93f] border border-[#1aab29] inline-block shadow-sm" />
            </div>

            <div className="h-4 w-px bg-white/15 mx-0.5 sm:mx-1 shrink-0" />

            <div className="flex items-center gap-1.5 sm:gap-2 text-xs font-mono text-white/70 min-w-0 truncate">
              <HardDrive className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
              <span className="font-bold text-white truncate">Drive Asset Vault</span>
              <span className="text-white/40 hidden md:inline truncate">· 5 Exclusive Member Folders</span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleReturnToRoot}
              className="min-h-[44px] px-3.5 py-2 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-black font-mono text-xs font-bold transition-all cursor-pointer shadow-[0_0_12px_rgba(0,242,254,0.3)] flex items-center gap-1.5 touch-manipulation"
            >
              <FolderOpen className="w-3.5 h-3.5" />
              <span>ALL 5 FOLDERS</span>
            </button>

            {hasVaultMembership ? (
              <span className="text-[9.5px] sm:text-[10px] font-mono px-2.5 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/45 text-emerald-300 font-bold flex items-center gap-1 whitespace-nowrap">
                <Crown className="w-3 h-3 text-emerald-400 shrink-0" />
                <span>ALL-ACCESS ACTIVE</span>
              </span>
            ) : (
              <button
                type="button"
                onClick={handleUnlockVaultCheckout}
                className="min-h-[44px] px-3.5 py-2 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-400 hover:from-amber-300 hover:to-yellow-300 text-black font-mono text-[10.5px] sm:text-xs font-black flex items-center gap-1.5 cursor-pointer shadow-[0_0_14px_rgba(245,158,11,0.35)] whitespace-nowrap touch-manipulation"
              >
                <Crown className="w-3.5 h-3.5 fill-black shrink-0" />
                <span>Unlock the Vault</span>
              </button>
            )}
          </div>
        </div>

        {/* Status Banner */}
        {hasVaultMembership ? (
          <div className="px-4 py-2.5 bg-emerald-950/60 border-b border-emerald-500/40 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs font-mono text-emerald-300">
            <div className="flex items-center gap-2 min-w-0">
              <Crown className="w-4 h-4 text-emerald-400 shrink-0" />
              <span className="font-bold tracking-wide">
                MEMBERSHIP PASS ACTIVE — All 5 Exclusive Member Vault Folders Unlocked.
              </span>
            </div>
            <span className="text-[10px] text-emerald-400/90 font-bold tracking-wider shrink-0 uppercase">
              DIRECT DOWNLOADS ACTIVE
            </span>
          </div>
        ) : (
          <div className="px-4 py-2.5 bg-amber-950/45 border-b border-amber-400/35 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs font-mono text-amber-200">
            <div className="flex items-center gap-2 min-w-0">
              <ShieldCheck className="w-4 h-4 text-amber-300 shrink-0" />
              <span className="font-bold tracking-wide">
                EVERYTHING INSIDE THE 5-FOLDER DRIVE ASSET VAULT IS INCLUDED WITH THE MEMBERSHIP PASS.
              </span>
            </div>
            {onOpenAuthModal && (
              <button
                type="button"
                onClick={onOpenAuthModal}
                className="text-[10.5px] text-cyan-300 hover:text-white underline underline-offset-4 font-bold tracking-wider shrink-0 uppercase cursor-pointer text-left sm:text-right"
              >
                Already a member? Sign In
              </button>
            )}
          </div>
        )}

        {/* Toolbar: Breadcrumbs + Search + Grid/List Toggle */}
        <div className="p-3 sm:p-4 bg-black/40 border-b border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 text-xs font-mono overflow-x-auto [scrollbar-width:none] py-0.5 max-w-full">
            <button
              type="button"
              onClick={handleReturnToRoot}
              disabled={!currentFolder}
              className={`rounded-lg text-xs font-mono flex items-center gap-1.5 px-2.5 py-1.5 shrink-0 transition-colors ${
                !currentFolder
                  ? 'text-cyan-200 font-bold bg-cyan-950/80 border border-cyan-400/50 cursor-default'
                  : 'text-white/75 hover:text-white bg-white/5 hover:bg-white/10 border border-white/10 cursor-pointer'
              }`}
            >
              <HardDrive className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
              <span>Drive Asset Vault</span>
            </button>

            {currentFolder && (
              <>
                <ChevronRight className="w-3.5 h-3.5 text-cyan-400/70 shrink-0" />
                <span className="text-cyan-200 font-bold bg-cyan-950/80 border border-cyan-400/50 px-2.5 py-1.5 rounded-lg flex items-center gap-1.5 truncate max-w-[220px] sm:max-w-[320px]">
                  <FolderOpen className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                  <span className="truncate">{currentFolder.displayName}</span>
                </span>
              </>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="relative flex items-center flex-1 sm:flex-initial">
              <Search className="w-3.5 h-3.5 text-white/40 absolute left-2.5 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search vault folders..."
                className="pl-8 pr-7 py-1.5 min-h-[44px] text-base sm:text-xs rounded-xl bg-white/5 border border-white/10 focus:border-cyan-400 text-white placeholder-white/40 outline-none w-full sm:w-56 font-mono"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="absolute right-2 text-white/50 hover:text-white cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="flex items-center bg-white/5 rounded-xl border border-white/10 p-0.5 shrink-0">
              <button
                type="button"
                onClick={() => handleSelectViewMode('grid')}
                aria-pressed={viewMode === 'grid'}
                className={`p-2 rounded-lg transition-colors cursor-pointer ${
                  viewMode === 'grid' ? 'bg-cyan-500/20 text-cyan-300' : 'text-white/50 hover:text-white'
                }`}
                title="Grid view"
                aria-label="Grid view"
              >
                <Grid className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => handleSelectViewMode('list')}
                aria-pressed={viewMode === 'list'}
                className={`p-2 rounded-lg transition-colors cursor-pointer ${
                  viewMode === 'list' ? 'bg-cyan-500/20 text-cyan-300' : 'text-white/50 hover:text-white'
                }`}
                title="List view"
                aria-label="List view"
              >
                <List className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Toast Feedback */}
        <AnimatePresence>
          {vaultToast && (
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              className="mx-3.5 sm:mx-5 mt-3 px-3.5 py-2.5 rounded-xl bg-cyan-950/90 border border-cyan-400/50 text-cyan-200 text-xs font-mono flex items-center gap-2"
            >
              <CheckCircle2 className="w-4 h-4 text-cyan-400 shrink-0" />
              <span>{vaultToast}</span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Main Content Area */}
        <div className="p-3.5 sm:p-5 md:p-6 space-y-6 min-h-[420px] w-full max-w-full box-border">
          {/* Sub-folder Header Bar */}
          {currentFolder && (
            <div className="rounded-2xl bg-gradient-to-r from-cyan-950/70 via-[#091424] to-black border border-cyan-500/35 p-4 sm:p-5 space-y-3 shadow-[0_0_24px_rgba(56,189,248,0.12)]">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={handleReturnToRoot}
                  className="w-fit min-h-[44px] px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white font-mono font-bold text-xs transition-all flex items-center gap-2 cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4 shrink-0" />
                  <span>Back to All 5 Folders</span>
                </button>

                {!hasVaultMembership && (
                  <button
                    type="button"
                    onClick={handleUnlockVaultCheckout}
                    className="min-h-[44px] px-4 py-2 rounded-xl bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-300 hover:from-amber-300 hover:to-yellow-200 text-black font-mono font-black text-xs tracking-wide shadow-[0_0_20px_rgba(245,158,11,0.35)] flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Crown className="w-4 h-4 fill-black shrink-0" />
                    <span>Unlock the Vault</span>
                  </button>
                )}
              </div>

              <div className="flex items-start gap-3.5 pt-1">
                <div
                  className={`w-12 h-12 rounded-2xl border flex items-center justify-center shrink-0 ${currentFolder.iconBgClass}`}
                >
                  {renderFolderIcon(currentFolder.id)}
                </div>
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-cyan-300">
                      {currentFolder.numberLabel}
                    </span>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-white/5 border border-white/10 text-white/75">
                      {currentFolder.subtitleTag}
                    </span>
                  </div>
                  <h2 className="text-lg sm:text-xl font-display font-black text-white">
                    {currentFolder.displayName}
                  </h2>
                  <p className="text-xs sm:text-sm font-sans text-white/75 leading-relaxed max-w-3xl">
                    {currentFolder.description}
                  </p>
                </div>
              </div>

              {currentFolder.id === VAULT_FOLDER_IDS.PRODUCTION_WORKFLOW && (
                <div className="rounded-xl bg-cyan-950/45 border border-cyan-400/35 px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                  <div className="flex items-start sm:items-center gap-2 text-cyan-100/90 min-w-0">
                    <Sparkles className="w-4 h-4 text-cyan-300 shrink-0 mt-0.5 sm:mt-0" />
                    <span className="font-sans leading-relaxed">
                      <strong className="text-white">Kept up to date by Odi:</strong> this dossier reflects my current 2D visual direction, my Higgsfield-to-2D workflow and the answers to your visualizer questions from the Pioneer Lounge.
                    </span>
                  </div>
                  <span className="text-[10px] font-mono font-bold px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/40 text-emerald-300 uppercase whitespace-nowrap shrink-0 w-fit">
                    LATEST RELEASE · DEC 2026
                  </span>
                </div>
              )}
            </div>
          )}

          {/* ======================================================== */}
          {/* ROOT VIEW: 5 DEDICATED MEMBER FOLDERS                    */}
          {/* ======================================================== */}
          {filteredFolders.length > 0 && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-mono font-bold text-white/60 uppercase tracking-wider flex items-center gap-1.5">
                  <Folder className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Exclusive Member Folders ({filteredFolders.length})</span>
                </span>
                <span className="text-[10.5px] font-mono text-white/45">
                  Click any folder to inspect contents &amp; downloads
                </span>
              </div>

              <div
                className={
                  viewMode === 'grid'
                    ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 items-stretch'
                    : 'space-y-3'
                }
              >
                {filteredFolders.map((folder) => {
                  if (viewMode === 'list') {
                    return (
                      <div
                        key={folder.id}
                        onClick={() => handleOpenFolder(folder)}
                        onMouseEnter={folder.isMusicLibrary ? () => void prefetchUnreleasedCatalog() : undefined}
                        onTouchStart={folder.isMusicLibrary ? () => void prefetchUnreleasedCatalog() : undefined}
                        className={`group rounded-2xl border transition-[transform,opacity,border-color,box-shadow] duration-200 cursor-pointer p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#080d1a]/90 ${folder.accentClass}`}
                      >
                        <div className="flex items-start sm:items-center gap-3.5 min-w-0">
                          <div
                            className={`w-11 h-11 rounded-xl border flex items-center justify-center shrink-0 transition-transform group-hover:scale-105 ${folder.iconBgClass}`}
                          >
                            {renderFolderIcon(folder.id)}
                          </div>
                          <div className="min-w-0 space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-[10px] font-mono font-bold text-cyan-300/90 uppercase">
                                {folder.numberLabel}
                              </span>
                              <span className="text-xs sm:text-sm font-display font-bold text-white group-hover:text-cyan-200">
                                {folder.displayName}
                              </span>
                              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-white/5 border border-white/10 text-white/70">
                                {folder.subtitleTag}
                              </span>
                            </div>
                            <p className="text-xs font-sans text-white/65 line-clamp-2">
                              {folder.description}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-white/10">
                          <span className="text-[10px] font-mono text-white/45">
                            {folder.itemCount} {folder.isMusicLibrary ? (folder.itemCount === 1 ? 'track' : 'tracks') : folder.itemCount === 1 ? (folder.id === VAULT_FOLDER_IDS.PRODUCTION_WORKFLOW ? 'dossier' : folder.id === VAULT_FOLDER_IDS.LOGIC_TEMPLATE ? 'file' : 'item') : 'items'} · {folder.totalSize}
                          </span>
                          {hasVaultMembership ? (
                            <span className="text-[10px] font-mono px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/40 font-bold flex items-center gap-1 whitespace-nowrap">
                              <Unlock className="w-3 h-3 shrink-0" />
                              <span>OPEN</span>
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleUnlockVaultCheckout();
                              }}
                              className="min-h-[44px] px-3.5 py-2 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-400 text-black font-mono font-black text-[10.5px] flex items-center gap-1 cursor-pointer whitespace-nowrap touch-manipulation"
                            >
                              <Lock className="w-3 h-3 shrink-0" />
                              <span>Unlock the Vault</span>
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  }

                  // Grid Card View (Balanced, High-End Dedicated Member Folder Card)
                  return (
                    <div
                      key={folder.id}
                      onClick={() => handleOpenFolder(folder)}
                      onMouseEnter={folder.isMusicLibrary ? () => void prefetchUnreleasedCatalog() : undefined}
                      onTouchStart={folder.isMusicLibrary ? () => void prefetchUnreleasedCatalog() : undefined}
                      className={`group rounded-2xl border transition-[transform,opacity,border-color,box-shadow] duration-200 cursor-pointer flex flex-col justify-between p-5 bg-gradient-to-b from-[#0b1224]/95 via-[#070c18]/95 to-[#050811] ${folder.accentClass} shadow-[0_10px_30px_rgba(0,0,0,0.65)] hover:shadow-[0_12px_36px_rgba(0,242,254,0.14)]`}
                      style={{ transform: 'translateZ(0)' }}
                    >
                      <div className="space-y-3.5">
                        <div className="flex items-start justify-between gap-3">
                          <div
                            className={`w-12 h-12 rounded-2xl border flex items-center justify-center shrink-0 transition-transform group-hover:scale-105 ${folder.iconBgClass}`}
                          >
                            {renderFolderIcon(folder.id)}
                          </div>

                          <div className="flex flex-col items-end gap-1">
                            <span className="text-[10px] font-mono font-extrabold text-cyan-300 tracking-wider uppercase">
                              {folder.numberLabel}
                            </span>
                            {hasVaultMembership ? (
                              <span className="text-[9.5px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/40 font-bold inline-flex items-center gap-1">
                                <Unlock className="w-2.5 h-2.5 shrink-0" />
                                <span>UNLOCKED</span>
                              </span>
                            ) : (
                              <span className="text-[9.5px] font-mono px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-400/40 font-bold inline-flex items-center gap-1">
                                <Lock className="w-2.5 h-2.5 shrink-0" />
                                <span>MEMBERS</span>
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="space-y-1">
                          <h3 className="text-base font-display font-black text-white group-hover:text-cyan-200 transition-colors leading-snug">
                            {folder.displayName}
                          </h3>
                          <span className="inline-block text-[10px] font-mono font-bold uppercase tracking-wider text-amber-300/90">
                            {folder.subtitleTag}
                          </span>
                          <p className="text-xs font-sans text-white/70 leading-relaxed pt-0.5">
                            {folder.description}
                          </p>
                        </div>

                        {/* Folder Highlights / Monthly A Cappella Schedule Preview */}
                        {folder.previewHighlights && (
                          <div className="flex flex-wrap gap-1.5 pt-0.5">
                            {folder.previewHighlights.map((tag) => (
                              <span
                                key={tag}
                                className="text-[10px] font-mono px-2 py-0.5 rounded-lg bg-white/[0.04] border border-white/10 text-white/75"
                              >
                                {tag}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="pt-4 mt-4 border-t border-white/10 flex items-center justify-between gap-2">
                        <span className="text-[10.5px] font-mono text-white/50">
                          {folder.itemCount} {folder.isMusicLibrary ? (folder.itemCount === 1 ? 'track' : 'tracks') : folder.itemCount === 1 ? (folder.id === VAULT_FOLDER_IDS.PRODUCTION_WORKFLOW ? 'dossier' : folder.id === VAULT_FOLDER_IDS.LOGIC_TEMPLATE ? 'file' : 'item') : 'items'} · {folder.totalSize}
                        </span>

                        <span className="text-xs font-mono font-bold text-cyan-300 group-hover:text-white inline-flex items-center gap-1 transition-colors">
                          <span>{hasVaultMembership ? 'Open Folder' : 'Preview Folder'}</span>
                          <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ======================================================== */}
          {/* FOLDER 3 DEDICATED SCHEDULE VIEW: A CAPPELLA STEMS       */}
          {/* ======================================================== */}
          {currentFolder?.isAcapellaSchedule && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 p-3.5 rounded-2xl bg-amber-950/35 border border-amber-400/35">
                <div className="flex items-center gap-2 text-xs font-mono text-amber-200">
                  <CalendarClock className="w-4 h-4 text-amber-300 shrink-0" />
                  <span className="font-bold">
                    Monthly Drop Schedule: New studio A Cappella stems unlock on the 9th of each month.
                  </span>
                </div>
                <span className="text-[10px] font-mono px-2.5 py-0.5 rounded-full bg-amber-400/15 border border-amber-400/40 text-amber-300 font-bold uppercase">
                  4 SONGS · 24-BIT WAV
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredFiles.map((song, idx) => {
                  const dateUnlocked = isReleaseDateUnlocked(song.unlockIsoDate);
                  const canDownload = hasVaultMembership && dateUnlocked;
                  const isDownloadingThis = downloadingAssetId === song.id;
                  return (
                    <div
                      key={song.id}
                      data-acapella-drop={song.id}
                      className={`rounded-2xl border p-4 sm:p-5 flex flex-col justify-between gap-4 transition-all ${
                        dateUnlocked
                          ? 'bg-gradient-to-b from-[#0b1628] to-[#060a14] border-emerald-400/55 shadow-[0_0_24px_rgba(16,185,129,0.16)]'
                          : 'bg-[#080d1a]/95 border-white/12 hover:border-amber-400/40'
                      }`}
                    >
                      <div className="space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          {dateUnlocked ? (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/55 text-emerald-300 font-mono text-[10.5px] font-extrabold uppercase tracking-wider">
                              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                              <span>LIVE NOW</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-400/15 border border-amber-400/45 text-amber-300 font-mono text-[10.5px] font-extrabold uppercase tracking-wider">
                              <CalendarClock className="w-3.5 h-3.5 shrink-0" />
                              <span>{song.unlockDateLabel}</span>
                            </span>
                          )}

                          {dateUnlocked ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/45 text-emerald-200 font-mono text-[10px] font-bold uppercase">
                              {hasVaultMembership ? (
                                <>
                                  <Unlock className="w-3 h-3 shrink-0 text-emerald-300" />
                                  <span>AVAILABLE</span>
                                </>
                              ) : (
                                <>
                                  <Lock className="w-3 h-3 text-emerald-300 shrink-0" />
                                  <span>AVAILABLE · MEMBERS</span>
                                </>
                              )}
                            </span>
                          ) : !hasVaultMembership ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/5 border border-white/15 text-amber-200 font-mono text-[10px] font-bold uppercase">
                              <Lock className="w-3 h-3 text-amber-300 shrink-0" />
                              <span>MEMBERS ONLY</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-cyan-950/80 border border-cyan-400/40 text-cyan-300 font-mono text-[10px] font-bold uppercase">
                              <Sparkles className="w-3 h-3 shrink-0" />
                              <span>UNLOCKS {song.unlockDateLabel?.toUpperCase()}</span>
                            </span>
                          )}
                        </div>

                        <div className="space-y-1">
                          <span className="text-[10px] font-mono text-white/55 uppercase">
                            DROP 0{idx + 1} · {song.size} · 24-BIT WAV{song.stemCountLabel ? ` · ${song.stemCountLabel}` : ''}
                          </span>
                          <h4 className="text-base sm:text-lg font-display font-black text-white">
                            &ldquo;{song.songTitle}&rdquo;
                          </h4>
                          <p className="text-xs font-sans text-white/70 leading-relaxed">
                            {song.description}
                          </p>
                        </div>
                      </div>

                      <div className="pt-3 border-t border-white/10 flex items-center justify-between gap-2">
                        {canDownload ? (
                          <button
                            type="button"
                            disabled={Boolean(downloadingAssetId)}
                            onClick={() => handleDownloadFile(song)}
                            className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-cyan-400 hover:bg-cyan-300 disabled:opacity-70 text-black font-mono font-black text-xs tracking-wide flex items-center justify-center gap-1.5 cursor-pointer transition-all"
                          >
                            <Download className="w-4 h-4 shrink-0" />
                            <span>{isDownloadingThis ? 'Preparing secure download...' : 'Download Stems'}</span>
                          </button>
                        ) : !dateUnlocked ? (
                          !hasVaultMembership ? (
                            <button
                              type="button"
                              onClick={handleUnlockVaultCheckout}
                              className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-white/[0.04] hover:bg-amber-400/15 border border-white/15 hover:border-amber-400/45 text-white/80 hover:text-amber-200 font-mono text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer transition-all"
                            >
                              <CalendarClock className="w-4 h-4 text-amber-300 shrink-0" />
                              <span>Scheduled · Unlocks {song.unlockDateLabel}</span>
                            </button>
                          ) : (
                            <div className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-white/[0.04] border border-cyan-400/25 text-cyan-200 font-mono text-xs font-semibold flex items-center justify-center gap-2">
                              <CalendarClock className="w-4 h-4 text-cyan-400 shrink-0" />
                              <span>Scheduled · Unlocks {song.unlockDateLabel}</span>
                            </div>
                          )
                        ) : (
                          <div className="w-full flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                            <button
                              type="button"
                              onClick={handleUnlockVaultCheckout}
                              className="flex-1 min-h-[44px] px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-300 hover:from-amber-300 hover:to-yellow-200 text-black font-mono font-black text-xs tracking-wide flex items-center justify-center gap-1.5 cursor-pointer shadow-[0_0_16px_rgba(245,158,11,0.3)]"
                            >
                              <Crown className="w-3.5 h-3.5 fill-black shrink-0" />
                              <span>Unlock the Vault to Download</span>
                            </button>
                            {onOpenAuthModal && (
                              <button
                                type="button"
                                onClick={onOpenAuthModal}
                                className="min-h-[44px] px-3.5 py-2.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.12] border border-white/15 text-cyan-200 font-mono font-bold text-[11px] cursor-pointer whitespace-nowrap"
                              >
                                Sign In
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ======================================================== */}
          {/* FOLDER 4 DEDICATED VIEW: UNRELEASED MUSIC LIBRARY        */}
          {/* ======================================================== */}
          {currentFolder?.isMusicLibrary && (
            <div
              className="space-y-4 select-none"
              data-unreleased-music-library="true"
              onContextMenu={(e) => e.preventDefault()}
            >
              {/* Studio Archive Header Strip */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 p-3.5 sm:px-4 sm:py-3.5 rounded-2xl bg-gradient-to-r from-emerald-950/55 via-[#07131e]/95 to-cyan-950/45 border border-emerald-400/35">
                <div className="flex items-start sm:items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-400/40 flex items-center justify-center text-emerald-300 shrink-0">
                    <AudioLines className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs sm:text-[13px] font-mono font-bold text-emerald-200 leading-snug">
                      Unreleased Music Library · {filteredFiles.length} {filteredFiles.length === 1 ? 'Track' : 'Tracks'}
                    </div>
                    <div className="text-[10.5px] font-mono text-white/60">
                      Stream 3 exclusive unreleased Sillow Mill / Äkinoya studio cuts inside the vault player. Stream-only — downloads are disabled to protect unreleased masters.
                    </div>
                  </div>
                </div>
                <span
                  data-unreleased-badge
                  className="self-start sm:self-center text-[10px] font-mono px-2.5 py-1 rounded-full bg-emerald-400/15 border border-emerald-400/40 text-emerald-300 font-bold uppercase tracking-wider shrink-0 whitespace-nowrap"
                >
                  3 TRACKS · STREAM ONLY
                </span>
              </div>

              {/* Concise Inline Audio Playback Status Error (Never Stuck at 0:00) */}
              {audioPlaybackError && (
                <div
                  role="status"
                  className="rounded-xl bg-amber-950/50 border border-amber-400/40 px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs font-mono text-amber-200"
                >
                  <span>{audioPlaybackError}</span>
                  <button
                    type="button"
                    onClick={() => setAudioPlaybackError(null)}
                    className="text-amber-300/80 hover:text-white cursor-pointer shrink-0"
                    aria-label="Dismiss playback notice"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {/* Hardened "Now Streaming" / 28s Guest Preview Vault Player (Zero Downloads, Mobile Lockscreen Ready) */}
              {playingTrack && (hasVaultMembership || isGuestPreviewActive) && (
                <div
                  data-vault-active-player="true"
                  onContextMenu={(e) => e.preventDefault()}
                  className="rounded-2xl bg-gradient-to-r from-emerald-950/80 via-[#081b26] to-cyan-950/75 border border-emerald-400/50 px-4 py-3.5 flex flex-col gap-3 shadow-[0_0_28px_rgba(16,185,129,0.18)]"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <button
                        type="button"
                        onClick={() => handleToggleAudio(playingTrack)}
                        aria-label={
                          isAudioPaused
                            ? `Resume Track ${playingTrack.trackNumber}`
                            : `Pause Track ${playingTrack.trackNumber}`
                        }
                        className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-full bg-emerald-400 hover:bg-emerald-300 text-black flex items-center justify-center shrink-0 cursor-pointer shadow-[0_0_18px_rgba(16,185,129,0.45)] transition-transform active:scale-95 touch-manipulation"
                      >
                        {isAudioPaused ? (
                          <Play className="w-4 h-4 fill-black ml-0.5" />
                        ) : (
                          <Pause className="w-4 h-4 fill-black" />
                        )}
                      </button>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="inline-flex items-center gap-1 text-[9.5px] font-mono font-extrabold uppercase tracking-widest text-emerald-300">
                            <span
                              className={`w-1.5 h-1.5 rounded-full bg-emerald-400 ${
                                isAudioPaused ? '' : 'animate-pulse'
                              }`}
                            />
                            {isGuestPreviewActive
                              ? `${playingTrack.previewSeconds || 28}S STUDIO PREVIEW · TRACK ${playingTrack.trackNumber}`
                              : `NOW STREAMING · TRACK ${playingTrack.trackNumber}`}
                          </span>
                        </div>
                        <div className="text-xs sm:text-sm font-display font-bold text-white leading-snug">
                          {hasVaultMembership
                            ? memberUnreleasedMap[playingTrack.id]?.title || `Unreleased Vault Track ${playingTrack.trackNumber}`
                            : `Unreleased Preview #${playingTrack.trackNumber || '01'}`}
                        </div>
                      </div>
                    </div>

                    {isGuestPreviewActive ? (
                      <button
                        type="button"
                        onClick={handleUnlockVaultCheckout}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-gradient-to-r from-amber-400 to-yellow-400 hover:from-amber-300 hover:to-yellow-300 text-black text-[10px] font-mono font-black uppercase tracking-wider shrink-0 self-start sm:self-center cursor-pointer shadow-[0_0_16px_rgba(245,158,11,0.35)]"
                      >
                        <Crown className="w-3.5 h-3.5 fill-black shrink-0" />
                        <span>Unlock Full Track</span>
                      </button>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-400/15 border border-emerald-400/40 text-emerald-200 text-[10px] font-mono font-bold uppercase tracking-wider shrink-0 self-start sm:self-center">
                        <ShieldCheck className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                        <span>PROTECTED STREAM ONLY</span>
                      </span>
                    )}
                  </div>

                  {/* Sleek Scrubber / Preview Progress Bar (Zero Browser Download Menu) */}
                  <div className="flex items-center gap-3">
                    <span className="text-[10.5px] font-mono text-emerald-200/90 tabular-nums shrink-0 w-9">
                      {formatAudioTime(audioCurrentTime)}
                    </span>
                    {hasVaultMembership && !isGuestPreviewActive ? (
                      <input
                        type="range"
                        min={0}
                        max={Math.max(1, Math.floor(audioDurationSec || 1))}
                        value={Math.min(Math.floor(audioCurrentTime), Math.max(1, Math.floor(audioDurationSec || 1)))}
                        onChange={(e) => {
                          const next = Number(e.target.value);
                          if (audioRef.current && Number.isFinite(next)) {
                            audioRef.current.currentTime = next;
                            setAudioCurrentTime(next);
                          }
                        }}
                        aria-label="Seek track playback position"
                        className="flex-1 h-1.5 rounded-full accent-emerald-400 cursor-pointer bg-white/15"
                      />
                    ) : (
                      <div className="flex-1 h-1.5 rounded-full bg-white/15 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-emerald-400 via-cyan-300 to-amber-300 transition-[width] duration-200"
                          style={{
                            width: `${Math.min(
                              100,
                              Math.round((audioCurrentTime / (playingTrack.previewSeconds || 28)) * 100)
                            )}%`,
                          }}
                        />
                      </div>
                    )}
                    <span className="text-[10.5px] font-mono text-white/55 tabular-nums shrink-0 w-9 text-right">
                      {isGuestPreviewActive
                        ? formatAudioTime(playingTrack.previewSeconds || 28)
                        : formatAudioTime(audioDurationSec)}
                    </span>
                  </div>
                </div>
              )}

              {/* 2-Track Stream-Only Library Container (Zero Cover Photos, Zero Downloads, Zero Non-Member Leaks) */}
              {filteredFiles.length > 0 && (
                <div className="rounded-2xl bg-[#050914]/95 border border-emerald-400/25 overflow-hidden shadow-[0_14px_40px_rgba(0,0,0,0.72)]">
                  {/* Column Header Row (Tablet & Desktop — 5 Balanced Columns) */}
                  <div className="hidden md:grid md:grid-cols-[30px_48px_minmax(0,1fr)_116px_150px] lg:grid-cols-[36px_50px_minmax(0,1fr)_148px_168px] items-center gap-2.5 lg:gap-3 px-4 py-2.5 bg-black/55 border-b border-white/10 text-[10px] font-mono font-bold uppercase tracking-widest text-white/45">
                    <span className="text-center">#</span>
                    <span className="text-center">Play</span>
                    <span>Track &amp; Access</span>
                    <span className="text-center">Waveform</span>
                    <span className="text-right">{hasVaultMembership ? 'Playback' : 'Access'}</span>
                  </div>

                  <div className="divide-y divide-white/[0.07]">
                    {filteredFiles.map((track, idx) => {
                      const trackNum = track.trackNumber || String(idx + 1).padStart(2, '0');
                      const isTrackActive = playingAudioId === track.id;
                      const isPlaying = isTrackActive && !isAudioPaused;
                      const isLoading = loadingStreamId === track.id;
                      const canGuestPreview = !hasVaultMembership && Boolean(track.previewSeconds);
                      const unlockedMeta = hasVaultMembership ? memberUnreleasedMap[track.id] : undefined;
                      const displayTitle = hasVaultMembership
                        ? unlockedMeta?.title || `Unreleased Vault Track ${trackNum}`
                        : `Track ${trackNum} · Locked`;
                      const displayAudioMeta = hasVaultMembership ? unlockedMeta?.audioMeta : undefined;
                      const bars =
                        (hasVaultMembership && unlockedMeta?.waveform) || [
                          28, 44, 62, 50, 72, 56, 78, 64, 48, 68, 74, 58, 52, 66, 46, 54, 38, 26,
                        ];

                      return (
                        <div
                          key={track.id}
                          data-unreleased-track-row={track.id}
                          onClick={() => handleToggleAudio(track)}
                          onContextMenu={(e) => e.preventDefault()}
                          role="button"
                          tabIndex={0}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              handleToggleAudio(track);
                            }
                          }}
                          className={`group px-3 sm:px-4 py-3 sm:py-3.5 transition-all cursor-pointer outline-none focus-visible:bg-emerald-950/40 ${
                            isPlaying
                              ? 'bg-emerald-950/45 border-l-2 border-l-emerald-400'
                              : 'hover:bg-white/[0.035]'
                          }`}
                        >
                          {/* Desktop & Tablet Structured Row */}
                          <div className="hidden md:grid md:grid-cols-[30px_48px_minmax(0,1fr)_116px_150px] lg:grid-cols-[36px_50px_minmax(0,1fr)_148px_168px] items-center gap-2.5 lg:gap-3">
                            {/* Track Number */}
                            <span
                              className={`text-center font-mono text-xs font-bold tabular-nums transition-colors ${
                                isPlaying
                                  ? 'text-emerald-300'
                                  : 'text-white/45 group-hover:text-emerald-300'
                              }`}
                            >
                              {trackNum}
                            </span>

                            {/* Stream / Play Button */}
                            <button
                              type="button"
                              data-track-play-btn={track.id}
                              onClick={(e) => {
                                e.stopPropagation();
                                handleToggleAudio(track);
                              }}
                              aria-label={
                                hasVaultMembership
                                  ? isPlaying
                                    ? `Pause ${displayTitle}`
                                    : `Stream ${displayTitle}`
                                  : canGuestPreview
                                    ? isPlaying
                                      ? `Pause ${track.previewSeconds}s Preview`
                                      : `Play ${track.previewSeconds}s Preview`
                                    : `Unlock Track ${trackNum}`
                              }
                              className={`w-11 h-11 min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center transition-all cursor-pointer touch-manipulation ${
                                isPlaying
                                  ? 'bg-emerald-400 text-black shadow-[0_0_20px_rgba(16,185,129,0.55)] scale-105'
                                  : 'bg-emerald-500/15 hover:bg-emerald-400 group-hover:bg-emerald-400 border border-emerald-400/50 text-emerald-300 hover:text-black group-hover:text-black shadow-[0_0_14px_rgba(16,185,129,0.16)] group-hover:shadow-[0_0_20px_rgba(16,185,129,0.45)]'
                              }`}
                            >
                              {isPlaying ? (
                                <Pause className="w-4 h-4 fill-current" />
                              ) : (
                                <Play className="w-4 h-4 fill-current ml-0.5" />
                              )}
                            </button>

                            {/* Blurred Redacted Title for Non-Members / Real Server Title for Active Members */}
                            <div className="min-w-0 space-y-1">
                              <div
                                data-track-title={track.id}
                                className={`text-xs lg:text-[13.5px] font-display font-bold leading-snug transition-colors ${
                                  hasVaultMembership
                                    ? isPlaying
                                      ? 'text-emerald-200'
                                      : 'text-white group-hover:text-emerald-100'
                                    : 'text-white/85 blur-[5px] select-none pointer-events-none'
                                }`}
                              >
                                {displayTitle}
                              </div>
                              <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono text-white/55">
                                <span className={`px-1.5 py-0.5 rounded border text-[9px] font-extrabold tracking-wider uppercase ${track.badgeColor}`}>
                                  {track.typeBadge}
                                </span>
                                {canGuestPreview && (
                                  <span className="px-1.5 py-0.5 rounded border border-cyan-400/40 bg-cyan-500/15 text-cyan-200 text-[9px] font-extrabold tracking-wider uppercase">
                                    {track.previewSeconds}S FREE PREVIEW
                                  </span>
                                )}
                                {displayAudioMeta && (
                                  <span className="text-white/50">{displayAudioMeta}</span>
                                )}
                              </div>
                            </div>

                            {/* Subtle Procedural Waveform Visualization */}
                            <div
                              aria-hidden="true"
                              className="flex items-center justify-between gap-[2px] h-7 px-2 rounded-lg bg-white/[0.025] border border-white/[0.06] group-hover:border-emerald-400/30 transition-colors"
                            >
                              {bars.map((heightPct, barIdx) => (
                                <span
                                  key={barIdx}
                                  style={{ height: `${Math.max(18, Math.round(heightPct * 0.85))}%` }}
                                  className={`w-[2.5px] lg:w-[3px] rounded-full transition-colors ${
                                    isPlaying
                                      ? 'bg-emerald-400 animate-pulse'
                                      : barIdx % 3 === 0
                                        ? 'bg-emerald-400/55 group-hover:bg-emerald-300/90'
                                        : 'bg-cyan-300/35 group-hover:bg-cyan-300/75'
                                  }`}
                                />
                              ))}
                            </div>

                            {/* Stream-Only Action / Preview / Lock Status (ZERO Download Buttons) */}
                            <div className="flex justify-end">
                              {hasVaultMembership ? (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleToggleAudio(track);
                                  }}
                                  className={`min-h-[38px] px-3 py-1.5 rounded-xl border font-mono font-bold text-[11px] flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap touch-manipulation ${
                                    isPlaying
                                      ? 'bg-emerald-400 text-black border-emerald-300'
                                      : 'bg-emerald-500/15 hover:bg-emerald-400 border-emerald-400/45 text-emerald-200 hover:text-black'
                                  }`}
                                >
                                  {isPlaying ? (
                                    <Pause className="w-3.5 h-3.5 shrink-0" />
                                  ) : (
                                    <Play className="w-3.5 h-3.5 shrink-0" />
                                  )}
                                  <span>{isLoading ? 'Loading…' : isPlaying ? 'Pause' : 'Stream'}</span>
                                </button>
                              ) : canGuestPreview ? (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleToggleAudio(track);
                                  }}
                                  className={`min-h-[36px] px-3 py-1.5 rounded-full border font-mono text-[9.5px] font-extrabold uppercase tracking-wider inline-flex items-center gap-1.5 whitespace-nowrap transition-all cursor-pointer ${
                                    isPlaying
                                      ? 'bg-emerald-400 text-black border-emerald-300'
                                      : 'bg-cyan-500/15 hover:bg-cyan-400 border-cyan-400/45 text-cyan-200 hover:text-black'
                                  }`}
                                >
                                  {isPlaying ? (
                                    <Pause className="w-3 h-3 shrink-0" />
                                  ) : (
                                    <Play className="w-3 h-3 shrink-0" />
                                  )}
                                  <span>{isLoading ? 'Loading…' : isPlaying ? 'Stop Preview' : `${track.previewSeconds}s Preview`}</span>
                                </button>
                              ) : (
                                <span className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-amber-500/12 border border-amber-400/35 text-amber-200 group-hover:bg-amber-400/20 group-hover:border-amber-300/60 font-mono text-[9.5px] font-bold uppercase tracking-wider whitespace-nowrap transition-colors">
                                  <Lock className="w-3 h-3 text-amber-300 shrink-0" />
                                  <span>Members Only · Stream</span>
                                </span>
                              )}
                            </div>
                          </div>

                          {/* Mobile Stacked Row (< 768px — Zero Downloads, Zero Non-Member Leaks) */}
                          <div className="flex md:hidden items-start gap-3">
                            <button
                              type="button"
                              data-track-play-btn-mobile={track.id}
                              onClick={(e) => {
                                e.stopPropagation();
                                handleToggleAudio(track);
                              }}
                              aria-label={
                                hasVaultMembership
                                  ? isPlaying
                                    ? `Pause ${displayTitle}`
                                    : `Stream ${displayTitle}`
                                  : canGuestPreview
                                    ? isPlaying
                                      ? `Pause ${track.previewSeconds}s Preview`
                                      : `Play ${track.previewSeconds}s Preview`
                                    : `Unlock Track ${trackNum}`
                              }
                              className={`mt-0.5 w-11 h-11 min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center shrink-0 transition-all cursor-pointer touch-manipulation ${
                                isPlaying
                                  ? 'bg-emerald-400 text-black shadow-[0_0_18px_rgba(16,185,129,0.55)]'
                                  : 'bg-emerald-500/15 active:bg-emerald-400 border border-emerald-400/55 text-emerald-300 active:text-black shadow-[0_0_12px_rgba(16,185,129,0.18)]'
                              }`}
                            >
                              {isPlaying ? (
                                <Pause className="w-4 h-4 fill-current" />
                              ) : (
                                <Play className="w-4 h-4 fill-current ml-0.5" />
                              )}
                            </button>

                            <div className="flex-1 min-w-0 space-y-2">
                              <div className="space-y-0.5">
                                <div
                                  className={`text-[13px] font-display font-bold leading-snug ${
                                    isPlaying ? 'text-emerald-200' : 'text-white'
                                  }`}
                                >
                                  <span className="font-mono text-emerald-400/90 mr-1.5 tabular-nums">
                                    {trackNum}.
                                  </span>
                                  <span
                                    data-track-title-mobile={track.id}
                                    className={hasVaultMembership ? '' : 'blur-[5px] select-none pointer-events-none inline-block'}
                                  >
                                    {displayTitle}
                                  </span>
                                </div>
                              </div>

                              <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-2 min-w-0">
                                  <span className={`px-1.5 py-0.5 rounded border text-[8.5px] font-mono font-extrabold tracking-normal sm:tracking-wider uppercase whitespace-nowrap ${track.badgeColor}`}>
                                    {track.typeBadge}
                                  </span>
                                  <div aria-hidden="true" className="flex items-end gap-[2px] h-3.5 shrink-0">
                                    {bars.slice(0, 10).map((heightPct, barIdx) => (
                                      <span
                                        key={barIdx}
                                        style={{ height: `${Math.max(24, Math.round(heightPct * 0.9))}%` }}
                                        className={`w-[2px] rounded-full ${
                                          isPlaying ? 'bg-emerald-400 animate-pulse' : 'bg-emerald-400/50'
                                        }`}
                                      />
                                    ))}
                                  </div>
                                </div>

                                {hasVaultMembership ? (
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleToggleAudio(track);
                                    }}
                                    className="min-h-[34px] px-2.5 py-1 rounded-lg bg-emerald-500/15 active:bg-emerald-400 border border-emerald-400/45 text-emerald-200 active:text-black font-mono font-bold text-[10px] inline-flex items-center gap-1 cursor-pointer whitespace-nowrap touch-manipulation shrink-0"
                                  >
                                    {isPlaying ? <Pause className="w-3 h-3 shrink-0" /> : <Play className="w-3 h-3 shrink-0" />}
                                    <span>{isLoading ? 'Loading…' : isPlaying ? 'Pause' : 'Stream'}</span>
                                  </button>
                                ) : canGuestPreview ? (
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleToggleAudio(track);
                                    }}
                                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border font-mono text-[8.5px] font-extrabold uppercase tracking-wider whitespace-nowrap shrink-0 cursor-pointer ${
                                      isPlaying
                                        ? 'bg-emerald-400 text-black border-emerald-300'
                                        : 'bg-cyan-500/15 border-cyan-400/45 text-cyan-200'
                                    }`}
                                  >
                                    {isPlaying ? <Pause className="w-2.5 h-2.5 shrink-0" /> : <Play className="w-2.5 h-2.5 shrink-0" />}
                                    <span>{isLoading ? 'Loading…' : isPlaying ? 'Stop' : `${track.previewSeconds}s Preview`}</span>
                                  </button>
                                ) : (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/12 border border-amber-400/35 text-amber-200 font-mono text-[8.5px] font-bold uppercase tracking-wider whitespace-nowrap shrink-0">
                                    <Lock className="w-2.5 h-2.5 text-amber-300 shrink-0" />
                                    <span>Members · Stream</span>
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ======================================================== */}
          {/* STANDARD FOLDER FILES LIST / GRID (FOLDERS 1, 2, 5)      */}
          {/* ======================================================== */}
          {/* Folder 01: one single dossier download widget */}
          {currentFolder?.id === VAULT_FOLDER_IDS.PRODUCTION_WORKFLOW && filteredFiles.length > 0 && (() => {
            const dossier = filteredFiles[0];
            const openDossier = () => {
              if (!hasVaultMembership) {
                handleUnlockVaultCheckout();
                return;
              }
              soundManager.playTone(640, 0.05);
              if (dossier.downloadUrl) window.open(dossier.downloadUrl, '_blank', 'noopener');
            };
            return (
              <div
                data-dossier-widget="workflow"
                className="relative overflow-hidden rounded-3xl border border-cyan-400/45 bg-gradient-to-br from-[#0a1226] via-[#070b17] to-[#0b0a14] shadow-[0_14px_44px_rgba(0,0,0,0.65),0_0_30px_rgba(34,211,238,0.12)] grid grid-cols-1 md:grid-cols-[minmax(0,230px)_minmax(0,1fr)]"
              >
                <div aria-hidden="true" className="absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-cyan-300/80 via-amber-300/70 to-transparent" />
                <button
                  type="button"
                  onClick={openDossier}
                  aria-label="View the 2D Production Workflow dossier"
                  className="relative m-4 sm:m-5 md:m-5 mx-auto md:mx-5 w-[190px] md:w-auto rounded-2xl overflow-hidden border border-white/15 hover:border-cyan-300/70 shadow-[0_10px_30px_rgba(0,0,0,0.7)] cursor-pointer transition-colors group/cover touch-manipulation"
                  style={{ aspectRatio: '794 / 1123' }}
                >
                  <img
                    src={dossier.previewImg}
                    alt="Cover of the Sillow Mill 2D Production Workflow dossier"
                    width={794}
                    height={1123}
                    loading="lazy"
                    decoding="async"
                    className="absolute inset-0 w-full h-full object-cover group-hover/cover:scale-[1.03] transition-transform duration-500"
                  />
                </button>

                <div className="p-5 sm:p-6 md:py-6 md:pl-1 md:pr-7 flex flex-col justify-between gap-5 min-w-0">
                  <div className="space-y-3.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className={`px-2 py-0.5 rounded-md border text-[10px] font-mono font-extrabold tracking-wider ${dossier.badgeColor}`}>
                        {dossier.typeBadge}
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-amber-400/12 border border-amber-300/40 text-amber-200 text-[10px] font-mono font-bold">
                        {dossier.modified}
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-white/[0.05] border border-white/15 text-white/70 text-[10px] font-mono font-bold">
                        PDF · {dossier.size}
                      </span>
                    </div>
                    <div className="space-y-1.5">
                      <h3 className="text-xl sm:text-2xl font-display font-black text-white leading-tight break-words">
                        {dossier.title}
                      </h3>
                      <p className="text-xs sm:text-sm font-sans text-white/70 leading-relaxed">
                        One living studio document, written and kept up to date by Odi.
                      </p>
                    </div>
                    <ul className="space-y-2">
                      {(dossier.bullets || []).map((b) => (
                        <li key={b} className="flex items-start gap-2.5 text-xs sm:text-[13px] font-sans text-white/85 leading-relaxed">
                          <span className="w-4 h-4 rounded-full bg-cyan-400/20 border border-cyan-300/60 text-cyan-200 flex items-center justify-center shrink-0 mt-0.5">
                            <CheckCircle2 className="w-3 h-3" />
                          </span>
                          <span className="min-w-0 break-words">{b}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
                    <button
                      type="button"
                      onClick={openDossier}
                      className="min-h-[46px] px-5 py-2.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/20 text-white font-mono font-bold text-xs inline-flex items-center justify-center gap-2 cursor-pointer touch-manipulation transition-colors"
                    >
                      <Eye className="w-4 h-4 shrink-0" />
                      <span>View</span>
                    </button>
                    {hasVaultMembership ? (
                      <button
                        type="button"
                        disabled={Boolean(downloadingAssetId)}
                        onClick={() => handleDownloadFile(dossier)}
                        className="min-h-[46px] px-6 py-2.5 rounded-xl bg-cyan-400 hover:bg-cyan-300 disabled:opacity-70 text-black font-mono font-black text-xs inline-flex items-center justify-center gap-2 cursor-pointer touch-manipulation shadow-[0_0_20px_rgba(34,211,238,0.35)] transition-colors"
                      >
                        <Download className="w-4 h-4 shrink-0" />
                        <span>{downloadingAssetId === dossier.id ? 'Preparing secure download...' : 'Download'}</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={handleUnlockVaultCheckout}
                        className="min-h-[46px] px-6 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-400 hover:from-amber-300 hover:to-yellow-300 text-black font-mono font-black text-xs inline-flex items-center justify-center gap-2 cursor-pointer touch-manipulation shadow-[0_0_16px_rgba(245,158,11,0.3)]"
                      >
                        <Lock className="w-4 h-4 shrink-0" />
                        <span>Unlock the Vault</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })()}

          {filteredFiles.length > 0 && !currentFolder?.isAcapellaSchedule && !currentFolder?.isMusicLibrary && currentFolder?.id !== VAULT_FOLDER_IDS.PRODUCTION_WORKFLOW && (
            <div className="space-y-3">
              <span className="text-[11px] font-mono font-bold text-white/55 uppercase tracking-wider flex items-center gap-1.5">
                <File className="w-3.5 h-3.5 text-cyan-400" />
                <span>Files ({filteredFiles.length})</span>
              </span>

              <div
                className={
                  viewMode === 'grid'
                    ? filteredFiles.length === 1
                      ? 'grid grid-cols-1 max-w-lg gap-4 items-stretch'
                      : 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 items-stretch'
                    : 'space-y-3'
                }
              >
                {filteredFiles.map((file) => {
                  const isPlaying = playingAudioId === file.id;

                  if (viewMode === 'grid') {
                    return (
                      <div
                        key={file.id}
                        className="group rounded-2xl border border-white/12 hover:border-cyan-400/50 p-4 flex flex-col justify-between bg-[#0a0f1e]/90 shadow-md transition-all"
                      >
                        <div>
                          {file.previewImg && (
                            <div
                              onClick={() => setSelectedFileForPreview(file)}
                              className="relative w-full aspect-video rounded-xl overflow-hidden bg-black/80 border border-white/10 group-hover:border-cyan-400/40 mb-3 cursor-pointer"
                            >
                              <img
                                src={file.previewImg}
                                alt={file.previewAlt || file.title}
                                width={640}
                                height={360}
                                loading="lazy"
                                decoding="async"
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300 pointer-events-none"
                              />
                              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
                              <span className="absolute bottom-2 right-2 px-2 py-0.5 rounded-md bg-black/80 border border-white/20 text-[9px] font-mono text-cyan-300 inline-flex items-center gap-1">
                                <Eye className="w-3 h-3 shrink-0" />
                                <span>PREVIEW</span>
                              </span>
                            </div>
                          )}

                          <div className="flex items-start gap-3 mb-2.5">
                            <div className="w-10 h-10 rounded-xl bg-white/[0.04] border border-white/10 flex items-center justify-center shrink-0">
                              {renderFileExtensionIcon(file.extension)}
                            </div>
                            <div className="min-w-0 flex-1 space-y-1">
                              <h4 className="text-xs sm:text-sm font-display font-bold text-white leading-snug">
                                {file.title}
                              </h4>
                              <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono text-white/55">
                                <span className={`px-1.5 py-0.5 rounded border text-[9px] font-bold ${file.badgeColor}`}>
                                  {file.typeBadge}
                                </span>
                                <span className="px-1.5 py-0.5 rounded bg-white/[0.05] border border-white/10 text-emerald-300/90 text-[9px] font-semibold">
                                  {file.modified}
                                </span>
                                <span>{file.size}</span>
                              </div>
                            </div>
                          </div>

                          <p className="text-xs font-sans text-white/65 leading-relaxed mb-3">
                            {file.description}
                          </p>
                        </div>

                        <div className="pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 mt-auto">
                          <div className="flex items-center gap-1.5">
                            {file.isAudio && (
                              <button
                                type="button"
                                onClick={() => handleToggleAudio(file)}
                                className="min-h-[44px] px-3 py-2 rounded-xl bg-teal-500/20 hover:bg-teal-500/30 border border-teal-400/45 text-teal-200 text-xs font-mono font-bold transition-colors cursor-pointer flex items-center gap-1.5 touch-manipulation"
                              >
                                {isPlaying ? (
                                  <>
                                    <Pause className="w-3.5 h-3.5 fill-teal-200" />
                                    <span>Pause</span>
                                  </>
                                ) : (
                                  <>
                                    <Play className="w-3.5 h-3.5 fill-teal-200" />
                                    <span>Stream</span>
                                  </>
                                )}
                              </button>
                            )}

                            {file.previewImg && !file.isAudio && (
                              <button
                                type="button"
                                onClick={() => setSelectedFileForPreview(file)}
                                className="min-h-[44px] px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-white/80 hover:text-white text-xs font-mono font-semibold transition-colors cursor-pointer inline-flex items-center gap-1.5 touch-manipulation"
                              >
                                <Eye className="w-3.5 h-3.5" />
                                <span>View</span>
                              </button>
                            )}
                          </div>

                          <div className="ml-auto">
                            {hasVaultMembership ? (
                              <button
                                type="button"
                                disabled={Boolean(downloadingAssetId)}
                                onClick={() => handleDownloadFile(file)}
                                className="min-h-[44px] px-3.5 py-2 rounded-xl font-mono text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 bg-cyan-400 hover:bg-cyan-300 disabled:opacity-70 text-black whitespace-nowrap touch-manipulation"
                              >
                                <Download className="w-3.5 h-3.5 shrink-0" />
                                <span>{downloadingAssetId === file.id ? 'Preparing secure download...' : 'Download'}</span>
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={handleUnlockVaultCheckout}
                                className="min-h-[44px] px-3.5 py-2 rounded-xl font-mono text-xs font-black transition-all cursor-pointer flex items-center gap-1.5 bg-gradient-to-r from-amber-400 to-yellow-400 hover:from-amber-300 hover:to-yellow-300 text-black shadow-[0_0_14px_rgba(245,158,11,0.3)] whitespace-nowrap touch-manipulation"
                              >
                                <Lock className="w-3.5 h-3.5 shrink-0" />
                                <span>Unlock the Vault</span>
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  }

                  // List Row View
                  return (
                    <div
                      key={file.id}
                      className="rounded-2xl border border-white/12 hover:border-cyan-400/45 p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-black/60 transition-all"
                    >
                      <div className="flex items-start sm:items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-xl bg-white/[0.04] border border-white/10 flex items-center justify-center shrink-0">
                          {renderFileExtensionIcon(file.extension)}
                        </div>
                        <div className="min-w-0 space-y-0.5">
                          <div className="text-xs sm:text-sm font-display font-bold text-white truncate">
                            {file.title}
                          </div>
                          <div className="text-[10.5px] font-mono text-white/55 flex flex-wrap items-center gap-2">
                            <span className={`px-1.5 py-0.5 rounded border text-[9px] font-bold ${file.badgeColor}`}>
                              {file.typeBadge}
                            </span>
                            <span>{file.size}</span>
                            <span>·</span>
                            <span className="truncate max-w-[220px]">{file.name}</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-end gap-2 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-white/10">
                        {file.isAudio && (
                          <button
                            type="button"
                            onClick={() => handleToggleAudio(file)}
                            className="min-h-[44px] px-3 py-2 rounded-xl bg-teal-500/20 hover:bg-teal-500/30 border border-teal-400/45 text-teal-200 text-xs font-mono font-bold transition-colors cursor-pointer flex items-center gap-1.5 touch-manipulation"
                          >
                            {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                            <span>{isPlaying ? 'Pause' : 'Stream'}</span>
                          </button>
                        )}

                        {file.previewImg && (
                          <button
                            type="button"
                            onClick={() => setSelectedFileForPreview(file)}
                            className="min-h-[44px] px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-white/80 hover:text-white text-xs font-mono cursor-pointer flex items-center gap-1.5 touch-manipulation"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>View</span>
                          </button>
                        )}

                        {hasVaultMembership ? (
                          <button
                            type="button"
                            disabled={Boolean(downloadingAssetId)}
                            onClick={() => handleDownloadFile(file)}
                            className="min-h-[44px] px-3.5 py-2 rounded-xl bg-cyan-400 hover:bg-cyan-300 disabled:opacity-70 text-black font-mono font-bold text-xs cursor-pointer flex items-center gap-1.5 touch-manipulation"
                          >
                            <Download className="w-3.5 h-3.5" />
                            <span>{downloadingAssetId === file.id ? 'Preparing secure download...' : 'Download'}</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={handleUnlockVaultCheckout}
                            className="min-h-[44px] px-3.5 py-2 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-400 hover:from-amber-300 hover:to-yellow-300 text-black font-mono font-black text-xs cursor-pointer flex items-center gap-1.5 touch-manipulation"
                          >
                            <Lock className="w-3.5 h-3.5" />
                            <span>Unlock the Vault</span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Empty Search State */}
          {filteredFolders.length === 0 && filteredFiles.length === 0 && (
            <div className="p-8 text-center rounded-2xl bg-black/40 border border-white/10 space-y-2">
              <FolderOpen className="w-8 h-8 text-white/30 mx-auto" />
              <p className="text-xs font-mono text-white/60">No vault folders or files match &ldquo;{searchQuery}&rdquo;.</p>
            </div>
          )}
        </div>
      </div>

      {/* ======================================================== */}
      {/* QUICKLOOK PREVIEW LIGHTBOX                               */}
      {/* ======================================================== */}
      <AnimatePresence>
        {selectedFileForPreview && (
          <div style={{ zIndex: 150000 }} className="fixed inset-0 z-[150000] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedFileForPreview(null)}
              className="fixed inset-0 bg-black/90 backdrop-blur-none sm:backdrop-blur-md"
            />

            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="relative w-full max-w-3xl max-h-[90dvh] overflow-y-auto rounded-3xl bg-[#080d1a] border border-cyan-400/50 p-5 sm:p-6 z-10 space-y-4 shadow-[0_0_60px_rgba(0,242,254,0.28)]"
            >
              <div className="flex items-start justify-between gap-3 border-b border-white/10 pb-3">
                <div className="space-y-0.5 min-w-0">
                  <span className="text-[10.5px] font-mono text-cyan-300 font-bold uppercase">
                    VAULT PREVIEW · {selectedFileForPreview.extension}
                  </span>
                  <h3 className="text-base sm:text-lg font-display font-bold text-white">
                    {selectedFileForPreview.title}
                  </h3>
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedFileForPreview(null)}
                  aria-label="Close preview"
                  className="min-w-[44px] min-h-[44px] w-11 h-11 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center text-white cursor-pointer shrink-0"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {selectedFileForPreview.previewImg && (
                <div
                  className={`relative rounded-2xl overflow-hidden border border-white/15 bg-black ${
                    selectedFileForPreview.previewImg === bingaaComicCover
                      ? 'aspect-[3/4] max-h-[55vh] max-w-xs mx-auto'
                      : 'aspect-video w-full'
                  }`}
                >
                  <img
                    src={selectedFileForPreview.previewImg}
                    alt={selectedFileForPreview.previewAlt || selectedFileForPreview.title}
                    width={960}
                    height={540}
                    loading="lazy"
                    decoding="async"
                    className={`w-full h-full ${
                      selectedFileForPreview.previewImg === bingaaComicCover ? 'object-contain' : 'object-cover'
                    }`}
                  />
                </div>
              )}

              <p className="text-xs sm:text-sm text-white/75 font-sans leading-relaxed">
                {selectedFileForPreview.description}
              </p>

              <div className="pt-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-white/10">
                <span className="text-xs font-mono text-white/55">
                  {selectedFileForPreview.size} · {selectedFileForPreview.modified}
                </span>

                {hasVaultMembership ? (
                  <button
                    type="button"
                    disabled={Boolean(downloadingAssetId)}
                    onClick={() => handleDownloadFile(selectedFileForPreview)}
                    className="min-h-[44px] px-4 py-2 rounded-xl bg-cyan-400 hover:bg-cyan-300 disabled:opacity-70 text-black font-mono font-bold text-xs tracking-wider transition-all cursor-pointer flex items-center justify-center gap-2"
                  >
                    <Download className="w-4 h-4" />
                    <span>{downloadingAssetId === selectedFileForPreview.id ? 'PREPARING SECURE DOWNLOAD...' : 'DOWNLOAD FILE'}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedFileForPreview(null);
                      handleUnlockVaultCheckout();
                    }}
                    className="min-h-[44px] px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-300 hover:from-amber-300 hover:to-yellow-200 text-black font-mono font-black text-xs tracking-wider shadow-[0_0_20px_rgba(245,158,11,0.35)] transition-all cursor-pointer flex items-center justify-center gap-2"
                  >
                    <Crown className="w-4 h-4 fill-black" />
                    <span>Unlock the Vault</span>
                  </button>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ======================================================== */}
      {/* MEMBER-ONLY AUDIO LOCK MODAL ("TEASE PLAY" FOR NON-MEMBERS) */}
      {/* ======================================================== */}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {lockedAudioPromptTrack && (
              <motion.div
                key="member-audio-lock-backdrop"
                role="dialog"
                aria-modal="true"
                aria-labelledby="member-audio-lock-title"
                data-member-audio-lock-modal="true"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2, ease: 'easeOut' }}
                style={{ zIndex: 150000 }}
                onClick={() => setLockedAudioPromptTrack(null)}
                className="fixed inset-0 z-[150000] flex items-center justify-center p-3.5 sm:p-5 bg-black/85 backdrop-blur-none sm:backdrop-blur-md"
              >
                <motion.div
                  key="member-audio-lock-card"
                  initial={{ opacity: 0, scale: 0.95, y: 12 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.96, y: 10 }}
                  transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                  style={{
                    transform: 'translate3d(0,0,0)',
                    WebkitMaskImage: '-webkit-radial-gradient(white, black)',
                  }}
                  onClick={(e) => e.stopPropagation()}
                  className="relative w-full max-w-md max-h-[90dvh] overflow-y-auto overflow-x-hidden overscroll-contain rounded-3xl bg-gradient-to-b from-[#0b1724] via-[#060b14] to-[#04070e] border border-emerald-400/45 shadow-[0_24px_80px_rgba(0,0,0,0.95),0_0_50px_rgba(16,185,129,0.2)] p-5 sm:p-6 text-white box-border"
                >
                  {/* Clipped Decorative Glows */}
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 overflow-hidden rounded-3xl pointer-events-none"
                  >
                    <div className="absolute inset-x-10 top-0 h-[2px] bg-gradient-to-r from-transparent via-emerald-400 via-amber-300 to-transparent rounded-full" />
                    <div className="absolute -top-24 -right-24 w-56 h-56 rounded-full bg-emerald-500/14 blur-3xl" />
                    <div className="absolute -bottom-24 -left-24 w-56 h-56 rounded-full bg-amber-400/10 blur-3xl" />
                  </div>

                  {/* Close Button (44x44px) */}
                  <button
                    type="button"
                    onClick={() => setLockedAudioPromptTrack(null)}
                    aria-label="Close Member Audio Prompt"
                    title="Close"
                    className="absolute top-3.5 right-3.5 z-20 min-w-[44px] min-h-[44px] w-11 h-11 rounded-xl bg-white/8 hover:bg-white/15 active:scale-95 border border-white/15 hover:border-emerald-400/50 text-white/80 hover:text-white flex items-center justify-center transition-all cursor-pointer touch-manipulation"
                  >
                    <X className="w-5 h-5" />
                  </button>

                  <div className="relative z-10 space-y-4">
                    {/* Header Badge + Title */}
                    <div className="space-y-2.5 pr-12">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-500/15 border border-amber-400/45 text-amber-300 text-[9.5px] font-mono font-extrabold tracking-wider uppercase whitespace-nowrap">
                        <Lock className="w-3 h-3 shrink-0" />
                        <span>MEMBERS-ONLY AUDIO VAULT</span>
                      </span>

                      <h3
                        id="member-audio-lock-title"
                        className="text-lg sm:text-xl font-display font-black text-white tracking-wide leading-snug"
                      >
                        Exclusive Member Audio
                      </h3>
                    </div>

                    <p className="text-xs sm:text-sm font-sans text-white/80 leading-relaxed">
                      Unlock the Vault to stream all 3 exclusive unreleased Sillow Mill / Äkinoya studio cuts inside the protected vault player. Stream-only — downloads are disabled to protect unreleased masters.
                    </p>

                    {/* Locked Selected Track Preview Strip */}
                    <div className="rounded-2xl bg-[#040914]/95 border border-emerald-400/25 p-3.5 space-y-2.5">
                      <div className="flex items-start justify-between gap-2.5">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-10 h-10 rounded-full bg-emerald-500/15 border border-emerald-400/40 flex items-center justify-center text-emerald-300 shrink-0">
                            <Lock className="w-4 h-4" />
                          </div>
                          <div className="min-w-0 space-y-0.5">
                            <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-emerald-300/90">
                              TRACK {lockedAudioPromptTrack.trackNumber || '01'} · LOCKED STREAM
                            </div>
                            <div
                              data-lock-modal-track-title="true"
                              className="text-xs sm:text-[13px] font-display font-bold text-white/80 leading-snug select-none"
                            >
                              Track {lockedAudioPromptTrack.trackNumber || '01'} · Locked
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-white/10">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className={`px-1.5 py-0.5 rounded border text-[9px] font-mono font-extrabold uppercase ${lockedAudioPromptTrack.badgeColor}`}>
                            {lockedAudioPromptTrack.typeBadge}
                          </span>
                          <span className="text-[10.5px] font-mono text-white/55 tabular-nums">
                            {lockedAudioPromptTrack.audioMeta ? `${lockedAudioPromptTrack.audioMeta} · ` : ''}
                            {lockedAudioPromptTrack.size}
                          </span>
                        </div>
                        <div aria-hidden="true" className="flex items-end gap-[2px] h-4 shrink-0">
                          {(lockedAudioPromptTrack.waveform || [30, 58, 82, 64, 90, 72, 48, 76, 60, 42])
                            .slice(0, 10)
                            .map((h, i) => (
                              <span
                                key={i}
                                style={{ height: `${Math.max(25, Math.round(h * 0.9))}%` }}
                                className="w-[2.5px] rounded-full bg-emerald-400/45"
                              />
                            ))}
                        </div>
                      </div>
                    </div>

                    {/* Direct Unlock CTA + Member Sign-In Link */}
                    <div className="space-y-2.5 pt-1">
                      <button
                        type="button"
                        data-member-audio-unlock-btn="true"
                        onClick={() => {
                          setLockedAudioPromptTrack(null);
                          handleUnlockVaultCheckout();
                        }}
                        className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-300 hover:from-amber-300 hover:to-yellow-200 text-black font-mono font-black text-xs sm:text-[13px] tracking-wide shadow-[0_0_24px_rgba(245,158,11,0.4)] transition-all cursor-pointer flex items-center justify-center gap-2 touch-manipulation"
                      >
                        <Crown className="w-4 h-4 fill-black shrink-0" />
                        <span>Unlock the Vault</span>
                      </button>

                      {onOpenAuthModal && (
                        <button
                          type="button"
                          onClick={() => {
                            setLockedAudioPromptTrack(null);
                            onOpenAuthModal();
                          }}
                          className="w-full min-h-[40px] py-1.5 text-[11px] font-mono font-bold text-cyan-300 hover:text-white underline underline-offset-4 cursor-pointer transition-colors"
                        >
                          Already a member? Sign In to stream
                        </button>
                      )}
                    </div>
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </div>
  );
};
