import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Play } from 'lucide-react';
import {
  ENVIRONMENT_SHORTS_COUNTS,
  filterEnvironmentShorts,
  type EnvironmentShortFilter,
  type EnvironmentShortItem,
} from '../data/environmentShorts';
import { EnvironmentReelsModal } from './EnvironmentReelsModal';

interface EnvironmentShortCardProps {
  item: EnvironmentShortItem;
  index: number;
  allowHoverPreview: boolean;
  onSelect: (index: number) => void;
}

const EnvironmentShortCard: React.FC<EnvironmentShortCardProps> = React.memo(
  ({ item, index, allowHoverPreview, onSelect }) => {
    const [isHovered, setIsHovered] = useState(false);
    const [previewReady, setPreviewReady] = useState(false);
    const hoverTimerRef = useRef<number | null>(null);
    const videoRef = useRef<HTMLVideoElement | null>(null);

    const handleMouseEnter = () => {
      if (!allowHoverPreview) return;
      // Short debounce so fast cursor sweeps across the grid never trigger video requests
      hoverTimerRef.current = window.setTimeout(() => {
        setIsHovered(true);
      }, 160);
    };

    const handleMouseLeave = () => {
      if (hoverTimerRef.current !== null) {
        window.clearTimeout(hoverTimerRef.current);
        hoverTimerRef.current = null;
      }
      if (videoRef.current && !videoRef.current.paused) {
        videoRef.current.pause();
      }
      setIsHovered(false);
      setPreviewReady(false);
    };

    useEffect(() => {
      return () => {
        if (hoverTimerRef.current !== null) {
          window.clearTimeout(hoverTimerRef.current);
        }
      };
    }, []);

    // Trigger muted playback cleanly once hovered video mounts
    useEffect(() => {
      if (!isHovered) return;
      const v = videoRef.current;
      if (!v) return;
      v.muted = true;
      v.defaultMuted = true;
      v.setAttribute('playsinline', '');
      v.setAttribute('webkit-playsinline', 'true');
      v.play().catch(() => {});
    }, [isHovered]);

    return (
      <button
        type="button"
        onClick={() => onSelect(index)}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        style={{
          aspectRatio: '9 / 16',
          transform: 'translateZ(0)',
          WebkitTransform: 'translateZ(0)',
          touchAction: 'manipulation',
        }}
        className="group relative w-full rounded-xl overflow-hidden bg-[#040914] border border-cyan-500/25 hover:border-cyan-400/80 shadow-[0_8px_28px_rgba(0,0,0,0.65),0_0_16px_rgba(56,189,248,0.08)] hover:shadow-[0_12px_36px_rgba(0,0,0,0.8),0_0_26px_rgba(56,189,248,0.28)] transition-[border-color,box-shadow,transform] duration-300 sm:hover:scale-[1.02] cursor-pointer text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
        aria-label={`Play ${item.badge} — ${item.label}`}
      >
        {/* Lightweight 9:16 Poster Thumbnail (Hidden once desktop hover video mounts — zero duplicate layers) */}
        {!(allowHoverPreview && isHovered) && (
          item.posterUrl ? (
            <img
              src={item.posterUrl}
              alt={`${item.badge} ${item.label}`}
              width={540}
              height={960}
              loading="lazy"
              decoding="async"
              draggable={false}
              className="absolute inset-0 w-full h-full object-cover"
            />
          ) : (
            <div className="absolute inset-0 bg-gradient-to-br from-[#071528] via-[#040a16] to-[#02040a] skeleton-shimmer" />
          )
        )}

        {/* Desktop-Only Muted Hover Preview (Single GPU Layer, Native Poster) */}
        {allowHoverPreview && isHovered && (
          <video
            key={item.videoUrl}
            ref={videoRef}
            src={item.videoUrl}
            poster={item.posterUrl}
            preload="metadata"
            muted
            loop
            playsInline
            disableRemotePlayback
            onLoadedData={() => setPreviewReady(true)}
            onPlaying={() => setPreviewReady(true)}
            style={{
              transform: 'translateZ(0)',
              WebkitTransform: 'translateZ(0)',
              backfaceVisibility: 'hidden',
              WebkitBackfaceVisibility: 'hidden',
            }}
            className="absolute inset-0 w-full h-full object-cover pointer-events-none"
          />
        )}

        {/* Subtle Edge Glow Accent on Hover */}
        <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none ring-1 ring-inset ring-cyan-300/25 rounded-xl" />

        {/* Top-Left Minimal Category Badge */}
        <div className="absolute top-2.5 left-2.5 z-10 pointer-events-none">
          <span
            className={`inline-flex items-center px-2 py-0.5 rounded-md text-[9.5px] sm:text-[10px] font-mono font-extrabold tracking-wider uppercase border shadow-[0_2px_10px_rgba(0,0,0,0.65)] ${
              item.category === 'ENV'
                ? 'bg-[#04111f]/90 border-cyan-400/50 text-cyan-200'
                : 'bg-[#04161a]/90 border-teal-400/50 text-teal-200'
            }`}
          >
            {item.badge}
          </span>
        </div>

        {/* Center Subtle Play Cue on Hover (Desktop — Zero backdrop-blur over moving video) */}
        <div className="hidden sm:flex absolute inset-0 z-10 items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none">
          <div className="w-10 h-10 rounded-full bg-[#040c1a]/88 border border-cyan-400/55 flex items-center justify-center text-cyan-200 shadow-[0_0_20px_rgba(56,189,248,0.4)]">
            <Play className="w-4 h-4 fill-current ml-0.5" />
          </div>
        </div>

        {/* Subtle Bottom Gradient + Monospace Label */}
        <div className="absolute inset-x-0 bottom-0 z-10 pt-10 pb-2.5 px-2.5 sm:px-3 bg-gradient-to-t from-black/90 via-black/45 to-transparent pointer-events-none">
          <span className="block text-[9px] sm:text-[10px] font-mono font-bold tracking-[0.08em] sm:tracking-[0.11em] uppercase text-white/85 group-hover:text-cyan-200 transition-colors truncate">
            {item.label}
          </span>
        </div>
      </button>
    );
  }
);

