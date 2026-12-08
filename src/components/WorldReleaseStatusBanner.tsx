import React from 'react';
// Build Version: 1.0.2-20261208 - Live Jan 9 Countdown + Email Notification
import { motion } from 'motion/react';
import { Sparkles, ShieldCheck, Radar } from 'lucide-react';
import { PlanetSubmission } from '../types/contest';
import { isLiveGalaxyWorld } from '../data/contest';
import { ReleaseCountdown } from './ReleaseCountdown';

interface WorldReleaseStatusBannerProps {
  dossier: PlanetSubmission;
  onNavigateToGalaxy?: (planetId?: string, from?: string) => void;
  className?: string;
}

/**
 * Release status banner for registered user worlds awaiting post-January 9, 2027 launch.
 * Rendered above the generated media in My World & My Assets.
 * Displays the live countdown to January 9, 2027 and clear email notification reassurance.
 */
export const WorldReleaseStatusBanner: React.FC<WorldReleaseStatusBannerProps> = ({
  dossier,
  onNavigateToGalaxy,
  className = '',
}) => {
  if (!dossier || isLiveGalaxyWorld(dossier)) {
    return null;
  }

  return (
    <div
      role="status"
      className={`relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#0b1730]/95 via-[#070d1d]/95 to-[#1a1206]/95 border-2 border-cyan-400/50 p-4 sm:p-5 shadow-[0_12px_40px_rgba(0,0,0,0.7),0_0_30px_rgba(56,189,248,0.18)] w-full max-w-full box-border ${className}`}
      style={{
        WebkitMaskImage: '-webkit-radial-gradient(white, black)',
        transform: 'translateZ(0)',
      }}
    >
      <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-amber-300 via-cyan-400 to-transparent pointer-events-none" />
      <motion.div
        aria-hidden="true"
        className="absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-white/[0.06] to-transparent pointer-events-none"
        animate={{ left: ['-35%', '110%'] }}
        transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
      />

      <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4 md:gap-5">
        <div className="flex items-start sm:items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-amber-400/20 border border-amber-400/60 flex items-center justify-center shrink-0 shadow-[0_0_18px_rgba(245,158,11,0.35)]">
            <Sparkles className="w-5 h-5 text-amber-300" />
          </div>

          <div className="space-y-1.5 text-left min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-500/20 border border-amber-300/70 text-[10px] sm:text-[10.5px] font-mono font-extrabold tracking-wider uppercase text-amber-200 shadow-[0_0_12px_rgba(245,158,11,0.3)]">
                <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
                <span>Pending Generation — Post-Jan 9 Release</span>
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-950/80 border border-emerald-400/40 text-[10px] sm:text-[10.5px] font-mono font-bold tracking-wider uppercase text-emerald-300">
                <ShieldCheck className="w-3 h-3 text-emerald-400" />
                <span>VAULT SECURED</span>
              </span>
            </div>

            <h3 className="text-sm sm:text-base font-display font-black text-white tracking-wide">
              Your world is synthesized &amp; stored in your Vault
            </h3>

            <p className="text-[11.5px] sm:text-xs text-white/85 font-sans leading-relaxed max-w-2xl font-medium">
              Your world is synthesized and bound to your account. After January 9, 2027 your world will go live — you will get notified by email as soon as your world is ready.
            </p>
          </div>
        </div>

        <div className="shrink-0 pt-1 md:pt-0 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <ReleaseCountdown variant="compact" />
          {onNavigateToGalaxy && (
            <button
              type="button"
              onClick={() => onNavigateToGalaxy(dossier.id, 'assets')}
              className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/20 text-cyan-200 hover:text-white font-mono text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer min-h-[44px]"
            >
              <Radar className="w-3.5 h-3.5 text-cyan-400" />
              <span>Explore in Galaxy</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default WorldReleaseStatusBanner;
