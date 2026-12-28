/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowLeft,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Check,
  Copy,
  Sparkles,
  Mail,
  Send,
  Layers,
  Film,
  Compass,
  Clock,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  Maximize2,
  Play,
  Lock,
  ShieldCheck,
  BadgeCheck,
  Wallet,
  X,
} from 'lucide-react';
import { soundManager } from '../utils/audio';
import { useAuth } from '../context/AuthContext';
import { SiteFooter, type FooterNavRoute } from './SiteFooter';
import servicesBg2Mobile from '../assets/images/services/services_bg_2_640.webp';
import servicesBg2Small from '../assets/images/services/services_bg_2_1080.webp';
import servicesBg2Large from '../assets/images/services/services_bg_2_1800.webp';
import servicesBg1Mobile from '../assets/images/services/services_bg_1_640.webp';
import servicesBg1Small from '../assets/images/services/services_bg_1_960.webp';
import servicesBg1Large from '../assets/images/services/services_bg_1_1600.webp';
import servicesBg3Mobile from '../assets/images/services/services_bg_3_640.webp';
import servicesBg3Small from '../assets/images/services/services_bg_3_960.webp';
import servicesBg3Large from '../assets/images/services/services_bg_3_1600.webp';
import creatorMilPortrait480 from '../assets/images/services/creator_mil_portrait_480.webp';
import creatorMilPortrait800 from '../assets/images/services/creator_mil_portrait_800.webp';

export type ServicePackageOption =
  | 'World-Building & Visual Direction (From €450)'
  | 'Release Content Engine (From €850)'
  | 'Complete Visual Release Production (From €1,950)'
  | 'Custom Inquiry';

export type TimelineOption = 'Flexible' | 'Within 1 month' | '1–3 months' | 'Urgent';

interface ServiceTier {
  id: string;
  badge: string;
  topPill?: string;
  title: string;
  priceAmount: string;
  priceTerm: string;
  packageValue: Exclude<ServicePackageOption, 'Custom Inquiry'>;
  description: string;
  bullets: string[];
  ctaLabel: string;
  popular?: boolean;
  icon: 'compass' | 'layers' | 'film';
}

interface TrustItem {
  id: string;
  title: string;
  description: string;
  icon: 'lock' | 'shield' | 'badge' | 'wallet';
}

const STUDIO_EMAIL = 'Odi@sillowmill.com';

const SERVICE_TIERS: ServiceTier[] = [
  {
    id: 'direction',
    badge: 'PHASE 01 • DIRECTION',
    title: 'World-Building & Visual Direction',
    priceAmount: 'From €450',
    priceTerm: 'One-Off Blueprint',
    packageValue: 'World-Building & Visual Direction (From €450)',
    description:
      'Complete creative direction for your release or brand. Includes visual identity, character consistency sheets, storyline arc, and a structured rollout blueprint across long-form and short-form formats.',
    bullets: [
      'Visual Universe & Style Bible',
      'Character & Environment Reference Sheets',
      'Track-by-Track Storyline & Transition Map',
      '100% Credited Toward Full Production if You Upgrade',
    ],
    ctaLabel: 'Select Blueprint',
    icon: 'compass',
  },
  {
    id: 'content-engine',
    topPill: 'MOST POPULAR FOR RELEASES',
    badge: 'PHASE 02 • SHORT-FORM & LYRICS',
    title: 'Release Content Engine',
    priceAmount: 'From €850',
    priceTerm: 'Per Release Batch',
    packageValue: 'Release Content Engine (From €850)',
    description:
      'High-consistency short-form reels, animated lyric videos, and atmospheric loops engineered for tight pacing, locked character identity, and zero hidden credit fees.',
    bullets: [
      '30+ Character-Locked Short-Form Reels',
      'Custom Animated Lyric Visuals',
      '2 Dedicated Revision Rounds Included',
      'All-In Production & Quality Management',
    ],
    ctaLabel: 'Select Content Engine',
    popular: true,
    icon: 'layers',
  },
  {
    id: 'full-release',
    badge: 'FULL ECOSYSTEM • END-TO-END',
    title: 'Complete Visual Release Production',
    priceAmount: 'From €1,950',
    priceTerm: '50/50 Milestone Split',
    packageValue: 'Complete Visual Release Production (From €1,950)',
    description:
      'End-to-end creative direction and executive production—combining continuous cinematic visualizers, seamless track-to-track transitions, and a full short-form launch batch.',
    bullets: [
      'Continuous Long-Form Visualizer Sequence',
      'Full Short-Form & Lyric Video Ecosystem',
      'Audio/Visual Sync & Aspect-Ratio Direction',
      '50% Upfront / 50% on Final Delivery',
    ],
    ctaLabel: 'Book Full Release',
    icon: 'film',
  },
];

const ARTIST_TRUST_ITEMS: TrustItem[] = [
  {
    id: 'confidential',
    title: '100% Unreleased-Safe & Confidential',
    description:
      'Your demos, lyrics, and concepts stay strictly private (NDA available on request) and are never shared or reused.',
    icon: 'lock',
  },
  {
    id: 'ownership',
    title: '100% Artist Ownership',
    description:
      'Full commercial rights to all delivered visualizers, reels, and world assets across YouTube, Spotify, and socials.',
    icon: 'shield',
  },
  {
    id: 'transparent-pricing',
    title: 'Transparent, All-In Pricing',
    description:
      'No surprise render charges or hidden credit fees—every milestone and revision round is agreed upfront.',
    icon: 'badge',
  },
  {
    id: 'payment-split',
    title: 'Fair 50/50 Payment Split',
    description:
      'Start production with 50% upfront and pay the remaining 50% only when your final masters are ready.',
    icon: 'wallet',
  },
];

const PACKAGE_OPTIONS: Array<{
  value: ServicePackageOption;
  label: string;
  priceTag: string;
}> = [
  {
    value: 'World-Building & Visual Direction (From €450)',
    label: 'World-Building & Visual Direction',
    priceTag: 'From €450',
  },
  {
    value: 'Release Content Engine (From €850)',
    label: 'Release Content Engine',
    priceTag: 'From €850',
  },
  {
    value: 'Complete Visual Release Production (From €1,950)',
    label: 'Complete Visual Release Production',
    priceTag: 'From €1,950',
  },
  {
    value: 'Custom Inquiry',
    label: 'Custom Inquiry',
    priceTag: 'Tailored Scope',
  },
];

const TIMELINE_OPTIONS: TimelineOption[] = ['Flexible', 'Within 1 month', '1–3 months', 'Urgent'];

interface TierLightboxMedia {
  id: string;
  kind: 'image' | 'video';
  group: 'direction' | 'content-engine' | 'full-release';
  label: string;
  subtitle: string;
  src: string;
  poster?: string;
  alt: string;
  width: number;
  height: number;
}

const DIRECTION_CANVAS_MEDIA: TierLightboxMedia = {
  id: 'direction-canvas',
  kind: 'video',
  group: 'direction',
  label: '9:16 Direction & Canvas',
  subtitle: 'World-Building Atmospheric Motion Loop',
  src: '/videos/services/tier1-canvas-720p.mp4',
  poster: '/videos/services/tier1-canvas-poster.webp',
  alt: 'World-Building & Visual Direction 9:16 Canvas Loop',
  width: 720,
  height: 1280,
};

const DIRECTION_REFERENCE_SHEETS = [
  {
    id: 'character-sheet',
    kind: 'image' as const,
    group: 'direction' as const,
    label: 'Character Sheet',
    subtitle: 'Full Turnaround & Proportions Reference',
    src: '/videos/services/odi-character-sheet.webp',
    alt: 'Odi 2D Character Turnaround & Style Reference Sheet',
    width: 1080,
    height: 612,
    objectPosClass: 'object-top',
  },
  {
    id: 'storyboard-sheet',
    kind: 'image' as const,
    group: 'direction' as const,
    label: 'Storyboard',
    subtitle: 'Multi-Scene Visual Arc & Shot Blueprint',
    src: '/videos/services/storyboard-sheet.webp',
    alt: 'Äkinoya Multi-Scene Storyboard & Visual Direction Blueprint',
    width: 1080,
    height: 610,
    objectPosClass: 'object-center',
  },
] as const;

const CONTENT_ENGINE_CLIPS = [
  {
    id: 'reels',
    kind: 'video' as const,
    group: 'content-engine' as const,
    label: 'Reels / TikTok',
    subtitle: 'Character-Locked Vertical Short-Form Reel',
    src: '/videos/services/tier2-mil-720p.mp4',
    poster: '/videos/services/tier2-mil-poster.webp',
    alt: 'Reels / TikTok 9:16 preview',
    width: 720,
    height: 1280,
  },
  {
    id: 'shorts',
    kind: 'video' as const,
    group: 'content-engine' as const,
    label: 'Shorts Loop',
    subtitle: 'Seamless Atmospheric Character Loop',
    src: '/videos/services/tier2-sil-720p.mp4',
    poster: '/videos/services/tier2-sil-poster.webp',
    alt: 'Shorts Loop 9:16 preview',
    width: 720,
    height: 1280,
  },
  {
    id: 'lyric',
    kind: 'video' as const,
    group: 'content-engine' as const,
    label: 'Lyric Video',
    subtitle: 'Custom Animated Vertical Lyric Visual',
    src: '/videos/services/tier2-lyric-720p.mp4',
    poster: '/videos/services/tier2-lyric-poster.webp',
    alt: 'Lyric Video 9:16 preview',
    width: 720,
    height: 1280,
  },
] as const;

const FULL_RELEASE_HUB_MEDIA: TierLightboxMedia = {
  id: 'full-release-bingaa',
  kind: 'video',
  group: 'full-release',
  label: 'Bingäa Visualizer Loop',
  subtitle: 'Complete Visual Release Production · sillowmill.com',
  src: '/videos/services/tier3-bingaa-720p.mp4',
  poster: '/videos/services/tier3-bingaa-poster.webp',
  alt: 'Interactive Release Hub — Bingäa Visualizer Loop on sillowmill.com',
  width: 1280,
  height: 720,
};

const TIER_LIGHTBOX_GROUPS: Record<TierLightboxMedia['group'], readonly TierLightboxMedia[]> = {
  direction: [DIRECTION_CANVAS_MEDIA, ...DIRECTION_REFERENCE_SHEETS],
  'content-engine': CONTENT_ENGINE_CLIPS,
  'full-release': [FULL_RELEASE_HUB_MEDIA],
};

// 6-slot seamless circular track for 3 items with 2 visible at a time:
// idx 0: [Lyric, Reels] (clone of idx 3) | idx 1..3: real pairs | idx 4: [Reels, Shorts] (clone of idx 1)
const CONTENT_ENGINE_TRACK = [
  { ...CONTENT_ENGINE_CLIPS[2], trackKey: 'clone-head-lyric' },
  { ...CONTENT_ENGINE_CLIPS[0], trackKey: 'real-reels' },
  { ...CONTENT_ENGINE_CLIPS[1], trackKey: 'real-shorts' },
  { ...CONTENT_ENGINE_CLIPS[2], trackKey: 'real-lyric' },
  { ...CONTENT_ENGINE_CLIPS[0], trackKey: 'clone-tail-reels' },
  { ...CONTENT_ENGINE_CLIPS[1], trackKey: 'clone-tail-shorts' },
] as const;

