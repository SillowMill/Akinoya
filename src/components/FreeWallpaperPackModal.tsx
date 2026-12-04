/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback } from 'react';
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
  Clock,
  Bell,
} from 'lucide-react';
import { soundManager } from '../utils/audio';

export const OPEN_WALLPAPER_PACK_EVENT = 'akinoya-open-wallpaper-pack';
const WALLPAPER_WAITLIST_STORAGE_KEY = 'akinoya_wallpaper_waitlist_email';

export interface WallpaperDeviceSlot {
  id: 'mobile' | 'tablet' | 'desktop';
  label: string;
  spec: string;
  frameClass: string;
  glowGradient: string;
}

export const FREE_WALLPAPER_SLOTS: WallpaperDeviceSlot[] = [
  {
    id: 'mobile',
    label: 'Mobile',
    spec: '1290 × 2796',
    frameClass: 'h-full max-w-full aspect-[9/16]',
    glowGradient: 'from-cyan-400/35 via-sky-500/20 to-indigo-600/35',
  },
  {
    id: 'tablet',
    label: 'Tablet',
    spec: '2048 × 1536',
    frameClass: 'w-full max-h-full aspect-[4/3]',
    glowGradient: 'from-sky-400/35 via-cyan-500/20 to-emerald-500/30',
  },
  {
    id: 'desktop',
    label: 'Desktop',
    spec: '3840 × 2160',
    frameClass: 'w-full max-h-full aspect-[16/9]',
    glowGradient: 'from-indigo-400/35 via-cyan-400/25 to-amber-400/25',
  },
];

export function openFreeWallpaperPackModal(): void {
  if (typeof window === 'undefined') return;
  soundManager.playTone(620, 0.05);
  window.dispatchEvent(new CustomEvent(OPEN_WALLPAPER_PACK_EVENT));
}

export interface FreeWallpaperPackModalProps {
  /** Kept for compatibility with App mount; modal strictly opens on explicit user click */
  route?: string;
}

