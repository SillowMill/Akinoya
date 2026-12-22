import React from 'react';
import { motion } from 'motion/react';
import {
  Sparkles,
  Sliders,
  FolderDown,
  Lock,
  Globe2,
  Crown,
  ArrowRight,
  ArrowUpRight,
  MessageSquare,
  Trophy,
  BookOpen,
  QrCode,
  ChevronRight,
} from 'lucide-react';
import { soundManager } from '../utils/audio';
import { navigateToComicEdition } from '../utils/pioneer';
import millAvatar from '../assets/images/mill_photo.webp';

export interface WelcomeVisionPortalProps {
  isMember?: boolean;
  onNavigateToWorkflows: () => void;
  onNavigateToVault: () => void;
  onNavigateToDiscussion: () => void;
  onNavigateToLeaderboard: () => void;
  onOpenAuthModal?: () => void;
}

interface WorldStep {
  number: string;
  title: string;
  description: string;
  icon: React.ElementType;
  accent: {
    border: string;
    cardTint: string;
    topLine: string;
    iconBg: string;
    iconBorder: string;
    iconText: string;
    badgeText: string;
    dotBg: string;
    watermarkText: string;
  };
}

const CREATE_WORLD_STEPS: WorldStep[] = [
  {
    number: '01',
    title: 'Get the Comic Book',
    description:
      'Grab your copy of the Äkinoya Comic Book to unlock your world-building key.',
    icon: BookOpen,
    accent: {
      border: 'border-cyan-400/35',
      cardTint: 'from-cyan-500/[0.09] via-[#050c19]/95 to-[#040812]/98',
      topLine: 'via-cyan-400/70',
      iconBg: 'bg-cyan-950/90',
      iconBorder: 'border-cyan-400/55',
      iconText: 'text-cyan-300',
      badgeText: 'text-cyan-300',
      dotBg: 'bg-cyan-400',
      watermarkText: 'text-cyan-300',
    },
  },
  {
    number: '02',
    title: 'Scan the QR Code',
    description:
      'Scan the QR code inside the comic book to jump straight to the dedicated planet-creator landing page.',
    icon: QrCode,
    accent: {
      border: 'border-teal-400/35',
      cardTint: 'from-teal-500/[0.09] via-[#050d19]/95 to-[#040812]/98',
      topLine: 'via-teal-300/70',
      iconBg: 'bg-teal-950/90',
      iconBorder: 'border-teal-400/55',
      iconText: 'text-teal-300',
      badgeText: 'text-teal-300',
      dotBg: 'bg-teal-400',
      watermarkText: 'text-teal-300',
    },
  },
  {
    number: '03',
    title: 'Name & Answer',
    description:
      "Pick your planet's name and answer the quick world-building questions to define its look, vibe, and lore.",
    icon: Sparkles,
    accent: {
      border: 'border-purple-400/35',
      cardTint: 'from-purple-500/[0.10] via-[#08091a]/95 to-[#040812]/98',
      topLine: 'via-purple-400/70',
      iconBg: 'bg-purple-950/90',
      iconBorder: 'border-purple-400/55',
      iconText: 'text-purple-300',
      badgeText: 'text-purple-300',
      dotBg: 'bg-purple-400',
      watermarkText: 'text-purple-300',
    },
  },
  {
    number: '04',
    title: 'Enter the Universe',
    description:
      'Submit your planet to join the shared Sillow Mill Universe, where community worlds can be featured in upcoming visualizers.',
    icon: Globe2,
    accent: {
      border: 'border-amber-400/35',
      cardTint: 'from-amber-500/[0.09] via-[#0d0b16]/95 to-[#040812]/98',
      topLine: 'via-amber-300/70',
      iconBg: 'bg-amber-950/90',
      iconBorder: 'border-amber-400/55',
      iconText: 'text-amber-300',
      badgeText: 'text-amber-300',
      dotBg: 'bg-amber-400',
      watermarkText: 'text-amber-300',
    },
  },
];

