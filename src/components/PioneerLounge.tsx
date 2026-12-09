import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CalendarClock,
  Check,
  Compass,
  Crown,
  ExternalLink,
  Film,
  FolderOpen,
  Globe2,
  Headphones,
  Link2,
  Lock,
  Megaphone,
  MessagesSquare,
  MicVocal,
  Pin,
  Radio,
  Send,
  ShieldCheck,
  Sliders,
  Sparkles,
  Vote,
} from 'lucide-react';
import { soundManager } from '../utils/audio';
import {
  ANNOUNCEMENTS,
  DROP_SCHEDULE,
  EXCLUSIVE_STUDIO_DROPS,
  FEATURED_FEEDBACK,
  LOUNGE_WELCOME,
  isDropLive,
  type ExclusiveStudioDrop,
  type LoungeChannelId,
  type LoungePrinciple,
  type RoadmapDrop,
} from '../data/pioneerVault';

interface PioneerLoungeProps {
  isMember: boolean;
  isAuthenticated: boolean;
  userDisplayName: string;
  onOpenAuthModal: () => void;
  onOpenUpgradeModal: (reason: string) => void;
  onNavigateToVault: (folderId?: string) => void;
  onNavigateToGovernance?: () => void;
  onNavigateToPlanets?: () => void;
}

interface LocalFeedbackPost {
  id: string;
  author: string;
  title: string;
  url: string;
  note: string;
  createdAt: number;
}

const FEEDBACK_STORAGE_KEY = 'akinoya_pioneer_feedback_v1';
const FEEDBACK_COOLDOWN_MS = 24 * 60 * 60 * 1000;
const UPGRADE_REASON =
  'Unlock Pioneer Membership for direct access to the complete Drive Asset Vault, monthly studio drops, uncompressed vocal stems, production workfiles, digital art books, and private Pioneer listening sessions.';

const PRINCIPLE_ICONS: Record<LoungePrinciple['icon'], React.ElementType> = {
  drops: Sparkles,
  feedback: MessagesSquare,
  calm: Radio,
  license: ShieldCheck,
};

const STUDIO_DROP_ICONS: Record<ExclusiveStudioDrop['icon'], React.ElementType> = {
  audio: MicVocal,
  production: Sliders,
  artbook: BookOpen,
  session: Headphones,
};

const ROADMAP_ICONS: Record<RoadmapDrop['kind'], React.ElementType> = {
  audio: MicVocal,
  video: Film,
  art: BookOpen,
  session: Headphones,
};

const ACCENT_STYLES: Record<
  ExclusiveStudioDrop['accent'],
  {
    border: string;
    glow: string;
    iconBg: string;
    iconText: string;
    pill: string;
    bullet: string;
    button: string;
  }
> = {
  cyan: {
    border: 'border-cyan-400/25 hover:border-cyan-400/50',
    glow: 'from-cyan-500/12 via-transparent to-transparent',
    iconBg: 'bg-cyan-500/15 border-cyan-400/35',
    iconText: 'text-cyan-300',
    pill: 'bg-cyan-950/80 border-cyan-400/35 text-cyan-200',
    bullet: 'text-cyan-400',
    button:
      'bg-cyan-500/12 hover:bg-cyan-500/22 border-cyan-400/35 hover:border-cyan-300/60 text-cyan-100',
  },
  purple: {
    border: 'border-purple-400/25 hover:border-purple-400/50',
    glow: 'from-purple-500/12 via-transparent to-transparent',
    iconBg: 'bg-purple-500/15 border-purple-400/35',
    iconText: 'text-purple-300',
    pill: 'bg-purple-950/80 border-purple-400/35 text-purple-200',
    bullet: 'text-purple-400',
    button:
      'bg-purple-500/12 hover:bg-purple-500/22 border-purple-400/35 hover:border-purple-300/60 text-purple-100',
  },
  amber: {
    border: 'border-amber-400/25 hover:border-amber-400/50',
    glow: 'from-amber-500/12 via-transparent to-transparent',
    iconBg: 'bg-amber-500/15 border-amber-400/35',
    iconText: 'text-amber-300',
    pill: 'bg-amber-950/80 border-amber-400/35 text-amber-200',
    bullet: 'text-amber-400',
    button:
      'bg-amber-500/12 hover:bg-amber-500/22 border-amber-400/35 hover:border-amber-300/60 text-amber-100',
  },
  emerald: {
    border: 'border-emerald-400/25 hover:border-emerald-400/50',
    glow: 'from-emerald-500/12 via-transparent to-transparent',
    iconBg: 'bg-emerald-500/15 border-emerald-400/35',
    iconText: 'text-emerald-300',
    pill: 'bg-emerald-950/80 border-emerald-400/35 text-emerald-200',
    bullet: 'text-emerald-400',
    button:
      'bg-emerald-500/12 hover:bg-emerald-500/22 border-emerald-400/35 hover:border-emerald-300/60 text-emerald-100',
  },
};

