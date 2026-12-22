import React, { useEffect, useRef, useState } from 'react';

interface SmoothVisualizerVideoProps {
  src: string;
  poster?: string;
  alt: string;
  className?: string;
  posterClassName?: string;
  /** External ref synced to the underlying <video> element when needed */
  videoRef?: React.MutableRefObject<HTMLVideoElement | null>;
  /** Pause playback (e.g. while fullscreen player modal is open) to free hardware decoder */
  paused?: boolean;
  /** Prefer immediate metadata/buffer load when visible right at entry */
  eager?: boolean;
}

function getSaveDataPreference(): boolean {
  if (typeof navigator === 'undefined') return false;
  const conn = (navigator as Navigator & {
    connection?: { saveData?: boolean };
  }).connection;
  return Boolean(conn?.saveData);
}

/**
 * GPU-accelerated, poster-backed looping visualizer preview video.
 *
 * - Renders an instant frame-0 poster <img> underneath so cards never flash black on entry (CLS = 0).
 * - Uses IntersectionObserver so only in-viewport previews play; off-screen previews pause immediately.
 * - Respects `prefers-reduced-motion: reduce` and `navigator.connection.saveData` by keeping the crisp
 *   static poster visible without decorative autoplay.
 * - Automatically pauses when the tab is hidden or when `paused` is true (e.g. modal open).
 */
