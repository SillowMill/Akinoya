/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import {
  ShoppingBag,
  Sparkles,
  Crown,
  ArrowRight,
  ShieldCheck,
  Users,
  Gift,
  BookOpen,
  QrCode,
  Globe2,
  UserPlus,
} from 'lucide-react';
import { soundManager } from '../utils/audio';
import { BingaaCoverImage } from './BingaaCoverImage';
import { openFreeWallpaperPackModal } from '../utils/wallpaperModal';
import akinoyaPassCard from '../assets/images/akinoya_pass_card_1790852652003.webp';
import akinoyaHeroBg from '../assets/images/akinoya_hero_bg.webp';
import bingaaComicCover from '../assets/images/bingaa_comic_cover.webp';
import planetPreviewWebp from '../assets/images/world_view_planet.webp';
import planetPreviewWebpSmall from '../assets/images/world_view_planet_960.webp';
import odiCharacterWebp from '../assets/images/character_locking/Odi.webp';
import odiCharacterJpg from '../assets/images/character_locking/Odi.JPG';

export interface CheckoutProductPayload {
  id: string;
  title: string;
  subtitle: string;
  badge: string;
  priceValue: string;
  isPhysical?: boolean;
  image?: string;
  allocationNotice?: string;
  deliveryNotice?: string;
}

export interface TwoColumnPricingSectionProps {
  onSelectComicTab?: () => void;
  onOpenComicReader?: () => void;
  onJoinMemberPass?: () => void;
  onOpenCheckout?: (product: CheckoutProductPayload) => void;
  isMembershipLaunchLocked?: boolean;
  className?: string;
  isLoungeView?: boolean;
  onOpenAuthModal?: () => void;
  onNavigateToCommunity?: () => void;
}