export const FreeWallpaperPackModal: React.FC<FreeWallpaperPackModalProps> = () => {
  const [isOpen, setIsOpen] = useState(false);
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

  const handleClose = useCallback(() => {
    soundManager.playTone(420, 0.04);
    setIsOpen(false);
  }, []);

  // Strictly on-click open: zero automatic timers or scroll interruptions
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handleManualOpen = () => {
      try {
        const savedEmail = localStorage.getItem(WALLPAPER_WAITLIST_STORAGE_KEY);
        if (savedEmail) {
          setRegisteredEmail(savedEmail);
          setEmail(savedEmail);
        }
      } catch {}
      setIsOpen(true);
    };
    window.addEventListener(OPEN_WALLPAPER_PACK_EVENT, handleManualOpen);
    return () => window.removeEventListener(OPEN_WALLPAPER_PACK_EVENT, handleManualOpen);
  }, []);

  // Escape key & scroll lock while open
  useEffect(() => {
    if (!isOpen || typeof document === 'undefined') return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, handleClose]);

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = email.trim().toLowerCase();
    if (!cleaned || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleaned)) {
      setEmailError('Please enter a valid email address to get notified when the pack goes live.');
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
          notes: 'Early access notification & instant unlock when Mobile, Tablet & Desktop Wallpaper Pack drops',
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
          transition={{ duration: 0.22, ease: 'easeOut' }}
          style={{ zIndex: 150000 }}
          className="fixed inset-0 z-[150000] flex items-center justify-center p-3 sm:p-5 bg-black/85 backdrop-blur-md"
          onClick={handleClose}
        >
          <motion.div
            key="free-wallpaper-pack-card"
            initial={{ opacity: 0, scale: 0.95, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
            style={{
              transform: 'translate3d(0,0,0)',
              WebkitMaskImage: '-webkit-radial-gradient(white, black)',
            }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-2xl max-h-[90dvh] overflow-y-auto overflow-x-hidden overscroll-contain rounded-3xl bg-gradient-to-b from-[#0b1326] via-[#060a14] to-[#04070e] border border-cyan-400/45 shadow-[0_24px_80px_rgba(0,0,0,0.94),0_0_50px_rgba(56,189,248,0.2)] p-4 sm:p-6 md:p-7 text-white box-border"
          >
            {/* Clipped Decorative Ambient Glows (zero horizontal scroll bleed) */}
            <div
              aria-hidden="true"
              className="absolute inset-0 overflow-hidden rounded-3xl pointer-events-none"
            >
              <div className="absolute inset-x-10 top-0 h-[2px] bg-gradient-to-r from-transparent via-cyan-400 via-amber-300 to-transparent rounded-full" />
              <div className="absolute -top-24 -right-24 w-64 h-64 rounded-full bg-cyan-500/12 blur-3xl" />
              <div className="absolute -bottom-24 -left-24 w-64 h-64 rounded-full bg-amber-400/10 blur-3xl" />
            </div>

            {/* Prominent Touch-Friendly Close Button (min 44x44px) */}
            <button
              type="button"
              onClick={handleClose}
              aria-label="Close Wallpaper Pack"
              title="Close"
              className="absolute top-3 right-3 sm:top-4 sm:right-4 z-20 min-w-[44px] min-h-[44px] w-11 h-11 rounded-xl bg-white/8 hover:bg-white/15 active:scale-95 border border-white/15 hover:border-cyan-400/50 text-white/80 hover:text-white flex items-center justify-center transition-all cursor-pointer touch-manipulation"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="relative z-10 space-y-4 sm:space-y-5">
              {/* Header */}
              <div className="space-y-1.5 sm:space-y-2 pr-12">
                <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                  <span className="inline-flex items-center gap-1.5 px-2 sm:px-2.5 py-0.5 rounded-full bg-emerald-950/90 border border-emerald-400/50 text-emerald-300 text-[9px] sm:text-[10px] font-mono font-extrabold tracking-wider uppercase shadow-[0_0_12px_rgba(16,185,129,0.2)] whitespace-nowrap">
                    <Gift className="w-3 h-3 text-emerald-400 shrink-0" />
                    <span>100% FREE FOR EVERYONE</span>
                  </span>
                  <span className="inline-flex items-center gap-1 px-2 sm:px-2.5 py-0.5 rounded-full bg-cyan-950/85 border border-cyan-400/40 text-cyan-200 text-[9px] sm:text-[10px] font-mono font-bold tracking-wider uppercase whitespace-nowrap">
                    <Sparkles className="w-3 h-3 text-amber-300 shrink-0" />
                    <span>COMING SOON · NO MEMBERSHIP REQUIRED</span>
                  </span>
                </div>

                <h2
                  id="free-wallpaper-pack-title"
                  className="text-[15px] sm:text-[21px] font-display font-black text-white tracking-wide leading-snug"
                >
                  Free Äkinoya Wallpaper Pack — For Mobile, Tablet &amp; Desktop
                </h2>

                <p className="text-[11.5px] sm:text-sm font-sans text-white/75 leading-relaxed">
                  Final high-resolution Äkinoya wallpapers formatted for Mobile, Tablet, and Desktop are launching soon. Enter your email below to get notified and receive instant free access the moment Odi drops the pack.
                </p>
              </div>

              {/* 3 Blurred Frosted "Coming Soon" Device Cards (Mobile, Tablet, Desktop) */}
              <div className="grid grid-cols-3 gap-2 sm:gap-3.5 items-stretch">
                {FREE_WALLPAPER_SLOTS.map((slot) => {
                  const DeviceIcon =
                    slot.id === 'desktop' ? Monitor : slot.id === 'tablet' ? Tablet : Smartphone;
                  return (
                    <div
                      key={slot.id}
                      data-wallpaper-device={slot.id}
                      className="rounded-2xl bg-[#040812]/90 border border-cyan-400/25 p-2 sm:p-3 flex flex-col justify-between gap-2 shadow-[0_8px_24px_rgba(0,0,0,0.65)]"
                    >
                      {/* Frosted Dark Blurred Stage with Authentic Device Silhouette + Centered COMING SOON Badge */}
                      <div className="relative w-full h-24 sm:h-40 rounded-xl bg-[#02050c] border border-white/10 flex items-center justify-center p-2 sm:p-2.5 overflow-hidden">
                        {/* Soft ambient color wash heavily blurred behind frosted glass (zero placeholder artwork) */}
                        <div
                          aria-hidden="true"
                          className={`relative ${slot.frameClass} rounded-lg overflow-hidden border border-cyan-300/30 bg-[#050c1b] shadow-[0_6px_18px_rgba(0,0,0,0.85)]`}
                        >
                          <div
                            className={`absolute -inset-3 bg-gradient-to-br ${slot.glowGradient} blur-xl opacity-85`}
                          />
                          <div className="absolute inset-0 bg-[#040a18]/55 backdrop-blur-xl" />
                          <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_35%,rgba(56,189,248,0.22),transparent_68%)]" />
                        </div>

                        {/* Heavy Frosted Dark Glass Overlay + Crisp Centered COMING SOON Pill */}
                        <div className="absolute inset-0 bg-[#030712]/35 backdrop-blur-[3px] flex items-center justify-center p-1.5">
                          <span className="inline-flex items-center justify-center px-2 py-1 sm:px-2.5 sm:py-1 rounded-full bg-[#040b18]/90 backdrop-blur-md border border-cyan-400/50 text-cyan-200 font-mono text-[8px] sm:text-[9.5px] font-extrabold uppercase tracking-wider shadow-[0_4px_16px_rgba(0,0,0,0.8),0_0_14px_rgba(56,189,248,0.22)] whitespace-nowrap">
                            COMING SOON
                          </span>
                        </div>
                      </div>

                      <div className="space-y-1.5 text-center">
                        <div className="flex items-center justify-center gap-1 text-[11px] sm:text-xs font-display font-bold text-white">
                          <DeviceIcon className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
                          <span>{slot.label}</span>
                        </div>
                        <span className="block text-[9px] sm:text-[10px] font-mono text-white/55">
                          {slot.spec}
                        </span>
                        <div className="w-full min-h-[34px] px-1 sm:px-2 py-1 rounded-xl bg-white/[0.04] border border-cyan-400/20 text-cyan-200/80 font-mono text-[8.5px] sm:text-[10px] font-semibold flex items-center justify-center gap-1 whitespace-nowrap">
                          <Clock className="w-2.5 h-2.5 text-cyan-300 shrink-0" />
                          <span>Coming Soon</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Email Capture — Early Access Notification & Instant Launch Unlock */}
              <div className="rounded-2xl bg-[#040915]/95 border border-white/12 p-3.5 sm:p-4 space-y-3">
                {registeredEmail ? (
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-start gap-2.5">
                      <div className="w-8 h-8 rounded-xl bg-emerald-500/20 border border-emerald-400/45 flex items-center justify-center text-emerald-300 shrink-0 mt-0.5">
                        <CheckCircle2 className="w-4 h-4" />
                      </div>
                      <div className="space-y-0.5">
                        <div className="text-xs sm:text-sm font-mono font-bold text-emerald-300">
                          You&apos;re on the Early Access List!
                        </div>
                        <p className="text-[11px] sm:text-xs font-sans text-white/75 leading-relaxed">
                          We&apos;ll notify <strong className="text-white">{registeredEmail}</strong> and unlock your free <strong className="text-cyan-200">Mobile, Tablet &amp; Desktop</strong> wallpaper pack the moment it goes live.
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
                      className="block text-[11px] sm:text-xs font-mono font-semibold text-cyan-200/95"
                    >
                      Enter your email to get notified &amp; unlock instant access when the pack goes live:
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
                        className="shrink-0 min-h-[46px] px-4 sm:px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-300 hover:from-amber-300 hover:to-yellow-200 text-black font-mono font-black text-xs sm:text-[13px] tracking-wide shadow-[0_0_24px_rgba(245,158,11,0.4)] transition-all cursor-pointer flex items-center justify-center gap-2 touch-manipulation disabled:opacity-60 whitespace-nowrap"
                      >
                        <Bell className="w-4 h-4 shrink-0" />
                        <span>{isSubmitting ? 'Joining…' : 'Notify Me & Unlock When Live'}</span>
                      </button>
                    </div>
                    {emailError && (
                      <p className="text-[11px] font-mono text-amber-300">{emailError}</p>
                    )}
                    <p className="text-[10.5px] font-mono text-white/50">
                      Includes Mobile, Tablet &amp; Desktop formats · 100% free personal use · Zero spam
                    </p>
                  </form>
                )}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
};

export default FreeWallpaperPackModal;
