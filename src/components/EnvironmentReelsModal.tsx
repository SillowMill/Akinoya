import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ChevronDown,
  ChevronUp,
  Pause,
  Play,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { EnvironmentShortItem } from '../data/environmentShorts';
import { planetSoundtrack } from '../utils/soundtrack';

interface EnvironmentReelsModalProps {
  isOpen: boolean;
  items: EnvironmentShortItem[];
  initialIndex: number;
  onClose: () => void;
}

interface ReelSlideProps {
  item: EnvironmentShortItem;
  index: number;
  activeIndex: number;
  isSlowConnection: boolean;
  isMuted: boolean;
  onToggleMute: () => void;
  onForceMuted: () => void;
  onBackdropClick: () => void;
  registerSlide: (index: number, el: HTMLDivElement | null) => void;
  togglePlaySignal: number;
}

function detectSlowConnection(): boolean {
  if (typeof navigator === 'undefined') return false;
  const conn = (navigator as Navigator & {
    connection?: { saveData?: boolean; effectiveType?: string };
  }).connection;
  if (!conn) return false;
  return Boolean(
    conn.saveData || conn.effectiveType === '2g' || conn.effectiveType === 'slow-2g'
  );
}

const ReelSlide: React.FC<ReelSlideProps> = React.memo(
  ({
    item,
    index,
    activeIndex,
    isSlowConnection,
    isMuted,
    onToggleMute,
    onForceMuted,
    onBackdropClick,
    registerSlide,
    togglePlaySignal,
  }) => {
    const isActive = index === activeIndex;
    const distance = Math.abs(index - activeIndex);

    // Preload strategy:
    // - Active clip: preload="auto"
    // - Nearby clips (±2): preload="auto" (or "metadata" on slow/save-data connections)
    // - All other clips: preload="metadata" (src stays attached so browser never drops streams)
    const preloadMode: 'auto' | 'metadata' = isActive
      ? 'auto'
      : distance <= 2
      ? isSlowConnection
        ? 'metadata'
        : 'auto'
      : 'metadata';

    const videoRef = useRef<HTMLVideoElement | null>(null);
    const lastSignalRef = useRef<number>(togglePlaySignal);
    const indicatorTimerRef = useRef<number | null>(null);

    const [isPausedByUser, setIsPausedByUser] = useState(false);
    const [isVideoReady, setIsVideoReady] = useState(false);
    const [isBuffering, setIsBuffering] = useState(false);
    const [progress, setProgress] = useState(0);
    const [centerIndicator, setCenterIndicator] = useState<'play' | 'pause' | null>(null);

    const flashIndicator = useCallback((kind: 'play' | 'pause', persist = false) => {
      if (indicatorTimerRef.current !== null) {
        window.clearTimeout(indicatorTimerRef.current);
        indicatorTimerRef.current = null;
      }
      setCenterIndicator(kind);
      if (!persist) {
        indicatorTimerRef.current = window.setTimeout(() => {
          setCenterIndicator(null);
          indicatorTimerRef.current = null;
        }, 550);
      }
    }, []);

    useEffect(() => {
      return () => {
        if (indicatorTimerRef.current !== null) {
          window.clearTimeout(indicatorTimerRef.current);
        }
      };
    }, []);

    // Set webkit-playsinline attribute explicitly for older iOS Safari builds
    const bindVideoRef = useCallback((el: HTMLVideoElement | null) => {
      videoRef.current = el;
      if (el) {
        el.setAttribute('playsinline', '');
        el.setAttribute('webkit-playsinline', 'true');
      }
    }, []);

    // Ensure nearby slides promote buffering reliably when entering the ±2 pre-buffer window
    useEffect(() => {
      const video = videoRef.current;
      if (!video) return;
      if (distance <= 2 && video.readyState === 0 && video.networkState === HTMLMediaElement.NETWORK_EMPTY) {
        video.load();
      }
    }, [distance, item.videoUrl]);

    // Manage active playback, buffering indicator & strict pause/reset for off-screen clips
    useEffect(() => {
      const video = videoRef.current;
      if (!video) return;

      if (!isActive) {
        if (!video.paused) {
          video.pause();
        }
        try {
          if (video.readyState >= 1 && video.currentTime !== 0) {
            video.currentTime = 0;
          }
        } catch {
          // Ignore seek errors on unloaded media
        }
        setIsPausedByUser(false);
        setIsBuffering(false);
        setCenterIndicator(null);
        setProgress(0);
        return;
      }

      // Active slide: sync ready/buffering state, ensure stream is loaded, and play immediately
      const ready = video.readyState >= 3;
      setIsVideoReady(video.readyState >= 2);
      setIsBuffering(!ready && !isPausedByUser);

      if (video.networkState === HTMLMediaElement.NETWORK_EMPTY) {
        video.load();
      }

      video.muted = isMuted;
      video.defaultMuted = isMuted;

      if (!isPausedByUser) {
        const playPromise = video.play();
        if (playPromise !== undefined) {
          playPromise.catch(() => {
            // If browser blocks unmuted autoplay on transition, fall back to muted play & sync UI
            video.muted = true;
            if (!isMuted) {
              onForceMuted();
            }
            video.play().catch(() => {});
          });
        }
      }
    }, [isActive, isMuted, isPausedByUser, onForceMuted]);

    // Sync mute changes immediately on active video without interrupting playback
    useEffect(() => {
      const video = videoRef.current;
      if (!video || !isActive) return;
      video.muted = isMuted;
      video.defaultMuted = isMuted;
    }, [isActive, isMuted]);

    // Smooth 60fps progress bar for the active clip only
    useEffect(() => {
      if (!isActive) return;
      let rafId = 0;

      const tick = () => {
        const video = videoRef.current;
        if (video && video.duration && Number.isFinite(video.duration) && video.duration > 0) {
          setProgress(Math.min(1, Math.max(0, video.currentTime / video.duration)));
        }
        rafId = window.requestAnimationFrame(tick);
      };

      rafId = window.requestAnimationFrame(tick);
      return () => window.cancelAnimationFrame(rafId);
    }, [isActive]);

    // Toggle play/pause on tap/click or Space key signal
    const handleTogglePlay = useCallback(() => {
      const video = videoRef.current;
      if (!video || !isActive) return;

      if (video.paused) {
        video.muted = isMuted;
        setIsPausedByUser(false);
        if (video.readyState < 3) {
          setIsBuffering(true);
        }
        video.play().catch(() => {
          video.muted = true;
          if (!isMuted) {
            onForceMuted();
          }
          video.play().catch(() => {});
        });
        flashIndicator('play', false);
      } else {
        video.pause();
        setIsPausedByUser(true);
        setIsBuffering(false);
        flashIndicator('pause', true);
      }
    }, [flashIndicator, isActive, isMuted, onForceMuted]);

    useEffect(() => {
      if (togglePlaySignal !== lastSignalRef.current) {
        lastSignalRef.current = togglePlaySignal;
        if (isActive) {
          handleTogglePlay();
        }
      }
    }, [togglePlaySignal, isActive, handleTogglePlay]);

    return (
      <div
        ref={(el) => registerSlide(index, el)}
        data-reel-index={index}
        onClick={(e) => {
          if (e.target === e.currentTarget) {
            onBackdropClick();
          }
        }}
        className="relative w-full h-[100dvh] shrink-0 snap-start snap-always flex items-center justify-center sm:px-6 md:px-14 sm:py-5 select-none"
      >
        {/* Strict 9:16 Vertical Stage */}
        <div
          onClick={handleTogglePlay}
          className="relative aspect-[9/16] h-[100dvh] max-w-[100vw] sm:h-[min(calc(100dvh-2.5rem),calc((100vw-6rem)*16/9))] md:h-[min(calc(100dvh-3rem),calc((100vw-11rem)*16/9))] bg-[#030710] sm:rounded-2xl overflow-hidden sm:border sm:border-cyan-400/35 shadow-[0_20px_70px_rgba(0,0,0,0.9),0_0_36px_rgba(56,189,248,0.16)] cursor-pointer"
          style={{
            transform: 'translateZ(0)',
            WebkitTransform: 'translateZ(0)',
          }}
        >
          {/* Instant Poster Layer Underneath (Zero Black Flash While Buffering) */}
          {item.posterUrl && (
            <img
              src={item.posterUrl}
              alt={`${item.badge} — ${item.label}`}
              width={540}
              height={960}
              loading={distance <= 2 ? 'eager' : 'lazy'}
              decoding="async"
              draggable={false}
              className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-250 pointer-events-none ${
                isActive && isVideoReady ? 'opacity-0' : 'opacity-100'
              }`}
            />
          )}

          {/* Always-Attached Video Stream */}
          <video
            ref={bindVideoRef}
            src={item.videoUrl}
            poster={item.posterUrl}
            preload={preloadMode}
            muted={isMuted}
            loop
            playsInline
            disableRemotePlayback
            onWaiting={() => {
              if (isActive && !isPausedByUser) {
                setIsBuffering(true);
              }
            }}
            onLoadedData={() => {
              setIsVideoReady(true);
            }}
            onCanPlay={() => {
              setIsVideoReady(true);
              setIsBuffering(false);
              if (isActive && !isPausedByUser && videoRef.current?.paused) {
                videoRef.current.muted = isMuted;
                videoRef.current.play().catch(() => {});
              }
            }}
            onPlaying={() => {
              setIsVideoReady(true);
              setIsBuffering(false);
            }}
            className="relative z-10 w-full h-full object-cover"
          />

          {/* Subtle Pulsing Äkinoya Buffering Spinner (Over Poster While Loading) */}
          {isActive && isBuffering && !isPausedByUser && (
            <div
              aria-label="Buffering video"
              className="absolute inset-0 z-30 flex items-center justify-center pointer-events-none"
            >
              <div className="relative w-14 h-14 rounded-full bg-[#040a16]/70 backdrop-blur-md border border-cyan-400/35 flex items-center justify-center shadow-[0_0_28px_rgba(56,189,248,0.3)]">
                <div className="w-8 h-8 rounded-full border-2 border-cyan-400/20 border-t-cyan-300 animate-spin" />
                <span className="absolute w-2 h-2 rounded-full bg-cyan-300 animate-pulse shadow-[0_0_10px_rgba(56,189,248,0.95)]" />
              </div>
            </div>
          )}

          {/* Subtle Bottom Scrim for Metadata & Progress Legibility */}
          <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-black/85 via-black/35 to-transparent pointer-events-none z-20" />

          {/* Subtle Top Scrim on Mobile so Close/Index Controls Always Read Clearly */}
          <div className="absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-black/65 via-black/20 to-transparent pointer-events-none z-20 sm:opacity-60" />

          {/* Center Animated Play / Pause Indicator */}
          {centerIndicator && !isBuffering && (
            <div
              key={`${centerIndicator}-${isPausedByUser ? 'paused' : 'playing'}`}
              className="absolute inset-0 z-30 flex items-center justify-center pointer-events-none"
            >
              <div
                className={`w-16 h-16 rounded-full bg-[#040a16]/75 backdrop-blur-md border border-cyan-400/50 flex items-center justify-center text-cyan-200 shadow-[0_0_30px_rgba(56,189,248,0.35)] transition-all duration-300 ${
                  isPausedByUser ? 'opacity-100 scale-100' : 'opacity-90 scale-105'
                }`}
              >
                {centerIndicator === 'pause' ? (
                  <Play className="w-7 h-7 fill-current ml-0.5" />
                ) : (
                  <Pause className="w-7 h-7 fill-current" />
                )}
              </div>
            </div>
          )}

          {/* Bottom Metadata Overlay + Floating Mute / Unmute Toggle */}
          <div
            className="absolute inset-x-0 bottom-0 z-30 px-4 sm:px-5 pt-4 flex items-end justify-between gap-3 pointer-events-none"
            style={{
              paddingBottom: 'max(1rem, env(safe-area-inset-bottom, 1rem))',
            }}
          >
            <div className="min-w-0 space-y-1">
              <div className="flex items-center gap-2">
                <span
                  className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-mono font-extrabold tracking-wider uppercase backdrop-blur-md border shadow-sm ${
                    item.category === 'ENV'
                      ? 'bg-cyan-950/85 border-cyan-400/55 text-cyan-200'
                      : 'bg-teal-950/85 border-teal-400/55 text-teal-200'
                  }`}
                >
                  {item.badge}
                </span>
                {item.version && (
                  <span className="text-[10px] font-mono text-white/55 uppercase tracking-wider">
                    {item.version}
                  </span>
                )}
              </div>
              <p className="text-[11px] sm:text-xs font-mono font-bold tracking-[0.14em] uppercase text-white/85 drop-shadow-[0_1px_6px_rgba(0,0,0,0.9)]">
                {item.label}
              </p>
            </div>

            {/* Crisp Floating Mute / Unmute Toggle */}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleMute();
              }}
              aria-label={isMuted ? 'Unmute clip' : 'Mute clip'}
              title={isMuted ? 'Unmute (M)' : 'Mute (M)'}
              className="pointer-events-auto w-10 h-10 rounded-full bg-[#050c18]/80 hover:bg-cyan-950/90 active:scale-95 backdrop-blur-md border border-cyan-400/45 hover:border-cyan-300 text-cyan-200 hover:text-white flex items-center justify-center transition-all cursor-pointer shadow-[0_0_16px_rgba(0,0,0,0.6),0_0_12px_rgba(56,189,248,0.2)] shrink-0"
            >
              {isMuted ? (
                <VolumeX className="w-4 h-4 text-white/80" />
              ) : (
                <Volume2 className="w-4 h-4 text-cyan-300" />
              )}
            </button>
          </div>

          {/* Thin Playback Progress Bar along Bottom Edge */}
          <div className="absolute inset-x-0 bottom-0 h-[3px] bg-white/15 z-40 pointer-events-none">
            <div
              className="h-full bg-gradient-to-r from-cyan-400 via-teal-300 to-cyan-200 shadow-[0_0_10px_rgba(56,189,248,0.85)]"
              style={{
                width: `${(isActive ? progress : 0) * 100}%`,
                transition: isActive ? 'none' : 'width 120ms linear',
              }}
            />
          </div>
        </div>
      </div>
    );
  }
);