export const WelcomeVisionPortal: React.FC<WelcomeVisionPortalProps> = ({
  isMember = false,
  onNavigateToWorkflows,
  onNavigateToVault,
  onNavigateToDiscussion,
  onNavigateToLeaderboard,
}) => {
  const handleClaimPlanetClick = () => {
    soundManager.playTone(520, 0.05);
    navigateToComicEdition();
  };

  return (
    <div className="relative w-full text-white font-sans selection:bg-cyan-500/30 selection:text-cyan-200">
      {/* Background Cosmic Atmosphere */}
      <div className="fixed inset-0 pointer-events-none z-0">
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[700px] h-[700px] bg-gradient-to-tr from-cyan-600/10 via-purple-600/10 to-transparent blur-[140px] rounded-full" />
        <div className="absolute top-2/3 left-1/4 w-[450px] h-[450px] bg-cyan-500/5 blur-[120px] rounded-full" />
      </div>

      {/* 3 Cohesive High-End Widgets (01 -> 02 -> 03) with Consistent Vertical Rhythm */}
      <div className="relative z-10 max-w-7xl mx-auto flex flex-col gap-6 md:gap-8">
        {/* ======================================================== */}
        {/* WIDGET 01 — WELCOME & VISION (HERO)                      */}
        {/* ======================================================== */}
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          aria-labelledby="welcome-vision-heading"
          className="relative rounded-2xl sm:rounded-3xl bg-gradient-to-br from-[#081224]/95 via-[#050a16]/95 to-[#0b0718]/95 border border-cyan-400/35 p-5 sm:p-8 lg:p-10 shadow-[0_14px_50px_rgba(0,0,0,0.72),0_0_38px_rgba(0,242,254,0.13)] overflow-hidden"
        >
          {/* Top Bioluminescent Hairline, Subtle Grid & Ambient Glows */}
          <div className="absolute inset-x-0 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-cyan-400/80 via-purple-400/70 to-transparent pointer-events-none" />
          <div
            className="absolute inset-0 opacity-[0.035] pointer-events-none"
            style={{
              backgroundImage: `linear-gradient(#00f2fe 1px, transparent 1px), linear-gradient(90deg, #00f2fe 1px, transparent 1px)`,
              backgroundSize: '36px 36px',
            }}
          />
          <div className="absolute -top-24 -right-24 w-80 h-80 bg-cyan-500/14 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute -bottom-24 -left-24 w-80 h-80 bg-purple-600/14 rounded-full blur-3xl pointer-events-none" />

          <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-5 lg:gap-8">
            <div className="space-y-3.5 max-w-2xl min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[10px] sm:text-[10.5px] font-mono px-2.5 sm:px-3 py-1 rounded-full bg-cyan-950/90 border border-cyan-400/50 text-cyan-300 font-extrabold tracking-wider inline-flex items-center gap-1.5 shadow-[0_0_14px_rgba(0,242,254,0.22)]">
                  <Sparkles className="w-3.5 h-3.5 text-cyan-400 animate-pulse shrink-0" />
                  <span>01 · WELCOME &amp; VISION</span>
                </span>
                <span className="text-[10px] font-mono px-2.5 py-1 rounded-full bg-purple-950/75 border border-purple-400/40 text-purple-300 font-bold tracking-wider">
                  SHARED WORLDBUILDING
                </span>
                {isMember ? (
                  <span className="text-[10px] font-mono px-2.5 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/50 text-emerald-300 font-bold tracking-wider inline-flex items-center gap-1">
                    <Crown className="w-3 h-3 text-emerald-400 shrink-0" />
                    <span>FOUNDER / VIP PASS ACTIVE</span>
                  </span>
                ) : (
                  <span className="text-[10px] font-mono px-2.5 py-1 rounded-full bg-amber-500/10 border border-amber-400/35 text-amber-300/95 font-semibold tracking-wider inline-flex items-center gap-1">
                    <Lock className="w-3 h-3 text-amber-400 shrink-0" />
                    <span>MEMBERSHIP GATE · JAN 9, 2027</span>
                  </span>
                )}
              </div>

              <h1
                id="welcome-vision-heading"
                className="text-2xl sm:text-4xl lg:text-5xl font-display font-black text-white tracking-tight leading-[1.1]"
              >
                Welcome to the{' '}
                <span className="bg-gradient-to-r from-cyan-300 via-white to-purple-300 bg-clip-text text-transparent">
                  Sillow Mill
                </span>{' '}
                Universe
              </h1>

              <p className="text-sm sm:text-base text-white/80 font-sans leading-relaxed max-w-xl">
                A shared sci-fi universe where fans create their own planets and see their worlds
                featured in upcoming <em>Äkinoya</em> visualizers.
              </p>
            </div>

            {/* Sleek Mill (Universe Guide) Card */}
            <div className="community-card widget-container shrink-0 flex items-center gap-3.5 p-4 rounded-2xl bg-[#040814]/92 border border-cyan-500/35 w-full sm:max-w-md lg:max-w-sm backdrop-blur-none lg:backdrop-blur-md self-start lg:self-auto shadow-[0_10px_30px_rgba(0,0,0,0.55)]">
              <div className="relative shrink-0">
                <img
                  src={millAvatar}
                  alt="Mill"
                  width={48}
                  height={48}
                  loading="eager"
                  decoding="async"
                  className="w-12 h-12 rounded-xl object-cover border-2 border-cyan-400 shadow-[0_0_15px_rgba(0,242,254,0.45)]"
                />
                <span className="absolute -bottom-1 -right-1 w-3.5 h-3.5 rounded-full bg-cyan-400 border-2 border-black" />
              </div>
              <div className="text-xs leading-snug font-sans min-w-0">
                <span className="font-mono font-bold text-cyan-300 block mb-0.5">
                  Mill (Universe Guide):
                </span>
                <span className="text-white/85 text-[11.5px] sm:text-xs leading-relaxed">
                  &ldquo;Hey there, friend! This is our cozy corner of the Äkinoya galaxy — explore
                  the Vault, chat with the crew, and bring your own planet to life.&rdquo;
                </span>
              </div>
            </div>
          </div>
        </motion.section>

        {/* ======================================================== */}
        {/* WIDGET 02 — CREATE YOUR WORLD (INTERACTIVE ROADMAP)      */}
        {/* ======================================================== */}
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
          aria-labelledby="create-your-world-heading"
          className="relative rounded-2xl sm:rounded-3xl overflow-hidden border border-teal-400/35 bg-gradient-to-br from-[#05121f]/95 via-[#040a16]/96 to-[#080717]/96 backdrop-blur-xl shadow-[0_16px_54px_rgba(0,0,0,0.75),0_0_38px_rgba(20,184,166,0.14)]"
        >
          {/* Distinct Roadmap Top Hairline & Ambient Glows */}
          <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-cyan-400/80 via-teal-300/85 via-purple-400/80 to-amber-300/80 pointer-events-none" />
          <div className="absolute -top-28 left-1/3 w-96 h-72 bg-teal-500/10 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute -bottom-28 right-1/4 w-80 h-72 bg-purple-600/10 rounded-full blur-3xl pointer-events-none" />

          {/* Widget 02 Header */}
          <div className="relative z-10 px-5 py-4 sm:px-8 sm:py-6 border-b border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1.5 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1 rounded-full bg-teal-950/90 border border-teal-400/50 text-[10px] font-mono font-extrabold tracking-widest uppercase text-teal-200 shadow-[0_0_14px_rgba(45,212,191,0.22)]">
                  <span className="w-1.5 h-1.5 rounded-full bg-teal-300 animate-pulse shrink-0" />
                  <span>02 · CREATE YOUR WORLD</span>
                </span>
                <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-white/[0.05] border border-white/15 text-[10px] font-mono font-bold tracking-wider uppercase text-cyan-200/90">
                  4-STEP ROADMAP
                </span>
              </div>

              <h2
                id="create-your-world-heading"
                className="text-xl sm:text-2xl lg:text-3xl font-display font-black text-white tracking-wide leading-tight"
              >
                Create Your World
              </h2>
              <p className="text-xs sm:text-sm text-cyan-100/75 font-sans leading-relaxed">
                How to forge your own planet in the Sillow Mill Universe
              </p>
            </div>

            <div className="hidden sm:flex items-center gap-2 text-[10px] font-mono tracking-widest uppercase text-teal-200/85 px-3 py-1.5 rounded-xl bg-teal-950/40 border border-teal-400/25 shrink-0 self-start sm:self-center">
              <Globe2 className="w-3.5 h-3.5 text-teal-300 shrink-0" />
              <span>FEATURED IN UPCOMING VISUALIZERS</span>
            </div>
          </div>

          {/* 4-Step Interactive Roadmap:
              - Mobile (< 640px): Vertical timeline rail with glowing numbered nodes
              - Tablet (640px..1023px): Balanced 2x2 grid
              - Desktop (>= 1024px): 4-column horizontal roadmap with glowing gradient connector line */}
          <div className="relative z-10 p-5 sm:p-8">
            <div className="relative">
              {/* Mobile Vertical Glowing Timeline Rail (< sm only) */}
              <div
                aria-hidden="true"
                className="sm:hidden absolute left-[19px] top-6 bottom-6 w-[2px] bg-gradient-to-b from-cyan-400/75 via-teal-400/65 via-purple-400/65 to-amber-400/75 shadow-[0_0_12px_rgba(45,212,191,0.4)] rounded-full pointer-events-none"
              />

              <ol className="relative z-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-9 xl:gap-10 items-stretch">
                {CREATE_WORLD_STEPS.map((step, index) => {
                  const Icon = step.icon;
                  const isLast = index === CREATE_WORLD_STEPS.length - 1;

                  return (
                    <li key={step.number} className="relative flex items-stretch gap-3 sm:block">
                      {/* Mobile Timeline Node (< sm only) */}
                      <div
                        aria-hidden="true"
                        className="sm:hidden relative z-10 mt-4 w-10 h-10 rounded-xl bg-[#050c19] border border-cyan-400/45 flex items-center justify-center shrink-0 shadow-[0_0_16px_rgba(0,0,0,0.85),0_0_12px_rgba(56,189,248,0.2)]"
                      >
                        <span className={`font-mono text-xs font-black ${step.accent.badgeText}`}>
                          {step.number}
                        </span>
                      </div>

                      {/* Equal-Height Glassmorphic Roadmap Step Card (Opaque dark base + subtle accent tint, z-10) */}
                      <div
                        className={`hub-card-interactive relative z-10 flex-1 h-full rounded-2xl bg-[#050b17] bg-gradient-to-br ${step.accent.cardTint} border ${step.accent.border} p-4 sm:p-5 flex flex-col justify-between gap-3 shadow-[0_10px_30px_rgba(0,0,0,0.6)] overflow-hidden`}
                      >
                        {/* Soft Top-Edge Accent Highlight */}
                        <div
                          aria-hidden="true"
                          className={`absolute inset-x-4 top-0 h-[1.5px] bg-gradient-to-r from-transparent ${step.accent.topLine} to-transparent pointer-events-none`}
                        />

                        {/* Large Subtle Translucent Watermark Step Number */}
                        <span
                          aria-hidden="true"
                          className={`absolute -top-2 right-2.5 text-6xl sm:text-[4.25rem] font-display font-black tracking-tighter leading-none opacity-[0.075] select-none pointer-events-none ${step.accent.watermarkText}`}
                        >
                          {step.number}
                        </span>

                        <div className="relative z-10 space-y-3">
                          <div
                            className={`w-10 h-10 rounded-xl ${step.accent.iconBg} border ${step.accent.iconBorder} flex items-center justify-center ${step.accent.iconText} shrink-0 shadow-[0_0_16px_rgba(0,0,0,0.5)]`}
                          >
                            <Icon className="w-5 h-5" />
                          </div>

                          <div className="space-y-1.5 min-w-0">
                            <h3 className="text-sm sm:text-base font-display font-extrabold text-white tracking-wide leading-snug">
                              {step.title}
                            </h3>
                            <p className="text-xs sm:text-[13px] text-white/75 font-sans leading-relaxed">
                              {step.description}
                            </p>
                          </div>
                        </div>
                      </div>

                      {/* Desktop-Only Gap Connector + Circular Chevron (strictly inside gap between cards, zero overlap) */}
                      {!isLast && (
                        <div
                          aria-hidden="true"
                          className="hidden lg:flex absolute top-1/2 left-full -translate-y-1/2 z-0 w-9 xl:w-10 items-center justify-center pointer-events-none"
                        >
                          <span className="h-[1.5px] flex-1 bg-gradient-to-r from-cyan-400/35 to-teal-300/60" />
                          <span className="w-6 h-6 rounded-full bg-[#060f1f] border border-cyan-300/55 flex items-center justify-center text-cyan-200 shadow-[0_0_12px_rgba(56,189,248,0.35)] shrink-0">
                            <ChevronRight className="w-3.5 h-3.5" />
                          </span>
                          <span className="h-[1.5px] flex-1 bg-gradient-to-r from-teal-300/60 to-purple-400/35" />
                        </div>
                      )}
                    </li>
                  );
                })}
              </ol>
            </div>
          </div>

          {/* Widget 02 Bottom Bar */}
          <div className="relative z-10 px-5 py-4 sm:px-8 bg-[#030712]/92 border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-[10px] sm:text-[11px] font-mono font-bold tracking-widest uppercase text-cyan-200/80">
              <Sparkles className="w-3.5 h-3.5 text-teal-300 shrink-0" />
              <span>NO VIDEO NEEDED · JUST SCAN, NAME &amp; CREATE</span>
            </div>

            <a
              href="/#edition"
              onClick={(e) => {
                e.preventDefault();
                handleClaimPlanetClick();
              }}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] rounded-xl bg-gradient-to-r from-cyan-400 via-teal-300 to-cyan-400 hover:from-cyan-300 hover:via-teal-200 hover:to-cyan-300 active:scale-[0.985] text-[#020812] font-mono font-extrabold text-xs tracking-wider uppercase shadow-[0_0_26px_rgba(45,212,191,0.42)] hover:shadow-[0_0_34px_rgba(45,212,191,0.62)] transition-all cursor-pointer shrink-0"
              style={{ touchAction: 'manipulation' }}
            >
              <BookOpen className="w-4 h-4 shrink-0" />
              <span>GET THE ÄKINOYA COMIC BOOK</span>
              <ArrowRight className="w-3.5 h-3.5 shrink-0" />
            </a>
          </div>
        </motion.section>

        {/* ======================================================== */}
        {/* WIDGET 03 — INSIDE THE COMMUNITY HUB (CLICKABLE CARDS)   */}
        {/* ======================================================== */}
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          aria-labelledby="inside-hub-heading"
          className="relative rounded-2xl sm:rounded-3xl overflow-hidden border border-purple-400/35 bg-gradient-to-br from-[#080c1e]/95 via-[#050915]/96 to-[#0c0719]/96 backdrop-blur-xl shadow-[0_16px_54px_rgba(0,0,0,0.75),0_0_38px_rgba(168,85,247,0.13)]"
        >
          {/* Top Bioluminescent Hairline & Ambient Glows */}
          <div className="absolute inset-x-0 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-purple-400/85 via-cyan-400/80 via-amber-300/80 to-transparent pointer-events-none" />
          <div className="absolute -top-24 -left-24 w-72 h-72 bg-purple-600/12 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute -bottom-24 -right-24 w-72 h-72 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />

          {/* Widget 03 Header */}
          <div className="relative z-10 px-5 py-4 sm:px-8 sm:py-6 border-b border-white/10 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1 rounded-full bg-purple-950/90 border border-purple-400/50 text-[10px] font-mono font-extrabold tracking-widest uppercase text-purple-200 shadow-[0_0_12px_rgba(177,66,240,0.22)]">
                <span className="w-1.5 h-1.5 rounded-full bg-purple-400 shrink-0" />
                <span>03 · INSIDE THE COMMUNITY HUB</span>
              </span>
            </div>

            <h2
              id="inside-hub-heading"
              className="text-xl sm:text-2xl lg:text-3xl font-display font-black text-white tracking-wide leading-tight"
            >
              Everything Waiting Inside
            </h2>
            <p className="text-xs sm:text-sm text-white/75 font-sans leading-relaxed max-w-2xl">
              Explore the production workflow, unlock member vault drops, and shape the galaxy.
            </p>
          </div>

          {/* 3 Fully Clickable Equal-Height Premium Cards */}
          <div className="relative z-10 p-5 sm:p-8">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 lg:gap-5 items-stretch">
              {/* Clickable Card 1: Odi's 2D Production Workflow (Cyan Accent) */}
              <button
                type="button"
                data-accent="cyan"
                onClick={() => {
                  soundManager.playTone(600, 0.05);
                  onNavigateToWorkflows();
                }}
                style={{ touchAction: 'manipulation' }}
                className="hub-pillar-card relative h-full w-full text-left flex flex-col p-5 lg:p-6 rounded-2xl bg-[#050c19]/95 border border-cyan-500/35 shadow-[0_10px_30px_rgba(0,0,0,0.55)] overflow-hidden cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
              >
                {/* Soft Top-Edge Specular Line & Radial Corner Aura Glow */}
                <div
                  aria-hidden="true"
                  className="absolute inset-x-5 top-0 h-px bg-gradient-to-r from-transparent via-cyan-400/65 to-transparent pointer-events-none"
                />
                <div
                  aria-hidden="true"
                  className="hub-pillar-aura absolute -top-12 -right-12 w-44 h-44 rounded-full bg-cyan-500/20 blur-3xl pointer-events-none"
                />

                <div className="relative z-10 space-y-3 flex-1 pb-5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="w-10 h-10 rounded-xl bg-cyan-950/90 border border-cyan-400/55 flex items-center justify-center text-cyan-300 shadow-[0_0_16px_rgba(0,242,254,0.25)] shrink-0">
                      <Sliders className="w-5 h-5 text-cyan-300" />
                    </div>
                    <span
                      aria-hidden="true"
                      className="hub-pillar-corner-arrow w-8 h-8 rounded-full bg-cyan-950/70 border border-cyan-400/35 flex items-center justify-center text-cyan-300 shrink-0"
                    >
                      <ArrowUpRight className="w-4 h-4" />
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    <span className="text-[10px] font-mono font-bold text-cyan-400 uppercase tracking-wider block">
                      FOLDER 01 · PRODUCTION DOSSIER
                    </span>
                    <h3 className="text-base lg:text-lg font-display font-extrabold text-white leading-snug">
                      Odi&apos;s 2D Production Workflow
                    </h3>
                    <p className="text-xs sm:text-[13px] text-white/75 font-sans leading-relaxed">
                      Download Odi&apos;s living 2D Production Workflow dossier covering Sillow
                      Mill&apos;s visual style, Higgsfield-to-2D visualizer recipes, seamless
                      looping, and direct Q&amp;A inside the Pioneer Lounge.
                    </p>
                  </div>
                </div>

                {/* Tactile Pill CTA (Aligned on Exact Bottom Baseline) */}
                <div className="relative z-10 mt-auto w-full">
                  <span className="w-full min-h-[44px] px-4 py-2 rounded-full bg-cyan-500/15 border border-cyan-400/45 text-cyan-200 font-mono font-bold text-[11px] sm:text-xs tracking-wide inline-flex items-center justify-between gap-2 shadow-[0_0_16px_rgba(34,211,238,0.12)]">
                    <span className="leading-snug">Open 2D Workflow Dossier</span>
                    <ArrowRight className="hub-pillar-cta-arrow w-3.5 h-3.5 shrink-0 text-cyan-300" />
                  </span>
                </div>
              </button>

              {/* Clickable Card 2: 5-Folder Drive Asset Vault (Purple Accent) */}
              <button
                type="button"
                data-accent="purple"
                onClick={() => {
                  soundManager.playTone(600, 0.05);
                  onNavigateToVault();
                }}
                style={{ touchAction: 'manipulation' }}
                className="hub-pillar-card relative h-full w-full text-left flex flex-col p-5 lg:p-6 rounded-2xl bg-[#08091a]/95 border border-purple-500/35 shadow-[0_10px_30px_rgba(0,0,0,0.55)] overflow-hidden cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-purple-400"
              >
                {/* Soft Top-Edge Specular Line & Radial Corner Aura Glow */}
                <div
                  aria-hidden="true"
                  className="absolute inset-x-5 top-0 h-px bg-gradient-to-r from-transparent via-purple-400/65 to-transparent pointer-events-none"
                />
                <div
                  aria-hidden="true"
                  className="hub-pillar-aura absolute -top-12 -right-12 w-44 h-44 rounded-full bg-purple-500/20 blur-3xl pointer-events-none"
                />

                <div className="relative z-10 space-y-3 flex-1 pb-5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="w-10 h-10 rounded-xl bg-purple-950/90 border border-purple-400/55 flex items-center justify-center text-purple-300 shadow-[0_0_16px_rgba(177,66,240,0.25)] shrink-0">
                      <FolderDown className="w-5 h-5 text-purple-300" />
                    </div>
                    <span
                      aria-hidden="true"
                      className="hub-pillar-corner-arrow w-8 h-8 rounded-full bg-purple-950/70 border border-purple-400/35 flex items-center justify-center text-purple-300 shrink-0"
                    >
                      <ArrowUpRight className="w-4 h-4" />
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    <span className="text-[10px] font-mono font-bold text-purple-400 uppercase tracking-wider block">
                      ALL-ACCESS MEMBER VAULT
                    </span>
                    <h3 className="text-base lg:text-lg font-display font-extrabold text-white leading-snug">
                      5-Folder Drive Asset Vault
                    </h3>
                    <p className="text-xs sm:text-[13px] text-white/75 font-sans leading-relaxed">
                      Five dedicated member folders in one directory: 2D Production Workflow
                      Dossier, Logic Template &amp; Vocal Chain, Monthly A Cappella Stems,
                      Unreleased Music, and the Digital Comic Book.
                    </p>
                  </div>
                </div>

                {/* Tactile Pill CTA (Aligned on Exact Bottom Baseline) */}
                <div className="relative z-10 mt-auto w-full">
                  <span className="w-full min-h-[44px] px-4 py-2 rounded-full bg-purple-500/15 border border-purple-400/45 text-purple-200 font-mono font-bold text-[11px] sm:text-xs tracking-wide inline-flex items-center justify-between gap-2 shadow-[0_0_16px_rgba(168,85,247,0.12)]">
                    <span className="leading-snug">Inspect Drive Asset Vault</span>
                    <ArrowRight className="hub-pillar-cta-arrow w-3.5 h-3.5 shrink-0 text-purple-300" />
                  </span>
                </div>
              </button>

              {/* Clickable Card 3: Community Planets & Visualizers (Amber/Gold Accent) */}
              <a
                href="/#edition"
                data-accent="amber"
                onClick={(e) => {
                  e.preventDefault();
                  handleClaimPlanetClick();
                }}
                style={{ touchAction: 'manipulation' }}
                className="hub-pillar-card relative h-full w-full text-left flex flex-col p-5 lg:p-6 rounded-2xl bg-[#0c0a17]/95 border border-amber-500/35 shadow-[0_10px_30px_rgba(0,0,0,0.55)] overflow-hidden cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
              >
                {/* Soft Top-Edge Specular Line & Radial Corner Aura Glow */}
                <div
                  aria-hidden="true"
                  className="absolute inset-x-5 top-0 h-px bg-gradient-to-r from-transparent via-amber-400/65 to-transparent pointer-events-none"
                />
                <div
                  aria-hidden="true"
                  className="hub-pillar-aura absolute -top-12 -right-12 w-44 h-44 rounded-full bg-amber-500/20 blur-3xl pointer-events-none"
                />

                <div className="relative z-10 space-y-3 flex-1 pb-5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="w-10 h-10 rounded-xl bg-amber-950/90 border border-amber-400/55 flex items-center justify-center text-amber-300 shadow-[0_0_16px_rgba(245,158,11,0.25)] shrink-0">
                      <Globe2 className="w-5 h-5 text-amber-300" />
                    </div>
                    <span
                      aria-hidden="true"
                      className="hub-pillar-corner-arrow w-8 h-8 rounded-full bg-amber-950/70 border border-amber-400/35 flex items-center justify-center text-amber-300 shrink-0"
                    >
                      <ArrowUpRight className="w-4 h-4" />
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    <span className="text-[10px] font-mono font-bold text-amber-400 uppercase tracking-wider block">
                      SHARED SCI-FI UNIVERSE
                    </span>
                    <h3 className="text-base lg:text-lg font-display font-extrabold text-white leading-snug">
                      Community Planets &amp; Visualizers
                    </h3>
                    <p className="text-xs sm:text-[13px] text-white/75 font-sans leading-relaxed">
                      Every fan can forge, name, and shape their own custom planet. Community worlds
                      join the living Sillow Mill galaxy and can be featured directly in upcoming{' '}
                      <em>Äkinoya</em> visualizers.
                    </p>
                  </div>
                </div>

                {/* Tactile Pill CTA (Aligned on Exact Bottom Baseline) */}
                <div className="relative z-10 mt-auto w-full">
                  <span className="w-full min-h-[44px] px-4 py-2 rounded-full bg-amber-500/15 border border-amber-400/45 text-amber-200 font-mono font-bold text-[11px] sm:text-xs tracking-wide inline-flex items-center justify-between gap-2 shadow-[0_0_16px_rgba(245,158,11,0.12)]">
                    <span className="leading-snug">Get Comic &amp; Create World</span>
                    <ArrowRight className="hub-pillar-cta-arrow w-3.5 h-3.5 shrink-0 text-amber-300" />
                  </span>
                </div>
              </a>
            </div>
          </div>

          {/* Subtle Quick-Jump Footer Strip for Lounge & Leaderboard (44px touch targets on mobile) */}
          <div className="relative z-10 px-5 py-3.5 sm:px-8 bg-[#030712]/92 border-t border-white/10 flex flex-wrap items-center justify-center sm:justify-between gap-3 text-xs font-mono text-white/60">
            <span className="text-[10.5px] tracking-wider uppercase text-white/50">
              ALSO INSIDE THE COMMUNITY HUB:
            </span>
            <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4">
              <button
                type="button"
                onClick={() => {
                  soundManager.playTone(580, 0.04);
                  onNavigateToDiscussion();
                }}
                className="px-2 py-1 text-cyan-300 hover:text-white inline-flex items-center gap-1.5 transition-colors cursor-pointer min-h-[44px] sm:min-h-0"
                style={{ touchAction: 'manipulation' }}
              >
                <MessageSquare className="w-3.5 h-3.5 shrink-0" />
                <span>Pioneer Lounge &amp; Vault Drops</span>
              </button>
              <span className="hidden sm:inline text-white/25">·</span>
              <button
                type="button"
                onClick={() => {
                  soundManager.playTone(580, 0.04);
                  onNavigateToLeaderboard();
                }}
                className="px-2 py-1 text-amber-300 hover:text-white inline-flex items-center gap-1.5 transition-colors cursor-pointer min-h-[44px] sm:min-h-0"
                style={{ touchAction: 'manipulation' }}
              >
                <Trophy className="w-3.5 h-3.5 shrink-0" />
                <span>Favorite Planets Leaderboard</span>
              </button>
            </div>
          </div>
        </motion.section>
      </div>
    </div>
  );
};