export const SmoothVisualizerVideo: React.FC<SmoothVisualizerVideoProps> = React.memo(
  ({
    src,
    poster,
    alt,
    className = '',
    posterClassName = '',
    videoRef: externalVideoRef,
    paused = false,
    eager = false,
  }) => {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const internalVideoRef = useRef<HTMLVideoElement | null>(null);
    const [isInView, setIsInView] = useState<boolean>(eager);
    const [isReady, setIsReady] = useState<boolean>(false);
    const [prefersReducedMotion, setPrefersReducedMotion] = useState<boolean>(() => {
      if (typeof window === 'undefined' || !window.matchMedia) return false;
      return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    });
    const [isSaveData] = useState<boolean>(() => getSaveDataPreference());

    const shouldSuppressAutoplay = prefersReducedMotion || isSaveData;

    // Reactively track OS reduced-motion preference
    useEffect(() => {
      if (typeof window === 'undefined' || !window.matchMedia) return;
      const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
      const handleChange = () => setPrefersReducedMotion(mq.matches);
      handleChange();
      mq.addEventListener?.('change', handleChange);
      return () => mq.removeEventListener?.('change', handleChange);
    }, []);

    // Sync external ref cleanly & bind webkit-playsinline for iOS Safari
    const bindVideoRef = (el: HTMLVideoElement | null) => {
      internalVideoRef.current = el;
      if (el) {
        el.defaultMuted = true;
        el.muted = true;
        el.setAttribute('playsinline', '');
        el.setAttribute('webkit-playsinline', 'true');
      }
      if (externalVideoRef) {
        externalVideoRef.current = el;
      }
    };

    // Reset ready state only when src changes
    useEffect(() => {
      const v = internalVideoRef.current;
      if (!shouldSuppressAutoplay && v && v.readyState >= 2) {
        setIsReady(true);
      } else {
        setIsReady(false);
      }
    }, [src, shouldSuppressAutoplay]);

    // Observe viewport visibility so offscreen previews never waste GPU/battery cycles
    useEffect(() => {
      const node = containerRef.current;
      if (!node || typeof IntersectionObserver === 'undefined') {
        setIsInView(true);
        return;
      }
      const observer = new IntersectionObserver(
        (entries) => {
          const entry = entries[0];
          if (entry) {
            setIsInView(entry.isIntersecting);
          }
        },
        { rootMargin: '40px 0px', threshold: 0.15 }
      );
      observer.observe(node);
      return () => observer.disconnect();
    }, []);

    // Coordinate smooth, non-blocking autoplay & pause lifecycle
    useEffect(() => {
      const video = internalVideoRef.current;
      if (!video) return;

      let cancelled = false;
      let rafId = 0;

      const tryPlay = () => {
        if (cancelled || paused || !isInView || document.hidden || shouldSuppressAutoplay) return;
        video.muted = true;
        video.defaultMuted = true;
        video.playsInline = true;
        if (video.readyState >= 2) {
          setIsReady(true);
        }
        const playPromise = video.play();
        if (playPromise !== undefined) {
          playPromise.catch(() => {
            // Autoplay blocked (e.g. iOS Low Power Mode): keep crisp poster visible until user gesture
          });
        }
      };

      if (paused || !isInView || shouldSuppressAutoplay) {
        if (!video.paused) {
          video.pause();
        }
        return;
      }

      // Defer .play() by one animation frame so initial hub reveal paints smoothly without main-thread hitch
      rafId = requestAnimationFrame(tryPlay);

      const handleVisibility = () => {
        if (document.hidden) {
          video.pause();
        } else {
          tryPlay();
        }
      };
      const handleGestureUnlock = () => {
        if (video.paused) {
          tryPlay();
        }
      };

      document.addEventListener('visibilitychange', handleVisibility);
      window.addEventListener('pointerdown', handleGestureUnlock, { once: true, passive: true });
      window.addEventListener('touchstart', handleGestureUnlock, { once: true, passive: true });

      return () => {
        cancelled = true;
        cancelAnimationFrame(rafId);
        document.removeEventListener('visibilitychange', handleVisibility);
        window.removeEventListener('pointerdown', handleGestureUnlock);
        window.removeEventListener('touchstart', handleGestureUnlock);
      };
    }, [src, paused, isInView, shouldSuppressAutoplay]);

    const handleFrameReady = (e: React.SyntheticEvent<HTMLVideoElement>) => {
      if (shouldSuppressAutoplay) return;
      const v = e.currentTarget;
      if (v.readyState >= 2) {
        setIsReady(true);
      }
      if (!paused && isInView && v.paused && !document.hidden) {
        v.muted = true;
        v.play().catch(() => {});
      }
    };

    return (
      <div
        ref={containerRef}
        className="relative w-full h-full overflow-hidden bg-gradient-to-br from-[#071120] via-[#040813] to-[#02040a]"
        style={{
          transform: 'translateZ(0)',
          WebkitTransform: 'translateZ(0)',
          contain: 'paint',
        }}
      >
        {/* Instant Frame-0 Poster Backdrop (Eliminates black-box delay on entry & respects reduced motion) */}
        {poster && (
          <img
            src={poster}
            alt={alt}
            width={960}
            height={540}
            loading={eager ? 'eager' : 'lazy'}
            decoding="async"
            fetchPriority={eager ? 'high' : 'auto'}
            style={{
              transform: 'translateZ(0)',
              WebkitTransform: 'translateZ(0)',
              willChange: 'opacity, transform',
            }}
            className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-300 ease-out pointer-events-none select-none ${
              isReady && !shouldSuppressAutoplay ? 'opacity-0' : 'opacity-100'
            } ${posterClassName}`}
          />
        )}

        {/* Hardware-Accelerated Looping Preview Video (Paused/Hidden when Reduced Motion or Save-Data is active) */}
        {!shouldSuppressAutoplay && (
          <video
            ref={bindVideoRef}
            src={src}
            poster={poster}
            autoPlay={isInView && !paused}
            loop
            muted
            playsInline
            preload={isInView ? 'auto' : 'metadata'}
            disablePictureInPicture
            disableRemotePlayback
            controlsList="nodownload nofullscreen noremoteplayback"
            onLoadedData={handleFrameReady}
            onCanPlay={handleFrameReady}
            onPlaying={() => setIsReady(true)}
            {...({
              'webkit-playsinline': 'true',
              'x5-playsinline': 'true',
              playsinline: 'true',
            } as Record<string, string>)}
            style={{
              transform: 'translateZ(0)',
              WebkitTransform: 'translateZ(0)',
              willChange: 'opacity, transform',
              backfaceVisibility: 'hidden',
              WebkitBackfaceVisibility: 'hidden',
            }}
            className={`relative w-full h-full object-cover transition-opacity duration-300 ease-out pointer-events-none ${
              isReady ? 'opacity-100' : 'opacity-0'
            } ${className}`}
          />
        )}
      </div>
    );
  }
);

SmoothVisualizerVideo.displayName = 'SmoothVisualizerVideo';
