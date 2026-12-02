/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { X, Sparkles, ArrowRight } from 'lucide-react';
import { soundManager } from '../utils/audio';

const CREATIVE_STUDIO_BAR_DISMISSED_KEY = 'akinoya_creative_studio_bar_dismissed';

interface PioneerCampaignBannerProps {
  onNavigateToServices?: () => void;
  /** Legacy props retained for backwards compatibility */
  onOpenClaimModal?: () => void;
  isUnlocked?: boolean;
}

/**
 * Sleek top Creative Studio announcement bar rendered above the sticky site header.
 * Clicking anywhere on the bar or the `VIEW SERVICES →` pill navigates cleanly to `/services`.
 */
export const PioneerCampaignBanner: React.FC<PioneerCampaignBannerProps> = ({
  onNavigateToServices,
}) => {
  const [isDismissed, setIsDismissed] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      try {
        return sessionStorage.getItem(CREATIVE_STUDIO_BAR_DISMISSED_KEY) === 'true';
      } catch {
        return false;
      }
    }
    return false;
  });

  const handleDismiss = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    soundManager.playTone(420, 0.04);
    setIsDismissed(true);
    try {
      sessionStorage.setItem(CREATIVE_STUDIO_BAR_DISMISSED_KEY, 'true');
    } catch {
      // Ignore storage errors in private browsing
    }
  };

  const handleOpenServices = (e: React.MouseEvent<HTMLAnchorElement>) => {
    // Allow standard modifier-clicks / new-tab behavior
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
      return;
    }
    e.preventDefault();
    soundManager.playTone(620, 0.05);
    if (onNavigateToServices) {
      onNavigateToServices();
      return;
    }
    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('akinoya-navigate-route', {
          detail: { route: 'services', path: '/services' },
        })
      );
    }
  };

  if (isDismissed) {
    return null;
  }

  return (
    <aside
      aria-label="Creative Studio Services Announcement"
      className="relative z-40 w-full shrink-0 bg-[#030712]/98 border-b border-cyan-500/25 px-3 sm:px-4 md:px-6 py-1.5 sm:py-2 shadow-[0_2px_18px_rgba(0,0,0,0.65)] overflow-hidden"
    >
      {/* Subtle dark cyan / gold Äkinoya ambient sheen (pure CSS, GPU-light) */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-r from-cyan-500/10 via-amber-400/[0.06] to-cyan-500/10 pointer-events-none"
      />
      <div
        aria-hidden="true"
        className="absolute inset-x-12 bottom-0 h-px bg-gradient-to-r from-transparent via-amber-400/35 via-cyan-400/40 to-transparent pointer-events-none"
      />

      <div className="relative max-w-7xl mx-auto flex items-center justify-between gap-2 sm:gap-3 min-w-0">
        {/* Clickable full-bar link routing cleanly to /services */}
        <a
          href="/services"
          onClick={handleOpenServices}
          className="group flex-1 flex flex-wrap sm:flex-nowrap items-center justify-between gap-x-2.5 gap-y-1.5 min-w-0 py-0.5 cursor-pointer focus:outline-none focus-visible:ring-1 focus-visible:ring-cyan-400 rounded-md"
        >
          {/* Left: Beacon + [CREATIVE STUDIO] Badge + Headline */}
          <div className="flex flex-wrap sm:flex-nowrap items-center gap-x-2 gap-y-1 min-w-0 flex-1">
            <div className="inline-flex items-center gap-1.5 shrink-0">
              {/* Bioluminescent Beacon */}
              <span className="relative shrink-0 w-3 h-3 flex items-center justify-center" aria-hidden="true">
                <span className="absolute w-2.5 h-2.5 rounded-full bg-amber-400/35 animate-ping pointer-events-none" />
                <span className="relative w-1.5 h-1.5 rounded-full bg-cyan-300 shadow-[0_0_8px_rgba(34,211,238,0.9)]" />
              </span>

              {/* [CREATIVE STUDIO] Badge */}
              <span className="inline-flex items-center gap-1 px-1.5 sm:px-2 py-0.5 rounded bg-cyan-950/90 border border-cyan-400/35 text-cyan-300 font-mono text-[9.5px] sm:text-[10px] font-bold tracking-wider uppercase whitespace-nowrap">
                <Sparkles className="w-2.5 h-2.5 text-amber-300 shrink-0" />
                <span>[CREATIVE STUDIO]</span>
              </span>
            </div>

            {/* Main Copy */}
            <p className="text-[11px] sm:text-xs font-mono leading-snug text-white/90 group-hover:text-white transition-colors min-w-0 sm:truncate">
              <span className="font-semibold tracking-wide text-white">
                CREATIVE DIRECTION &amp; PRODUCTION
              </span>
              <span className="text-amber-300/95 font-medium"> — Work With Me</span>
            </p>
          </div>

          {/* Right CTA Pill Button */}
          <span className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1 rounded-full bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-300 group-hover:from-amber-300 group-hover:to-yellow-200 text-slate-950 font-mono text-[10px] sm:text-[10.5px] font-extrabold tracking-wider uppercase whitespace-nowrap shrink-0 shadow-[0_0_16px_rgba(251,191,36,0.28)] transition-transform duration-150 transform-gpu group-hover:scale-[1.03]">
            <span>VIEW SERVICES</span>
            <ArrowRight className="w-3 h-3 text-slate-950 shrink-0 transition-transform duration-150 group-hover:translate-x-0.5" />
          </span>
        </a>

        {/* Subtle Dismiss Button (far right, outside <a> for valid accessible markup) */}
        <button
          type="button"
          onClick={handleDismiss}
          className="text-white/40 hover:text-cyan-300 p-1.5 rounded-lg hover:bg-white/5 transition-colors cursor-pointer shrink-0 min-w-[32px] min-h-[32px] flex items-center justify-center touch-manipulation"
          title="Dismiss announcement"
          aria-label="Dismiss announcement"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </aside>
  );
};
