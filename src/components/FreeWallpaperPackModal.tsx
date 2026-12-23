/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  Sparkles,
  Smartphone,
  Tablet,
  Monitor,
  CheckCircle2,
  Mail,
  Gift,
  ChevronLeft,
  ChevronRight,
  ArrowRight,
  Maximize2,
  Maximize,
  Minimize,
} from 'lucide-react';
import { soundManager } from '../utils/audio';

import { OPEN_WALLPAPER_PACK_EVENT, openFreeWallpaperPackModal } from '../utils/wallpaperModal';
export { OPEN_WALLPAPER_PACK_EVENT, openFreeWallpaperPackModal };

const WALLPAPER_WAITLIST_STORAGE_KEY = 'akinoya_wallpaper_waitlist_email';

export type WallpaperDeviceId = 'mobile' | 'tablet' | 'desktop';

export interface WallpaperDeviceSlot {
  id: WallpaperDeviceId;
  label: string;
  spec: string;
  aspectClass: string;
  colSpanClass: string;
  previewWidth: number;
  previewHeight: number;
  lightboxWidth: number;
  lightboxHeight: number;
}

export const FREE_WALLPAPER_SLOTS: WallpaperDeviceSlot[] = [
  {
    id: 'mobile',
    label: 'Mobile',
    spec: '1290 × 2796',
    aspectClass: 'aspect-[9/19.5]',
    colSpanClass: 'sm:col-span-3',
    previewWidth: 640,
    previewHeight: 1387,
    lightboxWidth: 1290,
    lightboxHeight: 2796,
  },
  {
    id: 'tablet',
    label: 'Tablet',
    spec: '2048 × 1536',
    aspectClass: 'aspect-[4/3]',
    colSpanClass: 'sm:col-span-4',
    previewWidth: 640,
    previewHeight: 480,
    lightboxWidth: 2048,
    lightboxHeight: 1536,
  },
  {
    id: 'desktop',
    label: 'Desktop',
    spec: '3840 × 2160',
    aspectClass: 'aspect-video',
    colSpanClass: 'sm:col-span-5',
    previewWidth: 800,
    previewHeight: 450,
    lightboxWidth: 2560,
    lightboxHeight: 1440,
  },
];

export interface WallpaperPackDefinition {
  id: 'aurora-night' | 'campfire' | 'river-of-light';
  number: number;
  name: string;
  displayName: string;
  stepLabel: string;
  previews: Record<WallpaperDeviceId, string>;
  lightbox: Record<WallpaperDeviceId, string>;
  theme: {
    topLineClass: string;
    modalBorderClass: string;
    modalShadowStyle: string;
    stageGlowStyle: string;
    ambientOrbPrimaryClass: string;
    ambientOrbSecondaryClass: string;
    stepPillClass: string;
    activeDotClass: string;
    cardHoverBorderClass: string;
    activeTabClass: string;
    iconAccentClass: string;
  };
}

