import React, { useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { rafThrottle } from '../utils/performance';
import exactPlanetDesktop from '../assets/images/akinoya_hero_bg.webp';
import akinoyaVistaImg from '../assets/images/akinoya_twilight_world_1790852640934.webp';
import worldViewPlanetBg from '../assets/images/world_view_planet.webp';
import worldViewPlanetBgSmall from '../assets/images/world_view_planet_960.webp';

interface AkinoyaPlanetCanvasProps {
  viewMode?: 'orbit' | 'surface';
  hideOverlay?: boolean;
  isUnlocked?: boolean;
}

interface Particle {
  x: number;
  y: number;
  size: number;
  speedX: number;
  speedY: number;
  opacity: number;
  pulseSpeed: number;
  color: string;
}

export const AkinoyaPlanetCanvas: React.FC<AkinoyaPlanetCanvasProps> = ({
  viewMode = 'surface',
  isUnlocked = false,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId = 0;
    // Size canvas to the LARGEST viewport so iPad/iOS toolbar collapse never exposes black edges
    const measure = () => ({
      w: window.innerWidth,
      h: Math.max(window.innerHeight, window.screen?.height || 0, document.documentElement.clientHeight),
    });
    let { w: width, h: height } = measure();
    canvas.width = width;
    canvas.height = height;

    // Only re-allocate the canvas on real layout changes (width / orientation), never on
    // toolbar show/hide during scroll — resetting canvas.width wipes it to black on WebKit.
    const handleResize = rafThrottle(() => {
      if (!canvas) return;
      const next = measure();
      if (next.w === width && next.h <= height) return;
      width = canvas.width = next.w;
      height = canvas.height = next.h;
    });

    window.addEventListener('resize', handleResize, { passive: true });
    window.addEventListener('orientationchange', handleResize, { passive: true });

    // Subtle twinkling stars & bioluminescent energy motes
    const isMobile = window.innerWidth < 768;
    const isLite = document.documentElement.dataset.perf === 'lite';
    const particleCount = isLite ? 35 : isMobile ? 65 : 120; // Optimized for mobile / older CPUs
    const particles: Particle[] = [];
    const colors = [
      'rgba(103, 232, 249, ', // cyan
      'rgba(56, 189, 248, ',  // sky blue
      'rgba(192, 132, 252, ', // purple nebula
      'rgba(255, 255, 255, ', // starlight
    ];

    for (let i = 0; i < particleCount; i++) {
      particles.push({
        x: Math.random() * width,
        y: Math.random() * height,
        size: Math.random() * (isMobile ? 1.8 : 2.2) + 0.6,
        speedX: (Math.random() - 0.5) * (isMobile ? 0.15 : 0.22),
        speedY: (Math.random() - 0.5) * (isMobile ? 0.15 : 0.22),
        opacity: Math.random() * 0.75 + 0.25,
        pulseSpeed: 0.015 + Math.random() * 0.02,
        color: colors[Math.floor(Math.random() * colors.length)],
      });
    }

    let frame = 0;
    let isRunning = true;
    let lastDrawTime = 0;
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

    const drawFrame = () => {
      frame++;
      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.x += p.speedX;
        p.y += p.speedY;

        if (p.x < 0) p.x = width;
        if (p.x > width) p.x = 0;
        if (p.y < 0) p.y = height;
        if (p.y > height) p.y = 0;

        const currentOpacity =
          p.opacity * (0.6 + 0.4 * Math.sin(frame * p.pulseSpeed + i));

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fillStyle = `${p.color}${Math.max(0.1, currentOpacity)})`;
        ctx.fill();
      }
    };

    const render = (now = 0) => {
      if (!isRunning) return;
      // Cap ambient star canvas at ~30fps so main-thread & GPU stay free for smooth 60fps UI & video playback
      if (now - lastDrawTime >= 32) {
        lastDrawTime = now;
        drawFrame();
      }
      if (!prefersReducedMotion) {
        animationFrameId = requestAnimationFrame(render);
      }
    };

    // Pause the animation loop while the tab is hidden to save CPU/battery
    const handleVisibility = () => {
      if (document.hidden) {
        isRunning = false;
        cancelAnimationFrame(animationFrameId);
      } else if (!isRunning && !prefersReducedMotion) {
        isRunning = true;
        lastDrawTime = 0;
        animationFrameId = requestAnimationFrame(render);
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    drawFrame();
    if (!prefersReducedMotion) {
      animationFrameId = requestAnimationFrame(render);
    }

    return () => {
      isRunning = false;
      handleResize.cancel();
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('orientationchange', handleResize);
      document.removeEventListener('visibilitychange', handleVisibility);
      cancelAnimationFrame(animationFrameId);
    };
  }, []);

  // Pre-warm Service View (purple twilight background) on idle once unlocked so switching to "Service View" cross-fades instantaneously
  useEffect(() => {
    if (!isUnlocked || typeof window === 'undefined') return;
    const warm = () => {
      const img = new Image();
      img.decoding = 'async';
      img.src = akinoyaVistaImg;
    };
    const w = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (typeof w.requestIdleCallback === 'function') {
      const id = w.requestIdleCallback(warm, { timeout: 1000 });
      return () => w.cancelIdleCallback?.(id);
    }
    const timer = window.setTimeout(warm, 300);
    return () => window.clearTimeout(timer);
  }, [isUnlocked]);

  // Strictly two unlocked main-page views:
  // Default ('surface') = World View with crisp Planet.png;
  // Toggled ('orbit') = Service View with the purple mushroom & mountain twilight scene.
  const isWorldPlanetActive = isUnlocked && viewMode === 'surface';

  return (
    <div
      data-active-view={isWorldPlanetActive ? 'world-view' : 'service-view'}
      className="akinoya-bg-layer fixed top-0 left-0 right-0 pointer-events-none overflow-hidden bg-[#02050b] z-0"
      style={{ transform: 'translateZ(0)', WebkitTransform: 'translateZ(0)', willChange: 'transform' }}
    >
      {/* Background artwork with GPU-composited opacity cross-fade */}
      <div className="absolute inset-0">
        <AnimatePresence mode="sync" initial={false}>
          {!isUnlocked ? (
            <motion.div
              key="bg1-locked"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.45, ease: 'easeOut' }}
              style={{ willChange: 'opacity', transform: 'translateZ(0)' }}
              className="absolute inset-0"
            >
              <img
                src={exactPlanetDesktop}
                alt="Planet Äkinoya Locked Landing State"
                width={1024}
                height={434}
                referrerPolicy="no-referrer"
                loading="eager"
                fetchPriority="high"
                decoding="async"
                className="w-full h-full object-cover object-center filter brightness-[0.92] contrast-[1.05]"
              />
            </motion.div>
          ) : isWorldPlanetActive ? (
            <motion.div
              key="world-view-planet"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.45, ease: 'easeOut' }}
              style={{ willChange: 'opacity', transform: 'translateZ(0)' }}
              className="absolute inset-0 bg-[#02050b]"
            >
              <img
                src={worldViewPlanetBg}
                srcSet={`${worldViewPlanetBgSmall} 960w, ${worldViewPlanetBg} 1920w`}
                sizes="100vw"
                alt="Äkinoya World View — Planet Äkinoya"
                width={1920}
                height={1084}
                referrerPolicy="no-referrer"
                loading="eager"
                fetchPriority="high"
                decoding="async"
                className="w-full h-full object-cover object-center"
              />
            </motion.div>
          ) : (
            <motion.div
              key="bg2-unlocked-world"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.45, ease: 'easeOut' }}
              style={{ willChange: 'opacity', transform: 'translateZ(0)' }}
              className="absolute inset-0"
            >
              <img
                src={akinoyaVistaImg}
                alt="Äkinoya Purple Mushroom Twilight Scene"
                width={1024}
                height={434}
                referrerPolicy="no-referrer"
                loading="eager"
                fetchPriority="high"
                decoding="async"
                className="w-full h-full object-cover object-center filter brightness-90 contrast-105"
              />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Atmospheric depth overlay for default purple & locked views — Planet.png stays bright & true-to-original */}
      {!isWorldPlanetActive && (
        <div className="absolute inset-0 bg-radial from-transparent via-black/35 to-[#050505]/75 pointer-events-none" />
      )}

      {/* Twinkling particle layer */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full pointer-events-none mix-blend-screen opacity-80"
      />
    </div>
  );
};
