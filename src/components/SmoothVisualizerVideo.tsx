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
    const isInViewRef = useRef<boolean>(eager);
    const [prefersReducedMotion, setPrefersReducedMotion] = useState<boolean>(() => {
      if (typeof window === 'undefined' || !window.matchMedia) return false;
      return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    });
    const [isSaveData] = useState<boolean>(() => getSaveDataPreference());

    const shouldSuppressAutoplay = prefersReducedMotion || isSaveData;
    const pausedRef = useRef<boolean>(paused);
    const suppressRef = useRef<boolean>(shouldSuppressAutoplay);
    pausedRef.current = paused;
    suppressRef.current = shouldSuppressAutoplay;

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

    // Smooth scroll-safe pause/resume using refs (zero React re-renders on scroll, zero currentTime reset)
    useEffect(() => {
      const node = containerRef.current;

      const syncPlayback = () => {
        const video = internalVideoRef.current;
        if (!video) return;
        if (pausedRef.current || !isInViewRef.current || document.hidden || suppressRef.current) {
          if (!video.paused) {
            video.pause();
          }
          return;
        }
        video.muted = true;
        video.defaultMuted = true;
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
          { rootMargin: '40px 0px', threshold: 0.1 }
        );
        observer.observe(node);
      } else {
        isInViewRef.current = true;
        syncPlayback();
      }

      syncPlayback();
      document.addEventListener('visibilitychange', syncPlayback);
      window.addEventListener('pointerdown', syncPlayback, { once: true, passive: true });
      window.addEventListener('touchstart', syncPlayback, { once: true, passive: true });

      return () => {
        observer?.disconnect();
        document.removeEventListener('visibilitychange', syncPlayback);
        window.removeEventListener('pointerdown', syncPlayback);
        window.removeEventListener('touchstart', syncPlayback);
      };
    }, [src, paused, shouldSuppressAutoplay]);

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
        {/* Static Poster Fallback (Rendered ONLY when reduced motion / Save-Data suppresses video — zero competing layer) */}
        {shouldSuppressAutoplay && poster && (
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
              backfaceVisibility: 'hidden',
              WebkitBackfaceVisibility: 'hidden',
            }}
            className={`relative w-full h-full object-cover pointer-events-none select-none ${posterClassName}`}
          />
        )}

        {/* Single Hardware-Accelerated Looping Preview Video (Native Poster = Zero Duplicate-Layer Flicker) */}
        {!shouldSuppressAutoplay && (
          <video
            key={src}
            ref={bindVideoRef}
            src={src}
            poster={poster}
            autoPlay
            loop
            muted
            playsInline
            preload="auto"
            disablePictureInPicture
            disableRemotePlayback
            controlsList="nodownload nofullscreen noremoteplayback"
            {...({
              'webkit-playsinline': 'true',
              'x5-playsinline': 'true',
              playsinline: 'true',
            } as Record<string, string>)}
            style={{
              transform: 'translateZ(0)',
              WebkitTransform: 'translateZ(0)',
              willChange: 'transform',
              backfaceVisibility: 'hidden',
              WebkitBackfaceVisibility: 'hidden',
            }}
            className={`relative w-full h-full object-cover pointer-events-none ${className}`}
          />
        )}
      </div>
    );
  }
);

SmoothVisualizerVideo.displayName = 'SmoothVisualizerVideo';