export const WALLPAPER_PACKS: WallpaperPackDefinition[] = [
  {
    id: 'aurora-night',
    number: 1,
    name: 'Aurora Night',
    displayName: '1. Aurora Night',
    stepLabel: '1 / 3 · Aurora Night',
    previews: {
      mobile: '/Wallpaper/previews/aurora-night-mobile.webp',
      tablet: '/Wallpaper/previews/aurora-night-tablet.webp',
      desktop: '/Wallpaper/previews/aurora-night-desktop.webp',
    },
    lightbox: {
      mobile: '/Wallpaper/lightbox/aurora-night-mobile.webp',
      tablet: '/Wallpaper/lightbox/aurora-night-tablet.webp',
      desktop: '/Wallpaper/lightbox/aurora-night-desktop.webp',
    },
    theme: {
      topLineClass: 'from-transparent via-emerald-400 via-cyan-300 to-purple-400',
      modalBorderClass: 'border-emerald-400/35',
      modalShadowStyle:
        '0 28px 90px rgba(0,0,0,0.92), 0 0 56px rgba(16,185,129,0.16), 0 0 90px rgba(168,85,247,0.10)',
      stageGlowStyle:
        'radial-gradient(ellipse 75% 65% at 22% 35%, rgba(16,185,129,0.22), transparent 65%), radial-gradient(ellipse 70% 60% at 78% 35%, rgba(34,211,238,0.18), transparent 65%), radial-gradient(ellipse 65% 55% at 50% 90%, rgba(168,85,247,0.18), transparent 70%)',
      ambientOrbPrimaryClass: 'bg-emerald-400/15',
      ambientOrbSecondaryClass: 'bg-purple-500/14',
      stepPillClass:
        'bg-emerald-950/80 border-emerald-400/50 text-emerald-200 shadow-[0_0_16px_rgba(16,185,129,0.22)]',
      activeDotClass: 'bg-gradient-to-r from-emerald-400 to-cyan-300 shadow-[0_0_10px_rgba(52,211,153,0.7)]',
      cardHoverBorderClass: 'hover:border-emerald-300/55',
      activeTabClass:
        'bg-emerald-500/20 border-emerald-400/60 text-emerald-100 shadow-[0_0_14px_rgba(16,185,129,0.22)]',
      iconAccentClass: 'text-emerald-300',
    },
  },
  {
    id: 'campfire',
    number: 2,
    name: 'Campfire',
    displayName: '2. Campfire',
    stepLabel: '2 / 3 · Campfire',
    previews: {
      mobile: '/Wallpaper/previews/campfire-mobile.webp',
      tablet: '/Wallpaper/previews/campfire-tablet.webp',
      desktop: '/Wallpaper/previews/campfire-desktop.webp',
    },
    lightbox: {
      mobile: '/Wallpaper/lightbox/campfire-mobile.webp',
      tablet: '/Wallpaper/lightbox/campfire-tablet.webp',
      desktop: '/Wallpaper/lightbox/campfire-desktop.webp',
    },
    theme: {
      topLineClass: 'from-transparent via-amber-400 via-orange-400 to-yellow-300',
      modalBorderClass: 'border-amber-400/35',
      modalShadowStyle:
        '0 28px 90px rgba(0,0,0,0.92), 0 0 56px rgba(245,158,11,0.18), 0 0 90px rgba(249,115,22,0.10)',
      stageGlowStyle:
        'radial-gradient(ellipse 75% 65% at 25% 35%, rgba(245,158,11,0.24), transparent 65%), radial-gradient(ellipse 70% 60% at 78% 35%, rgba(249,115,22,0.20), transparent 65%), radial-gradient(ellipse 65% 55% at 50% 90%, rgba(250,204,21,0.16), transparent 70%)',
      ambientOrbPrimaryClass: 'bg-amber-400/16',
      ambientOrbSecondaryClass: 'bg-orange-500/14',
      stepPillClass:
        'bg-amber-950/80 border-amber-400/50 text-amber-200 shadow-[0_0_16px_rgba(245,158,11,0.24)]',
      activeDotClass: 'bg-gradient-to-r from-amber-400 to-orange-300 shadow-[0_0_10px_rgba(251,191,36,0.7)]',
      cardHoverBorderClass: 'hover:border-amber-300/55',
      activeTabClass:
        'bg-amber-500/20 border-amber-400/60 text-amber-100 shadow-[0_0_14px_rgba(245,158,11,0.22)]',
      iconAccentClass: 'text-amber-300',
    },
  },
  {
    id: 'river-of-light',
    number: 3,
    name: 'River Of Light',
    displayName: '3. River Of Light',
    stepLabel: '3 / 3 · River Of Light',
    previews: {
      mobile: '/Wallpaper/previews/river-of-light-mobile.webp',
      tablet: '/Wallpaper/previews/river-of-light-tablet.webp',
      desktop: '/Wallpaper/previews/river-of-light-desktop.webp',
    },
    lightbox: {
      mobile: '/Wallpaper/lightbox/river-of-light-mobile.webp',
      tablet: '/Wallpaper/lightbox/river-of-light-tablet.webp',
      desktop: '/Wallpaper/lightbox/river-of-light-desktop.webp',
    },
    theme: {
      topLineClass: 'from-transparent via-sky-400 via-teal-300 to-violet-400',
      modalBorderClass: 'border-sky-400/35',
      modalShadowStyle:
        '0 28px 90px rgba(0,0,0,0.92), 0 0 56px rgba(56,189,248,0.18), 0 0 90px rgba(139,92,246,0.14)',
      stageGlowStyle:
        'radial-gradient(ellipse 75% 65% at 22% 35%, rgba(56,189,248,0.24), transparent 65%), radial-gradient(ellipse 70% 60% at 78% 35%, rgba(45,212,191,0.18), transparent 65%), radial-gradient(ellipse 65% 55% at 50% 90%, rgba(139,92,246,0.22), transparent 70%)',
      ambientOrbPrimaryClass: 'bg-sky-400/16',
      ambientOrbSecondaryClass: 'bg-violet-500/16',
      stepPillClass:
        'bg-sky-950/80 border-sky-400/50 text-sky-200 shadow-[0_0_16px_rgba(56,189,248,0.24)]',
      activeDotClass: 'bg-gradient-to-r from-sky-400 to-violet-400 shadow-[0_0_10px_rgba(56,189,248,0.7)]',
      cardHoverBorderClass: 'hover:border-sky-300/55',
      activeTabClass:
        'bg-sky-500/20 border-sky-400/60 text-sky-100 shadow-[0_0_14px_rgba(56,189,248,0.22)]',
      iconAccentClass: 'text-sky-300',
    },
  },
];

function preloadImageUrls(urls: string[]): void {
  if (typeof window === 'undefined') return;
  for (const url of urls) {
    const img = new Image();
    img.decoding = 'async';
    img.src = url;
  }
}

export interface FreeWallpaperPackModalProps {
  /** Kept for compatibility with App mount; modal strictly opens on explicit user click */
  route?: string;
}