const formatDate = (iso: string) => {
  const d = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
};

const loadLocalFeedback = (): LocalFeedbackPost[] => {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(FEEDBACK_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const isValidHttpUrl = (value: string) => {
  try {
    const u = new URL(value.trim());
    return u.protocol === 'https:' || u.protocol === 'http:';
  } catch {
    return false;
  }
};

export const PioneerLounge: React.FC<PioneerLoungeProps> = ({
  isMember,
  isAuthenticated,
  userDisplayName,
  onOpenAuthModal,
  onOpenUpgradeModal,
  onNavigateToVault,
  onNavigateToGovernance,
  onNavigateToPlanets,
}) => {
  const [activeDeskTab, setActiveDeskTab] = useState<LoungeChannelId>('announcements');
  const [feedbackPosts, setFeedbackPosts] = useState<LocalFeedbackPost[]>(loadLocalFeedback);
  const [fbTitle, setFbTitle] = useState('');
  const [fbUrl, setFbUrl] = useState('');
  const [fbNote, setFbNote] = useState('');
  const [fbError, setFbError] = useState<string | null>(null);
  const [fbSuccess, setFbSuccess] = useState(false);

  const studioDeskRef = useRef<HTMLDivElement | null>(null);
  const now = useMemo(() => new Date(), []);

  const sortedAnnouncements = useMemo(
    () =>
      [...ANNOUNCEMENTS].sort((a, b) => {
        if (a.pinned && !b.pinned) return -1;
        if (!a.pinned && b.pinned) return 1;
        return b.date.localeCompare(a.date);
      }),
    []
  );

  const lastOwnSubmission = useMemo(
    () =>
      feedbackPosts
        .filter((p) => p.author === userDisplayName)
        .reduce((max, p) => Math.max(max, p.createdAt), 0),
    [feedbackPosts, userDisplayName]
  );
  const cooldownActive = lastOwnSubmission > 0 && Date.now() - lastOwnSubmission < FEEDBACK_COOLDOWN_MS;

  const openUnlockFlow = () => {
    soundManager.playTone(540, 0.05);
    onOpenUpgradeModal(UPGRADE_REASON);
  };

  const handleOpenVaultFolder = (folderId?: string) => {
    soundManager.playTone(640, 0.05);
    onNavigateToVault(folderId || 'root');
  };

  const handleOpenRoadmapDrop = (drop: RoadmapDrop) => {
    soundManager.playTone(680, 0.05);
    if (isMember && drop.downloadUrl && isDropLive(drop, now)) {
      window.open(drop.downloadUrl, '_blank', 'noopener,noreferrer');
      return;
    }
    if (drop.vaultFolderId) {
      onNavigateToVault(drop.vaultFolderId);
      return;
    }
    if (!isMember) {
      openUnlockFlow();
    }
  };

  const handleJumpToFeedbackDesk = () => {
    soundManager.playTone(620, 0.05);
    setActiveDeskTab('community-feedback');
    requestAnimationFrame(() => {
      studioDeskRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };

  const handleSubmitFeedback = (e: React.FormEvent) => {
    e.preventDefault();
    setFbError(null);
    setFbSuccess(false);
    if (!isAuthenticated) {
      onOpenAuthModal();
      return;
    }
    if (!isMember) {
      openUnlockFlow();
      return;
    }
    if (cooldownActive) {
      setFbError('One submission per day keeps the lounge high-signal. Come back tomorrow.');
      return;
    }
    if (!fbTitle.trim() || !isValidHttpUrl(fbUrl)) {
      setFbError('Add a title and a valid link (SoundCloud, YouTube, Drive, Instagram, etc.).');
      return;
    }
    const post: LocalFeedbackPost = {
      id: `fb-${Date.now()}`,
      author: userDisplayName,
      title: fbTitle.trim().slice(0, 90),
      url: fbUrl.trim(),
      note: fbNote.trim().slice(0, 280),
      createdAt: Date.now(),
    };
    const next = [post, ...feedbackPosts].slice(0, 50);
    setFeedbackPosts(next);
    try {
      localStorage.setItem(FEEDBACK_STORAGE_KEY, JSON.stringify(next));
    } catch {}
    soundManager.playTone(820, 0.06);
    setFbTitle('');
    setFbUrl('');
    setFbNote('');
    setFbSuccess(true);
  };

  const hasCustomName =
    isAuthenticated &&
    Boolean(userDisplayName) &&
    !userDisplayName.toLowerCase().includes('patron member');

  return (
    <div className="relative w-full max-w-7xl mx-auto space-y-8 sm:space-y-10 pb-6 transform-gpu">
      {/* ===================================================================== */}
      {/* 1. VIP WELCOME & LOUNGE STATUS HEADER                                 */}
      {/* ===================================================================== */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0b1224] via-[#060a14] to-[#0a0816] border border-amber-400/25 p-5 sm:p-8 lg:p-10 shadow-[0_0_50px_rgba(0,0,0,0.65)] space-y-7">
        {/* Specular top hairline & soft ambient glows */}
        <div className="absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-amber-300/70 to-transparent pointer-events-none" />
        <div
          className="absolute inset-0 opacity-[0.03] pointer-events-none"
          style={{
            backgroundImage:
              'linear-gradient(#38bdf8 1px, transparent 1px), linear-gradient(90deg, #38bdf8 1px, transparent 1px)',
            backgroundSize: '36px 36px',
          }}
        />
        <div className="absolute -top-28 -right-24 w-72 h-72 rounded-full bg-amber-500/12 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-28 -left-24 w-72 h-72 rounded-full bg-cyan-500/10 blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-start lg:justify-between gap-5">
          <div className="space-y-3.5 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/12 border border-amber-400/35 text-amber-200 text-[10.5px] font-mono font-bold tracking-wider uppercase">
                <Crown className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                PIONEER LOUNGE · VIP MEMBER HUB
              </span>
              {isMember ? (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-950/80 border border-emerald-400/45 text-emerald-300 text-[10.5px] font-mono font-bold tracking-wider uppercase">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  PIONEER MEMBER · ACTIVE ACCESS
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/[0.05] border border-white/15 text-white/75 text-[10.5px] font-mono font-semibold tracking-wider uppercase">
                  <Lock className="w-3 h-3 text-amber-300 shrink-0" />
                  VIP VAULT PREVIEW
                </span>
              )}
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-cyan-950/70 border border-cyan-400/30 text-cyan-300 text-[10px] font-mono font-semibold tracking-wider uppercase">
                <Sparkles className="w-3 h-3 shrink-0" />
                VIP VAULT ACCESS
              </span>
            </div>

            <div className="space-y-2">
              {hasCustomName && (
                <p className="text-xs font-mono text-cyan-300/90 tracking-wide">
                  Welcome back, <span className="text-white font-bold">{userDisplayName}</span>
                </p>
              )}
              <h1 className="text-2xl sm:text-4xl lg:text-[42px] font-display font-black text-white tracking-tight leading-[1.12]">
                Welcome to the{' '}
                <span className="bg-gradient-to-r from-amber-200 via-white to-cyan-300 bg-clip-text text-transparent">
                  Pioneer Lounge
                </span>
              </h1>
              <p className="text-sm sm:text-base text-white/75 font-sans leading-relaxed max-w-2xl">
                {LOUNGE_WELCOME.subtitle}
              </p>
            </div>
          </div>

          {/* Right Status / Direct Vault Shortcut */}
          <div className="shrink-0 flex flex-wrap items-center gap-2.5 lg:flex-col lg:items-end">
            <button
              type="button"
              onClick={() => handleOpenVaultFolder('root')}
              className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/45 text-cyan-100 text-xs font-mono font-bold tracking-wide transition-colors cursor-pointer"
            >
              <FolderOpen className="w-4 h-4 text-cyan-300 shrink-0" />
              <span>Open Drive Asset Vault</span>
              <ArrowRight className="w-3.5 h-3.5 shrink-0" />
            </button>
            <span className="text-[10.5px] font-mono text-white/45 tracking-wide">
              Curated async sanctuary · Launches Jan 9, 2027
            </span>
          </div>
        </div>

        {/* Subtle Non-Member Access Bar (Zero pricing tables or checkout clutter inside the Lounge) */}
        {!isMember && (
          <div className="relative z-10 rounded-2xl bg-gradient-to-r from-amber-950/35 via-[#0b1020]/90 to-[#080c18]/90 border border-amber-400/30 p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-start gap-3 min-w-0">
              <span className="w-9 h-9 rounded-xl bg-amber-400/12 border border-amber-400/35 flex items-center justify-center shrink-0 mt-0.5">
                <Lock className="w-4 h-4 text-amber-300" />
              </span>
              <div className="space-y-0.5 min-w-0">
                <div className="text-xs font-mono font-bold uppercase tracking-wider text-amber-200">
                  Pioneer Membership Required for Full Vault Access
                </div>
                <p className="text-xs sm:text-[13px] text-white/70 font-sans leading-relaxed">
                  Explore everything waiting inside the Pioneer Lounge below. Sign in with your member account or request access through the official unlock flow.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              {!isAuthenticated && (
                <button
                  type="button"
                  onClick={onOpenAuthModal}
                  className="min-h-[42px] px-4 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 text-white text-xs font-mono font-bold transition-colors cursor-pointer"
                >
                  Sign In
                </button>
              )}
              <button
                type="button"
                onClick={openUnlockFlow}
                className="inline-flex items-center justify-center gap-2 min-h-[42px] px-4 py-2 rounded-xl bg-gradient-to-r from-amber-300 via-amber-400 to-yellow-300 hover:from-amber-200 hover:to-yellow-200 text-black text-xs font-mono font-extrabold tracking-wide shadow-[0_0_24px_rgba(245,158,11,0.28)] transition-all cursor-pointer"
              >
                <Crown className="w-3.5 h-3.5 shrink-0" />
                <span>Unlock Pioneer Access</span>
                <ArrowRight className="w-3.5 h-3.5 shrink-0" />
              </button>
            </div>
          </div>
        )}

        {/* 4 Lounge Principles — Compact, Balanced Pillars */}
        <div className="relative z-10 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
          {LOUNGE_WELCOME.principles.map((p) => {
            const Icon = PRINCIPLE_ICONS[p.icon];
            return (
              <div
                key={p.number}
                className="rounded-2xl bg-white/[0.025] border border-white/10 hover:border-white/20 p-4 transition-colors flex flex-col gap-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="w-8 h-8 rounded-lg bg-white/[0.05] border border-white/10 flex items-center justify-center text-cyan-300 shrink-0">
                    <Icon className="w-4 h-4" />
                  </span>
                  <span className="text-[10px] font-mono font-bold tracking-widest text-white/35">
                    {p.number}
                  </span>
                </div>
                <h2 className="text-xs sm:text-[13px] font-display font-bold text-white tracking-wide">
                  {p.title}
                </h2>
                <p className="text-[11.5px] sm:text-xs text-white/60 font-sans leading-relaxed">
                  {p.description}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* ===================================================================== */}
      {/* 2. EXCLUSIVE VAULT & STUDIO DROPS                                     */}
      {/* ===================================================================== */}
      <section className="space-y-4 sm:space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 px-1">
          <div className="space-y-1">
            <span className="text-[10.5px] font-mono font-bold tracking-[0.18em] text-cyan-300 uppercase">
              01 · EXCLUSIVE VAULT &amp; STUDIO DROPS
            </span>
            <h2 className="text-xl sm:text-2xl font-display font-extrabold text-white tracking-tight">
              What Unlocks Inside Your Pioneer Vault
            </h2>
            <p className="text-xs sm:text-sm text-white/60 font-sans max-w-2xl">
              Every core creative asset from the Sillow Mill studio — organized cleanly, updated monthly, and permanently accessible inside your member vault.
            </p>
          </div>
          <button
            type="button"
            onClick={() => handleOpenVaultFolder('root')}
            className="self-start sm:self-auto inline-flex items-center gap-1.5 text-xs font-mono font-bold text-cyan-300 hover:text-cyan-200 transition-colors cursor-pointer shrink-0"
          >
            <span>Browse All 5 Vault Folders</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
          {EXCLUSIVE_STUDIO_DROPS.map((item) => {
            const Icon = STUDIO_DROP_ICONS[item.icon];
            const style = ACCENT_STYLES[item.accent];
            return (
              <article
                key={item.id}
                className={`group relative overflow-hidden rounded-2xl bg-[#070b15] border ${style.border} p-5 sm:p-6 transition-all duration-200 flex flex-col justify-between gap-5`}
              >
                <div
                  className={`absolute inset-0 bg-gradient-to-br ${style.glow} opacity-80 pointer-events-none`}
                />

                <div className="relative z-10 space-y-4">
                  {/* Top Row: Icon + Status Pills */}
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <span
                      className={`w-11 h-11 rounded-xl border ${style.iconBg} flex items-center justify-center shrink-0`}
                    >
                      <Icon className={`w-5 h-5 ${style.iconText}`} />
                    </span>

                    <div className="flex flex-wrap items-center justify-end gap-1.5">
                      <span
                        className={`text-[9.5px] font-mono font-bold tracking-wider uppercase px-2.5 py-1 rounded-full border ${style.pill}`}
                      >
                        {item.statusPill}
                      </span>
                      <span className="text-[9.5px] font-mono font-semibold tracking-wider uppercase px-2.5 py-1 rounded-full bg-white/[0.04] border border-white/10 text-white/65">
                        {item.cadencePill}
                      </span>
                    </div>
                  </div>

                  {/* Title & Description */}
                  <div className="space-y-1.5">
                    <div className="text-[10px] font-mono font-bold tracking-[0.16em] text-white/45 uppercase">
                      {item.tagline}
                    </div>
                    <h3 className="text-base sm:text-lg font-display font-extrabold text-white tracking-wide leading-snug">
                      {item.title}
                    </h3>
                    <p className="text-xs sm:text-[13px] text-white/68 font-sans leading-relaxed">
                      {item.description}
                    </p>
                  </div>

                  {/* Clean Highlights */}
                  <ul className="space-y-1.5 pt-1">
                    {item.highlights.map((hl) => (
                      <li
                        key={hl}
                        className="flex items-start gap-2 text-xs text-white/75 font-sans leading-snug"
                      >
                        <Check className={`w-3.5 h-3.5 shrink-0 mt-0.5 ${style.bullet}`} />
                        <span>{hl}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Footer Action */}
                <div className="relative z-10 pt-3 border-t border-white/10">
                  <button
                    type="button"
                    onClick={() => handleOpenVaultFolder(item.vaultFolderId)}
                    className={`w-full min-h-[44px] px-4 py-2.5 rounded-xl border text-xs font-mono font-bold flex items-center justify-between gap-2 transition-colors cursor-pointer ${style.button}`}
                  >
                    <span className="flex items-center gap-2 truncate">
                      <FolderOpen className="w-4 h-4 shrink-0" />
                      <span className="truncate">{item.actionLabel}</span>
                    </span>
                    <ArrowRight className="w-4 h-4 shrink-0 transition-transform group-hover:translate-x-0.5" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* ===================================================================== */}
      {/* 3. MONTHLY DROP ROADMAP (4-WEEK TIMELINE · JANUARY 2027 & BEYOND)     */}
      {/* ===================================================================== */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-b from-[#080d1a] to-[#050811] border border-cyan-500/20 p-5 sm:p-7 lg:p-8 space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-3">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 text-[10.5px] font-mono font-bold tracking-[0.18em] text-amber-300 uppercase">
              <CalendarClock className="w-3.5 h-3.5" />
              <span>02 · MONTHLY DROP ROADMAP</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-display font-extrabold text-white tracking-tight">
              January 2027 Launch Timeline &amp; Beyond
            </h2>
            <p className="text-xs sm:text-sm text-white/60 font-sans max-w-2xl">
              Four focused weekly releases kicking off on January 9, 2027 — followed by a curated monthly drop rhythm throughout the year.
            </p>
          </div>
          <span className="self-start md:self-auto inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-amber-950/60 border border-amber-400/35 text-amber-200 text-[10.5px] font-mono font-bold tracking-wider whitespace-nowrap">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-300" />
            LAUNCHES JAN 9, 2027
          </span>
        </div>

        {/* 4-Week Timeline Grid */}
        <div className="relative">
          {/* Desktop timeline connector rail */}
          <div
            aria-hidden="true"
            className="hidden xl:block absolute top-[26px] left-8 right-8 h-px bg-gradient-to-r from-cyan-400/40 via-amber-300/40 to-emerald-400/40 pointer-events-none"
          />

          <ol className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 relative z-10">
            {DROP_SCHEDULE.map((drop) => {
              const Icon = ROADMAP_ICONS[drop.kind];
              const live = isDropLive(drop, now);
              return (
                <li
                  key={drop.id}
                  className="rounded-2xl bg-[#070b15]/95 border border-white/10 hover:border-cyan-400/35 p-4 sm:p-5 flex flex-col justify-between gap-4 transition-colors"
                >
                  <div className="space-y-3.5">
                    {/* Top Week Node + Badge */}
                    <div className="flex items-center justify-between gap-2">
                      <span className="w-9 h-9 rounded-xl bg-[#0c1428] border border-cyan-400/35 flex items-center justify-center text-cyan-300 shrink-0 shadow-[0_0_16px_rgba(34,211,238,0.12)]">
                        <Icon className="w-4 h-4" />
                      </span>
                      <span className="px-2.5 py-1 rounded-full bg-amber-400/12 border border-amber-400/35 text-amber-200 text-[10px] font-mono font-extrabold tracking-wider whitespace-nowrap">
                        {drop.weekBadge}
                      </span>
                    </div>

                    {/* Title & Details */}
                    <div className="space-y-1.5">
                      <div className="text-[10px] font-mono font-semibold text-cyan-300/80 uppercase tracking-wider">
                        {drop.subtitle}
                      </div>
                      <h3 className="text-sm sm:text-[15px] font-display font-bold text-white leading-snug">
                        {drop.title}
                      </h3>
                      <p className="text-xs text-white/60 font-sans leading-relaxed">
                        {drop.description}
                      </p>
                    </div>
                  </div>

                  {/* Bottom Status / Vault Shortcut */}
                  <div className="pt-3 border-t border-white/10 flex items-center justify-between gap-2">
                    <span
                      className={`text-[10px] font-mono font-bold uppercase tracking-wider ${
                        live ? 'text-emerald-300' : 'text-white/45'
                      }`}
                    >
                      {live ? 'LIVE IN VAULT' : `UNLOCKS ${formatDate(drop.releaseDate)}`}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleOpenRoadmapDrop(drop)}
                      className="inline-flex items-center gap-1 text-[11px] font-mono font-bold text-cyan-300 hover:text-cyan-200 transition-colors cursor-pointer shrink-0"
                    >
                      <span>Vault</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>

        {/* Ongoing Monthly Cadence Strip */}
        <div className="rounded-2xl bg-white/[0.025] border border-white/10 px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2.5 text-white/75 font-sans">
            <Sparkles className="w-4 h-4 text-amber-300 shrink-0" />
            <span>
              <strong className="text-white">Continuing Every Month:</strong> Fresh acapella stems, studio breakdowns, unreleased visual sketches &amp; private Pioneer sessions added straight to your Vault.
            </span>
          </div>
          <span className="text-[10.5px] font-mono text-cyan-300/80 font-semibold whitespace-nowrap shrink-0">
            PERMANENT VAULT ARCHIVE
          </span>
        </div>
      </section>

      {/* ===================================================================== */}
      {/* 4. COMMUNITY PULSE & DIRECT MEMBER ACTIONS                            */}
      {/* ===================================================================== */}
      <section className="space-y-4 sm:space-y-5">
        <div className="space-y-1 px-1">
          <span className="text-[10.5px] font-mono font-bold tracking-[0.18em] text-purple-300 uppercase">
            03 · COMMUNITY PULSE &amp; MEMBER ACTIONS
          </span>
          <h2 className="text-xl sm:text-2xl font-display font-extrabold text-white tracking-tight">
            Create, Preview &amp; Shape Äkinoya Together
          </h2>
          <p className="text-xs sm:text-sm text-white/60 font-sans max-w-2xl">
            Three focused pillars designed for meaningful creative participation — directly connected to the rest of the Community Hub.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-5">
          {/* Pillar 1: Co-Creation & Lore */}
          <div className="group rounded-2xl bg-gradient-to-b from-[#0b1022] to-[#060913] border border-amber-400/25 hover:border-amber-400/50 p-5 sm:p-6 flex flex-col justify-between gap-5 transition-all duration-200">
            <div className="space-y-3.5">
              <div className="flex items-center justify-between">
                <span className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-400/35 flex items-center justify-center text-amber-300">
                  <Vote className="w-5 h-5" />
                </span>
                <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-amber-200/80 px-2.5 py-0.5 rounded-full bg-amber-500/10 border border-amber-400/25">
                  CANON &amp; VOTING
                </span>
              </div>
              <div className="space-y-1.5">
                <h3 className="text-base sm:text-lg font-display font-extrabold text-white">
                  Co-Creation &amp; Lore
                </h3>
                <p className="text-xs sm:text-[13px] text-white/65 font-sans leading-relaxed">
                  Influence the evolving Äkinoya storyline, follow the Syndicate Timeline, and cast governance votes on official universe lore milestones.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                soundManager.playTone(620, 0.05);
                onNavigateToGovernance?.();
              }}
              className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-amber-500/12 hover:bg-amber-500/22 border border-amber-400/35 text-amber-100 text-xs font-mono font-bold flex items-center justify-between gap-2 transition-colors cursor-pointer"
            >
              <span>Open Lore &amp; Governance</span>
              <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
            </button>
          </div>

          {/* Pillar 2: Early Track & Visual Previews */}
          <div className="group rounded-2xl bg-gradient-to-b from-[#0b1022] to-[#060913] border border-cyan-400/25 hover:border-cyan-400/50 p-5 sm:p-6 flex flex-col justify-between gap-5 transition-all duration-200">
            <div className="space-y-3.5">
              <div className="flex items-center justify-between">
                <span className="w-10 h-10 rounded-xl bg-cyan-500/15 border border-cyan-400/35 flex items-center justify-center text-cyan-300">
                  <Globe2 className="w-5 h-5" />
                </span>
                <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-cyan-200/80 px-2.5 py-0.5 rounded-full bg-cyan-500/10 border border-cyan-400/25">
                  EARLY PREVIEWS
                </span>
              </div>
              <div className="space-y-1.5">
                <h3 className="text-base sm:text-lg font-display font-extrabold text-white">
                  Early Track &amp; Visual Previews
                </h3>
                <p className="text-xs sm:text-[13px] text-white/65 font-sans leading-relaxed">
                  Inspect Pioneer worlds, watch cinematic trailers and 4K planetary visualizers, and support standout Nomadic Planets across the galaxy.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                soundManager.playTone(620, 0.05);
                onNavigateToPlanets?.();
              }}
              className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-cyan-500/12 hover:bg-cyan-500/22 border border-cyan-400/35 text-cyan-100 text-xs font-mono font-bold flex items-center justify-between gap-2 transition-colors cursor-pointer"
            >
              <span>Explore Nomadic Planets</span>
              <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
            </button>
          </div>

          {/* Pillar 3: Direct Studio Feedback */}
          <div className="group rounded-2xl bg-gradient-to-b from-[#0b1022] to-[#060913] border border-purple-400/25 hover:border-purple-400/50 p-5 sm:p-6 flex flex-col justify-between gap-5 transition-all duration-200">
            <div className="space-y-3.5">
              <div className="flex items-center justify-between">
                <span className="w-10 h-10 rounded-xl bg-purple-500/15 border border-purple-400/35 flex items-center justify-center text-purple-300">
                  <MessagesSquare className="w-5 h-5" />
                </span>
                <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-purple-200/80 px-2.5 py-0.5 rounded-full bg-purple-500/10 border border-purple-400/25">
                  WEEKLY REVIEW
                </span>
              </div>
              <div className="space-y-1.5">
                <h3 className="text-base sm:text-lg font-display font-extrabold text-white">
                  Direct Studio Feedback
                </h3>
                <p className="text-xs sm:text-[13px] text-white/65 font-sans leading-relaxed">
                  Submit your remixes, vocal edits, or visual studies for Odi&apos;s curated weekly studio review. Standout creations get pinned in the Lounge.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleJumpToFeedbackDesk}
              className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-purple-500/12 hover:bg-purple-500/22 border border-purple-400/35 text-purple-100 text-xs font-mono font-bold flex items-center justify-between gap-2 transition-colors cursor-pointer"
            >
              <span>Open Studio Feedback Desk</span>
              <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
            </button>
          </div>
        </div>
      </section>

      {/* ===================================================================== */}
      {/* 5. STUDIO DISPATCHES & FEEDBACK DESK (ASYNC MEMBER SPACE)             */}
      {/* ===================================================================== */}
      <section
        ref={studioDeskRef}
        className="rounded-3xl bg-[#060a14] border border-white/10 p-5 sm:p-7 space-y-5"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-4">
          <div className="space-y-0.5">
            <span className="text-[10px] font-mono font-bold tracking-[0.18em] text-cyan-300/85 uppercase flex items-center gap-1.5">
              <Compass className="w-3.5 h-3.5" />
              STUDIO DESK · ASYNC CHANNELS
            </span>
            <h2 className="text-base sm:text-lg font-display font-bold text-white">
              Dispatches &amp; Weekly Remix Feedback
            </h2>
          </div>

          <div
            className="inline-flex p-1 rounded-xl bg-black/60 border border-white/10 self-start sm:self-auto"
            role="tablist"
            aria-label="Studio Desk views"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeDeskTab === 'announcements'}
              onClick={() => {
                soundManager.playTone(580, 0.04);
                setActiveDeskTab('announcements');
              }}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-mono font-bold transition-colors cursor-pointer min-h-[38px] ${
                activeDeskTab === 'announcements'
                  ? 'bg-cyan-500/20 text-cyan-100 border border-cyan-400/40'
                  : 'text-white/55 hover:text-white border border-transparent'
              }`}
            >
              <Megaphone className="w-3.5 h-3.5" />
              <span>Dispatches</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeDeskTab === 'community-feedback'}
              onClick={() => {
                soundManager.playTone(580, 0.04);
                setActiveDeskTab('community-feedback');
              }}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-mono font-bold transition-colors cursor-pointer min-h-[38px] ${
                activeDeskTab === 'community-feedback'
                  ? 'bg-purple-500/20 text-purple-100 border border-purple-400/40'
                  : 'text-white/55 hover:text-white border border-transparent'
              }`}
            >
              <MessagesSquare className="w-3.5 h-3.5" />
              <span>Feedback Desk</span>
            </button>
          </div>
        </div>

        {/* Dispatches Tab */}
        {activeDeskTab === 'announcements' && (
          <div className="space-y-3">
            {sortedAnnouncements.map((a) => (
              <article
                key={a.id}
                className="p-4 sm:p-5 rounded-2xl bg-white/[0.025] border border-white/10 space-y-2"
              >
                <div className="flex flex-wrap items-center gap-2 text-[10.5px] font-mono">
                  <span className="px-2.5 py-0.5 rounded-full bg-amber-400/15 border border-amber-400/35 text-amber-200 font-bold">
                    ODI SELIS
                  </span>
                  <span className="text-white/45">{formatDate(a.date)}</span>
                  {a.pinned && (
                    <span className="inline-flex items-center gap-1 text-cyan-300 font-semibold">
                      <Pin className="w-3 h-3" /> PINNED
                    </span>
                  )}
                </div>
                <h3 className="text-sm sm:text-base font-display font-bold text-white">{a.title}</h3>
                <p className="text-xs sm:text-sm text-white/70 font-sans leading-relaxed">{a.body}</p>
              </article>
            ))}
          </div>
        )}

        {/* Direct Studio Feedback Tab */}
        {activeDeskTab === 'community-feedback' && (
          <div className="space-y-5">
            {FEATURED_FEEDBACK.length > 0 && (
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <Pin className="w-4 h-4 text-amber-300" />
                  <span className="text-xs font-mono font-bold tracking-wider text-amber-300 uppercase">
                    Pinned by Odi
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {FEATURED_FEEDBACK.map((f) => (
                    <a
                      key={f.id}
                      href={f.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-4 rounded-xl bg-amber-950/20 border border-amber-400/30 hover:border-amber-300/60 transition-colors space-y-1"
                    >
                      <div className="text-[10.5px] font-mono text-amber-300 font-bold">{f.author}</div>
                      <div className="text-sm font-bold text-white flex items-center gap-1.5">
                        {f.title}
                        <ExternalLink className="w-3.5 h-3.5 text-white/50" />
                      </div>
                      {f.note && <p className="text-xs text-white/65 font-sans">{f.note}</p>}
                    </a>
                  ))}
                </div>
              </div>
            )}

            <form
              onSubmit={handleSubmitFeedback}
              className="p-4 sm:p-5 rounded-2xl bg-white/[0.025] border border-white/10 space-y-3.5"
            >
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="text-xs font-mono font-bold tracking-wider text-cyan-300 uppercase flex items-center gap-2">
                  <Send className="w-4 h-4" /> Share Your Remix or Creation
                </span>
                <span className="text-[10.5px] font-mono text-white/45">
                  1 submission per day · reviewed weekly
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  value={fbTitle}
                  onChange={(e) => setFbTitle(e.target.value)}
                  maxLength={90}
                  placeholder="Title, e.g. 'Don't Need – Ambient Remix'"
                  disabled={!isMember}
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-black/60 border border-white/10 focus:border-cyan-400/60 outline-none text-sm text-white placeholder:text-white/35 disabled:opacity-50"
                />
                <div className="relative">
                  <Link2 className="w-4 h-4 text-white/35 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="url"
                    value={fbUrl}
                    onChange={(e) => setFbUrl(e.target.value)}
                    placeholder="https://soundcloud.com/..."
                    disabled={!isMember}
                    className="w-full min-h-[44px] pl-9 pr-3.5 rounded-xl bg-black/60 border border-white/10 focus:border-cyan-400/60 outline-none text-sm text-white placeholder:text-white/35 disabled:opacity-50"
                  />
                </div>
              </div>
              <textarea
                value={fbNote}
                onChange={(e) => setFbNote(e.target.value)}
                maxLength={280}
                rows={2}
                placeholder="Short note: what did you make, and what feedback would help most? (optional)"
                disabled={!isMember}
                className="w-full px-3.5 py-2.5 rounded-xl bg-black/60 border border-white/10 focus:border-cyan-400/60 outline-none text-sm text-white placeholder:text-white/35 resize-none disabled:opacity-50"
              />
              {fbError && <p className="text-xs font-mono text-amber-300">{fbError}</p>}
              {fbSuccess && (
                <p className="text-xs font-mono text-emerald-300">
                  Submitted. Odi reviews new creations every week.
                </p>
              )}
              {isMember ? (
                <button
                  type="submit"
                  disabled={cooldownActive}
                  className="w-full sm:w-auto min-h-[44px] px-5 rounded-xl bg-cyan-500 hover:bg-cyan-400 disabled:bg-white/10 disabled:text-white/40 text-black text-xs font-mono font-extrabold flex items-center justify-center gap-2 cursor-pointer disabled:cursor-not-allowed transition-colors"
                >
                  <Send className="w-4 h-4" />
                  {cooldownActive ? 'Next submission available tomorrow' : 'Submit for Weekly Studio Review'}
                </button>
              ) : (
                <div className="flex flex-wrap items-center gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={openUnlockFlow}
                    className="inline-flex items-center justify-center gap-2 min-h-[42px] px-4 py-2 rounded-xl bg-amber-400/15 hover:bg-amber-400/25 border border-amber-400/40 text-amber-200 text-xs font-mono font-bold transition-colors cursor-pointer"
                  >
                    <Lock className="w-3.5 h-3.5" />
                    <span>Pioneer Membership Required to Submit</span>
                  </button>
                </div>
              )}
            </form>

            <div className="space-y-3">
              {feedbackPosts.length === 0 ? (
                <div className="p-6 rounded-2xl border border-dashed border-white/10 text-center text-xs font-mono text-white/45">
                  No community submissions yet. Be the first Pioneer to share a remix or creation.
                </div>
              ) : (
                feedbackPosts.map((p) => (
                  <article
                    key={p.id}
                    className="p-4 rounded-xl bg-white/[0.025] border border-white/10 space-y-1.5"
                  >
                    <div className="flex flex-wrap items-center gap-2 text-[10.5px] font-mono">
                      <span className="text-cyan-300 font-bold">{p.author}</span>
                      <span className="text-white/40">
                        {new Date(p.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}
                      </span>
                    </div>
                    <a
                      href={p.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm font-bold text-white hover:text-cyan-200 inline-flex items-center gap-1.5"
                    >
                      {p.title}
                      <ExternalLink className="w-3.5 h-3.5 text-white/50" />
                    </a>
                    {p.note && <p className="text-xs text-white/65 font-sans leading-relaxed">{p.note}</p>}
                  </article>
                ))
              )}
            </div>
          </div>
        )}
      </section>
    </div>
  );
};

export default PioneerLounge;
