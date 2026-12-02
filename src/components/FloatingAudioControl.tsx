import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'motion/react';
import { Pause, Play } from 'lucide-react';
import { planetSoundtrack } from '../utils/soundtrack';

export interface FloatingAudioControlProps {
  isGalaxy?: boolean;
  /** True only on routes rendering the portrait sticky bottom navigation tray (.scifi-bottom-nav) */
  hasBottomNav?: boolean;
}

export const FloatingAudioControl: React.FC<FloatingAudioControlProps> = ({
  isGalaxy: isGalaxyProp,
  hasBottomNav = false,
}) => {
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [, setIsHovered] = useState<boolean>(false);

  // Determine if active view is galaxy navigator or standard/home view
  const isGalaxy = typeof isGalaxyProp === 'boolean'
    ? isGalaxyProp
    : typeof window !== 'undefined' && window.location.pathname.startsWith('/galaxy');

  useEffect(() => {
    const unsubscribe = planetSoundtrack.subscribe((playing) => {
      setIsPlaying(playing);
    });
    return unsubscribe;
  }, []);

  const handleToggle = async (e: React.MouseEvent) => {
    e.stopPropagation();
    await planetSoundtrack.togglePlay();
  };

  const positionClassName = isGalaxy
    ? 'bottom-20 right-4 sm:bottom-20 sm:right-6'
    : hasBottomNav
    ? 'floating-audio-portrait-offset bottom-[calc(env(safe-area-inset-bottom,0px)+0.875rem)] right-3.5 sm:bottom-[calc(env(safe-area-inset-bottom,0px)+1.25rem)] sm:right-6'
    : 'bottom-[calc(env(safe-area-inset-bottom,0px)+0.875rem)] right-3.5 sm:bottom-[calc(env(safe-area-inset-bottom,0px)+1.25rem)] sm:right-6';

  const controlNode = (
    <div
      data-floating-audio-control="true"
      className={`floating-audio-fixed-root fixed ${positionClassName} z-[60] flex items-center gap-2 select-none pointer-events-auto transform-gpu will-change-transform`}
      style={{
        position: 'fixed',
        transform: 'translate3d(0, 0, 0)',
        WebkitTransform: 'translate3d(0, 0, 0)',
        backfaceVisibility: 'hidden',
        WebkitBackfaceVisibility: 'hidden',
      }}
    >
      <motion.button
        type="button"
        onClick={handleToggle}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        whileHover={{ scale: 1.04 }}
        whileTap={{ scale: 0.96 }}
        aria-label={isPlaying ? 'Stop Sillow Mill - Bingäa soundtrack' : 'Play Sillow Mill - Bingäa soundtrack'}
        title={isPlaying ? 'Pause/Stop: Sillow Mill - Bingäa' : 'Play Soundtrack: Sillow Mill - Bingäa'}
        className={`flex items-center gap-2 px-3 sm:px-3.5 py-2 sm:py-2.5 rounded-full border transition-all duration-300 cursor-pointer backdrop-blur-xl ${
          isPlaying
            ? 'bg-[#050505]/92 border-cyan-400/50 text-cyan-200 shadow-[0_0_25px_rgba(56,189,248,0.35)]'
            : 'bg-[#050505]/85 hover:bg-[#050505] border-white/20 hover:border-cyan-400/50 text-white/85 hover:text-cyan-200 shadow-[0_4px_20px_rgba(0,0,0,0.65)]'
        }`}
      >
        {/* Dynamic Equalizer or Play/Stop Icon */}
        <div className="relative flex items-center justify-center w-5 h-5 shrink-0">
          {isPlaying ? (
            <div className="flex items-end justify-center gap-[2px] w-4 h-3.5">
              <span className="w-0.5 bg-cyan-400 rounded-full animate-[bounce_0.8s_infinite_100ms] h-full" />
              <span className="w-0.5 bg-cyan-300 rounded-full animate-[bounce_0.8s_infinite_300ms] h-2/3" />
              <span className="w-0.5 bg-cyan-400 rounded-full animate-[bounce_0.8s_infinite_200ms] h-5/6" />
            </div>
          ) : (
            <Play className="w-3.5 h-3.5 text-cyan-400 fill-cyan-400 ml-0.5" />
          )}
        </div>

        {/* Track info & Status */}
        <div className="flex items-center gap-1.5 text-xs font-mono">
          <span className="font-semibold tracking-wide text-white hidden xs:inline max-w-[130px] sm:max-w-[160px] truncate">
            Bingäa
          </span>

          <span
            className={`text-[9px] sm:text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full transition-colors ${
              isPlaying
                ? 'bg-cyan-950 border border-cyan-400/40 text-cyan-300 flex items-center gap-1'
                : 'bg-white/10 text-white/70'
            }`}
          >
            {isPlaying ? (
              <>
                <Pause className="w-2.5 h-2.5 fill-cyan-300" />
                <span>PAUSE</span>
              </>
            ) : (
              'PLAY'
            )}
          </span>
        </div>
      </motion.button>
    </div>
  );

  if (typeof document !== 'undefined') {
    return createPortal(controlNode, document.body);
  }

  return controlNode;
};
