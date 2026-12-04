/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  Download,
  Sparkles,
  Smartphone,
  Tablet,
  CheckCircle2,
  Mail,
  Gift,
  Unlock,
  Lock,
} from 'lucide-react';
import { soundManager } from '../utils/audio';

import iphonePreviewWebp from '../assets/images/wallpapers/wallpaper_iphone_preview.webp';
import tabletPreviewWebp from '../assets/images/wallpapers/wallpaper_tablet_preview.webp';
import mobilePreviewWebp from '../assets/images/wallpapers/wallpaper_mobile_preview.webp';

export const WALLPAPER_PACK_ZIP_URL = '/assets/wallpapers/Sillow-Mill-Akinoya-Free-Wallpaper-Pack.zip';
export const WALLPAPER_PACK_ZIP_FILENAME = 'Sillow-Mill-Akinoya-Free-Wallpaper-Pack.zip';
export const OPEN_WALLPAPER_PACK_EVENT = 'akinoya-open-wallpaper-pack';
const WALLPAPER_EMAIL_STORAGE_KEY = 'akinoya_wallpaper_email';

export interface WallpaperDeviceItem {
  id: 'iphone' | 'tablet' | 'mobile';
  label: string;
  spec: string;
  previewSrc: string;
  previewWidth: number;
  previewHeight: number;
  downloadUrl: string;
  downloadFileName: string;
}

export const FREE_WALLPAPER_ITEMS: WallpaperDeviceItem[] = [
  {
    id: 'iphone',
    label: 'iPhone',
    spec: '1290 × 2796',
    previewSrc: iphonePreviewWebp,
    previewWidth: 270,
    previewHeight: 585,
    downloadUrl: '/assets/wallpapers/akinoya-wallpaper-iphone.jpg',
    downloadFileName: 'Sillow-Mill-Akinoya-iPhone-Wallpaper.jpg',
  },
  {
    id: 'tablet',
    label: 'Tablet',
    spec: '2048 × 1536',
    previewSrc: tabletPreviewWebp,
    previewWidth: 480,
    previewHeight: 360,
    downloadUrl: '/assets/wallpapers/akinoya-wallpaper-tablet.jpg',
    downloadFileName: 'Sillow-Mill-Akinoya-Tablet-Wallpaper.jpg',
  },
  {
    id: 'mobile',
    label: 'Mobile',
    spec: '1440 × 2560',
    previewSrc: mobilePreviewWebp,
    previewWidth: 270,
    previewHeight: 480,
    downloadUrl: '/assets/wallpapers/akinoya-wallpaper-mobile.jpg',
    downloadFileName: 'Sillow-Mill-Akinoya-Mobile-Wallpaper.jpg',
  },
];

export function openFreeWallpaperPackModal(): void {
  if (typeof window === 'undefined') return;
  soundManager.playTone(620, 0.05);
  window.dispatchEvent(new CustomEvent(OPEN_WALLPAPER_PACK_EVENT));
}