interface TierPreviewVideoProps {
  src: string;
  poster: string;
  alt: string;
  width: number;
  height: number;
  accent?: 'cyan' | 'gold';
}

/**
 * Hardware-composited, intersection-aware looping media preview for Creative Services tier cards.
 * - Renders instant WebP poster underneath (CLS = 0, zero black flash at t = 0ms).
 * - Isolates each <video> on its own GPU compositor layer (translateZ(0), will-change-transform, backface-hidden).
 * - Auto-pauses when scrolled off-screen or tab is hidden; respects prefers-reduced-motion & Save-Data.
 * - Falls back cleanly to animated glassmorphic placeholder on error (zero 404 UI breakage).
 */
const TierPreviewVideo: React.FC<TierPreviewVideoProps> = React.memo(
  ({ src, poster, alt, width, height, accent = 'cyan' }) => {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const videoRef = useRef<HTMLVideoElement | null>(null);
    const isInViewRef = useRef(true);
    const [hasError, setHasError] = useState(false);
    const [prefersReducedMotion, setPrefersReducedMotion] = useState<boolean>(() => {
      if (typeof window === 'undefined' || !window.matchMedia) return false;
      return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    });
    const [isSaveData] = useState<boolean>(() => {
      if (typeof navigator === 'undefined') return false;
      const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
      return Boolean(conn?.saveData);
    });

    const suppressAutoplay = prefersReducedMotion || isSaveData;
    const suppressRef = useRef(suppressAutoplay);
    suppressRef.current = suppressAutoplay;

    useEffect(() => {
      if (typeof window === 'undefined' || !window.matchMedia) return;
      const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
      const onChange = () => setPrefersReducedMotion(mq.matches);
      onChange();
      mq.addEventListener?.('change', onChange);
      return () => mq.removeEventListener?.('change', onChange);
    }, []);

    useEffect(() => {
      const node = containerRef.current;
      const syncPlayback = () => {
        const video = videoRef.current;
        if (!video) return;
        if (!isInViewRef.current || suppressRef.current || hasError || document.hidden) {
          if (!video.paused) video.pause();
          return;
        }
        video.defaultMuted = true;
        video.muted = true;
        video.playsInline = true;
        if (video.paused) {
          video.play().catch(() => {});
        }
      };

      let observer: IntersectionObserver | null = null;
      if (node && typeof IntersectionObserver !== 'undefined') {
        observer = new IntersectionObserver(
          (entries) => {
            const entry = entries[0];
            if (!entry) return;
            isInViewRef.current = entry.isIntersecting;
            syncPlayback();
          },
          { rootMargin: '80px 320px', threshold: 0.05 }
        );
        observer.observe(node);
      } else {
        isInViewRef.current = true;
        syncPlayback();
      }

      document.addEventListener('visibilitychange', syncPlayback);
      return () => {
        observer?.disconnect();
        document.removeEventListener('visibilitychange', syncPlayback);
      };
    }, [src, suppressAutoplay, hasError]);

    return (
      <div
        ref={containerRef}
        className="relative w-full h-full overflow-hidden bg-[#040915]"
        style={{
          transform: 'translateZ(0)',
          WebkitTransform: 'translateZ(0)',
          contain: 'layout paint',
        }}
      >
        {/* Animated Glassmorphic Fallback Layer (always safe if network/video fails) */}
        <div
          aria-hidden="true"
          className={`absolute inset-0 bg-gradient-to-br ${
            accent === 'gold'
              ? 'from-amber-500/20 via-[#0a1020] to-orange-500/15'
              : 'from-cyan-500/20 via-[#071022] to-indigo-500/15'
          }`}
        />

        {/* Static WebP Fallback (Strictly when Reduced Motion / Save-Data suppresses video — never stacked over active video) */}
        {suppressAutoplay && !hasError && (
          <img
            src={poster}
            alt={alt}
            width={width}
            height={height}
            loading="lazy"
            decoding="async"
            draggable={false}
            onError={() => setHasError(true)}
            style={{
              transform: 'translateZ(0)',
              WebkitTransform: 'translateZ(0)',
              backfaceVisibility: 'hidden',
              WebkitBackfaceVisibility: 'hidden',
            }}
            className="service-media-target relative z-10 w-full h-full object-cover"
          />
        )}

        {/* Single Hardware-Composited Faststart Video Loop (Native Poster = Zero Duplicate Layer Flicker) */}
        {!suppressAutoplay && !hasError && (
          <video
            key={src}
            ref={(el) => {
              videoRef.current = el;
              if (el) {
                el.defaultMuted = true;
                el.muted = true;
                el.setAttribute('playsinline', '');
                el.setAttribute('webkit-playsinline', 'true');
              }
            }}
            src={src}
            poster={poster}
            autoPlay
            muted
            loop
            playsInline
            preload="auto"
            disablePictureInPicture
            disableRemotePlayback
            onError={() => setHasError(true)}
            style={{
              transform: 'translateZ(0)',
              WebkitTransform: 'translateZ(0)',
              willChange: 'transform',
              backfaceVisibility: 'hidden',
              WebkitBackfaceVisibility: 'hidden',
            }}
            className="service-media-target relative z-10 w-full h-full object-cover pointer-events-none"
          />
        )}
      </div>
    );
  }
);

TierPreviewVideo.displayName = 'TierPreviewVideo';

const EqualizerMicroBars: React.FC<{ colorClass?: string }> = ({ colorClass = 'bg-amber-300' }) => (
  <span aria-hidden="true" className="inline-flex items-end gap-[2.5px] h-3 shrink-0">
    {[0, 0.22, 0.42, 0.14].map((delay, i) => (
      <span
        key={i}
        style={{ animationDelay: `${delay}s` }}
        className={`service-eq-bar w-[2.5px] h-full rounded-full ${colorClass}`}
      />
    ))}
  </span>
);

export interface CreativeServicesPageProps {
  onBackToHub?: () => void;
  onExploreVisualizerHub?: () => void;
  onNavigateLegal?: (route: FooterNavRoute, path: string) => void;
}