export const TwoColumnPricingSection: React.FC<TwoColumnPricingSectionProps> = ({
  onJoinMemberPass,
  onOpenCheckout,
  className = '',
  isLoungeView = false,
  onNavigateToCommunity,
}) => {
  const handleCommunityClick = () => {
    soundManager.playTone(600, 0.04);
    if (onNavigateToCommunity) {
      onNavigateToCommunity();
      return;
    }
    try {
      window.history.pushState({}, '', '/community');
      window.dispatchEvent(new PopStateEvent('popstate'));
    } catch {
      window.location.assign('/community');
    }
  };

  const openProductCheckout = (payload: CheckoutProductPayload) => {
    if (onOpenCheckout) {
      onOpenCheckout(payload);
      return;
    }
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('akinoya-open-checkout', { detail: payload }));
    }
  };

  const handleJoinPassClick = () => {
    soundManager.playTone(660, 0.08);
    if (onJoinMemberPass && !onOpenCheckout) {
      onJoinMemberPass();
      return;
    }
    openProductCheckout({
      id: 'membership',
      title: 'Sillow Mill — The Membership Pass',
      subtitle: 'All-Access Vault · Pioneer Lounge, Odi Feedback & Q&A, 2D Production Workflow Dossier & 5-Folder Vault',
      badge: 'ALL-ACCESS VAULT · €60/YR',
      priceValue: '60.00',
      isPhysical: true,
      image: akinoyaPassCard,
      allocationNotice:
        'Pioneer Lounge Live Chat & Uploads, Personal Feedback & Production/Visualizer Q&A from Odi, Continuously Updated 2D Production Workflow Dossier, Logic Pro Template, Monthly A Cappella Stems, Unreleased Music, Digital Comic & Future Character Creation',
      deliveryNotice: 'Instant Digital Access • Incl. VAT',
    });
  };

  const handleComicCheckoutClick = () => {
    soundManager.playTone(660, 0.08);
    openProductCheckout({
      id: 'comic',
      title: "Sillow Mill — Bingäa (Collector's Graphic Novel)",
      subtitle: 'Bingäa Comic',
      badge: "PHYSICAL PRINT · COLLECTOR'S ITEM",
      priceValue: '19.99',
      isPhysical: true,
      image: bingaaComicCover,
      allocationNotice: 'Create Your World QR · Wave 2 Allocation',
      deliveryNotice: 'Free Global Shipping • Incl. VAT',
    });
  };

  return (
    <section
      aria-label="Storefront and Membership Options"
      className={`w-full max-w-7xl mx-auto space-y-6 ${className}`}
    >
      {/* Frosted Glass Storefront Header Banner */}
      {!isLoungeView && (
        <div
          className="rounded-3xl bg-[#060a14]/95 backdrop-blur-2xl border border-cyan-500/30 p-5 sm:p-6 md:p-7 shadow-[0_12px_40px_rgba(0,0,0,0.85),0_0_25px_rgba(56,189,248,0.12)] relative isolate w-full max-w-full box-border"
          style={{
            WebkitMaskImage: '-webkit-radial-gradient(white, black)',
            transform: 'translateZ(0)',
          }}
        >
          {/* Ambient Gold & Cyan Dual-Glow Beam */}
          <div className="absolute inset-x-8 top-0 h-[2px] bg-gradient-to-r from-transparent via-cyan-400 via-amber-300 to-transparent pointer-events-none rounded-full" />

          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5 lg:gap-8">
            <div className="space-y-2 flex-1 min-w-0 max-w-2xl xl:max-w-3xl">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[10px] font-mono px-2.5 py-0.5 rounded-full bg-cyan-950/90 border border-cyan-400/50 text-cyan-300 font-bold tracking-wider flex items-center gap-1.5 shadow-[0_0_10px_rgba(56,189,248,0.2)]">
                  <Sparkles className="w-3 h-3 text-cyan-400" />
                  BINGÄA COMIC &amp; ALL-ACCESS MEMBERSHIP
                </span>
                <span className="text-[10px] font-mono text-emerald-300 font-bold px-2.5 py-0.5 rounded-full bg-emerald-950/80 border border-emerald-400/40">
                  FREE WALLPAPER PACK &amp; COMMUNITY HUB
                </span>
              </div>
              <h2 className="text-xl sm:text-2xl lg:text-3xl font-display font-black text-white tracking-wide leading-tight">
                Comic Book &amp; Membership Pass
              </h2>
              <p className="text-xs sm:text-sm font-sans text-white/75 leading-relaxed">
                Get the physical <strong className="text-white"><em>Bingäa</em> Comic Book (€19,99)</strong> with the <strong className="text-sky-200">Create Your World Planet</strong> experience below, or join <strong className="text-amber-200">The Membership Pass</strong> for the <strong className="text-white">Pioneer Lounge</strong> (live chat, personal feedback &amp; 2D visualizer production Q&amp;A from Odi), the continuously updated <strong className="text-cyan-200">2D Production Workflow Dossier</strong>, and the 5-folder Drive Asset Vault. Claim your free <strong className="text-emerald-300">Wallpaper Pack</strong> or explore the <strong className="text-cyan-300">Community Hub</strong>.
              </p>
            </div>

            {/* Two Right-Side Action Buttons: WALLPAPER PACK FREE + COMMUNITY HUB -> */}
            <div className="shrink-0 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 w-full lg:w-auto">
              <button
                type="button"
                onClick={openFreeWallpaperPackModal}
                className="w-full sm:w-auto min-h-[44px] group relative px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-950/90 via-[#071822] to-cyan-950/90 hover:from-emerald-900/90 hover:to-cyan-900/90 text-emerald-200 hover:text-white border border-emerald-400/55 hover:border-emerald-300 font-mono font-extrabold text-xs shadow-[0_0_18px_rgba(16,185,129,0.22)] transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-[0.98] touch-manipulation"
              >
                <Gift className="w-3.5 h-3.5 text-emerald-300 group-hover:scale-110 transition-transform shrink-0" />
                <span className="tracking-wider uppercase whitespace-nowrap">Wallpaper Pack</span>
                <span className="text-[9px] px-1.5 py-0.5 rounded-md bg-emerald-400/20 border border-emerald-300/45 text-emerald-200 font-black">
                  FREE
                </span>
              </button>

              <button
                type="button"
                onClick={handleCommunityClick}
                className="w-full sm:w-auto min-h-[44px] group relative px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-950/90 via-blue-950/85 to-indigo-950/90 hover:from-cyan-900/90 hover:to-indigo-900/90 text-cyan-200 hover:text-white border-2 border-cyan-400/60 hover:border-cyan-300 font-mono font-extrabold text-xs shadow-[0_0_22px_rgba(56,189,248,0.35)] hover:shadow-[0_0_32px_rgba(56,189,248,0.55)] transition-all flex items-center justify-center gap-2 cursor-pointer backdrop-blur-xl active:scale-[0.98] touch-manipulation"
              >
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-cyan-300" />
                </span>
                <Users className="w-3.5 h-3.5 text-cyan-300 group-hover:scale-110 transition-transform duration-200 shrink-0" />
                <span className="tracking-wider uppercase whitespace-nowrap">Community Hub</span>
                <ArrowRight className="w-3.5 h-3.5 text-cyan-300/80 group-hover:translate-x-0.5 transition-transform duration-200 shrink-0" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Two Balanced High-End Cards: Side-by-side on desktop (lg:grid-cols-2), stacked cleanly on tablet/mobile */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8 items-stretch">
        {/* ========================================================= */}
        {/* CARD 1: Get Your Comic Book (€19,99 — One-Time Purchase)  */}
        {/* ========================================================= */}
        <article
          id="buy-comic"
          className="relative flex flex-col justify-between rounded-3xl bg-[#050d1e] border-2 border-sky-400/55 hover:border-cyan-300/75 p-5 sm:p-7 lg:p-8 overflow-hidden shadow-[0_14px_45px_rgba(0,0,0,0.75),0_0_32px_rgba(56,189,248,0.18)] scroll-mt-24 sm:scroll-mt-28 w-full max-w-full box-border group transition-colors"
          style={{
            WebkitMaskImage: '-webkit-radial-gradient(white, black)',
            transform: 'translateZ(0)',
          }}
        >
          {/* Full-Bleed Subtle Atmospheric Background */}
          <img
            src={akinoyaHeroBg}
            alt=""
            aria-hidden="true"
            loading="lazy"
            decoding="async"
            style={{ transform: 'translate3d(0,0,0)' }}
            className="absolute inset-0 w-full h-full object-cover object-center opacity-[0.22] group-hover:opacity-[0.28] transition-opacity duration-500 pointer-events-none select-none"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-b from-[#07152e]/82 via-[#061126]/88 to-[#040a18]/97 pointer-events-none"
          />
          <div
            aria-hidden="true"
            className="absolute inset-x-8 top-0 h-[2px] bg-gradient-to-r from-transparent via-sky-300/90 via-cyan-300/90 to-transparent pointer-events-none rounded-full"
          />

          {/* Top & Middle Content */}
          <div className="relative z-10 space-y-4 md:space-y-5 flex-1 flex flex-col">
            {/* Badges */}
            <div className="flex flex-wrap items-center justify-between gap-1.5 md:gap-2">
              <span className="text-[9.5px] md:text-[10px] font-mono font-extrabold tracking-wider md:tracking-widest text-sky-200 uppercase px-2 md:px-2.5 py-0.5 md:py-1 rounded-full bg-sky-400/20 border border-sky-300/50 inline-flex items-center gap-1.5 w-fit">
                <BookOpen className="w-3 h-3 text-sky-300 shrink-0" />
                <span>PHYSICAL COLLECTOR&apos;S EDITION</span>
              </span>
              <span className="text-[9.5px] md:text-[10px] font-mono font-bold tracking-wider uppercase px-2 md:px-2.5 py-0.5 md:py-1 rounded-full bg-cyan-950/90 border border-cyan-400/40 text-cyan-200">
                CREATE YOUR WORLD INCLUDED
              </span>
            </div>

            {/* Cover + Title (+ Desktop/Tablet Inline Price); Mobile (<768px) keeps tight zero-gap alignment */}
            <div className="flex items-center gap-3.5 md:gap-5">
              <button
                type="button"
                onClick={handleComicCheckoutClick}
                className="relative block p-0 shrink-0 w-[96px] sm:w-[104px] md:w-[124px] aspect-[3/4] rounded-xl overflow-hidden cursor-pointer group/thumb text-left border border-sky-300/65 hover:border-cyan-300 bg-gradient-to-br from-[#071936] via-[#061229] to-[#0a2748] shadow-[0_10px_28px_rgba(0,0,0,0.65),0_0_22px_rgba(56,189,248,0.28)] hover:shadow-[0_12px_34px_rgba(56,189,248,0.45)] transition-all touch-manipulation"
                aria-label="Purchase Now — Bingäa Collector's Graphic Novel (€19,99)"
              >
                <BingaaCoverImage
                  priority
                  sizes="(max-width: 639px) 96px, (max-width: 767px) 104px, 124px"
                  alt="Sillow Mill — Bingäa Collector's Edition Comic Book Cover"
                  pictureClassName="absolute inset-0 w-full h-full block"
                  className="w-full h-full object-cover object-center group-hover/thumb:scale-105 transition-transform duration-300"
                />

                {/* Subtle Bottom Vignette so Corner Badge Stays Crisp Without Darkening Art */}
                <div
                  aria-hidden="true"
                  className="absolute inset-x-0 bottom-0 h-11 bg-gradient-to-t from-[#020817]/90 via-[#020817]/40 to-transparent pointer-events-none"
                />

                {/* Refined Corner "Purchase Now" Badge with Subtle Blue Tap Animation */}
                <span
                  aria-hidden="true"
                  className="comic-purchase-badge-tap absolute bottom-1.5 right-1.5 md:bottom-2 md:right-2 z-10 inline-flex items-center gap-1 md:gap-1.5 px-1.5 py-0.5 md:px-2 md:py-1 rounded-lg bg-[#040d1e]/92 backdrop-blur-md border border-sky-400/75 group-hover/thumb:border-cyan-300 group-hover/thumb:bg-[#071a38]/95 shadow-[0_4px_14px_rgba(0,0,0,0.85),0_0_12px_rgba(56,189,248,0.38)] transition-colors pointer-events-none"
                >
                  <span className="relative flex items-center justify-center w-2.5 h-2.5 md:w-3 md:h-3 shrink-0">
                    <span className="comic-purchase-tap-ring absolute inset-0 rounded-full border border-sky-300/90" />
                    <span className="relative w-1.5 h-1.5 rounded-full bg-sky-300 shadow-[0_0_6px_rgba(56,189,248,0.95)]" />
                  </span>
                  <span className="text-[7.5px] sm:text-[8px] md:text-[8.5px] font-mono font-extrabold tracking-tight md:tracking-wide text-sky-100 group-hover/thumb:text-white leading-none whitespace-nowrap uppercase">
                    Purchase Now
                  </span>
                </span>
              </button>

              <div className="flex flex-col justify-center gap-1.5 md:gap-2 min-w-0 flex-1">
                <div>
                  <h3 className="text-lg sm:text-xl md:text-2xl font-display font-black text-white tracking-wide leading-tight">
                    Get Your Comic Book
                  </h3>
                  <p className="text-xs sm:text-[13px] md:text-sm font-sans text-sky-100/80 mt-1 leading-relaxed">
                    Limited physical print of <em>Bingäa</em> with exclusive planet creation built right in.
                  </p>
                </div>

                {/* Desktop & Tablet (>=768px) Inline Price Block — Clean Bright Sky/Cyan Text (Zero Background Box) */}
                <div className="hidden md:block pt-1 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="text-4xl xl:text-[44px] font-display font-black text-sky-300 tracking-tight leading-none whitespace-nowrap inline-flex items-baseline gap-0.5 bg-transparent">
                      <span>€</span>
                      <span>19,99</span>
                    </span>
                    <span className="px-2.5 py-1 rounded-full bg-sky-400/15 border border-sky-300/40 text-sky-200 font-mono text-[10.5px] font-bold uppercase tracking-wider">
                      ONE-TIME PURCHASE
                    </span>
                  </div>
                  <div className="text-[11px] font-mono text-sky-200/80">
                    Incl. VAT · Free Global Shipping
                  </div>
                </div>
              </div>
            </div>

            {/* Mobile-Only (<768px) Price Block Directly on Dark Card Surface (Zero Background Box, Mirrors €60,00) */}
            <div className="md:hidden pt-0.5 flex flex-col gap-1.5 bg-transparent">
              <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1.5">
                <span className="text-[24px] sm:text-2xl font-display font-black text-sky-300 tracking-tight leading-none whitespace-nowrap inline-flex items-baseline gap-0.5 bg-transparent">
                  <span>€</span>
                  <span>19,99</span>
                </span>
                <span className="px-2 py-0.5 rounded-full bg-sky-400/15 border border-sky-300/40 text-sky-200 font-mono text-[8.5px] sm:text-[9.5px] font-bold uppercase tracking-wide whitespace-nowrap shrink-0">
                  ONE-TIME PURCHASE
                </span>
              </div>
              <div className="text-[10.5px] font-mono text-sky-200/85">
                Incl. VAT · Free Global Shipping
              </div>
            </div>

            {/* Clean Checkmark List */}
            <div className="space-y-2.5 pt-1">
              <div className="text-[11px] font-mono font-bold tracking-wider text-sky-300/85 uppercase">
                What&apos;s Included:
              </div>

              <ul className="space-y-2.5 text-xs sm:text-[13.5px] text-white/90 font-sans leading-relaxed">
                <li className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-sky-400/20 border border-sky-300/70 text-sky-200 flex items-center justify-center shrink-0 mt-0.5 text-[11px] font-black shadow-[0_0_10px_rgba(56,189,248,0.3)]">
                    ✓
                  </span>
                  <span>
                    Physical collector&apos;s edition of the <strong className="text-white"><em>Bingäa</em> Comic Book</strong>{' '}
                    <em className="text-sky-100/70">(heavyweight 170gsm bioluminescent foil print)</em>
                  </span>
                </li>

                <li className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-sky-400/20 border border-sky-300/70 text-sky-200 flex items-center justify-center shrink-0 mt-0.5 text-[11px] font-black shadow-[0_0_10px_rgba(56,189,248,0.3)]">
                    ✓
                  </span>
                  <span>
                    <strong className="text-sky-200">Create Your World Planet</strong> plugin included{' '}
                    <em className="text-sky-100/70">(mint and name your own planet in the Äkinoya galaxy)</em>
                  </span>
                </li>

                <li className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-sky-400/20 border border-sky-300/70 text-sky-200 flex items-center justify-center shrink-0 mt-0.5 text-[11px] font-black shadow-[0_0_10px_rgba(56,189,248,0.3)]">
                    ✓
                  </span>
                  <span>
                    <strong className="text-white">Exclusive Final-Page QR Code</strong>{' '}
                    <em className="text-sky-100/70">(account-verified gateway to unlock your custom Pioneer world)</em>
                  </span>
                </li>

                <li className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-sky-400/20 border border-sky-300/70 text-sky-200 flex items-center justify-center shrink-0 mt-0.5 text-[11px] font-black shadow-[0_0_10px_rgba(56,189,248,0.3)]">
                    ✓
                  </span>
                  <span>
                    <strong className="text-white">Official Pioneer World Dossier</strong>{' '}
                    <em className="text-sky-100/70">(your planet permanently charted inside the interactive Galaxy Navigator)</em>
                  </span>
                </li>
              </ul>
            </div>

            {/* Enriched "Catch your comic to create your world" Visual Showcase Block using real Planet.png — Direct Checkout Trigger */}
            <div className="flex-1 flex flex-col justify-end gap-3.5 pt-1">
              <button
                type="button"
                onClick={handleComicCheckoutClick}
                aria-label="Create Your World Preview — Order Bingäa Comic Book (€19,99)"
                className="block w-full text-left rounded-2xl bg-gradient-to-b from-sky-950/60 via-[#061329]/90 to-[#040b18]/95 border border-sky-300/40 hover:border-cyan-300/80 overflow-hidden shadow-[0_12px_34px_rgba(0,0,0,0.6),0_0_24px_rgba(56,189,248,0.16)] hover:shadow-[0_14px_38px_rgba(56,189,248,0.28)] cursor-pointer group/world transition-all touch-manipulation p-0"
              >
                {/* Clean Header Strip Above Artwork (Zero Overlay Covering Planet.png) */}
                <div className="px-2.5 py-2 md:px-3.5 md:py-2.5 bg-[#040c1c]/95 border-b border-sky-300/25 flex items-center justify-between gap-1.5 md:gap-2">
                  <span className="inline-flex items-center gap-1 md:gap-1.5 text-cyan-200 group-hover/world:text-white font-mono text-[8.5px] md:text-[10px] font-extrabold tracking-normal md:tracking-wider uppercase transition-colors whitespace-nowrap min-w-0 truncate">
                    <Globe2 className="w-3 h-3 md:w-3.5 md:h-3.5 text-cyan-300 shrink-0" />
                    <span className="truncate">CREATE YOUR WORLD PREVIEW</span>
                  </span>
                  <span className="inline-flex items-center gap-1 px-1.5 md:px-2 py-0.5 rounded-full bg-sky-400/15 border border-sky-300/40 text-sky-200 font-mono text-[8px] md:text-[9.5px] font-bold tracking-normal md:tracking-wider uppercase whitespace-nowrap shrink-0">
                    <QrCode className="w-2.5 h-2.5 md:w-3 md:h-3 text-sky-300 shrink-0" />
                    <span>FINAL-PAGE QR</span>
                  </span>
                </div>

                {/* Real Planet.png Preview Visual with Clickable "Catch Your Comic Now" Badge */}
                <div className="relative block w-full aspect-[16/9] overflow-hidden bg-[#020611] border-b border-sky-300/25">
                  <img
                    src={planetPreviewWebpSmall}
                    srcSet={`${planetPreviewWebpSmall} 960w, ${planetPreviewWebp} 1920w`}
                    sizes="(max-width: 767px) 92vw, 520px"
                    alt="Create Your World — Äkinoya Planet from Planet.png"
                    width={960}
                    height={542}
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover object-center group-hover/world:scale-105 transition-transform duration-700"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-[#040b18]/85 via-[#040b18]/35 to-transparent pointer-events-none"
                  />

                  {/* Clickable "Catch Your Comic Now" CTA Pill with Subtle Blue Tap Cue */}
                  <span
                    data-planet-cta="catch-your-comic-now"
                    className="comic-purchase-badge-tap absolute bottom-2.5 right-2.5 sm:bottom-3 sm:right-3 z-10 inline-flex items-center gap-1.5 px-2.5 py-1.5 sm:px-3 sm:py-1.5 rounded-xl bg-[#041024]/92 backdrop-blur-md border border-sky-400/75 group-hover/world:border-cyan-300 group-hover/world:bg-[#071c3c]/95 text-sky-100 group-hover/world:text-white shadow-[0_6px_18px_rgba(0,0,0,0.85),0_0_16px_rgba(56,189,248,0.38)] transition-colors"
                  >
                    <span className="relative flex items-center justify-center w-2.5 h-2.5 sm:w-3 sm:h-3 shrink-0">
                      <span className="comic-purchase-tap-ring absolute inset-0 rounded-full border border-sky-300/90" />
                      <span className="relative w-1.5 h-1.5 rounded-full bg-sky-300 shadow-[0_0_6px_rgba(56,189,248,0.95)]" />
                    </span>
                    <span className="text-[9.5px] sm:text-[10.5px] font-mono font-extrabold tracking-wide uppercase whitespace-nowrap leading-none">
                      Catch Your Comic Now
                    </span>
                    <ArrowRight className="w-3 h-3 text-cyan-300 group-hover/world:translate-x-0.5 transition-transform shrink-0" />
                  </span>
                </div>

                {/* Highlighted "Catch your comic to create your world" Copy & Context — Even, Balanced Padding */}
                <div className="px-4 py-4 sm:px-5 sm:py-5 space-y-3">
                  <div className="flex items-start gap-2 text-[13px] sm:text-sm font-display font-black text-sky-200 group-hover/world:text-white transition-colors leading-snug">
                    <Sparkles className="w-4 h-4 text-sky-300 shrink-0 mt-0.5" />
                    <span>Catch your comic to create your world</span>
                  </div>

                  <p className="text-xs font-sans text-sky-100/85 leading-relaxed">
                    Scan the exclusive QR code printed on the final page of your physical comic to launch <strong className="text-white">Create Your World Planet</strong> and forge your own custom planet inside the Äkinoya galaxy.
                  </p>

                  <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                    <span className="text-[10px] font-mono px-2.5 py-0.5 rounded-full bg-sky-400/12 border border-sky-300/30 text-sky-200 font-semibold">
                      QR Code on Final Page
                    </span>
                    <span className="text-[10px] font-mono px-2.5 py-0.5 rounded-full bg-cyan-400/12 border border-cyan-300/30 text-cyan-200 font-semibold">
                      Custom Planet in Äkinoya Galaxy
                    </span>
                    <span className="text-[10px] font-mono px-2.5 py-0.5 rounded-full bg-white/[0.05] border border-white/15 text-white/80 font-semibold">
                      Official Pioneer Dossier
                    </span>
                  </div>
                </div>
              </button>

              {/* Collector's Shipping & QR Guarantee Strip (Mirrors Card 2's Vault Delivery Note) */}
              <div className="p-3 rounded-xl bg-gradient-to-r from-sky-950/60 via-cyan-950/35 to-sky-950/60 border border-sky-300/35 text-sky-100 flex items-start gap-2.5">
                <ShieldCheck className="w-4 h-4 text-sky-300 shrink-0 mt-0.5" />
                <p className="text-[11px] sm:text-xs font-sans leading-relaxed">
                  Ships worldwide free with your <strong className="text-white">1-of-1 final-page QR code</strong> ready to unlock <strong className="text-sky-200">Create Your World Planet</strong> the moment your comic arrives.
                </p>
              </div>
            </div>
          </div>

          {/* Primary CTA Button — Direct €19,99 Checkout on Homepage */}
          <div className="relative z-10 pt-5">
            <button
              type="button"
              onClick={handleComicCheckoutClick}
              className="w-full py-4 px-6 rounded-2xl bg-gradient-to-r from-sky-400 via-cyan-400 to-sky-300 hover:from-sky-300 hover:to-cyan-200 text-slate-950 font-mono font-black text-sm sm:text-base tracking-wide shadow-[0_0_28px_rgba(56,189,248,0.45)] hover:shadow-[0_0_40px_rgba(56,189,248,0.65)] transition-all cursor-pointer flex items-center justify-center gap-2.5 min-h-[52px] transform-gpu hover:scale-[1.015] active:scale-[0.99] touch-manipulation"
            >
              <ShoppingBag className="w-5 h-5 text-slate-950 shrink-0" />
              <span>Get Your Comic Book</span>
              <ArrowRight className="w-5 h-5 text-slate-950 shrink-0" />
            </button>
          </div>
        </article>

        {/* ========================================================= */}
        {/* CARD 2: The Membership Pass (ALL-ACCESS VAULT)            */}
        {/* ========================================================= */}
        <article
          id="membership-pass-section"
          className="relative flex flex-col justify-between rounded-3xl bg-gradient-to-b from-[#100d05] via-[#090804] to-black border-2 border-amber-400/80 p-5 sm:p-7 lg:p-8 overflow-hidden shadow-[0_0_40px_rgba(245,158,11,0.22)] scroll-mt-24 w-full max-w-full box-border group"
          style={{
            WebkitMaskImage: '-webkit-radial-gradient(white, black)',
            transform: 'translateZ(0)',
          }}
        >
          {/* Top Gold Glowing Highlight Bar */}
          <div className="absolute inset-x-8 top-0 h-[2px] bg-gradient-to-r from-transparent via-amber-300 via-yellow-400 to-transparent pointer-events-none rounded-full" />

          {/* Top & Middle Content */}
          <div className="space-y-5 flex-1 flex flex-col">
            {/* Badges */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-300 text-black text-[10px] sm:text-[11px] font-mono font-black tracking-wider uppercase shadow-[0_0_15px_rgba(245,158,11,0.5)] w-fit shrink-0">
                <Crown className="w-3.5 h-3.5 fill-black text-black shrink-0" />
                <span>ALL-ACCESS VAULT</span>
              </span>

              <span className="text-[10px] font-mono font-extrabold tracking-widest text-amber-300 uppercase px-2.5 py-1 rounded-full bg-amber-950/80 border border-amber-400/50 inline-flex items-center gap-1.5 w-fit">
                <Sparkles className="w-3 h-3 text-amber-400 shrink-0" />
                <span>5 EXCLUSIVE VAULT FOLDERS</span>
              </span>
            </div>

            {/* Title, Clear Headline Note & Price */}
            <div className="space-y-3">
              <div>
                <h3 className="text-xl sm:text-2xl font-display font-black text-white tracking-wide">
                  The Membership Pass
                </h3>
                <p className="text-xs sm:text-sm font-sans text-amber-100/85 mt-1 leading-relaxed">
                  Your all-access Sillow Mill creator platform: join the <strong className="text-white">Pioneer Lounge</strong> for personal feedback &amp; production Q&amp;A from Odi (including how to build your own 2D visualizer), download the continuously updated <strong className="text-cyan-200">2D Production Workflow Dossier</strong>, and unlock all 5 Drive Asset Vault folders.
                </p>
              </div>

              <div className="space-y-1.5 pt-0.5">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="text-3xl sm:text-4xl xl:text-[44px] font-display font-black text-amber-300 tracking-tight drop-shadow-[0_2px_18px_rgba(245,158,11,0.35)] whitespace-nowrap inline-flex items-baseline gap-0.5 leading-none">
                    <span>€</span>
                    <span>60,00</span>
                  </span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="px-2.5 py-1 rounded-full bg-amber-400/15 border border-amber-400/40 text-amber-300 font-mono text-[10.5px] font-bold uppercase tracking-wider flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse shrink-0" />
                      <span>PER YEAR</span>
                    </span>
                    <span className="px-2.5 py-1 rounded-full bg-white/5 border border-white/10 text-amber-200/80 font-mono text-[10.5px] font-semibold">
                      ~ €5 / MONTH
                    </span>
                  </div>
                </div>
                <div className="text-[11px] font-mono text-cyan-300/90 font-semibold">
                  Instant Digital Access · Incl. VAT
                </div>
              </div>
            </div>

            {/* Expanded, High-Value Checkmark List (All 8 core + Coming Soon upsell) */}
            <div className="space-y-2.5">
              <div className="text-[11px] font-mono font-bold tracking-wider text-amber-300/85 uppercase">
                Included With Your Membership Pass:
              </div>

              <ul className="space-y-2 text-xs sm:text-[13px] text-white/90 font-sans leading-relaxed">
                <li className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-cyan-400/20 border border-cyan-400/75 text-cyan-300 flex items-center justify-center shrink-0 mt-0.5 text-[11px] font-black shadow-[0_0_8px_rgba(34,211,238,0.35)]">
                    ✓
                  </span>
                  <span>
                    <strong className="text-cyan-300">Pioneer Lounge, Live Chat &amp; Personal Feedback from Odi</strong>{' '}
                    <em className="text-white/75">
                      (upload your tracks, frames, or clips for personal studio feedback from Odi + ask production questions like how to build your own 2D music visualizer)
                    </em>
                  </span>
                </li>

                <li className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-cyan-400/20 border border-cyan-400/75 text-cyan-300 flex items-center justify-center shrink-0 mt-0.5 text-[11px] font-black shadow-[0_0_8px_rgba(34,211,238,0.35)]">
                    ✓
                  </span>
                  <span>
                    <strong className="text-white">Instant Full Library Access</strong>{' '}
                    <em className="text-white/75">(immediate access to the full member library upon joining)</em>
                  </span>
                </li>

                <li className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-cyan-400/20 border border-cyan-400/75 text-cyan-300 flex items-center justify-center shrink-0 mt-0.5 text-[11px] font-black shadow-[0_0_8px_rgba(34,211,238,0.35)]">
                    ✓
                  </span>
                  <span>
                    <strong className="text-white">Continuous Vault Hub Access</strong>{' '}
                    <em className="text-white/75">
                      (automatic, real-time updates pushed to your Drive Asset Vault without manual syncing or extra fees)
                    </em>
                  </span>
                </li>

                <li className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-amber-400/20 border border-amber-400/70 text-amber-300 flex items-center justify-center shrink-0 mt-0.5 text-[11px] font-black">
                    ✓
                  </span>
                  <span>
                    <strong className="text-white">Continuously Updated 2D Production Workflow Dossier</strong>{' '}
                    <em className="text-white/70">(one living PDF: Odi&apos;s 2D pillars, 5-stage pipeline, Higgsfield translation &amp; export checklist)</em>
                  </span>
                </li>

                <li className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-amber-400/20 border border-amber-400/70 text-amber-300 flex items-center justify-center shrink-0 mt-0.5 text-[11px] font-black">
                    ✓
                  </span>
                  <span>
                    <strong className="text-white">Logic Pro Template &amp; Vocal Chain</strong>
                  </span>
                </li>

                <li className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-amber-400/20 border border-amber-400/70 text-amber-300 flex items-center justify-center shrink-0 mt-0.5 text-[11px] font-black">
                    ✓
                  </span>
                  <span>
                    <strong className="text-white">Monthly A Cappella Stems</strong>{' '}
                    <em className="text-white/70">
                      (Jan 9: &ldquo;Don&apos;t Need&rdquo; · Feb 9: &ldquo;Could Forget&rdquo; · Mar 9: &ldquo;Memories&rdquo; · Apr 9: &ldquo;Bingäa&rdquo;)
                    </em>
                  </span>
                </li>

                <li className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-amber-400/20 border border-amber-400/70 text-amber-300 flex items-center justify-center shrink-0 mt-0.5 text-[11px] font-black">
                    ✓
                  </span>
                  <span>
                    <strong className="text-white">Unreleased Music</strong>{' '}
                    <em className="text-white/70">(exclusive stream-only tracks)</em>
                  </span>
                </li>

                <li className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-amber-400/20 border border-amber-400/70 text-amber-300 flex items-center justify-center shrink-0 mt-0.5 text-[11px] font-black">
                    ✓
                  </span>
                  <span>
                    <strong className="text-white">Digital Comic Book</strong>{' '}
                    <em className="text-white/70">(direct download inside the vault)</em>
                  </span>
                </li>

                <li className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-amber-400/25 border border-amber-300/80 text-amber-200 flex items-center justify-center shrink-0 mt-0.5 text-[11px] font-black shadow-[0_0_10px_rgba(245,158,11,0.3)]">
                    ✓
                  </span>
                  <span>
                    <strong className="text-amber-300">Future Character &amp; World Creation (Coming Soon)</strong>{' '}
                    <em className="text-amber-100/75">
                      (create your character, avatar, or world to collaborate with Sillow Mill and appear inside upcoming music release visualizers)
                    </em>
                  </span>
                </li>
              </ul>
            </div>

            {/* COMING SOON · "Create your own future character" Feature Preview Block with Odi Character Locking Art */}
            <div className="flex-1 flex flex-col justify-end gap-3.5 pt-1">
              <div className="rounded-2xl bg-gradient-to-b from-amber-950/50 via-[#120e06]/95 to-[#080603]/98 border border-amber-400/45 overflow-hidden shadow-[0_12px_34px_rgba(0,0,0,0.65),0_0_24px_rgba(245,158,11,0.14)]">
                {/* Clean Header Strip Above Artwork (Zero Overlay Covering Odi's Head/Face) */}
                <div className="px-3.5 py-2.5 bg-[#120d05]/95 border-b border-amber-400/25 flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-amber-300 font-mono text-[10px] font-extrabold uppercase tracking-wider">
                    <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                    <span>COMING SOON · FUTURE MEMBER FEATURE</span>
                  </span>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-400/15 border border-amber-300/40 text-amber-200 font-mono text-[9.5px] font-bold uppercase tracking-wider">
                    <UserPlus className="w-3 h-3 text-amber-300 shrink-0" />
                    <span>ODI · CHARACTER LOCKING</span>
                  </span>
                </div>

                {/* Odi Character Locking Visual (Unobstructed 16:9 turnaround sheet) */}
                <div className="relative w-full aspect-[16/9] overflow-hidden bg-[#060912] border-b border-amber-400/25">
                  <picture className="block w-full h-full">
                    <source srcSet={odiCharacterWebp} type="image/webp" />
                    <img
                      src={odiCharacterJpg}
                      alt="Odi Character Locking Reference — Create Your Own Future Character Preview"
                      width={1600}
                      height={908}
                      loading="eager"
                      decoding="async"
                      className="w-full h-full object-cover object-top group-hover:scale-[1.03] transition-transform duration-700"
                    />
                  </picture>
                  <div
                    aria-hidden="true"
                    className="absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t from-[#080603]/70 to-transparent pointer-events-none"
                  />
                </div>

                {/* Copy & Member Future-Creation Context */}
                <div className="px-4 py-4 sm:px-5 sm:py-5 space-y-3">
                  <div className="flex items-start gap-2 text-[13px] sm:text-sm font-display font-black text-amber-200 leading-snug">
                    <Crown className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
                    <span>Create your own future character</span>
                  </div>

                  <p className="text-xs font-sans text-amber-100/85 leading-relaxed">
                    &ldquo;Create your character, or your avatar, or your world to collaborate with me.&rdquo;{' '}
                    <span className="text-white/80">
                      Collaborate directly with <strong className="text-amber-200">Sillow Mill</strong>—your member character or avatar can appear inside the <strong className="text-white">visualizers of Sillow Mill&apos;s music releases</strong> and across your planet in the Äkinoya universe.
                    </span>
                  </p>

                  <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                    <span className="text-[10px] font-mono px-2.5 py-0.5 rounded-full bg-amber-400/12 border border-amber-300/35 text-amber-200 font-semibold">
                      Custom Character / Avatar
                    </span>
                    <span className="text-[10px] font-mono px-2.5 py-0.5 rounded-full bg-cyan-400/10 border border-cyan-300/30 text-cyan-200 font-semibold">
                      Tied to Your Planet
                    </span>
                    <span
                      data-collab-pill="sillow-mill"
                      className="inline-flex items-center gap-1.5 text-[10px] font-mono font-bold px-2.5 py-0.5 rounded-full bg-gradient-to-r from-amber-400/22 via-yellow-400/16 to-cyan-400/20 border border-amber-300/65 text-amber-100 shadow-[0_0_16px_rgba(245,158,11,0.38),inset_0_0_10px_rgba(251,191,36,0.18)]"
                    >
                      <span className="collab-sillow-glow-dot w-1.5 h-1.5 rounded-full bg-amber-300 shadow-[0_0_8px_rgba(251,191,36,0.95)] shrink-0" />
                      <span>Collaborate With Sillow Mill</span>
                    </span>
                  </div>
                </div>
              </div>

              {/* Hub Vault Delivery Note */}
              <div className="p-3 rounded-xl bg-gradient-to-r from-amber-950/60 via-yellow-950/35 to-amber-950/60 border border-amber-400/40 text-amber-200 flex items-start gap-2.5">
                <ShieldCheck className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
                <p className="text-[11px] sm:text-xs font-sans leading-relaxed">
                  Unlocks the <strong className="text-white">Pioneer Lounge</strong> (live chat, member uploads &amp; personal feedback/Q&amp;A from Odi) and all <strong className="text-white">5 exclusive member folders</strong>—including the continuously updated <strong className="text-cyan-200">2D Production Workflow Dossier</strong>—immediately upon joining.
                </p>
              </div>
            </div>
          </div>

          {/* Primary Gold CTA Button */}
          <div className="pt-5">
            <button
              type="button"
              onClick={handleJoinPassClick}
              className="w-full py-4 px-6 rounded-2xl bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-300 hover:from-amber-300 hover:to-yellow-200 text-black font-mono font-black text-sm sm:text-base tracking-wide shadow-[0_0_35px_rgba(245,158,11,0.5)] hover:shadow-[0_0_50px_rgba(245,158,11,0.7)] transition-all cursor-pointer flex items-center justify-center gap-2.5 min-h-[52px] transform-gpu hover:scale-[1.015] active:scale-[0.99] touch-manipulation"
            >
              <Crown className="w-5 h-5 fill-black text-black shrink-0" />
              <span>Join the Membership</span>
              <ArrowRight className="w-5 h-5 text-black shrink-0" />
            </button>
          </div>
        </article>
      </div>
    </section>
  );
};

export default TwoColumnPricingSection;