function triggerFileDownload(url: string, filename: string): void {
  if (typeof document === 'undefined') return;
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

export interface FreeWallpaperPackModalProps {
  /** Kept for compatibility with App mount; modal strictly opens on explicit user click */
  route?: string;
}

export const FreeWallpaperPackModal: React.FC<FreeWallpaperPackModalProps> = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [email, setEmail] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isUnlocked, setIsUnlocked] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    try {
      return Boolean(localStorage.getItem(WALLPAPER_EMAIL_STORAGE_KEY));
    } catch {
      return false;
    }
  });
  const [emailError, setEmailError] = useState<string | null>(null);
  const [downloadNotice, setDownloadNotice] = useState<string | null>(null);

  const handleClose = useCallback(() => {
    soundManager.playTone(420, 0.04);
    setIsOpen(false);
  }, []);

  // Strictly on-click open: zero automatic timers or scroll interruptions
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handleManualOpen = () => {
      try {
        const savedEmail = localStorage.getItem(WALLPAPER_EMAIL_STORAGE_KEY);
        if (savedEmail) {
          setIsUnlocked(true);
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

  const handlePackDownload = (label = 'Complete Free Wallpaper Pack (iPhone, Tablet & Mobile)') => {
    soundManager.playTone(700, 0.06);
    triggerFileDownload(WALLPAPER_PACK_ZIP_URL, WALLPAPER_PACK_ZIP_FILENAME);
    setDownloadNotice(`Downloading ${label}…`);
    window.setTimeout(() => setDownloadNotice(null), 4000);
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = email.trim().toLowerCase();
    if (!cleaned || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleaned)) {
      setEmailError('Please enter a valid email address to unlock your free Wallpaper Pack.');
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
          source: 'Free Äkinoya Wallpaper Pack',
          chapter: 'Free Äkinoya Wallpaper Pack (iPhone, Tablet & Mobile)',
          notes: 'Unlocked Free Wallpaper Pack via email capture',
        }),
      }).catch(() => {});

      try {
        localStorage.setItem(WALLPAPER_EMAIL_STORAGE_KEY, cleaned);
      } catch {}

      setIsUnlocked(true);
      handlePackDownload('Free Äkinoya Wallpaper Pack (ZIP)');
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
            className="relative w-full max-w-2xl max-h-[90dvh] overflow-y-auto overscroll-contain rounded-3xl bg-gradient-to-b from-[#0b1326] via-[#060a14] to-[#04070e] border border-cyan-400/45 shadow-[0_24px_80px_rgba(0,0,0,0.94),0_0_50px_rgba(56,189,248,0.2)] p-4 sm:p-6 md:p-7 text-white box-border"
          >
            {/* Top Cyan-Gold Ambient Glow Beam */}
            <div
              aria-hidden="true"
              className="absolute inset-x-10 top-0 h-[2px] bg-gradient-to-r from-transparent via-cyan-400 via-amber-300 to-transparent pointer-events-none rounded-full"
            />
            <div
              aria-hidden="true"
              className="absolute -top-24 -right-24 w-64 h-64 rounded-full bg-cyan-500/12 blur-3xl pointer-events-none"
            />
            <div
              aria-hidden="true"
              className="absolute -bottom-24 -left-24 w-64 h-64 rounded-full bg-amber-400/10 blur-3xl pointer-events-none"
            />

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
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-950/90 border border-emerald-400/50 text-emerald-300 text-[10px] font-mono font-extrabold tracking-wider uppercase shadow-[0_0_12px_rgba(16,185,129,0.2)]">
                    <Gift className="w-3 h-3 text-emerald-400 shrink-0" />
                    <span>100% FREE FOR EVERYONE</span>
                  </span>
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-cyan-950/85 border border-cyan-400/40 text-cyan-200 text-[10px] font-mono font-bold tracking-wider uppercase">
                    <Sparkles className="w-3 h-3 text-amber-300 shrink-0" />
                    <span>NO MEMBERSHIP REQUIRED</span>
                  </span>
                </div>

                <h2
                  id="free-wallpaper-pack-title"
                  className="text-base sm:text-2xl font-display font-black text-white tracking-wide leading-snug"
                >
                  Free Äkinoya Wallpaper Pack — For iPhone, Tablet &amp; Mobile
                </h2>

                <p className="text-[11.5px] sm:text-sm font-sans text-white/75 leading-relaxed">
                  High-resolution Äkinoya artwork crafted for iPhone, tablet, and mobile. Enter your email below to immediately unlock and download all three device wallpapers for free.
                </p>
              </div>

              {/* 3 Device Preview Cards (Crisp, explicit aspect ratios, zero CLS) */}
              <div className="grid grid-cols-3 gap-2 sm:gap-3.5 items-stretch">
                {FREE_WALLPAPER_ITEMS.map((item) => {
                  const DeviceIcon = item.id === 'tablet' ? Tablet : Smartphone;
                  return (
                    <div
                      key={item.id}
                      className="rounded-2xl bg-[#040812]/90 border border-cyan-400/25 hover:border-cyan-300/60 p-2 sm:p-3 flex flex-col justify-between gap-2 transition-colors shadow-[0_8px_24px_rgba(0,0,0,0.65)]"
                    >
                      {/* Fixed-height balanced showcase stage so portrait & landscape tablet previews sit crisply side-by-side */}
                      <div className="w-full h-24 sm:h-40 rounded-xl bg-[#02050c] border border-white/10 flex items-center justify-center p-1.5 sm:p-2 overflow-hidden">
                        <div
                          className={`relative ${
                            item.id === 'tablet'
                              ? 'w-full max-h-full aspect-[4/3]'
                              : 'h-full max-w-full aspect-[9/16]'
                          } rounded-lg overflow-hidden border border-cyan-300/35 shadow-[0_6px_18px_rgba(0,0,0,0.85)] bg-[#060c18]`}
                        >
                          <img
                            src={item.previewSrc}
                            alt={`Free Äkinoya ${item.label} Wallpaper`}
                            width={item.previewWidth}
                            height={item.previewHeight}
                            loading="eager"
                            decoding="async"
                            className="w-full h-full object-cover"
                          />
                        </div>
                      </div>

                      <div className="space-y-1.5 text-center">
                        <div className="flex items-center justify-center gap-1 text-[11px] sm:text-xs font-display font-bold text-white">
                          <DeviceIcon className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
                          <span>{item.label}</span>
                        </div>
                        <span className="block text-[9px] sm:text-[10px] font-mono text-white/55">
                          {item.spec}
                        </span>

                        {isUnlocked ? (
                          <a
                            href={item.downloadUrl}
                            download={item.downloadFileName}
                            onClick={() => {
                              soundManager.playTone(660, 0.05);
                              setDownloadNotice(`Saving ${item.label} wallpaper (${item.spec})…`);
                              window.setTimeout(() => setDownloadNotice(null), 3500);
                            }}
                            className="w-full min-h-[44px] px-2 py-2 rounded-xl bg-cyan-950/85 hover:bg-cyan-900/95 border border-cyan-400/50 hover:border-cyan-300 text-cyan-200 hover:text-white font-mono text-[10px] sm:text-[11px] font-bold flex items-center justify-center gap-1 transition-all cursor-pointer touch-manipulation"
                          >
                            <Download className="w-3 h-3 shrink-0" />
                            <span>Save</span>
                          </a>
                        ) : (
                          <div className="w-full min-h-[34px] px-1.5 py-1 rounded-xl bg-white/[0.04] border border-white/10 text-white/55 font-mono text-[9.5px] sm:text-[10px] font-semibold flex items-center justify-center gap-1">
                            <Lock className="w-2.5 h-2.5 text-emerald-400 shrink-0" />
                            <span>Included</span>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Download Feedback Banner */}
              {downloadNotice && (
                <div className="px-3.5 py-2.5 rounded-xl bg-emerald-950/75 border border-emerald-400/45 text-emerald-200 text-xs font-mono flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>{downloadNotice}</span>
                </div>
              )}

              {/* Email Capture -> Immediate Unlock & Download Box */}
              <div className="rounded-2xl bg-[#040915]/95 border border-white/12 p-3.5 sm:p-4 space-y-3">
                {isUnlocked ? (
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-start gap-2.5">
                      <div className="w-8 h-8 rounded-xl bg-emerald-500/20 border border-emerald-400/45 flex items-center justify-center text-emerald-300 shrink-0 mt-0.5">
                        <Unlock className="w-4 h-4" />
                      </div>
                      <div className="space-y-0.5">
                        <div className="text-xs sm:text-sm font-mono font-bold text-emerald-300">
                          Wallpaper Pack Unlocked — Ready to Download
                        </div>
                        <p className="text-[11px] sm:text-xs font-sans text-white/70">
                          Download the full ZIP below, or tap any individual device format above to save directly.
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handlePackDownload()}
                      className="shrink-0 min-h-[46px] px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-300 hover:from-amber-300 hover:to-yellow-200 text-black font-mono font-black text-xs tracking-wide flex items-center justify-center gap-1.5 cursor-pointer shadow-[0_0_20px_rgba(245,158,11,0.35)] touch-manipulation"
                    >
                      <Download className="w-4 h-4 shrink-0" />
                      <span>Download Full Pack (ZIP)</span>
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleEmailSubmit} className="space-y-2.5">
                    <label
                      htmlFor="wallpaper-pack-email"
                      className="block text-[11px] sm:text-xs font-mono font-semibold text-cyan-200/95"
                    >
                      Enter your email to immediately unlock &amp; download the Free Wallpaper Pack:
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
                        className="shrink-0 min-h-[46px] px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-300 hover:from-amber-300 hover:to-yellow-200 text-black font-mono font-black text-xs sm:text-sm tracking-wide shadow-[0_0_24px_rgba(245,158,11,0.4)] transition-all cursor-pointer flex items-center justify-center gap-2 touch-manipulation disabled:opacity-60"
                      >
                        <Unlock className="w-4 h-4 shrink-0" />
                        <span>{isSubmitting ? 'Unlocking…' : 'Unlock Free Pack'}</span>
                      </button>
                    </div>
                    {emailError && (
                      <p className="text-[11px] font-mono text-amber-300">{emailError}</p>
                    )}
                    <p className="text-[10.5px] font-mono text-white/50">
                      Instant unlock · Includes iPhone, Tablet &amp; Mobile formats (2.1 MB ZIP) · Free personal use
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