EnvironmentShortCard.displayName = 'EnvironmentShortCard';

export const EnvironmentShortsSection: React.FC = () => {
  const [activeFilter, setActiveFilter] = useState<EnvironmentShortFilter>('ALL');
  const [activeReelIndex, setActiveReelIndex] = useState<number | null>(null);
  const [canHover, setCanHover] = useState<boolean>(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(hover: hover) and (pointer: fine)');
    const update = () => setCanHover(mq.matches);
    update();
    mq.addEventListener?.('change', update);
    return () => mq.removeEventListener?.('change', update);
  }, []);

  const filteredItems = useMemo(
    () => filterEnvironmentShorts(activeFilter),
    [activeFilter]
  );

  const handleOpenReel = useCallback((index: number) => {
    setActiveReelIndex(index);
  }, []);

  const handleCloseReel = useCallback(() => {
    setActiveReelIndex(null);
  }, []);

  const filterChips: Array<{ id: EnvironmentShortFilter; label: string; count: number }> = [
    { id: 'ALL', label: 'ALL', count: ENVIRONMENT_SHORTS_COUNTS.ALL },
    { id: 'ENV', label: 'ENV', count: ENVIRONMENT_SHORTS_COUNTS.ENV },
    { id: 'EMO', label: 'EMO', count: ENVIRONMENT_SHORTS_COUNTS.EMO },
  ];

  return (
    <div className="space-y-4">
      {/* Sub-Filter Pills Row */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div
          role="tablist"
          aria-label="Filter environment shorts"
          className="inline-flex items-center gap-1.5 sm:gap-2 flex-wrap"
        >
          {filterChips.map((chip) => {
            const isSelected = activeFilter === chip.id;
            return (
              <button
                key={chip.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => setActiveFilter(chip.id)}
                className={`px-3 py-1.5 rounded-full text-[10px] sm:text-[11px] font-mono font-bold tracking-wider uppercase transition-all cursor-pointer border ${
                  isSelected
                    ? 'bg-cyan-500/20 border-cyan-400/75 text-cyan-200 shadow-[0_0_16px_rgba(56,189,248,0.28)]'
                    : 'bg-[#071120]/75 border-white/10 text-white/60 hover:text-cyan-200 hover:border-cyan-400/40'
                }`}
              >
                {chip.label} ({chip.count})
              </button>
            );
          })}
        </div>

        <span className="hidden sm:inline-block text-[10px] font-mono tracking-widest uppercase text-cyan-300/60">
          9:16 VERTICAL REELS · CLICK ANY CLIP
        </span>
      </div>

      {/* Responsive 9:16 Grid: 2 cols mobile, 3-4 cols tablet, 5 cols desktop */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-2.5 sm:gap-3.5 md:gap-4">
        {filteredItems.map((item, idx) => (
          <EnvironmentShortCard
            key={item.id}
            item={item}
            index={idx}
            allowHoverPreview={canHover && activeReelIndex === null}
            onSelect={handleOpenReel}
          />
        ))}
      </div>

      {/* Fullscreen Vertical Reels Modal */}
      <EnvironmentReelsModal
        isOpen={activeReelIndex !== null}
        items={filteredItems}
        initialIndex={activeReelIndex ?? 0}
        onClose={handleCloseReel}
      />
    </div>
  );
};

export default EnvironmentShortsSection;
