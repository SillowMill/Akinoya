import React from 'react';
import { createPortal } from 'react-dom';
import { X, BookOpen, ArrowRight, QrCode, Sparkles } from 'lucide-react';
import { navigateToComicEdition } from '../utils/pioneer';

export interface ClaimYourWorldModalProps {
  isOpen?: boolean;
  onClose?: () => void;
  onNavigateToContest?: () => void;
}

/**
 * Legacy modal shim strictly aligned to the Comic-First Funnel:
 * Standalone planet purchases (€14.99 / €30) are permanently removed.
 * All triggers funnel visitors directly to /#edition for the physical Bingäa comic.
 */
export const ClaimYourWorldModal: React.FC<ClaimYourWorldModalProps> = ({
  isOpen = false,
  onClose,
}) => {
  if (!isOpen || typeof document === 'undefined') return null;

  const handleGoToComic = (e: React.MouseEvent) => {
    e.preventDefault();
    onClose?.();
    navigateToComicEdition();
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[100000] flex items-center justify-center p-4 bg-black/85 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-md rounded-3xl bg-[#070b18] border border-amber-400/50 p-6 sm:p-7 text-center space-y-5 shadow-[0_20px_60px_rgba(0,0,0,0.85)]"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close modal"
          className="absolute top-4 right-4 w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 text-white/80 flex items-center justify-center cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="w-14 h-14 mx-auto rounded-2xl bg-amber-950/70 border border-amber-400/50 flex items-center justify-center text-amber-300">
          <QrCode className="w-7 h-7" />
        </div>

        <div className="space-y-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400/15 border border-amber-400/40 text-amber-300 font-mono text-[10px] font-bold uppercase tracking-wider">
            <Sparkles className="w-3 h-3" />
            <span>Exclusively Unlocked With Physical Comic</span>
          </span>
          <h2 className="text-xl sm:text-2xl font-display font-black text-white">
            Catch your comic to create your world
          </h2>
          <p className="text-xs sm:text-sm text-white/75 font-sans leading-relaxed">
            Get your comic to generate your planet. Planet creation is exclusively unlocked with the physical <strong>Bingäa</strong> comic — not sold separately. Get access to your world via the QR code on the last page of your physical comic.
          </p>
        </div>

        <a
          href="/#edition"
          onClick={handleGoToComic}
          className="w-full min-h-[48px] px-5 py-3.5 rounded-xl bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-300 hover:from-amber-300 hover:to-yellow-200 text-black font-mono font-extrabold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-[0_0_24px_rgba(245,158,11,0.4)]"
        >
          <BookOpen className="w-4 h-4 shrink-0" />
          <span>Catch your comic to create your world</span>
          <ArrowRight className="w-4 h-4 shrink-0" />
        </a>
      </div>
    </div>,
    document.body
  );
};

export default ClaimYourWorldModal;
