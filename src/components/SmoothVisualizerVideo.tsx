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

/**
 * GPU-accelerated, poster-backed looping visualizer preview video.
 *
 * - Renders an instant frame-0 poster <img> underneath so cards never flash black on entry.
 * - Starts with `preload="metadata"` until intersecting viewport, then promotes playback on a
 *   non-blocking `requestAnimationFrame` so hub mount transitions stay smooth at 60fps.
 * - Cross-fades the live <video> in via hardware-accelerated opacity once the first frame is
 *   decoded (`loadeddata` / `playing` / `readyState >= 2`).
 * - Automatically pauses offscreen, when the tab is hidden, or when `paused` is true.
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

    // Sync external ref cleanly without inline callback-ref churn
    const bindVideoRef = (el: HTMLVideoElement | null) => {
      internalVideoRef.current = el;
      if (el) {
        el.defaultMuted = true;
        el.muted = true;
      }
      if (externalVideoRef) {
        externalVideoRef.current = el;
      }
    };

    // Reset ready state only when src changes
    useEffect(() => {
      const v = internalVideoRef.current;
      if (v && v.readyState >= 2) {
        setIsReady(true);
      } else {
        setIsReady(false);
      }
    }, [src]);

    // Observe viewport visibility so offscreen previews never waste hardware decoder cycles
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
        { rootMargin: '160px 0px', threshold: 0.05 }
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
        if (cancelled || paused || !isInView || document.hidden) return;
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

      if (paused || !isInView) {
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
    }, [src, paused, isInView]);

    const handleFrameReady = (e: React.SyntheticEvent<HTMLVideoElement>) => {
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
        className="relative w-full h-full overflow-hidden bg-[#040710]"
        style={{
          transform: 'translateZ(0)',
          WebkitTransform: 'translateZ(0)',
          contain: 'paint',
        }}
      >
        {/* Instant Frame-0 Poster Backdrop (Eliminates black-box delay on entry) */}
        {poster && (
          <img
            src={poster}
            alt={alt}
            width={960}
            height={540}
            loading="eager"
            decoding="async"
            fetchPriority={eager ? 'high' : 'auto'}
            style={{
              transform: 'translateZ(0)',
              WebkitTransform: 'translateZ(0)',
              willChange: 'opacity, transform',
            }}
            className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-300 ease-out pointer-events-none select-none ${
              isReady ? 'opacity-0' : 'opacity-100'
            } ${posterClassName}`}
          />
        )}

        {/* Hardware-Accelerated Looping Preview Video */}
        <video
          ref={bindVideoRef}
          src={src}
          poster={poster}
          autoPlay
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
      </div>
    );
  }
);