export const FreeWallpaperPackModal: React.FC<FreeWallpaperPackModalProps> = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [activePackIndex, setActivePackIndex] = useState(0);
  const [slideDirection, setSlideDirection] = useState<1 | -1>(1);
  const [mobileFormat, setMobileFormat] = useState<WallpaperDeviceId>('mobile');
  const [zoomedDevice, setZoomedDevice] = useState<WallpaperDeviceId | null>(null);
  const [loadedUrls, setLoadedUrls] = useState<Record<string, boolean>>({});
  const [isNativeFullscreen, setIsNativeFullscreen] = useState(false);

  const [email, setEmail] = useState('');
  const [registeredEmail, setRegisteredEmail] = useState<string | null>(() => {
    if (typeof window === 'undefined') return null;
    try {
      return localStorage.getItem(WALLPAPER_WAITLIST_STORAGE_KEY);
    } catch {
      return null;
    }
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [emailError, setEmailError] = useState<string | null>(null);

  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const preloadedSecondaryRef = useRef(false);
  const lightboxContainerRef = useRef<HTMLDivElement | null>(null);

  const canUseFullscreen =
    typeof document !== 'undefined' &&
    Boolean(document.fullscreenEnabled);

  const closeLightbox = useCallback(() => {
    if (typeof document !== 'undefined' && document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    }
    setZoomedDevice(null);
  }, []);

  const toggleNativeFullscreen = useCallback(() => {
    if (typeof document === 'undefined' || !document.fullscreenEnabled) return;
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    } else if (lightboxContainerRef.current?.requestFullscreen) {
      lightboxContainerRef.current.requestFullscreen().catch(() => {});
    }
  }, []);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const onFsChange = () => {
      setIsNativeFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const activePack = WALLPAPER_PACKS[activePackIndex] || WALLPAPER_PACKS[0];

  const markLoaded = useCallback((url: string) => {
    setLoadedUrls((prev) => (prev[url] ? prev : { ...prev, [url]: true }));
  }, []);

  const handleClose = useCallback(() => {
    soundManager.playTone(420, 0.04);
    closeLightbox();
    setIsOpen(false);
  }, [closeLightbox]);

  const goToPack = useCallback(
    (nextIndex: number) => {
      const total = WALLPAPER_PACKS.length;
      const wrapped = ((nextIndex % total) + total) % total;
      if (wrapped === activePackIndex) return;
      const diff = wrapped - activePackIndex;
      const dir: 1 | -1 =
        diff === 1 || diff === -(total - 1) ? 1 : -1;
      setSlideDirection(dir);
      setActivePackIndex(wrapped);
      soundManager.playTone(dir === 1 ? 560 : 500, 0.035);
    },
    [activePackIndex]
  );

  const handlePrevPack = useCallback(() => {
    goToPack(activePackIndex - 1);
  }, [activePackIndex, goToPack]);

  const handleNextPack = useCallback(() => {
    goToPack(activePackIndex + 1);
  }, [activePackIndex, goToPack]);

  // Strictly on-click open: preload Pack 1 previews immediately before paint
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handleManualOpen = () => {
      preloadImageUrls(Object.values(WALLPAPER_PACKS[0].previews));
      try {
        const savedEmail = localStorage.getItem(WALLPAPER_WAITLIST_STORAGE_KEY);
        if (savedEmail) {
          setRegisteredEmail(savedEmail);
          setEmail(savedEmail);
        }
      } catch {}
      setZoomedDevice(null);
      setIsOpen(true);
    };
    window.addEventListener(OPEN_WALLPAPER_PACK_EVENT, handleManualOpen);
    return () => window.removeEventListener(OPEN_WALLPAPER_PACK_EVENT, handleManualOpen);
  }, []);

  // Silently preload Packs 2 & 3 in the background once the modal opens so switching is 0ms instant
  useEffect(() => {
    if (!isOpen || preloadedSecondaryRef.current || typeof window === 'undefined') return;
    preloadedSecondaryRef.current = true;

    const warmSecondaryPacks = () => {
      const urls = WALLPAPER_PACKS.slice(1).flatMap((p) => Object.values(p.previews));
      preloadImageUrls(urls);
    };

    const w = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (typeof w.requestIdleCallback === 'function') {
      const id = w.requestIdleCallback(warmSecondaryPacks, { timeout: 600 });
      return () => w.cancelIdleCallback?.(id);
    }
    const timer = window.setTimeout(warmSecondaryPacks, 120);
    return () => window.clearTimeout(timer);
  }, [isOpen]);

  // Keyboard navigation (← / → to switch packs, Esc to close lightbox or modal) + scroll lock
  useEffect(() => {
    if (!isOpen || typeof document === 'undefined') return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable);

      if (e.key === 'Escape') {
        e.preventDefault();
        if (zoomedDevice) {
          closeLightbox();
        } else {
          handleClose();
        }
        return;
      }

      if (isTyping) return;

      if (e.key === 'ArrowRight') {
        e.preventDefault();
        handleNextPack();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handlePrevPack();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, zoomedDevice, closeLightbox, handleClose, handleNextPack, handlePrevPack]);

  // Native touch swipe left/right to switch packs
  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length !== 1) return;
    touchStartRef.current = {
      x: e.touches[0].clientX,
      y: e.touches[0].clientY,
    };
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    const start = touchStartRef.current;
    touchStartRef.current = null;
    if (!start || e.changedTouches.length !== 1) return;
    const dx = e.changedTouches[0].clientX - start.x;
    const dy = e.changedTouches[0].clientY - start.y;
    if (Math.abs(dx) >= 42 && Math.abs(dx) > Math.abs(dy) * 1.2) {
      if (dx < 0) {
        handleNextPack();
      } else {
        handlePrevPack();
      }
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = email.trim().toLowerCase();
    if (!cleaned || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleaned)) {
      setEmailError('Please enter a valid email address so we can send your 4K wallpaper pack.');
      return;
    }

    setEmailError(null);
    setIsSubmitting(true);
    soundManager.playTone(680, 0.06);

    try {
      await fetch('/api/whitelist/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: cleaned,
          source: 'Free Äkinoya Wallpaper Pack Early Access',
          chapter: 'Free Äkinoya Wallpaper Pack (Mobile, Tablet & Desktop)',
          notes:
            'Requested full uncompressed 4K wallpaper pack (Aurora Night, Campfire & River Of Light — Mobile, Tablet & Desktop)',
        }),
      }).catch(() => {});

      try {
        localStorage.setItem(WALLPAPER_WAITLIST_STORAGE_KEY, cleaned);
      } catch {}

      setRegisteredEmail(cleaned);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (typeof document === 'undefined') return null;

  const activeMobileSlot =
    FREE_WALLPAPER_SLOTS.find((s) => s.id === mobileFormat) || FREE_WALLPAPER_SLOTS[0];
  const zoomedSlot = zoomedDevice
    ? FREE_WALLPAPER_SLOTS.find((s) => s.id === zoomedDevice) || null
    : null;

  const getDeviceIcon = (id: WallpaperDeviceId) =>
    id === 'desktop' ? Monitor : id === 'tablet' ? Tablet : Smartphone;

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="free-wallpaper-pack-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="free-wallpaper-pack-title"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2, ease: 'easeOut' }}
          style={{ zIndex: 150000 }}
          className="fixed inset-0 z-[150000] flex items-center justify-center p-2.5 sm:p-5 bg-[#02050d]/85 backdrop-blur-xl"
          onClick={handleClose}
        >
          <motion.div
            key="free-wallpaper-pack-card"
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 8 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            style={{
              transform: 'translate3d(0,0,0)',
              WebkitMaskImage: '-webkit-radial-gradient(white, black)',
              boxShadow: activePack.theme.modalShadowStyle,
            }}
            onClick={(e) => e.stopPropagation()}
            className={`relative w-full max-w-4xl max-h-[92dvh] overflow-y-auto overflow-x-hidden overscroll-contain rounded-3xl bg-gradient-to-b from-[#0a1224]/95 via-[#060b16]/96 to-[#04070f]/98 backdrop-blur-xl border ${activePack.theme.modalBorderClass} p-3.5 sm:p-5 md:p-6 lg:p-7 text-white box-border transition-[border-color,box-shadow] duration-500`}
          >
            {/* Adaptive Pack-Accent Ambient Backdrop Glows (Zero Horizontal Bleed) */}
            <div
              aria-hidden="true"
              className="absolute inset-0 overflow-hidden rounded-3xl pointer-events-none"
            >
              <div
                className={`absolute inset-x-8 top-0 h-[2px] bg-gradient-to-r ${activePack.theme.topLineClass} rounded-full transition-all duration-500`}
              />
              <div
                className={`absolute -top-28 -right-24 w-72 h-72 rounded-full ${activePack.theme.ambientOrbPrimaryClass} blur-3xl transition-colors duration-500`}
              />
              <div
                className={`absolute -bottom-28 -left-24 w-72 h-72 rounded-full ${activePack.theme.ambientOrbSecondaryClass} blur-3xl transition-colors duration-500`}
              />
            </div>

            {/* Prominent Touch-Friendly Close Button (44×44px) */}
            <button
              type="button"
              onClick={handleClose}
              aria-label="Close Wallpaper Pack"
              title="Close (Esc)"
              className="absolute top-3 right-3 sm:top-4 sm:right-4 z-30 min-w-[44px] min-h-[44px] w-11 h-11 rounded-xl bg-white/[0.08] hover:bg-white/[0.15] active:scale-95 border border-white/15 hover:border-white/35 text-white/80 hover:text-white flex items-center justify-center transition-all cursor-pointer touch-manipulation"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="relative z-10 space-y-3.5 sm:space-y-4">
              {/* Top Badges & Title */}
              <div className="space-y-1.5 pr-12">
                <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-950/90 border border-emerald-400/55 text-emerald-300 text-[9.5px] sm:text-[10px] font-mono font-extrabold tracking-wider uppercase shadow-[0_0_12px_rgba(16,185,129,0.25)] whitespace-nowrap">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse shadow-[0_0_8px_rgba(52,211,153,0.9)] shrink-0" />
                    <span>LIVE NOW · 3 PACKS</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/[0.06] border border-white/15 text-cyan-100/90 text-[8.5px] sm:text-[10px] font-mono font-bold tracking-wide sm:tracking-wider uppercase leading-snug max-w-full">
                    <Gift className="w-3 h-3 text-cyan-300 shrink-0" />
                    <span>100% FREE FOR EVERYONE · NO MEMBERSHIP REQUIRED</span>
                  </span>
                </div>

                <h2
                  id="free-wallpaper-pack-title"
                  className="text-base sm:text-xl lg:text-2xl font-display font-black text-white tracking-wide leading-tight"
                >
                  Free Äkinoya Wallpaper Pack
                </h2>
              </div>

              {/* Interactive Pack Navigation Header (Pill Step Indicator + Prev/Next + Dots) */}
              <div className="flex items-center justify-between gap-2 rounded-2xl bg-[#040812]/80 border border-white/10 px-2 py-1.5 sm:px-3 sm:py-2">
                <button
                  type="button"
                  onClick={handlePrevPack}
                  aria-label="Previous wallpaper pack"
                  title="Previous pack (←)"
                  className="min-w-[44px] min-h-[44px] sm:min-w-[40px] sm:min-h-[40px] rounded-xl bg-white/[0.05] hover:bg-white/[0.12] active:scale-95 border border-white/10 hover:border-white/25 text-white/85 hover:text-white flex items-center justify-center transition-all cursor-pointer touch-manipulation shrink-0"
                >
                  <ChevronLeft className="w-4 h-4 sm:w-5 sm:h-5" />
                </button>

                <div className="flex flex-col sm:flex-row items-center justify-center gap-1.5 sm:gap-3 min-w-0">
                  <span
                    data-active-pack={activePack.id}
                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-[10.5px] sm:text-xs font-mono font-extrabold tracking-wider uppercase transition-all duration-300 whitespace-nowrap ${activePack.theme.stepPillClass}`}
                  >
                    <Sparkles className="w-3 h-3 shrink-0" />
                    <span>{activePack.stepLabel}</span>
                  </span>

                  {/* Tappable Pack Dots / Step Buttons (1 · 2 · 3) */}
                  <div className="flex items-center gap-1.5" role="tablist" aria-label="Wallpaper packs">
                    {WALLPAPER_PACKS.map((pack, idx) => {
                      const isActive = idx === activePackIndex;
                      return (
                        <button
                          key={pack.id}
                          type="button"
                          role="tab"
                          aria-selected={isActive}
                          aria-label={pack.displayName}
                          title={pack.displayName}
                          onClick={() => goToPack(idx)}
                          className={`h-7 sm:h-7 px-2 rounded-full flex items-center justify-center gap-1.5 text-[10px] font-mono font-bold transition-all cursor-pointer touch-manipulation ${
                            isActive
                              ? 'bg-white/12 border border-white/25 text-white'
                              : 'bg-transparent border border-transparent text-white/45 hover:text-white/80 hover:bg-white/[0.05]'
                          }`}
                        >
                          <span
                            className={`rounded-full transition-all duration-300 ${
                              isActive
                                ? `w-4 h-1.5 ${pack.theme.activeDotClass}`
                                : 'w-1.5 h-1.5 bg-white/30'
                            }`}
                          />
                          <span className="hidden md:inline">{pack.number}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleNextPack}
                  aria-label="Next wallpaper pack"
                  title="Next pack (→)"
                  className="min-w-[44px] min-h-[44px] sm:min-w-[40px] sm:min-h-[40px] rounded-xl bg-white/[0.05] hover:bg-white/[0.12] active:scale-95 border border-white/10 hover:border-white/25 text-white/85 hover:text-white flex items-center justify-center transition-all cursor-pointer touch-manipulation shrink-0"
                >
                  <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5" />
                </button>
              </div>

              {/* Interactive Artwork Showcase Stage (Touch Swipe Enabled + Adaptive Radial Glow) */}
              <div
                onTouchStart={handleTouchStart}
                onTouchEnd={handleTouchEnd}
                className="relative rounded-2xl border border-white/10 bg-[#030712]/80 p-3 sm:p-4 lg:p-5 overflow-hidden"
              >
                {/* Adaptive Pack-Accent Radial Glow Behind Active Previews */}
                <div
                  aria-hidden="true"
                  style={{ background: activePack.theme.stageGlowStyle }}
                  className="absolute inset-0 pointer-events-none transition-all duration-500 opacity-95"
                />

                {/* Mobile-Only Compact Format Switcher (< 640px) so entire modal fits cleanly above the fold */}
                <div className="sm:hidden relative z-10 grid grid-cols-3 gap-1.5 mb-3">
                  {FREE_WALLPAPER_SLOTS.map((slot) => {
                    const DeviceIcon = getDeviceIcon(slot.id);
                    const isSelected = mobileFormat === slot.id;
                    return (
                      <button
                        key={slot.id}
                        type="button"
                        onClick={() => {
                          soundManager.playTone(540, 0.03);
                          setMobileFormat(slot.id);
                        }}
                        className={`min-h-[40px] px-2 py-1.5 rounded-xl border text-[11px] font-mono font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer touch-manipulation ${
                          isSelected
                            ? activePack.theme.activeTabClass
                            : 'bg-[#040915]/80 border-white/10 text-white/65 hover:text-white'
                        }`}
                      >
                        <DeviceIcon className="w-3.5 h-3.5 shrink-0" />
                        <span>{slot.label}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Animated Pack Transition Container */}
                <AnimatePresence mode="wait" initial={false}>
                  <motion.div
                    key={activePack.id}
                    initial={{ opacity: 0, x: slideDirection * 18, scale: 0.99 }}
                    animate={{ opacity: 1, x: 0, scale: 1 }}
                    exit={{ opacity: 0, x: slideDirection * -18, scale: 0.99 }}
                    transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                    style={{ transform: 'translate3d(0,0,0)', willChange: 'transform, opacity' }}
                    className="relative z-10"
                  >
                    {/* MOBILE SINGLE-FORMAT STAGE (< 640px) */}
                    <div className="sm:hidden flex flex-col items-center gap-2.5">
                      {(() => {
                        const slot = activeMobileSlot;
                        const src = activePack.previews[slot.id];
                        const isLoaded = Boolean(loadedUrls[src]);
                        const isPack1 = activePack.number === 1;
                        return (
                          <button
                            type="button"
                            onClick={() => {
                              soundManager.playTone(620, 0.04);
                              setZoomedDevice(slot.id);
                            }}
                            aria-label={`Inspect ${activePack.name} ${slot.label} wallpaper (${slot.spec})`}
                            className="group relative w-full flex flex-col items-center justify-center rounded-xl bg-[#040814]/75 border border-white/10 p-3 active:scale-[0.99] transition-transform cursor-pointer touch-manipulation"
                          >
                            <div
                              className={`relative overflow-hidden rounded-xl border border-white/15 bg-[#060d1c] shadow-[0_12px_32px_rgba(0,0,0,0.75)] ${slot.aspectClass} ${
                                slot.id === 'mobile'
                                  ? 'h-[230px] w-auto'
                                  : slot.id === 'tablet'
                                  ? 'w-full max-w-[260px]'
                                  : 'w-full max-w-[310px]'
                              }`}
                            >
                              {!isLoaded && (
                                <div className="absolute inset-0 bg-gradient-to-r from-[#081226] via-[#0e1d3a] to-[#081226] animate-pulse" />
                              )}
                              <img
                                ref={(el) => {
                                  if (el?.complete && el.naturalWidth > 0) markLoaded(src);
                                }}
                                src={src}
                                alt={`${activePack.displayName} — ${slot.label} Wallpaper (${slot.spec})`}
                                width={slot.previewWidth}
                                height={slot.previewHeight}
                                loading="eager"
                                decoding="async"
                                fetchPriority={isPack1 ? 'high' : 'auto'}
                                draggable={false}
                                onLoad={() => markLoaded(src)}
                                className={`w-full h-full object-cover transition-opacity duration-200 ${
                                  isLoaded ? 'opacity-100' : 'opacity-0'
                                }`}
                              />
                              <span className="absolute bottom-2 right-2 inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-black/70 backdrop-blur-md border border-white/15 text-[9.5px] font-mono font-bold text-white/90">
                                <Maximize2 className="w-3 h-3" />
                                <span>Zoom</span>
                              </span>
                            </div>

                            <div className="mt-2.5 flex items-center justify-between w-full px-1 text-[10.5px] font-mono text-white/65">
                              <span className="font-bold text-white/90">
                                {activePack.displayName} · {slot.label}
                              </span>
                              <span>{slot.spec}</span>
                            </div>
                          </button>
                        );
                      })()}

                      <p className="text-[10px] font-mono text-white/45 tracking-wide">
                        Swipe left/right to browse all 3 packs · Tap preview to zoom
                      </p>
                    </div>

                    {/* TABLET & DESKTOP 3-FORMAT SIDE-BY-SIDE SHOWCASE (>= 640px) */}
                    <div className="hidden sm:grid sm:grid-cols-12 gap-3 lg:gap-4 items-stretch">
                      {FREE_WALLPAPER_SLOTS.map((slot) => {
                        const DeviceIcon = getDeviceIcon(slot.id);
                        const src = activePack.previews[slot.id];
                        const isLoaded = Boolean(loadedUrls[src]);
                        const isPack1 = activePack.number === 1;

                        return (
                          <button
                            key={slot.id}
                            type="button"
                            data-wallpaper-device={slot.id}
                            onClick={() => {
                              soundManager.playTone(620, 0.04);
                              setZoomedDevice(slot.id);
                            }}
                            aria-label={`Inspect ${activePack.name} ${slot.label} wallpaper (${slot.spec})`}
                            className={`${slot.colSpanClass} group relative rounded-2xl bg-[#050a16]/85 border border-white/10 ${activePack.theme.cardHoverBorderClass} p-3 lg:p-3.5 flex flex-col justify-between gap-2.5 shadow-[0_12px_30px_rgba(0,0,0,0.65)] transition-all duration-300 sm:hover:-translate-y-1 hover:shadow-[0_18px_38px_rgba(0,0,0,0.85)] cursor-pointer text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400`}
                          >
                            {/* Fixed-Height Harmonized Stage with Explicit Native Aspect Container (CLS = 0) */}
                            <div className="relative w-full h-[185px] md:h-[205px] lg:h-[225px] rounded-xl bg-[#02050c]/90 border border-white/8 flex items-center justify-center p-2.5 overflow-hidden">
                              <div
                                className={`relative overflow-hidden rounded-lg border border-white/15 bg-[#071022] shadow-[0_8px_24px_rgba(0,0,0,0.8)] ${slot.aspectClass} ${
                                  slot.id === 'mobile'
                                    ? 'h-full w-auto max-w-full'
                                    : 'w-full max-h-full'
                                }`}
                              >
                                {!isLoaded && (
                                  <div className="absolute inset-0 bg-gradient-to-r from-[#081226] via-[#0f203f] to-[#081226] animate-pulse" />
                                )}
                                <img
                                  ref={(el) => {
                                    if (el?.complete && el.naturalWidth > 0) markLoaded(src);
                                  }}
                                  src={src}
                                  alt={`${activePack.displayName} — ${slot.label} Wallpaper (${slot.spec})`}
                                  width={slot.previewWidth}
                                  height={slot.previewHeight}
                                  loading="eager"
                                  decoding="async"
                                  fetchPriority={isPack1 ? 'high' : 'auto'}
                                  draggable={false}
                                  onLoad={() => markLoaded(src)}
                                  className={`w-full h-full object-cover transition-[opacity,transform] duration-300 ease-out group-hover:scale-[1.03] ${
                                    isLoaded ? 'opacity-100' : 'opacity-0'
                                  }`}
                                />
                              </div>

                              {/* Subtle Hover Zoom Cue */}
                              <span className="absolute top-2 right-2 w-7 h-7 rounded-lg bg-black/65 backdrop-blur-md border border-white/15 text-white/80 opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex items-center justify-center pointer-events-none">
                                <Maximize2 className="w-3.5 h-3.5" />
                              </span>
                            </div>

                            {/* Format Label & Resolution Spec (Stacked cleanly on Tablet, side-by-side on Desktop — zero truncation) */}
                            <div className="flex flex-col items-start gap-0.5 lg:flex-row lg:items-center lg:justify-between lg:gap-2 px-0.5">
                              <div className="flex items-center gap-1.5 min-w-0">
                                <DeviceIcon className={`w-3.5 h-3.5 shrink-0 ${activePack.theme.iconAccentClass}`} />
                                <span className="text-xs lg:text-[13px] font-display font-bold text-white whitespace-nowrap">
                                  {slot.label}
                                </span>
                              </div>
                              <span className="text-[9.5px] lg:text-[10px] font-mono text-white/55 whitespace-nowrap shrink-0">
                                {slot.spec}
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </motion.div>
                </AnimatePresence>
              </div>

              {/* 4K Email Delivery CTA Box (Preserves Existing Submission Logic & Validation) */}
              <div className="rounded-2xl bg-[#040915]/95 border border-white/12 p-3.5 sm:p-4 lg:p-5 space-y-3">
                {registeredEmail ? (
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-start gap-2.5">
                      <div className="w-9 h-9 rounded-xl bg-emerald-500/20 border border-emerald-400/45 flex items-center justify-center text-emerald-300 shrink-0 mt-0.5">
                        <CheckCircle2 className="w-4 h-4" />
                      </div>
                      <div className="space-y-0.5">
                        <div className="text-xs sm:text-sm font-mono font-bold text-emerald-300">
                          Your 4K Wallpaper Pack Request Is Confirmed!
                        </div>
                        <p className="text-[11px] sm:text-xs font-sans text-white/75 leading-relaxed">
                          We&apos;re sending all 3 uncompressed 4K packs (<strong className="text-white">Aurora Night</strong>, <strong className="text-white">Campfire</strong> &amp; <strong className="text-white">River Of Light</strong> — Mobile, Tablet &amp; Desktop) to <strong className="text-cyan-200">{registeredEmail}</strong>.
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setRegisteredEmail(null);
                        setEmail('');
                      }}
                      className="shrink-0 min-h-[44px] px-3.5 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 text-white/80 hover:text-white font-mono font-bold text-[11px] tracking-wide transition-colors cursor-pointer touch-manipulation"
                    >
                      Change Email
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleEmailSubmit} className="space-y-2.5">
                    <label
                      htmlFor="wallpaper-pack-email"
                      className="block text-[11.5px] sm:text-xs font-sans text-white/85 leading-relaxed"
                    >
                      Want the full uncompressed 4K versions? Enter your email below and we&apos;ll send all 3 packs (Mobile, Tablet &amp; Desktop) straight to your inbox.
                    </label>
                    <div className="flex flex-col sm:flex-row gap-2">
                      <div className="relative flex-1 min-w-0">
                        <Mail className="w-4 h-4 text-cyan-400/70 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          id="wallpaper-pack-email"
                          type="email"
                          inputMode="email"
                          autoComplete="email"
                          required
                          value={email}
                          onChange={(e) => {
                            setEmail(e.target.value);
                            if (emailError) setEmailError(null);
                          }}
                          placeholder="your@email.com"
                          className="w-full min-h-[46px] pl-10 pr-3.5 py-2.5 rounded-xl bg-black/70 border border-white/15 focus:border-cyan-400 text-base sm:text-sm text-white placeholder-white/40 outline-none font-sans transition-colors"
                        />
                      </div>
                      <button
                        type="submit"
                        disabled={isSubmitting}
                        className="shrink-0 min-h-[46px] px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-300 hover:from-amber-300 hover:to-yellow-200 active:scale-[0.985] text-black font-mono font-black text-xs sm:text-[13px] tracking-wide shadow-[0_0_24px_rgba(245,158,11,0.38)] transition-all cursor-pointer flex items-center justify-center gap-2 touch-manipulation disabled:opacity-60 whitespace-nowrap"
                      >
                        <span>{isSubmitting ? 'Sending…' : 'Send Me the 4K Pack'}</span>
                        {!isSubmitting && <ArrowRight className="w-4 h-4 shrink-0" />}
                      </button>
                    </div>
                    {emailError && (
                      <p className="text-[11px] font-mono text-amber-300">{emailError}</p>
                    )}
                    <p className="text-[10.5px] font-mono text-white/50">
                      Includes Aurora Night, Campfire &amp; River Of Light · 100% free personal use · Zero spam
                    </p>
                  </form>
                )}
              </div>
            </div>
          </motion.div>

          {/* True Fullscreen Tap-to-Zoom Lightbox (On-Demand High-Res WebP with Zero-Flicker Blur-Up) */}
          <AnimatePresence>
            {zoomedSlot && (() => {
              const thumbSrc = activePack.previews[zoomedSlot.id];
              const hiResSrc = activePack.lightbox[zoomedSlot.id];
              const isHiResLoaded = Boolean(loadedUrls[hiResSrc]);

              return (
                <motion.div
                  ref={lightboxContainerRef}
                  key="wallpaper-zoom-lightbox"
                  data-wallpaper-lightbox="open"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.18, ease: 'easeOut' }}
                  onTouchStart={handleTouchStart}
                  onTouchEnd={handleTouchEnd}
                  onClick={(e) => {
                    e.stopPropagation();
                    closeLightbox();
                  }}
                  style={{ zIndex: 160000 }}
                  className="fixed inset-0 z-[160000] flex items-center justify-center p-2 sm:p-4 bg-black/95 backdrop-blur-2xl select-none"
                >
                  {/* Top-Right Floating Controls (Optional Native Fullscreen + Close) */}
                  <div
                    onClick={(e) => e.stopPropagation()}
                    className="fixed top-3 right-3 sm:top-4 sm:right-4 z-30 flex items-center gap-2"
                  >
                    {canUseFullscreen && (
                      <button
                        type="button"
                        onClick={toggleNativeFullscreen}
                        aria-label={isNativeFullscreen ? 'Exit fullscreen' : 'Toggle fullscreen'}
                        title={isNativeFullscreen ? 'Exit fullscreen' : 'Fullscreen (or double-click image)'}
                        className="hidden sm:flex min-w-[44px] min-h-[44px] w-11 h-11 rounded-xl bg-black/65 hover:bg-black/85 backdrop-blur-md border border-white/20 hover:border-white/40 text-white/85 hover:text-white items-center justify-center transition-colors cursor-pointer"
                      >
                        {isNativeFullscreen ? (
                          <Minimize className="w-4 h-4" />
                        ) : (
                          <Maximize className="w-4 h-4" />
                        )}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={closeLightbox}
                      aria-label="Close zoomed preview"
                      title="Close (Esc)"
                      className="min-w-[44px] min-h-[44px] w-11 h-11 rounded-xl bg-black/65 hover:bg-black/85 backdrop-blur-md border border-white/20 hover:border-white/40 text-white flex items-center justify-center transition-colors cursor-pointer touch-manipulation"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>

                  {/* Side Floating Pack Navigation Arrows */}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handlePrevPack();
                    }}
                    aria-label="Previous wallpaper pack"
                    title="Previous pack (←)"
                    className="fixed left-2 sm:left-4 top-1/2 -translate-y-1/2 z-30 min-w-[44px] min-h-[44px] w-11 h-11 rounded-full bg-black/60 hover:bg-black/85 backdrop-blur-md border border-white/15 hover:border-white/35 text-white/85 hover:text-white flex items-center justify-center transition-all cursor-pointer touch-manipulation"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleNextPack();
                    }}
                    aria-label="Next wallpaper pack"
                    title="Next pack (→)"
                    className="fixed right-2 sm:right-4 top-1/2 -translate-y-1/2 z-30 min-w-[44px] min-h-[44px] w-11 h-11 rounded-full bg-black/60 hover:bg-black/85 backdrop-blur-md border border-white/15 hover:border-white/35 text-white/85 hover:text-white flex items-center justify-center transition-all cursor-pointer touch-manipulation"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>

                  {/* Edge-to-Edge Artwork Frame (Exact Viewport-Fitted 96vw × 92dvh Ratio, Zero Jump, Instant Blur-Up) */}
                  <motion.div
                    key={`${activePack.id}-${zoomedSlot.id}`}
                    initial={{ opacity: 0, scale: 0.97 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.97 }}
                    transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                    onClick={(e) => e.stopPropagation()}
                    onDoubleClick={(e) => {
                      e.stopPropagation();
                      toggleNativeFullscreen();
                    }}
                    style={{
                      width: `min(96vw, calc(92dvh * ${zoomedSlot.lightboxWidth / zoomedSlot.lightboxHeight}))`,
                      height: `min(92dvh, calc(96vw * ${zoomedSlot.lightboxHeight / zoomedSlot.lightboxWidth}))`,
                    }}
                    className="relative flex items-center justify-center rounded-xl overflow-hidden bg-[#040812] shadow-[0_24px_90px_rgba(0,0,0,0.95)] ring-1 ring-white/15"
                  >
                    {/* Layer 1: Already-Cached Preview Thumbnail (Instant Base Layer, Zero Flicker) */}
                    <img
                      src={thumbSrc}
                      alt={`${activePack.displayName} — ${zoomedSlot.label} Preview`}
                      width={zoomedSlot.lightboxWidth}
                      height={zoomedSlot.lightboxHeight}
                      loading="eager"
                      decoding="async"
                      draggable={false}
                      className={`absolute inset-0 w-full h-full object-contain transition-[opacity,filter] duration-300 ${
                        isHiResLoaded ? 'opacity-0' : 'opacity-100 blur-[1.5px]'
                      }`}
                    />

                    {/* Layer 2: On-Demand High-Res Lightbox WebP (Crisp 2560p/2048p/1290p) */}
                    <img
                      ref={(el) => {
                        if (el?.complete && el.naturalWidth > 0) markLoaded(hiResSrc);
                      }}
                      src={hiResSrc}
                      alt={`${activePack.displayName} — ${zoomedSlot.label} High-Res (${zoomedSlot.spec})`}
                      width={zoomedSlot.lightboxWidth}
                      height={zoomedSlot.lightboxHeight}
                      loading="eager"
                      decoding="async"
                      fetchPriority="high"
                      draggable={false}
                      onLoad={() => markLoaded(hiResSrc)}
                      className={`relative z-10 w-full h-full object-contain transition-opacity duration-300 ease-out ${
                        isHiResLoaded ? 'opacity-100' : 'opacity-0'
                      }`}
                    />
                  </motion.div>

                  {/* Minimal Floating Bottom HUD Pill (Caption + Quick Format Switch + HD Indicator) */}
                  <div
                    onClick={(e) => e.stopPropagation()}
                    className="fixed bottom-3 sm:bottom-5 left-1/2 -translate-x-1/2 z-30 max-w-[94vw] flex flex-wrap items-center justify-center gap-2 px-3.5 py-2 rounded-full bg-black/75 backdrop-blur-xl border border-white/15 shadow-[0_10px_34px_rgba(0,0,0,0.85)] text-[10.5px] sm:text-[11px] font-mono text-white/90"
                  >
                    <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                      <span
                        className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                          isHiResLoaded
                            ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)]'
                            : 'bg-cyan-300 animate-pulse'
                        }`}
                      />
                      <span className="font-bold text-white">{activePack.displayName}</span>
                      <span className="text-white/35">·</span>
                      <span>{zoomedSlot.label}</span>
                      <span className="text-white/35">·</span>
                      <span className="text-cyan-200">{zoomedSlot.spec}</span>
                    </span>

                    <span className="hidden sm:inline text-white/25">|</span>

                    {/* Quick Format Switcher Pills Inside Floating HUD */}
                    <div className="flex items-center gap-1">
                      {FREE_WALLPAPER_SLOTS.map((slot) => {
                        const active = slot.id === zoomedSlot.id;
                        return (
                          <button
                            key={slot.id}
                            type="button"
                            onClick={() => {
                              soundManager.playTone(540, 0.03);
                              setZoomedDevice(slot.id);
                            }}
                            className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold transition-colors cursor-pointer touch-manipulation ${
                              active
                                ? 'bg-white/20 text-white border border-white/30'
                                : 'text-white/55 hover:text-white hover:bg-white/10 border border-transparent'
                            }`}
                          >
                            {slot.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </motion.div>
              );
            })()}
          </AnimatePresence>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
};

export default FreeWallpaperPackModal;