export const CreativeServicesPage: React.FC<CreativeServicesPageProps> = ({
  onBackToHub,
  onExploreVisualizerHub,
  onNavigateLegal,
}) => {
  const { user, profile } = useAuth();

  const [name, setName] = useState<string>('');
  const [email, setEmail] = useState<string>('');
  const [selectedPackage, setSelectedPackage] = useState<ServicePackageOption>(
    'Release Content Engine (From €850)'
  );
  const [timeline, setTimeline] = useState<TimelineOption>('Flexible');
  const [description, setDescription] = useState<string>('');

  const [copiedEmail, setCopiedEmail] = useState(false);
  const [copiedBrief, setCopiedBrief] = useState(false);
  const [activeLightboxMedia, setActiveLightboxMedia] = useState<TierLightboxMedia | null>(null);
  const [contentEngineTrackIdx, setContentEngineTrackIdx] = useState<number>(1);
  const [contentEngineAnimated, setContentEngineAnimated] = useState<boolean>(true);
  const contentEngineTrackIdxRef = useRef<number>(1);
  const contentEngineLockRef = useRef<boolean>(false);
  const contentEnginePendingDirRef = useRef<-1 | 0 | 1>(0);
  const contentEngineFallbackTimerRef = useRef<number | null>(null);
  const contentEngineSnapRafRef = useRef<number>(0);
  const contentEngineTouchStartX = useRef<number | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitState, setSubmitState] = useState<{
    status: 'idle' | 'sent' | 'mailto';
    message?: string;
    mailtoHref?: string;
  }>({ status: 'idle' });

  const briefSectionRef = useRef<HTMLElement | null>(null);
  const nameInputRef = useRef<HTMLInputElement | null>(null);
  const tiersSectionRef = useRef<HTMLElement | null>(null);

  const contentEngineRealIndex = (((contentEngineTrackIdx - 1) % 3) + 3) % 3;

  const finishContentEngineSlide = () => {
    if (contentEngineFallbackTimerRef.current !== null) {
      window.clearTimeout(contentEngineFallbackTimerRef.current);
      contentEngineFallbackTimerRef.current = null;
    }
    if (!contentEngineLockRef.current) return;

    const idx = contentEngineTrackIdxRef.current;
    const snappedIdx = idx === 4 ? 1 : idx === 0 ? 3 : idx;

    if (snappedIdx !== idx) {
      contentEngineTrackIdxRef.current = snappedIdx;
      setContentEngineAnimated(false);
      setContentEngineTrackIdx(snappedIdx);

      contentEngineSnapRafRef.current = window.requestAnimationFrame(() => {
        contentEngineSnapRafRef.current = window.requestAnimationFrame(() => {
          setContentEngineAnimated(true);
          contentEngineLockRef.current = false;
          const queued = contentEnginePendingDirRef.current;
          contentEnginePendingDirRef.current = 0;
          if (queued !== 0) {
            stepContentEngine(queued);
          }
        });
      });
      return;
    }

    contentEngineLockRef.current = false;
    const queued = contentEnginePendingDirRef.current;
    contentEnginePendingDirRef.current = 0;
    if (queued !== 0) {
      stepContentEngine(queued);
    }
  };

  const stepContentEngine = (dir: 1 | -1) => {
    if (contentEngineLockRef.current) {
      contentEnginePendingDirRef.current = dir;
      return;
    }
    const current = contentEngineTrackIdxRef.current;
    const next = Math.max(0, Math.min(4, current + dir));
    if (next === current) return;

    contentEngineLockRef.current = true;
    contentEngineTrackIdxRef.current = next;
    setContentEngineAnimated(true);
    setContentEngineTrackIdx(next);

    if (contentEngineFallbackTimerRef.current !== null) {
      window.clearTimeout(contentEngineFallbackTimerRef.current);
    }
    contentEngineFallbackTimerRef.current = window.setTimeout(() => {
      finishContentEngineSlide();
    }, 460);
  };

  const jumpContentEngineDot = (targetReal: 0 | 1 | 2) => {
    if (contentEngineLockRef.current) return;
    const currentReal = (((contentEngineTrackIdxRef.current - 1) % 3) + 3) % 3;
    if (currentReal === targetReal) return;
    const dir: 1 | -1 = (targetReal - currentReal + 3) % 3 === 1 ? 1 : -1;
    stepContentEngine(dir);
  };

  useEffect(() => {
    if (!activeLightboxMedia || typeof window === 'undefined') return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setActiveLightboxMedia(null);
      } else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        setActiveLightboxMedia((curr) => {
          if (!curr) return null;
          const items = TIER_LIGHTBOX_GROUPS[curr.group];
          if (items.length <= 1) return curr;
          const idx = items.findIndex((item) => item.id === curr.id);
          const step = e.key === 'ArrowRight' ? 1 : -1;
          const nextIdx = (idx + step + items.length) % items.length;
          return items[nextIdx];
        });
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [activeLightboxMedia]);

  useEffect(() => {
    return () => {
      if (contentEngineFallbackTimerRef.current !== null) {
        window.clearTimeout(contentEngineFallbackTimerRef.current);
      }
      if (contentEngineSnapRafRef.current) {
        window.cancelAnimationFrame(contentEngineSnapRafRef.current);
      }
    };
  }, []);

  // Direct anchor smooth-scroll to #production-tiers when arriving from Visualizer Hub or deep link
  useEffect(() => {
    if (typeof window === 'undefined') return;
    let timerId: number | null = null;
    let rafId = 0;

    const scrollToTiersIfTargeted = () => {
      if (window.location.hash !== '#production-tiers') return;
      const scrollNow = () => {
        const el = tiersSectionRef.current || document.getElementById('production-tiers');
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      };
      rafId = window.requestAnimationFrame(() => {
        scrollNow();
        timerId = window.setTimeout(scrollNow, 140);
      });
    };

    scrollToTiersIfTargeted();
    window.addEventListener('hashchange', scrollToTiersIfTargeted);
    return () => {
      window.removeEventListener('hashchange', scrollToTiersIfTargeted);
      window.cancelAnimationFrame(rafId);
      if (timerId !== null) window.clearTimeout(timerId);
    };
  }, []);

  // Subtle smart auto-fill for already signed-in visitors (non-intrusive)
  useEffect(() => {
    const authEmail = (profile?.email || user?.email || '').trim();
    const authName = (
      profile?.full_name ||
      [profile?.first_name, profile?.last_name].filter(Boolean).join(' ') ||
      user?.user_metadata?.full_name ||
      user?.user_metadata?.name ||
      ''
    ).trim();

    if (authEmail && !email) setEmail(authEmail);
    if (authName && !name) setName(authName);
  }, [user, profile]);

  const scrollToBrief = (focusName = false) => {
    soundManager.playTone(580, 0.05);
    const el = briefSectionRef.current || document.getElementById('project-brief');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    if (focusName) {
      setTimeout(() => {
        nameInputRef.current?.focus({ preventScroll: true });
      }, 420);
    }
  };

  const handleSelectPackageFromCard = (pkg: ServicePackageOption) => {
    setSelectedPackage(pkg);
    setFormError(null);
    if (submitState.status !== 'idle') {
      setSubmitState({ status: 'idle' });
    }
    scrollToBrief(false);
  };

  const copyTextToClipboard = async (text: string): Promise<boolean> => {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch {
      // Fall through to legacy textarea copy
    }
    try {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.focus();
      textarea.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(textarea);
      return ok;
    } catch {
      return false;
    }
  };

  const handleCopyEmail = async () => {
    soundManager.playTone(640, 0.05);
    await copyTextToClipboard(STUDIO_EMAIL);
    setCopiedEmail(true);
    setTimeout(() => setCopiedEmail(false), 2400);
  };

  const buildFormattedBrief = () => {
    const cleanName = name.trim() || '[Your Name / Artist or Brand]';
    const cleanEmail = email.trim() || '[Your Email]';
    const cleanDesc = description.trim() || '[Project Description & Vision]';
    return [
      `PROJECT BRIEF — SILLOW MILL STUDIO`,
      `----------------------------------------`,
      `Name / Artist or Brand: ${cleanName}`,
      `Email: ${cleanEmail}`,
      `Selected Direction / Package: ${selectedPackage}`,
      `Target Timeline: ${timeline}`,
      ``,
      `Project Description & Vision:`,
      cleanDesc,
    ].join('\n');
  };

  const buildMailtoHref = () => {
    const cleanName = name.trim() || 'New Project Inquiry';
    const subject = `[Sillow Mill Studio Brief] ${selectedPackage} — ${cleanName}`;
    const body = buildFormattedBrief();
    return `mailto:${STUDIO_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  };

  const handleCopyBrief = async () => {
    soundManager.playTone(620, 0.05);
    await copyTextToClipboard(buildFormattedBrief());
    setCopiedBrief(true);
    setTimeout(() => setCopiedBrief(false), 2600);
  };

  const handleSubmitBrief = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();
    const cleanDesc = description.trim();

    if (!cleanName) {
      setFormError('Please enter your name, artist name, or brand.');
      soundManager.playError();
      return;
    }
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setFormError('Please enter a valid email address so Odi can reply directly.');
      soundManager.playError();
      return;
    }
    if (!cleanDesc || cleanDesc.length < 10) {
      setFormError('Please include a brief description of your project, vision, or deliverables.');
      soundManager.playError();
      return;
    }

    setIsSubmitting(true);
    soundManager.playTone(660, 0.08);
    const mailtoHref = buildMailtoHref();

    try {
      const response = await fetch('/api/project-brief', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: cleanName,
          email: cleanEmail,
          selectedPackage,
          timeline,
          description: cleanDesc,
        }),
      });

      const data = await response.json().catch(() => null);

      if (response.ok && data?.success && data?.deliveredViaEmail) {
        soundManager.playUnlockChime();
        setSubmitState({
          status: 'sent',
          message:
            data.message ||
            `Your project brief has been dispatched directly to ${STUDIO_EMAIL}. Expect a personal response soon.`,
          mailtoHref,
        });
        setIsSubmitting(false);
        return;
      }

      // Seamless mailto fallback when direct SMTP/Resend isn't active on the server
      setSubmitState({
        status: 'mailto',
        message: `Your formatted brief is ready for ${STUDIO_EMAIL}. Your default mail app has been prompted—or use Copy Formatted Brief below so nothing is lost.`,
        mailtoHref,
      });
      if (typeof window !== 'undefined') {
        window.location.href = mailtoHref;
      }
    } catch {
      // Network/offline fallback directly to pre-formatted mailto
      setSubmitState({
        status: 'mailto',
        message: `Your formatted brief is ready for ${STUDIO_EMAIL}. Your default mail app has been prompted—or use Copy Formatted Brief below so nothing is lost.`,
        mailtoHref,
      });
      if (typeof window !== 'undefined') {
        window.location.href = mailtoHref;
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleBack = () => {
    soundManager.playTone(540, 0.05);
    if (onBackToHub) {
      onBackToHub();
    } else if (typeof window !== 'undefined') {
      window.location.href = '/';
    }
  };

  const handleExploreHub = () => {
    soundManager.playTone(640, 0.06);
    if (onExploreVisualizerHub) {
      onExploreVisualizerHub();
    } else if (typeof window !== 'undefined') {
      window.location.href = '/?tab=pass&subview=hub#visualizer-hub';
    }
  };

  const renderTierIcon = (icon: ServiceTier['icon'], highlight?: boolean) => {
    const colorClass = highlight ? 'text-amber-300' : 'text-cyan-300';
    if (icon === 'compass') return <Compass className={`w-4 h-4 ${colorClass} shrink-0`} />;
    if (icon === 'layers') return <Layers className={`w-4 h-4 ${colorClass} shrink-0`} />;
    return <Film className={`w-4 h-4 ${colorClass} shrink-0`} />;
  };

  const renderTrustIcon = (icon: TrustItem['icon']) => {
    if (icon === 'lock') return <Lock className="w-4 h-4 text-cyan-300 shrink-0" />;
    if (icon === 'shield') return <ShieldCheck className="w-4 h-4 text-emerald-300 shrink-0" />;
    if (icon === 'badge') return <BadgeCheck className="w-4 h-4 text-amber-300 shrink-0" />;
    return <Wallet className="w-4 h-4 text-sky-300 shrink-0" />;
  };

  return (
    <div className="relative flex flex-col flex-1 w-full min-h-[calc(100dvh-72px)] bg-[#050914] text-white overflow-x-clip">
      {/* ================================================================= */}
      {/* FULL-HEIGHT SEAMLESS ARTWORK BACKDROP SEQUENCE: 2 → 1 → 3          */}
      {/* Spans 100% of /services height right down to the bottom of footer  */}
      {/* ================================================================= */}
      <div
        aria-hidden="true"
        className="pointer-events-none select-none absolute inset-0 z-0 overflow-hidden bg-[#050914]"
      >
        {/* Band 1 (Top / Hero): 2.png — Moonlit glowing mushroom waterfalls & rainbow mist */}
        <div
          className="absolute inset-x-0 top-0"
          style={{
            height: '38%',
            maskImage:
              'linear-gradient(to bottom, rgba(0,0,0,1) 0%, rgba(0,0,0,1) 68%, rgba(0,0,0,0) 100%)',
            WebkitMaskImage:
              'linear-gradient(to bottom, rgba(0,0,0,1) 0%, rgba(0,0,0,1) 68%, rgba(0,0,0,0) 100%)',
          }}
        >
          <img
            src={servicesBg2Large}
            srcSet={`${servicesBg2Mobile} 640w, ${servicesBg2Small} 1080w, ${servicesBg2Large} 1800w`}
            sizes="100vw"
            width={1800}
            height={771}
            alt=""
            loading="eager"
            decoding="async"
            fetchPriority="high"
            style={{ transform: 'translate3d(0,0,0)' }}
            className="w-full h-full object-cover object-center"
          />
        </div>

        {/* Band 2 (Middle / Service Tiers & Trust Strip): 1.png — Holographic face, floating panels & Odi/Mill */}
        <div
          className="absolute inset-x-0"
          style={{
            top: '26%',
            height: '44%',
            maskImage:
              'linear-gradient(to bottom, rgba(0,0,0,0) 0%, rgba(0,0,0,1) 20%, rgba(0,0,0,1) 80%, rgba(0,0,0,0) 100%)',
            WebkitMaskImage:
              'linear-gradient(to bottom, rgba(0,0,0,0) 0%, rgba(0,0,0,1) 20%, rgba(0,0,0,1) 80%, rgba(0,0,0,0) 100%)',
          }}
        >
          <img
            src={servicesBg1Large}
            srcSet={`${servicesBg1Mobile} 640w, ${servicesBg1Small} 960w, ${servicesBg1Large} 1600w`}
            sizes="100vw"
            width={1600}
            height={904}
            alt=""
            loading="lazy"
            decoding="async"
            fetchPriority="low"
            style={{ transform: 'translate3d(0,0,0)' }}
            className="w-full h-full object-cover object-center"
          />
        </div>

        {/* Band 3 (Bottom / Case Study, Project Brief & Footer): 3.png — 9-panel sci-fi cockpit & forest sequence */}
        <div
          className="absolute inset-x-0 bottom-0"
          style={{
            top: '58%',
            maskImage:
              'linear-gradient(to bottom, rgba(0,0,0,0) 0%, rgba(0,0,0,1) 20%, rgba(0,0,0,1) 100%)',
            WebkitMaskImage:
              'linear-gradient(to bottom, rgba(0,0,0,0) 0%, rgba(0,0,0,1) 20%, rgba(0,0,0,1) 100%)',
          }}
        >
          <img
            src={servicesBg3Large}
            srcSet={`${servicesBg3Mobile} 640w, ${servicesBg3Small} 960w, ${servicesBg3Large} 1600w`}
            sizes="100vw"
            width={1600}
            height={904}
            alt=""
            loading="lazy"
            decoding="async"
            fetchPriority="low"
            style={{ transform: 'translate3d(0,0,0)' }}
            className="w-full h-full object-cover object-center"
          />
        </div>

        {/* Balanced Dark Atmospheric Scrim (0.58–0.76) for Crisp Contrast Across Bright Artwork Highlights */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(5,9,20,0.62) 0%, rgba(5,9,20,0.58) 22%, rgba(5,9,20,0.68) 48%, rgba(5,9,20,0.64) 72%, rgba(5,9,20,0.76) 100%)',
          }}
        />
      </div>

      {/* Main Content Container */}
      <div className="relative z-10 flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8 md:pt-10 pb-14 sm:pb-16 space-y-12 sm:space-y-16 lg:space-y-20">
        {/* Top Studio Navigation Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/15 pb-4">
          <button
            type="button"
            onClick={handleBack}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[rgba(8,13,26,0.82)] hover:bg-cyan-950/90 backdrop-blur-md text-white/90 hover:text-cyan-200 border border-cyan-400/25 hover:border-cyan-400/55 text-xs font-mono font-medium transition-colors cursor-pointer min-h-[44px] touch-manipulation shadow-lg"
          >
            <ArrowLeft className="w-4 h-4 shrink-0" />
            <span>Back to Äkinoya Hub</span>
          </button>

          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[rgba(8,13,26,0.82)] backdrop-blur-md border border-cyan-400/35 text-[10.5px] font-mono text-cyan-200 uppercase tracking-widest shadow-lg">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)]" />
            <span>ACCEPTING SELECTED PROJECTS</span>
          </div>
        </div>

        {/* ================================================================= */}
        {/* SECTION A — HERO HEADER                                           */}
        {/* ================================================================= */}
        <section aria-labelledby="services-hero-heading" className="relative">
          <div className="relative rounded-3xl bg-[rgba(8,13,26,0.82)] backdrop-blur-md border border-cyan-400/25 px-5 py-8 sm:px-9 sm:py-12 lg:px-12 lg:py-14 overflow-hidden shadow-[0_24px_70px_rgba(0,0,0,0.68)]">
            {/* Crisp Top Cyan-to-Gold Hairline Beam */}
            <div
              aria-hidden="true"
              className="absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-cyan-400/70 via-amber-300/60 to-transparent pointer-events-none"
            />
            {/* Subtle Corner Atmospheric Accent */}
            <div
              aria-hidden="true"
              className="absolute -top-24 -right-24 w-72 h-72 rounded-full pointer-events-none opacity-35"
              style={{
                background: 'radial-gradient(circle, rgba(251,191,36,0.22) 0%, rgba(56,189,248,0.12) 45%, transparent 72%)',
              }}
            />

            <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
              {/* Left: Eyebrow, Headline, Subheadline & Action Row */}
              <div className="lg:col-span-7 xl:col-span-8 space-y-5 sm:space-y-6">
                {/* Eyebrow Badge */}
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-950/80 border border-cyan-400/35 text-cyan-200 font-mono text-[10px] sm:text-[11px] font-bold tracking-[0.14em] uppercase">
                  <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                  <span>CREATIVE DIRECTION &amp; PRODUCTION • SILLOW MILL STUDIO</span>
                </div>

                {/* H1 Headline */}
                <h1
                  id="services-hero-heading"
                  className="text-3xl sm:text-5xl lg:text-[50px] xl:text-[54px] font-display font-extrabold text-white tracking-tight leading-[1.08]"
                >
                  From Sound to{' '}
                  <span className="bg-gradient-to-r from-cyan-300 via-sky-200 to-amber-300 bg-clip-text text-transparent">
                    Living World.
                  </span>
                </h1>

                {/* Subheadline */}
                <p className="text-sm sm:text-base lg:text-[17px] font-sans text-white/75 leading-relaxed max-w-2xl">
                  I direct, build, and produce complete visual ecosystems for artists, labels, and creative
                  brands—turning single tracks or concepts into cohesive worlds, continuous 4K visualizers,
                  and scalable short-form content with strict character consistency.
                </p>

                {/* Hero CTAs */}
                <div className="flex flex-col sm:flex-row sm:items-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => scrollToBrief(true)}
                    className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-300 hover:from-amber-300 hover:to-yellow-200 active:scale-[0.99] text-slate-950 font-mono font-extrabold text-xs sm:text-sm tracking-wider uppercase shadow-[0_0_28px_rgba(251,191,36,0.32)] transition-transform duration-150 transform-gpu hover:scale-[1.01] cursor-pointer min-h-[48px] touch-manipulation"
                  >
                    <span>START A PROJECT</span>
                    <ArrowRight className="w-4 h-4 text-slate-950 shrink-0" />
                  </button>

                  <button
                    type="button"
                    onClick={handleCopyEmail}
                    className="inline-flex items-center justify-between sm:justify-start gap-2.5 px-3.5 sm:px-4 py-2.5 sm:py-3 rounded-xl bg-white/[0.04] hover:bg-cyan-950/55 border border-white/15 hover:border-cyan-400/45 text-white/90 font-mono text-xs sm:text-[13px] transition-colors cursor-pointer min-h-[48px] touch-manipulation"
                    title="Copy Odi@sillowmill.com to clipboard"
                  >
                    <span className="inline-flex items-center gap-2.5 min-w-0">
                      <Mail className="w-4 h-4 text-cyan-300 shrink-0" />
                      <span className="flex flex-col sm:flex-row sm:items-baseline sm:gap-1.5 text-left min-w-0 leading-tight">
                        <span className="text-[9.5px] sm:text-xs text-white/55 uppercase sm:normal-case tracking-wider sm:tracking-normal">
                          Direct Email<span className="hidden sm:inline">:</span>
                        </span>
                        <strong className="text-xs sm:text-[13px] text-white font-semibold">
                          {STUDIO_EMAIL}
                        </strong>
                      </span>
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider shrink-0 transition-colors ${
                        copiedEmail
                          ? 'bg-emerald-500/20 border border-emerald-400/50 text-emerald-300'
                          : 'bg-white/5 border border-white/10 text-cyan-300'
                      }`}
                    >
                      {copiedEmail ? (
                        <>
                          <Check className="w-3 h-3 shrink-0" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3 shrink-0" />
                          <span>Copy</span>
                        </>
                      )}
                    </span>
                  </button>
                </div>
              </div>

              {/* Right: Uncropped Circular Creator & Mil Portrait with Crisp Minimal 1.5px Border */}
              <div className="lg:col-span-5 xl:col-span-4 flex flex-col items-center justify-center">
                <div className="relative p-[1.5px] rounded-full bg-gradient-to-tr from-cyan-400/55 via-slate-300/25 to-amber-300/55 shadow-[0_12px_32px_rgba(0,0,0,0.55)]">
                  {/* Uncropped 1:1 Circular Portrait Window (Both Creator & Mil Fully Visible) */}
                  <div className="relative w-56 h-56 sm:w-64 sm:h-64 md:w-72 md:h-72 lg:w-[264px] lg:h-[264px] xl:w-[292px] xl:h-[292px] rounded-full overflow-hidden bg-[#121928]">
                    <img
                      src={creatorMilPortrait800}
                      srcSet={`${creatorMilPortrait480} 480w, ${creatorMilPortrait800} 800w`}
                      sizes="(max-width: 639px) 224px, (max-width: 1023px) 288px, 292px"
                      width={800}
                      height={800}
                      alt="Odi Selis and Mil — Sillow Mill Creative Studio"
                      loading="eager"
                      decoding="async"
                      fetchPriority="high"
                      className="w-full h-full object-cover object-[center_25%] block select-none"
                    />
                    {/* Subtle Peripheral Vignette for Seamless Integration with Dark Glass Hero */}
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 rounded-full pointer-events-none"
                      style={{
                        background:
                          'radial-gradient(circle, transparent 62%, rgba(5, 9, 20, 0.36) 100%)',
                      }}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ================================================================= */}
        {/* SECTION B — 3 SERVICE / PRODUCT CARDS                             */}
        {/* ================================================================= */}
        <section
          id="production-tiers"
          ref={tiersSectionRef}
          aria-labelledby="services-packages-heading"
          className="space-y-6 sm:space-y-8 scroll-mt-24"
        >
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div className="space-y-1.5 drop-shadow-[0_2px_10px_rgba(0,0,0,0.85)]">
              <span className="text-[10.5px] font-mono font-bold uppercase tracking-[0.18em] text-cyan-300">
                PRODUCTION PACKAGES • MODULAR OR END-TO-END
              </span>
              <h2
                id="services-packages-heading"
                className="text-2xl sm:text-3xl font-display font-extrabold text-white tracking-tight"
              >
                Creative Direction &amp; Production Tiers
              </h2>
            </div>
            <p className="text-xs sm:text-sm font-sans text-white/80 max-w-md drop-shadow-[0_2px_10px_rgba(0,0,0,0.85)]">
              Select a direction below to pre-populate your project brief and tailor deliverables to your release.
            </p>
          </div>

          {/* Equal-height responsive grid: 1-col mobile, balanced 2-col tablet (3rd spans full row), 3-col desktop */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 lg:gap-6 items-stretch">
            {SERVICE_TIERS.map((tier, idx) => {
              const isSelected = selectedPackage === tier.packageValue;
              const isPopular = Boolean(tier.popular);
              const isGoldAccent = isPopular || isSelected;
              const isThirdTabletSpan = idx === 2;

              return (
                <article
                  key={tier.id}
                  data-service-tier={tier.id}
                  data-selected={isSelected ? 'true' : 'false'}
                  className={`relative flex flex-col h-full rounded-2xl p-5 sm:p-6 lg:p-6 xl:p-7 overflow-hidden bg-[#070D19]/85 backdrop-blur-xl transition-all duration-300 ${
                    isThirdTabletSpan ? 'md:col-span-2 lg:col-span-1' : ''
                  } ${
                    isSelected
                      ? 'service-tier-card-gold border-2 border-[#F5B82E] shadow-[0_18px_52px_rgba(0,0,0,0.78),0_0_36px_rgba(245,184,46,0.22)]'
                      : isPopular
                      ? 'service-tier-card-gold border border-[#F5B82E]/70 shadow-[0_16px_46px_rgba(0,0,0,0.72),0_0_30px_rgba(245,184,46,0.16)]'
                      : 'service-tier-card-cyan border border-white/10 shadow-[0_16px_42px_rgba(0,0,0,0.68)]'
                  }`}
                >
                  {/* Top Edge Highlight Beam */}
                  <div
                    aria-hidden="true"
                    className={`absolute inset-x-8 top-0 h-[1.5px] pointer-events-none ${
                      isGoldAccent
                        ? 'bg-gradient-to-r from-transparent via-[#F5B82E] to-transparent'
                        : 'bg-gradient-to-r from-transparent via-cyan-400/70 to-transparent'
                    }`}
                  />

                  {/* Subtle Corner Radial Ambient Glow */}
                  <div
                    aria-hidden="true"
                    className={`absolute -top-20 -right-20 w-52 h-52 rounded-full blur-3xl pointer-events-none ${
                      isGoldAccent ? 'bg-[#F5B82E]/12' : 'bg-cyan-500/10'
                    }`}
                  />

                  <div className="relative z-10 flex flex-col flex-1 space-y-4">
                    {/* Consistent Top Header Block (Top Pill Slot + Phase Badge + Selected Pill) */}
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-1.5 min-h-[24px]">
                        {tier.topPill ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#F5B82E]/15 border border-[#F5B82E]/55 text-amber-200 font-mono text-[8.5px] font-extrabold uppercase tracking-[0.09em] shadow-[0_0_12px_rgba(245,184,46,0.18)] whitespace-nowrap">
                            <Sparkles className="w-2.5 h-2.5 text-[#F5B82E] shrink-0" />
                            <span>{tier.topPill}</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/[0.04] border border-white/10 text-cyan-200/80 font-mono text-[8.5px] font-bold uppercase tracking-[0.12em] whitespace-nowrap">
                            <span>{tier.id === 'direction' ? 'VISUAL BLUEPRINT' : 'END-TO-END RELEASE'}</span>
                          </span>
                        )}

                        {isSelected && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/50 text-[8.5px] font-mono font-bold text-emerald-300 uppercase tracking-wider shrink-0 whitespace-nowrap shadow-[0_0_12px_rgba(16,185,129,0.2)]">
                            <Check className="w-2.5 h-2.5 shrink-0" />
                            <span>Selected</span>
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full font-mono text-[9.5px] font-extrabold uppercase tracking-wider whitespace-nowrap ${
                            isPopular
                              ? 'bg-[#F5B82E]/12 text-amber-200 border border-[#F5B82E]/40'
                              : 'bg-cyan-950/80 text-cyan-200 border border-cyan-400/35'
                          }`}
                        >
                          {renderTierIcon(tier.icon, isPopular)}
                          <span>{tier.badge}</span>
                        </span>
                      </div>
                    </div>

                    {/* Title, Price Tag & Description */}
                    <div className="space-y-2">
                      <h3 className="text-lg sm:text-xl font-display font-extrabold text-white leading-snug tracking-tight">
                        {tier.title}
                      </h3>

                      <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1 pt-0.5">
                        <span
                          className={`text-xl sm:text-2xl font-display font-extrabold tracking-tight whitespace-nowrap ${
                            isPopular
                              ? 'text-[#F5B82E] drop-shadow-[0_0_14px_rgba(245,184,46,0.3)]'
                              : 'text-cyan-300 drop-shadow-[0_0_14px_rgba(56,189,248,0.28)]'
                          }`}
                        >
                          {tier.priceAmount}
                        </span>
                        <span className="inline-flex items-center gap-1.5 text-[11px] font-mono font-semibold text-white/70 tracking-wide whitespace-nowrap">
                          <span className="text-white/35" aria-hidden="true">
                            •
                          </span>
                          <span>{tier.priceTerm}</span>
                        </span>
                      </div>

                      <p className="text-xs sm:text-[13px] font-sans text-white/72 leading-relaxed">
                        {tier.description}
                      </p>
                    </div>

                    {/* ===================================================== */}
                    {/* INTERACTIVE MEDIA PREVIEW WIDGET ZONE                 */}
                    {/* ===================================================== */}
                    {tier.id === 'direction' && (
                      <div
                        data-tier-media="direction-canvas"
                        className="service-media-zoom relative rounded-xl bg-[#040814]/90 border border-white/10 hover:border-cyan-400/45 p-3.5 overflow-hidden transition-all duration-300 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]"
                      >
                        <div
                          aria-hidden="true"
                          className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_40%,rgba(56,189,248,0.14),transparent_70%)] pointer-events-none"
                        />

                        {/* Responsive Bento Stage: Mobile (9:16 top + 2-up sheets below) | Tablet & Desktop (42% 9:16 left + 58% stacked sheets right) */}
                        <div className="relative z-10 flex flex-col gap-2.5">
                          <div
                            data-direction-bento="true"
                            className="w-full max-w-[390px] lg:max-w-none mx-auto flex flex-col sm:flex-row sm:items-stretch gap-2.5 sm:h-[214px] lg:h-[196px]"
                          >
                            {/* Left (~42% on Desktop/Tablet): Vertical 9:16 Direction & Canvas Loop (click opens silent lightbox) */}
                            <button
                              type="button"
                              data-lightbox-trigger="direction-canvas"
                              onClick={(e) => {
                                e.stopPropagation();
                                soundManager.playTone(620, 0.04);
                                setActiveLightboxMedia(DIRECTION_CANVAS_MEDIA);
                              }}
                              aria-label="Inspect 9:16 Direction & Canvas Loop fullscreen"
                              className="group/preview relative h-[184px] sm:h-full w-auto aspect-[9/16] mx-auto sm:mx-0 shrink-0 rounded-xl overflow-hidden border border-cyan-300/40 bg-[#030712] shadow-[0_12px_28px_rgba(0,0,0,0.8),0_0_20px_rgba(56,189,248,0.16)] cursor-pointer transition-all duration-300 hover:border-cyan-300/80 active:scale-[0.985] touch-manipulation focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
                            >
                              <TierPreviewVideo
                                src="/videos/services/tier1-canvas-720p.mp4"
                                poster="/videos/services/tier1-canvas-poster.webp"
                                alt="World-Building & Visual Direction 9:16 Canvas Preview"
                                width={540}
                                height={960}
                                accent="cyan"
                              />
                              <span
                                aria-hidden="true"
                                className="hidden sm:flex opacity-0 group-hover/preview:opacity-100 absolute top-1.5 right-1.5 z-20 w-5 h-5 rounded-md bg-[#040a16]/75 border border-cyan-300/50 text-cyan-200 items-center justify-center transition-opacity duration-200 pointer-events-none"
                              >
                                <Maximize2 className="w-2.5 h-2.5" />
                              </span>
                            </button>

                            {/* Right (~58% on Desktop/Tablet, 2-up grid below on Mobile): Unobstructed Reference Sheets with Labels Below */}
                            <div className="grid grid-cols-2 sm:flex sm:flex-col sm:flex-1 gap-2 min-w-0">
                              {DIRECTION_REFERENCE_SHEETS.map((sheet) => (
                                <button
                                  key={sheet.id}
                                  type="button"
                                  data-reference-sheet={sheet.id}
                                  data-lightbox-trigger={sheet.id}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    soundManager.playTone(620, 0.04);
                                    setActiveLightboxMedia(sheet);
                                  }}
                                  aria-label={`Inspect ${sheet.label} full screen`}
                                  className="group/sheet w-full flex flex-col gap-1 sm:flex-1 min-h-0 min-w-0 cursor-pointer active:scale-[0.985] touch-manipulation text-center focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 rounded-lg"
                                >
                                  {/* 100% Unobstructed Artwork Frame (Static on Hover — Border/Glow Shift Only) */}
                                  <div className="relative block w-full aspect-[16/10] sm:aspect-auto sm:flex-1 min-h-0 rounded-lg overflow-hidden border border-cyan-400/35 group-hover/sheet:border-cyan-300/90 bg-[#030712] shadow-[0_8px_20px_rgba(0,0,0,0.72)] group-hover/sheet:shadow-[0_8px_22px_rgba(0,0,0,0.75),0_0_18px_rgba(56,189,248,0.28)] transition-[border-color,box-shadow] duration-300">
                                    <img
                                      src={sheet.src}
                                      alt={sheet.alt}
                                      width={sheet.width}
                                      height={sheet.height}
                                      loading="lazy"
                                      decoding="async"
                                      draggable={false}
                                      className={`w-full h-full object-cover ${sheet.objectPosClass}`}
                                    />
                                    {/* Subtle Hover-Only Expand Cue (Desktop) */}
                                    <span
                                      aria-hidden="true"
                                      className="hidden sm:flex opacity-0 group-hover/sheet:opacity-100 absolute top-1.5 right-1.5 z-20 w-5 h-5 rounded-md bg-[#040a16]/75 border border-cyan-300/50 text-cyan-200 items-center justify-center transition-opacity duration-200 pointer-events-none"
                                    >
                                      <Maximize2 className="w-2.5 h-2.5" />
                                    </span>
                                  </div>

                                  {/* Clean Below-Image Label (Zero Overlap on Artwork) */}
                                  <span
                                    data-sheet-caption={sheet.id}
                                    className="text-[10px] font-mono font-semibold tracking-wide text-slate-300/90 group-hover/sheet:text-cyan-200 leading-none truncate transition-colors"
                                  >
                                    {sheet.label}
                                  </span>
                                </button>
                              ))}
                            </div>
                          </div>

                          {/* Bottom Telemetry Pill & Live Waveform (Aligned with €850 & €1,950) */}
                          <div className="w-full flex items-center justify-between gap-2 pt-0.5">
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-cyan-950/85 border border-cyan-400/35 text-[9px] sm:text-[9.5px] font-mono font-bold text-cyan-200 tracking-wide whitespace-nowrap">
                              <span className="w-1.5 h-1.5 rounded-full bg-cyan-300 animate-pulse shrink-0" />
                              <span>9:16 Loop + Reference Sheets</span>
                            </span>
                            <EqualizerMicroBars colorClass="bg-cyan-300" />
                          </div>
                        </div>
                      </div>
                    )}

                    {tier.id === 'content-engine' && (
                      <div
                        data-tier-media="content-engine-dual"
                        className="relative rounded-xl bg-[#040814]/90 border border-[#F5B82E]/25 hover:border-[#F5B82E]/55 p-3.5 overflow-hidden transition-all duration-300 shadow-[inset_0_1px_0_rgba(245,184,46,0.1)]"
                      >
                        <div
                          aria-hidden="true"
                          className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_40%,rgba(245,184,46,0.14),transparent_70%)] pointer-events-none"
                        />

                        {/* Harmonized Stage Height (True Infinite Circular 2-Up 9:16 Carousel with Cloned Track) */}
                        <div className="relative z-10 flex flex-col items-center gap-2.5">
                          <div
                            className="relative w-full flex items-center justify-center"
                            onTouchStart={(e) => {
                              contentEngineTouchStartX.current = e.touches[0]?.clientX ?? null;
                            }}
                            onTouchEnd={(e) => {
                              const startX = contentEngineTouchStartX.current;
                              contentEngineTouchStartX.current = null;
                              if (startX === null) return;
                              const endX = e.changedTouches[0]?.clientX ?? startX;
                              const deltaX = endX - startX;
                              if (Math.abs(deltaX) >= 35) {
                                const dir: 1 | -1 = deltaX < 0 ? 1 : -1;
                                soundManager.playTone(dir > 0 ? 640 : 560, 0.04);
                                stepContentEngine(dir);
                              }
                            }}
                          >
                            {/* Left Glassmorphic Arrow */}
                            <button
                              type="button"
                              aria-label="Previous preview pair"
                              data-carousel-arrow="prev"
                              onClick={(e) => {
                                e.stopPropagation();
                                soundManager.playTone(560, 0.04);
                                stepContentEngine(-1);
                              }}
                              className="absolute left-0 z-30 w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-[#060c1a]/85 backdrop-blur-md border border-[#F5B82E]/45 hover:border-[#F5B82E] hover:bg-[#F5B82E]/20 text-amber-200 hover:text-amber-100 flex items-center justify-center shadow-[0_4px_14px_rgba(0,0,0,0.75)] transition-all duration-200 active:scale-95 cursor-pointer touch-manipulation"
                            >
                              <ChevronLeft className="w-4 h-4" />
                            </button>

                            {/* 2-Up Infinite Circular Sliding Viewport */}
                            <div className="w-[218px] sm:w-[232px] max-w-[calc(100%-36px)] overflow-hidden">
                              <div
                                data-carousel-track="content-engine"
                                data-track-index={contentEngineTrackIdx}
                                data-real-index={contentEngineRealIndex}
                                onTransitionEnd={(e) => {
                                  if (e.target === e.currentTarget && e.propertyName === 'transform') {
                                    finishContentEngineSlide();
                                  }
                                }}
                                style={{
                                  transform: `translate3d(-${contentEngineTrackIdx * 50}%, 0, 0)`,
                                  transition: contentEngineAnimated
                                    ? 'transform 400ms cubic-bezier(0.22, 1, 0.36, 1)'
                                    : 'none',
                                }}
                                className="flex -mx-1.5 will-change-transform"
                              >
                                {CONTENT_ENGINE_TRACK.map((clip) => (
                                  <div key={clip.trackKey} className="w-1/2 shrink-0 px-1.5">
                                    <div
                                      data-lightbox-trigger={clip.trackKey.startsWith('real-') ? clip.id : undefined}
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        soundManager.playTone(620, 0.04);
                                        setActiveLightboxMedia(clip);
                                      }}
                                      role="button"
                                      tabIndex={0}
                                      onKeyDown={(e) => {
                                        if (e.key === 'Enter' || e.key === ' ') {
                                          e.preventDefault();
                                          e.stopPropagation();
                                          setActiveLightboxMedia(clip);
                                        }
                                      }}
                                      aria-label={`Inspect ${clip.label} fullscreen`}
                                      className="group/reel service-media-frame-hover relative w-full aspect-[9/16] rounded-xl overflow-hidden border border-[#F5B82E]/40 bg-[#030712] shadow-[0_10px_26px_rgba(0,0,0,0.8),0_0_20px_rgba(245,184,46,0.14)] cursor-pointer transition-all duration-300 active:scale-[0.985] touch-manipulation"
                                    >
                                      <TierPreviewVideo
                                        src={clip.src}
                                        poster={clip.poster}
                                        alt={`${clip.label} 9:16 preview`}
                                        width={540}
                                        height={960}
                                        accent="gold"
                                      />
                                      <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/20 pointer-events-none z-10" />
                                      <span
                                        aria-hidden="true"
                                        className="hidden sm:flex opacity-0 group-hover/reel:opacity-100 absolute top-1.5 right-1.5 z-20 w-5 h-5 rounded-md bg-[#040a16]/75 border border-[#F5B82E]/55 text-amber-200 items-center justify-center transition-opacity duration-200 pointer-events-none"
                                      >
                                        <Maximize2 className="w-2.5 h-2.5" />
                                      </span>
                                      <span className="absolute bottom-2 inset-x-1.5 z-20 text-center px-1.5 py-0.5 rounded-md bg-[#050a15]/88 border border-[#F5B82E]/35 text-[8.5px] font-mono font-bold text-amber-200 tracking-wide truncate pointer-events-none">
                                        {clip.label}
                                      </span>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>

                            {/* Right Glassmorphic Arrow */}
                            <button
                              type="button"
                              aria-label="Next preview pair"
                              data-carousel-arrow="next"
                              onClick={(e) => {
                                e.stopPropagation();
                                soundManager.playTone(640, 0.04);
                                stepContentEngine(1);
                              }}
                              className="absolute right-0 z-30 w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-[#060c1a]/85 backdrop-blur-md border border-[#F5B82E]/45 hover:border-[#F5B82E] hover:bg-[#F5B82E]/20 text-amber-200 hover:text-amber-100 flex items-center justify-center shadow-[0_4px_14px_rgba(0,0,0,0.75)] transition-all duration-200 active:scale-95 cursor-pointer touch-manipulation"
                            >
                              <ChevronRight className="w-4 h-4" />
                            </button>
                          </div>

                          {/* Output Telemetry Strip + 3-Dot Circular Indicator + Animated Gold Equalizer */}
                          <div className="w-full flex items-center justify-between gap-2 pt-0.5">
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#F5B82E]/12 border border-[#F5B82E]/35 text-[9px] sm:text-[9.5px] font-mono font-bold text-amber-200 tracking-wide whitespace-nowrap">
                              <span className="w-1.5 h-1.5 rounded-full bg-[#F5B82E] animate-pulse shrink-0" />
                              <span>3× 9:16 · Reels &amp; Lyrics</span>
                            </span>
                            <div className="inline-flex items-center gap-2 shrink-0">
                              <div className="inline-flex items-center gap-1.5" role="tablist" aria-label="Release Content Engine preview slides">
                                {([0, 1, 2] as const).map((idx) => (
                                  <button
                                    key={idx}
                                    type="button"
                                    role="tab"
                                    aria-selected={contentEngineRealIndex === idx}
                                    aria-label={
                                      idx === 0
                                        ? 'Show Reels and Shorts previews'
                                        : idx === 1
                                          ? 'Show Shorts and Lyric Video previews'
                                          : 'Show Lyric Video and Reels previews'
                                    }
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      soundManager.playTone(580 + idx * 35, 0.04);
                                      jumpContentEngineDot(idx);
                                    }}
                                    className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
                                      contentEngineRealIndex === idx
                                        ? 'w-4 bg-[#F5B82E] shadow-[0_0_8px_rgba(245,184,46,0.75)]'
                                        : 'w-1.5 bg-white/25 hover:bg-amber-200/60'
                                    }`}
                                  />
                                ))}
                              </div>
                              <EqualizerMicroBars colorClass="bg-[#F5B82E]" />
                            </div>
                          </div>
                        </div>
                      </div>
                    )}

                    {tier.id === 'full-release' && (
                      <div
                        data-tier-media="full-release-hub"
                        className="service-media-zoom relative rounded-xl bg-[#040814]/90 border border-white/10 hover:border-cyan-400/50 p-3.5 overflow-hidden transition-all duration-300 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]"
                      >
                        <div
                          aria-hidden="true"
                          className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_35%,rgba(56,189,248,0.16),transparent_72%)] pointer-events-none"
                        />

                        {/* Harmonized Stage Height (Clean Unobstructed Bingäa Loop + Below-Frame Hub CTA) */}
                        <div className="relative z-10 flex flex-col justify-between gap-2.5">
                          {/* Mini Interactive Browser / Telemetry Bar */}
                          <div className="flex items-center justify-between gap-2 px-2.5 py-1 rounded-lg bg-white/[0.04] border border-white/10">
                            <span className="inline-flex items-center gap-1.5 text-[9.5px] font-mono font-bold text-cyan-200 tracking-wide truncate">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse shadow-[0_0_8px_rgba(52,211,153,0.9)] shrink-0" />
                              <span className="truncate">Live Hub · sillowmill.com</span>
                            </span>
                            <EqualizerMicroBars colorClass="bg-cyan-300" />
                          </div>

                          {/* Clean 100% Unobstructed Bingäa Visualizer Loop (click opens silent fullscreen lightbox) */}
                          <button
                            type="button"
                            data-lightbox-trigger="full-release-bingaa"
                            onClick={(e) => {
                              e.stopPropagation();
                              soundManager.playTone(620, 0.04);
                              setActiveLightboxMedia(FULL_RELEASE_HUB_MEDIA);
                            }}
                            aria-label="Inspect Bingäa Visualizer Loop fullscreen"
                            className="group/bingaa relative block w-full max-w-[340px] mx-auto lg:max-w-none aspect-video rounded-xl overflow-hidden border border-cyan-400/40 bg-[#030712] shadow-[0_12px_28px_rgba(0,0,0,0.8),0_0_22px_rgba(56,189,248,0.16)] cursor-pointer transition-all duration-300 hover:border-cyan-300/85 active:scale-[0.985] touch-manipulation focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
                          >
                            <TierPreviewVideo
                              src="/videos/services/tier3-bingaa-720p.mp4"
                              poster="/videos/services/tier3-bingaa-poster.webp"
                              alt="Interactive Release Hub — Bingäa Visualizer Loop on sillowmill.com"
                              width={800}
                              height={449}
                              accent="cyan"
                            />
                            <span
                              aria-hidden="true"
                              className="hidden sm:flex opacity-0 group-hover/bingaa:opacity-100 absolute top-2 right-2 z-20 w-6 h-6 rounded-md bg-[#040a16]/75 border border-cyan-300/55 text-cyan-200 items-center justify-center transition-opacity duration-200 pointer-events-none"
                            >
                              <Maximize2 className="w-3 h-3" />
                            </span>
                          </button>

                          {/* Sleek Below-Frame Visualizer Hub CTA Pill (Aligned with Tier 1 & Tier 2 Bottom Strips) */}
                          <a
                            href="/?subview=hub#visualizer-hub"
                            data-tier-hub-cta="true"
                            onClick={(e) => {
                              e.preventDefault();
                              handleExploreHub();
                            }}
                            className="group/hub w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 min-h-[36px] sm:min-h-[32px] rounded-full bg-cyan-950/85 hover:bg-cyan-300 border border-cyan-400/50 hover:border-cyan-200 text-cyan-100 hover:text-slate-950 font-mono text-[10px] font-extrabold tracking-wider uppercase shadow-[0_4px_16px_rgba(0,0,0,0.55),0_0_14px_rgba(56,189,248,0.16)] hover:shadow-[0_0_22px_rgba(56,189,248,0.4)] transition-all duration-300 active:scale-[0.98] touch-manipulation whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
                          >
                            <span>View Visualizer Hub</span>
                            <ArrowRight className="w-3 h-3 shrink-0 transition-transform duration-300 group-hover/hub:translate-x-0.5" />
                          </a>
                        </div>
                      </div>
                    )}

                    {/* Deliverables Bullet List */}
                    <ul className="space-y-2.5 pt-3 border-t border-white/10">
                      {tier.bullets.map((bullet) => {
                        const isCreditBack = bullet.includes('100% Credited');
                        return (
                          <li
                            key={bullet}
                            className={`flex items-start gap-2.5 text-xs sm:text-[13px] font-sans leading-snug ${
                              isCreditBack ? 'text-amber-200 font-medium' : 'text-white/85'
                            }`}
                          >
                            <span
                              className={`mt-0.5 w-4 h-4 rounded-full flex items-center justify-center shrink-0 ${
                                isCreditBack || isPopular
                                  ? 'bg-[#F5B82E]/15 border border-[#F5B82E]/50 text-[#F5B82E]'
                                  : 'bg-cyan-500/15 border border-cyan-400/40 text-cyan-300'
                              }`}
                            >
                              <Check className="w-2.5 h-2.5 stroke-[3]" />
                            </span>
                            <span>{bullet}</span>
                          </li>
                        );
                      })}
                    </ul>
                  </div>

                  {/* Card CTA Button pinned cleanly to the bottom of every card */}
                  <div className="relative z-10 mt-auto pt-6">
                    <button
                      type="button"
                      onClick={() => handleSelectPackageFromCard(tier.packageValue)}
                      className={`w-full min-h-[46px] py-3 px-4 rounded-xl font-mono text-xs font-extrabold tracking-wider uppercase flex items-center justify-center gap-2 transition-all duration-300 cursor-pointer touch-manipulation transform-gpu active:scale-[0.99] ${
                        isGoldAccent
                          ? 'bg-gradient-to-r from-[#F5B82E] via-amber-300 to-yellow-300 hover:from-amber-300 hover:to-yellow-200 text-slate-950 shadow-[0_0_26px_rgba(245,184,46,0.32)]'
                          : 'bg-cyan-950/75 hover:bg-cyan-300 text-cyan-200 hover:text-slate-950 border border-cyan-400/45 hover:border-cyan-200 shadow-[0_0_16px_rgba(56,189,248,0.12)]'
                      }`}
                    >
                      <span>{tier.ctaLabel}</span>
                      <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>

          {/* =============================================================== */}
          {/* ARTIST TRUST & CONFIDENTIALITY BAR (4-col / 2x2 / 1-col)        */}
          {/* =============================================================== */}
          <div
            aria-label="Artist Trust and Confidentiality Guarantees"
            className="pt-2 space-y-3"
          >
            <div className="flex items-center gap-2 text-[10px] font-mono font-bold uppercase tracking-[0.18em] text-cyan-200/90 drop-shadow-[0_2px_8px_rgba(0,0,0,0.85)]">
              <ShieldCheck className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
              <span>ARTIST TRUST &amp; CONFIDENTIALITY STANDARDS</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
              {ARTIST_TRUST_ITEMS.map((item) => (
                <div
                  key={item.id}
                  className="relative rounded-2xl bg-[rgba(8,13,26,0.82)] backdrop-blur-md border border-cyan-400/25 hover:border-cyan-300/50 p-4 sm:p-5 space-y-2 transition-colors shadow-[0_12px_32px_rgba(0,0,0,0.55)]"
                >
                  <div className="w-8 h-8 rounded-xl bg-white/[0.06] border border-white/12 flex items-center justify-center">
                    {renderTrustIcon(item.icon)}
                  </div>
                  <h3 className="text-xs sm:text-[13px] font-display font-extrabold text-white leading-snug tracking-tight">
                    {item.title}
                  </h3>
                  <p className="text-[11.5px] sm:text-xs font-sans text-white/75 leading-relaxed">
                    {item.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ================================================================= */}
        {/* SECTION C — LIVE PROOF / BUILT-IN CASE STUDY BANNER               */}
        {/* ================================================================= */}
        <section aria-labelledby="case-study-heading">
          <div className="relative rounded-3xl bg-[rgba(8,13,26,0.82)] backdrop-blur-md border border-cyan-400/35 overflow-hidden shadow-[0_20px_60px_rgba(0,0,0,0.68),0_0_32px_rgba(56,189,248,0.14)]">
            <div
              aria-hidden="true"
              className="absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-cyan-300/80 to-transparent pointer-events-none"
            />

            <div className="relative z-10 p-6 sm:p-8 lg:p-10 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
              <div className="lg:col-span-8 space-y-4">
                <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-cyan-950/90 border border-cyan-400/40 text-cyan-200 font-mono text-[10px] font-extrabold uppercase tracking-widest">
                  <Sparkles className="w-3 h-3 text-cyan-300 shrink-0" />
                  <span>CASE STUDY • THE ÄKINOYA UNIVERSE</span>
                </div>

                <h2
                  id="case-study-heading"
                  className="text-xl sm:text-2xl lg:text-3xl font-display font-extrabold text-white tracking-tight leading-snug"
                >
                  Built &amp; Directed In-House: Sillow Mill — Äkinoya
                </h2>

                <p className="text-xs sm:text-sm lg:text-[15px] font-sans text-white/78 leading-relaxed max-w-2xl">
                  Every visualizer, character arc (Odi, Mill, Sillow), animated lyric piece, and 60+
                  short-form reel across this platform was creatively directed and executive-produced under
                  one unified system—proving how independent releases can achieve studio-grade
                  world-building on a lean, controlled budget.
                </p>

                {/* Crisp Proof Telemetry Pills */}
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <span className="px-2.5 py-1 rounded-lg bg-black/50 border border-white/12 text-[10.5px] font-mono text-cyan-200">
                    4K Continuous Visualizers
                  </span>
                  <span className="px-2.5 py-1 rounded-lg bg-black/50 border border-white/12 text-[10.5px] font-mono text-amber-200">
                    60+ Character-Locked Reels
                  </span>
                  <span className="px-2.5 py-1 rounded-lg bg-black/50 border border-white/12 text-[10.5px] font-mono text-white/80">
                    Odi · Mill · Sillow Continuity
                  </span>
                </div>
              </div>

              <div className="lg:col-span-4 flex lg:justify-end">
                <button
                  type="button"
                  onClick={handleExploreHub}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-5 py-3.5 rounded-xl bg-cyan-400/15 hover:bg-cyan-400 text-cyan-200 hover:text-slate-950 border border-cyan-400/55 hover:border-cyan-300 font-mono font-bold text-xs sm:text-sm tracking-wide transition-all cursor-pointer min-h-[48px] shadow-[0_0_24px_rgba(56,189,248,0.18)] touch-manipulation"
                >
                  <Play className="w-4 h-4 shrink-0 fill-current" />
                  <span>Explore the Visualizer Hub</span>
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* ================================================================= */}
        {/* SECTION D — INTERACTIVE PROJECT BRIEF & DIRECT MAIL FORM          */}
        {/* ================================================================= */}
        <section
          id="project-brief"
          ref={briefSectionRef}
          aria-labelledby="project-brief-heading"
          className="scroll-mt-24"
        >
          <div className="relative rounded-3xl bg-[rgba(8,13,26,0.84)] backdrop-blur-md border border-amber-400/30 p-5 sm:p-8 lg:p-10 shadow-[0_24px_70px_rgba(0,0,0,0.72)] overflow-hidden">
            {/* Top Gold / Cyan Hairline Accent */}
            <div
              aria-hidden="true"
              className="absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-amber-400/75 via-cyan-400/60 to-transparent pointer-events-none"
            />

            <div className="relative z-10 max-w-3xl mx-auto space-y-6 sm:space-y-7">
              {/* Form Header */}
              <div className="space-y-2.5">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-400/12 border border-amber-400/40 text-amber-200 font-mono text-[10px] font-extrabold uppercase tracking-[0.16em]">
                  <Send className="w-3 h-3 text-amber-300 shrink-0" />
                  <span>PROJECT BRIEF • DIRECT DISPATCH</span>
                </div>
                <h2
                  id="project-brief-heading"
                  className="text-2xl sm:text-3xl font-display font-extrabold text-white tracking-tight"
                >
                  Send Your Project Brief
                </h2>
                <p className="text-xs sm:text-sm font-sans text-white/70 leading-relaxed">
                  Share your vision, release timeline, track/project links, and what you want to build.
                  Goes directly to{' '}
                  <a
                    href={`mailto:${STUDIO_EMAIL}`}
                    className="text-cyan-300 hover:text-cyan-200 font-mono font-semibold underline underline-offset-4"
                  >
                    {STUDIO_EMAIL}
                  </a>
                  .
                </p>
              </div>

              {/* Submission Confirmation Banner (Direct Email or Seamless Mailto Fallback) */}
              {submitState.status !== 'idle' && (
                <div
                  role="status"
                  className="p-4 sm:p-5 rounded-2xl bg-emerald-950/60 border border-emerald-400/45 text-emerald-100 space-y-3 shadow-[0_0_24px_rgba(16,185,129,0.16)]"
                >
                  <div className="flex items-start gap-3">
                    <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                    <div className="space-y-1 min-w-0 flex-1">
                      <div className="text-xs sm:text-sm font-mono font-bold uppercase tracking-wider text-emerald-300">
                        {submitState.status === 'sent'
                          ? `Brief Sent Directly to ${STUDIO_EMAIL}`
                          : `Brief Prepared for ${STUDIO_EMAIL}`}
                      </div>
                      <p className="text-xs sm:text-sm font-sans text-emerald-100/90 leading-relaxed">
                        {submitState.message}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 pt-1">
                    {submitState.mailtoHref && (
                      <a
                        href={submitState.mailtoHref}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/50 text-emerald-200 font-mono text-xs font-semibold transition-colors min-h-[44px]"
                      >
                        <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                        <span>Open in Mail App</span>
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={handleCopyBrief}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-white font-mono text-xs font-semibold transition-colors cursor-pointer min-h-[44px]"
                    >
                      {copiedBrief ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                          <span>Brief Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
                          <span>Copy Formatted Brief</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}

              {/* Interactive Project Brief Form */}
              <form onSubmit={handleSubmitBrief} className="space-y-5" noValidate>
                {/* Row 1: Name / Artist + Email */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="brief-name"
                      className="block text-[11px] font-mono font-bold uppercase tracking-wider text-white/70"
                    >
                      Name / Artist or Brand <span className="text-amber-300">*</span>
                    </label>
                    <input
                      ref={nameInputRef}
                      id="brief-name"
                      type="text"
                      required
                      autoComplete="name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Nova Vale / Independent Label"
                      className="w-full min-h-[48px] rounded-xl bg-[#040812] border border-white/15 focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400/40 px-4 py-3 text-base sm:text-sm font-sans text-white placeholder-white/30 outline-none transition-colors"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="brief-email"
                      className="block text-[11px] font-mono font-bold uppercase tracking-wider text-white/70"
                    >
                      Your Email <span className="text-amber-300">*</span>
                    </label>
                    <input
                      id="brief-email"
                      type="email"
                      required
                      inputMode="email"
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@domain.com"
                      className="w-full min-h-[48px] rounded-xl bg-[#040812] border border-white/15 focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400/40 px-4 py-3 text-base sm:text-sm font-sans text-white placeholder-white/30 outline-none transition-colors"
                    />
                  </div>
                </div>

                {/* Row 2: Selected Direction / Package (Interactive Selectable Pills) */}
                <div className="space-y-2">
                  <span
                    id="brief-package-label"
                    className="block text-[11px] font-mono font-bold uppercase tracking-wider text-white/70"
                  >
                    Selected Direction / Package
                  </span>
                  <div
                    role="radiogroup"
                    aria-labelledby="brief-package-label"
                    className="grid grid-cols-1 sm:grid-cols-2 gap-2.5"
                  >
                    {PACKAGE_OPTIONS.map((pkg) => {
                      const active = selectedPackage === pkg.value;
                      return (
                        <button
                          key={pkg.value}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          onClick={() => {
                            soundManager.playTone(580, 0.04);
                            setSelectedPackage(pkg.value);
                          }}
                          className={`min-h-[52px] px-3.5 py-2.5 rounded-xl border text-left font-mono text-xs transition-all cursor-pointer flex items-center justify-between gap-2.5 touch-manipulation ${
                            active
                              ? 'bg-cyan-950/75 border-amber-400/75 text-white font-bold shadow-[0_0_16px_rgba(251,191,36,0.14)]'
                              : 'bg-[#040812] border-white/12 hover:border-white/30 text-white/75 hover:text-white'
                          }`}
                        >
                          <span className="flex flex-col gap-0.5 min-w-0">
                            <span className="leading-snug">{pkg.label}</span>
                            <span
                              className={`text-[10.5px] font-semibold ${
                                active ? 'text-amber-300' : 'text-cyan-300/80'
                              }`}
                            >
                              {pkg.priceTag}
                            </span>
                          </span>
                          <span
                            className={`w-4 h-4 rounded-full flex items-center justify-center shrink-0 border ${
                              active
                                ? 'bg-amber-400 border-amber-300 text-slate-950'
                                : 'border-white/25 bg-transparent'
                            }`}
                          >
                            {active && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Row 3: Target Timeline (Optional Pills) */}
                <div className="space-y-2">
                  <span
                    id="brief-timeline-label"
                    className="inline-flex items-center gap-1.5 text-[11px] font-mono font-bold uppercase tracking-wider text-white/70"
                  >
                    <Clock className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
                    <span>Target Timeline</span>
                    <span className="text-white/40 font-normal normal-case">(Optional)</span>
                  </span>
                  <div
                    role="radiogroup"
                    aria-labelledby="brief-timeline-label"
                    className="grid grid-cols-2 sm:grid-cols-4 gap-2"
                  >
                    {TIMELINE_OPTIONS.map((opt) => {
                      const active = timeline === opt;
                      return (
                        <button
                          key={opt}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          onClick={() => {
                            soundManager.playTone(540, 0.04);
                            setTimeline(opt);
                          }}
                          className={`min-h-[44px] px-3 py-2 rounded-xl border font-mono text-xs transition-colors cursor-pointer touch-manipulation ${
                            active
                              ? 'bg-cyan-400/15 border-cyan-400/70 text-cyan-200 font-bold'
                              : 'bg-[#040812] border-white/12 hover:border-white/30 text-white/65 hover:text-white'
                          }`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Row 4: Project Description & Vision */}
                <div className="space-y-1.5">
                  <label
                    htmlFor="brief-description"
                    className="block text-[11px] font-mono font-bold uppercase tracking-wider text-white/70"
                  >
                    Project Description &amp; Vision <span className="text-amber-300">*</span>
                  </label>
                  <textarea
                    id="brief-description"
                    required
                    rows={5}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Describe your music/project, visual vibe, deliverables needed, references, or goals..."
                    className="w-full rounded-xl bg-[#040812] border border-white/15 focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400/40 px-4 py-3 text-base sm:text-sm font-sans text-white placeholder-white/30 outline-none transition-colors resize-y leading-relaxed"
                  />
                </div>

                {/* Inline Validation Error */}
                {formError && (
                  <div
                    role="alert"
                    className="p-3.5 rounded-xl bg-red-950/75 border border-red-500/45 text-red-200 text-xs sm:text-sm font-mono flex items-start gap-2.5"
                  >
                    <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                    <span className="leading-relaxed">{formError}</span>
                  </div>
                )}

                {/* Submit Row + Copy Formatted Brief Utility */}
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1">
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="flex-1 min-h-[52px] py-3.5 px-5 rounded-xl bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-300 hover:from-amber-300 hover:to-yellow-200 disabled:opacity-60 disabled:cursor-not-allowed text-slate-950 font-mono font-extrabold text-xs sm:text-[13px] tracking-wider uppercase shadow-[0_0_28px_rgba(251,191,36,0.3)] transition-transform duration-150 transform-gpu hover:scale-[1.01] active:scale-[0.99] cursor-pointer flex items-center justify-center gap-2 touch-manipulation"
                  >
                    {isSubmitting ? (
                      <>
                        <span className="w-4 h-4 border-2 border-slate-950 border-t-transparent rounded-full animate-spin shrink-0" />
                        <span>DISPATCHING BRIEF...</span>
                      </>
                    ) : (
                      <>
                        <span>SEND BRIEF TO ODI@SILLOWMILL.COM</span>
                        <ArrowRight className="w-4 h-4 text-slate-950 shrink-0" />
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={handleCopyBrief}
                    className="sm:w-auto min-h-[52px] py-3.5 px-4 rounded-xl bg-white/[0.04] hover:bg-cyan-950/60 border border-white/15 hover:border-cyan-400/45 text-white/85 hover:text-cyan-200 font-mono text-xs font-semibold transition-colors cursor-pointer flex items-center justify-center gap-2 whitespace-nowrap touch-manipulation"
                  >
                    {copiedBrief ? (
                      <>
                        <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                        <span className="text-emerald-300">Copied Brief</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4 text-cyan-300 shrink-0" />
                        <span>Copy Formatted Brief</span>
                      </>
                    )}
                  </button>
                </div>

                {/* Direct Mailto Backup Note */}
                <p className="text-[11px] font-mono text-white/45 text-center sm:text-left leading-relaxed">
                  Prefer your own email client?{' '}
                  <a
                    href={buildMailtoHref()}
                    className="text-cyan-300/90 hover:text-cyan-200 underline underline-offset-4"
                  >
                    Open pre-filled email to {STUDIO_EMAIL}
                  </a>
                  .
                </p>
              </form>
            </div>
          </div>
        </section>
      </div>

      {/* Frosted Legal Footer rendered inside full-height 2 → 1 → 3 container so 3.png extends cleanly to bottom edge */}
      <SiteFooter variant="services" onNavigate={onNavigateLegal} />

      {/* Universal Silent Fullscreen Dark-Glass Media Lightbox Across All 3 Production Tiers */}
      {activeLightboxMedia &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`${activeLightboxMedia.label} — Fullscreen Media Preview`}
            data-reference-lightbox="true"
            data-lightbox-kind={activeLightboxMedia.kind}
            data-lightbox-id={activeLightboxMedia.id}
            onClick={() => setActiveLightboxMedia(null)}
            className="fixed inset-0 z-[120] bg-black/92 backdrop-blur-xl flex flex-col items-center justify-center p-3 sm:p-6"
          >
            {/* Close Button (44px+ touch target) */}
            <button
              type="button"
              data-lightbox-close="true"
              aria-label="Close media preview"
              onClick={(e) => {
                e.stopPropagation();
                setActiveLightboxMedia(null);
              }}
              className="fixed top-4 right-4 sm:top-6 sm:right-6 z-30 min-w-[44px] min-h-[44px] rounded-full bg-[#070D19]/90 border border-white/20 hover:border-cyan-400/70 text-white/90 hover:text-cyan-200 flex items-center justify-center shadow-[0_8px_28px_rgba(0,0,0,0.85)] transition-all duration-200 active:scale-95 cursor-pointer touch-manipulation"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Media Stage */}
            <div
              onClick={(e) => e.stopPropagation()}
              className="relative max-w-[94vw] sm:max-w-[90vw] flex flex-col items-center gap-3"
            >
              <div
                className={`relative rounded-2xl overflow-hidden bg-[#030712] border shadow-[0_24px_80px_rgba(0,0,0,0.9)] ${
                  activeLightboxMedia.group === 'content-engine'
                    ? 'border-[#F5B82E]/45 shadow-[0_24px_80px_rgba(0,0,0,0.9),0_0_40px_rgba(245,184,46,0.16)]'
                    : 'border-cyan-400/35 shadow-[0_24px_80px_rgba(0,0,0,0.9),0_0_40px_rgba(56,189,248,0.16)]'
                }`}
              >
                {activeLightboxMedia.kind === 'video' ? (
                  <video
                    key={activeLightboxMedia.src}
                    src={activeLightboxMedia.src}
                    poster={activeLightboxMedia.poster}
                    autoPlay
                    muted
                    loop
                    playsInline
                    preload="auto"
                    disablePictureInPicture
                    disableRemotePlayback
                    aria-label={activeLightboxMedia.alt}
                    style={{
                      transform: 'translateZ(0)',
                      WebkitTransform: 'translateZ(0)',
                      backfaceVisibility: 'hidden',
                      WebkitBackfaceVisibility: 'hidden',
                    }}
                    className="block max-w-[92vw] max-h-[78dvh] sm:max-h-[82dvh] w-auto h-auto object-contain"
                  />
                ) : (
                  <img
                    src={activeLightboxMedia.src}
                    alt={activeLightboxMedia.alt}
                    width={activeLightboxMedia.width}
                    height={activeLightboxMedia.height}
                    className="block max-w-[92vw] max-h-[78dvh] sm:max-h-[82dvh] w-auto h-auto object-contain"
                  />
                )}
              </div>

              {/* Clean Caption & Sibling Switcher Bar */}
              <div className="w-full flex flex-col sm:flex-row items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-xl bg-[#070D19]/90 border border-white/15 shadow-2xl">
                <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2.5 text-center sm:text-left">
                  <span
                    className={`font-mono text-xs font-extrabold uppercase tracking-wider ${
                      activeLightboxMedia.group === 'content-engine' ? 'text-[#F5B82E]' : 'text-cyan-200'
                    }`}
                  >
                    {activeLightboxMedia.label}
                  </span>
                  <span className="hidden sm:inline text-white/25">·</span>
                  <span className="text-xs font-sans text-white/70">
                    {activeLightboxMedia.subtitle}
                  </span>
                </div>

                {TIER_LIGHTBOX_GROUPS[activeLightboxMedia.group].length > 1 && (
                  <div className="flex flex-wrap items-center justify-center gap-1.5">
                    {TIER_LIGHTBOX_GROUPS[activeLightboxMedia.group].map((item) => {
                      const isCurrent = item.id === activeLightboxMedia.id;
                      const isGold = activeLightboxMedia.group === 'content-engine';
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            soundManager.playTone(620, 0.04);
                            setActiveLightboxMedia(item);
                          }}
                          className={`px-2.5 py-1.5 min-h-[34px] rounded-lg font-mono text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer touch-manipulation border whitespace-nowrap ${
                            isCurrent
                              ? isGold
                                ? 'bg-[#F5B82E]/20 border-[#F5B82E]/70 text-amber-200'
                                : 'bg-cyan-400/20 border-cyan-400/70 text-cyan-200'
                              : 'bg-white/[0.04] border-white/10 text-white/65 hover:text-white hover:border-white/25'
                          }`}
                        >
                          {item.label}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};

export default CreativeServicesPage;