ReelSlide.displayName = 'ReelSlide';

export const EnvironmentReelsModal: React.FC<EnvironmentReelsModalProps> = ({
  isOpen,
  items,
  initialIndex,
  onClose,
}) => {
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const slideRefs = useRef<Map<number, HTMLDivElement>>(new Map());
  const isInitialJumpDoneRef = useRef<boolean>(false);

  const isSlowConnection = useMemo(() => detectSlowConnection(), []);
  const safeInitialIndex = Math.max(0, Math.min(initialIndex, Math.max(0, items.length - 1)));
  const [activeIndex, setActiveIndex] = useState<number>(safeInitialIndex);
  const activeIndexRef = useRef<number>(safeInitialIndex);
  activeIndexRef.current = activeIndex;
  const wheelLockUntilRef = useRef<number>(0);
  const programmaticTargetRef = useRef<{ index: number; until: number } | null>(null);
  const [isMuted, setIsMuted] = useState<boolean>(true);
  const [togglePlaySignal, setTogglePlaySignal] = useState<number>(0);

  const registerSlide = useCallback((index: number, el: HTMLDivElement | null) => {
    if (el) {
      slideRefs.current.set(index, el);
    } else {
      slideRefs.current.delete(index);
    }
  }, []);

  // Lock html & body scroll completely while modal is open (zero scroll bleed or top gap)
  useEffect(() => {
    if (!isOpen) return;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    const prevHtmlOverscroll = document.documentElement.style.overscrollBehavior;
    const prevBodyOverflow = document.body.style.overflow;
    const prevBodyOverscroll = document.body.style.overscrollBehavior;

    document.documentElement.style.overflow = 'hidden';
    document.documentElement.style.overscrollBehavior = 'none';
    document.body.style.overflow = 'hidden';
    document.body.style.overscrollBehavior = 'none';

    return () => {
      document.documentElement.style.overflow = prevHtmlOverflow;
      document.documentElement.style.overscrollBehavior = prevHtmlOverscroll;
      document.body.style.overflow = prevBodyOverflow;
      document.body.style.overscrollBehavior = prevBodyOverscroll;
    };
  }, [isOpen]);

  // Anchor scroll position directly to the clicked clip before paint (no flash of clip #0)
  useLayoutEffect(() => {
    if (!isOpen) {
      isInitialJumpDoneRef.current = false;
      return;
    }

    const clamped = Math.max(0, Math.min(initialIndex, Math.max(0, items.length - 1)));
    setActiveIndex(clamped);

    const scroller = scrollerRef.current;
    if (scroller) {
      const prevSnap = scroller.style.scrollSnapType;
      scroller.style.scrollSnapType = 'none';
      const targetSlide = slideRefs.current.get(clamped);
      if (targetSlide) {
        scroller.scrollTop = targetSlide.offsetTop;
      } else {
        scroller.scrollTop = clamped * scroller.clientHeight;
      }
      requestAnimationFrame(() => {
        if (scrollerRef.current) {
          scrollerRef.current.style.scrollSnapType = prevSnap || 'y mandatory';
        }
        isInitialJumpDoneRef.current = true;
      });
    } else {
      isInitialJumpDoneRef.current = true;
    }
  }, [isOpen, initialIndex, items.length]);

  // Primary active-slide detection: rAF-debounced scrollTop / clientHeight single source of truth
  useEffect(() => {
    if (!isOpen) return;
    const scroller = scrollerRef.current;
    if (!scroller) return;

    let rafId: number | null = null;
    const syncFromScroll = () => {
      rafId = null;
      if (!isInitialJumpDoneRef.current || !scroller.clientHeight) return;
      const computed = Math.round(scroller.scrollTop / scroller.clientHeight);
      const clamped = Math.max(0, Math.min(computed, items.length - 1));

      const prog = programmaticTargetRef.current;
      if (prog) {
        if (clamped === prog.index || performance.now() >= prog.until) {
          programmaticTargetRef.current = null;
        } else {
          return;
        }
      }

      setActiveIndex((prev) => (prev === clamped ? prev : clamped));
    };

    const handleScroll = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(syncFromScroll);
    };

    scroller.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      scroller.removeEventListener('scroll', handleScroll);
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, [isOpen, items.length]);

  // Secondary active-slide confirmation via IntersectionObserver (threshold >= 0.55)
  useEffect(() => {
    if (!isOpen) return;
    const root = scrollerRef.current;
    if (!root || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (!isInitialJumpDoneRef.current) return;
        let bestIdx: number | null = null;
        let bestRatio = 0;

        for (const entry of entries) {
          if (
            entry.isIntersecting &&
            entry.intersectionRatio >= 0.55 &&
            entry.intersectionRatio > bestRatio
          ) {
            const rawIdx = (entry.target as HTMLElement).dataset.reelIndex;
            if (rawIdx !== undefined) {
              bestRatio = entry.intersectionRatio;
              bestIdx = parseInt(rawIdx, 10);
            }
          }
        }

        if (bestIdx !== null && !Number.isNaN(bestIdx)) {
          const prog = programmaticTargetRef.current;
          if (prog && bestIdx !== prog.index && performance.now() < prog.until) {
            return;
          }
          setActiveIndex((prev) => (prev === bestIdx ? prev : bestIdx));
        }
      },
      {
        root,
        threshold: [0.55, 0.75, 0.95],
      }
    );

    slideRefs.current.forEach((el) => observer.observe(el));

    return () => observer.disconnect();
  }, [isOpen, items]);

  const scrollToIndex = useCallback(
    (targetIndex: number) => {
      const clamped = Math.max(0, Math.min(targetIndex, items.length - 1));
      const scroller = scrollerRef.current;
      const slideEl = slideRefs.current.get(clamped);
      if (!scroller) return;

      // Immediately update activeIndex so playback & ±2 pre-buffering begin at t=0ms
      programmaticTargetRef.current = { index: clamped, until: performance.now() + 650 };
      setActiveIndex(clamped);

      if (slideEl) {
        scroller.scrollTo({ top: slideEl.offsetTop, behavior: 'smooth' });
      } else {
        scroller.scrollTo({ top: clamped * scroller.clientHeight, behavior: 'smooth' });
      }
    },
    [items.length]
  );

  const handleToggleMute = useCallback(() => {
    setIsMuted((prev) => {
      const nextMuted = !prev;
      if (!nextMuted && planetSoundtrack.isPlaying) {
        planetSoundtrack.pause();
      }
      return nextMuted;
    });
  }, []);

  const handleForceMuted = useCallback(() => {
    setIsMuted(true);
  }, []);

  // Desktop vertical mouse-wheel scrolling: 1 smooth snap per wheel gesture (touch devices remain 100% native CSS scroll-snap)
  useEffect(() => {
    if (!isOpen) return;
    const scroller = scrollerRef.current;
    if (!scroller) return;

    const handleWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaY) < 12) return;
      e.preventDefault();
      const now = performance.now();
      if (now < wheelLockUntilRef.current) return;
      wheelLockUntilRef.current = now + 400;
      const direction = e.deltaY > 0 ? 1 : -1;
      scrollToIndex(activeIndexRef.current + direction);
    };

    scroller.addEventListener('wheel', handleWheel, { passive: false });
    return () => scroller.removeEventListener('wheel', handleWheel);
  }, [isOpen, scrollToIndex]);

  // Desktop keyboard controls: ArrowDown / ArrowUp / Escape / Space / M
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown' || e.key === 'PageDown') {
        e.preventDefault();
        scrollToIndex(activeIndexRef.current + 1);
      } else if (e.key === 'ArrowUp' || e.key === 'PageUp') {
        e.preventDefault();
        scrollToIndex(activeIndexRef.current - 1);
      } else if (e.key === ' ' || e.code === 'Space') {
        e.preventDefault();
        setTogglePlaySignal((n) => n + 1);
      } else if (e.key === 'm' || e.key === 'M') {
        e.preventDefault();
        handleToggleMute();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose, scrollToIndex, handleToggleMute]);

  if (!isOpen || items.length === 0 || typeof document === 'undefined') {
    return null;
  }

  const currentItem = items[activeIndex] ?? items[0];
  const formattedIndex = `${String(activeIndex + 1).padStart(2, '0')} / ${String(
    items.length
  ).padStart(2, '0')}`;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Environment Shorts Reels Viewer"
      className="environment-reels-overlay fixed inset-0 top-0 left-0 right-0 bottom-0 m-0 p-0 w-screen h-[100dvh] z-[999999] text-white overflow-hidden"
      style={{
        position: 'fixed',
        inset: 0,
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        margin: 0,
        padding: 0,
        width: '100vw',
        height: '100dvh',
        zIndex: 999999,
      }}
    >
      {/* Top Bar: Flush top:0 with internal safe-area padding (zero gap above modal header) */}
      <div
        className="absolute top-0 inset-x-0 z-50 flex items-center justify-between px-4 sm:px-6 pointer-events-none"
        style={{
          top: 0,
          paddingTop: 'max(0.85rem, env(safe-area-inset-top, 0.85rem))',
        }}
      >
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#050c18]/80 backdrop-blur-md border border-cyan-400/35 shadow-[0_4px_20px_rgba(0,0,0,0.5)]">
          <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse shadow-[0_0_8px_rgba(56,189,248,0.9)]" />
          <span className="text-[11px] font-mono font-bold tracking-widest text-cyan-200 tabular-nums">
            {formattedIndex}
          </span>
          <span className="hidden xs:inline text-[10px] font-mono text-white/45">·</span>
          <span className="hidden xs:inline text-[10px] font-mono font-semibold tracking-wider text-white/75 uppercase">
            {currentItem.badge}
          </span>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close Environment Shorts viewer"
          title="Close (Esc)"
          className="pointer-events-auto w-10 h-10 rounded-full bg-[#050c18]/85 hover:bg-cyan-950/90 active:scale-95 backdrop-blur-md border border-cyan-400/45 hover:border-cyan-300 text-white hover:text-cyan-200 flex items-center justify-center transition-all cursor-pointer shadow-[0_4px_20px_rgba(0,0,0,0.6),0_0_16px_rgba(56,189,248,0.2)]"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Desktop Floating Prev / Next Navigation Buttons Positioned Next to the 9:16 Frame */}
      <div
        className="hidden md:flex absolute top-1/2 -translate-y-1/2 z-50 flex-col items-center gap-3 pointer-events-none"
        style={{
          left: 'calc(50% + min(calc((100dvh - 3rem) * 9 / 32), calc((100vw - 11rem) / 2)) + 16px)',
        }}
      >
        <button
          type="button"
          onClick={() => scrollToIndex(activeIndex - 1)}
          disabled={activeIndex <= 0}
          aria-label="Previous clip"
          title="Previous (↑)"
          className={`pointer-events-auto w-11 h-11 rounded-full backdrop-blur-md border flex items-center justify-center transition-all shadow-[0_4px_20px_rgba(0,0,0,0.6)] ${
            activeIndex <= 0
              ? 'bg-[#050c18]/40 border-white/10 text-white/25 cursor-not-allowed'
              : 'bg-[#050c18]/85 hover:bg-cyan-950/90 border-cyan-400/40 hover:border-cyan-300 text-cyan-200 hover:text-white cursor-pointer active:scale-95 hover:shadow-[0_0_18px_rgba(56,189,248,0.35)]'
          }`}
        >
          <ChevronUp className="w-5 h-5" />
        </button>

        <button
          type="button"
          onClick={() => scrollToIndex(activeIndex + 1)}
          disabled={activeIndex >= items.length - 1}
          aria-label="Next clip"
          title="Next (↓)"
          className={`pointer-events-auto w-11 h-11 rounded-full backdrop-blur-md border flex items-center justify-center transition-all shadow-[0_4px_20px_rgba(0,0,0,0.6)] ${
            activeIndex >= items.length - 1
              ? 'bg-[#050c18]/40 border-white/10 text-white/25 cursor-not-allowed'
              : 'bg-[#050c18]/85 hover:bg-cyan-950/90 border-cyan-400/40 hover:border-cyan-300 text-cyan-200 hover:text-white cursor-pointer active:scale-95 hover:shadow-[0_0_18px_rgba(56,189,248,0.35)]'
          }`}
        >
          <ChevronDown className="w-5 h-5" />
        </button>
      </div>

      {/* Native CSS Scroll-Snap Vertical Feed (100dvh, iOS Safari & Android Chrome Native Swipe) */}
      <div
        ref={scrollerRef}
        className="w-full h-[100dvh] m-0 p-0 overflow-y-scroll snap-y snap-mandatory overscroll-contain no-scrollbar"
        style={{
          height: '100dvh',
          scrollSnapType: 'y mandatory',
          overscrollBehavior: 'contain',
          WebkitOverflowScrolling: 'touch',
        }}
      >
        {items.map((item, idx) => (
          <ReelSlide
            key={item.id}
            item={item}
            index={idx}
            activeIndex={activeIndex}
            isSlowConnection={isSlowConnection}
            isMuted={isMuted}
            onToggleMute={handleToggleMute}
            onForceMuted={handleForceMuted}
            onBackdropClick={onClose}
            registerSlide={registerSlide}
            togglePlaySignal={togglePlaySignal}
          />
        ))}
      </div>
    </div>,
    document.body
  );
};

export default EnvironmentReelsModal;
