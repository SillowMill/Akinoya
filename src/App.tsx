/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Sparkles, ArrowRight, Compass, X } from 'lucide-react';
import { AkinoyaPlanetCanvas } from './components/AkinoyaPlanetCanvas';
import { ComingSoonGate } from './components/ComingSoonGate';
import { UnlockedExperience } from './components/UnlockedExperience';
import { TopBar } from './components/TopBar';
import { FloatingAudioControl } from './components/FloatingAudioControl';
import { NfcHudToast } from './components/NfcHudToast';
import { SiteFooter } from './components/SiteFooter';
// Code-split heavy routes & interactive modals for ultra-fast initial paint
const CommunityHub = React.lazy(() =>
  import('./components/CommunityHub').then((m) => ({ default: m.CommunityHub }))
);
const GalaxyNavigator = React.lazy(() =>
  import('./components/GalaxyNavigator').then((m) => ({ default: m.GalaxyNavigator }))
);
const ContestLaunchpad = React.lazy(() =>
  import('./components/ContestLaunchpad').then((m) => ({ default: m.ContestLaunchpad }))
);
const CreatorPortfolioView = React.lazy(() =>
  import('./components/CreatorPortfolioView').then((m) => ({ default: m.CreatorPortfolioView }))
);
const AkinoyaPassportVerification = React.lazy(() =>
  import('./components/AkinoyaPassportVerification').then((m) => ({ default: m.AkinoyaPassportVerification }))
);
const PrivacyPolicy = React.lazy(() =>
  import('./components/PrivacyPolicy').then((m) => ({ default: m.PrivacyPolicy }))
);
const LicensingPolicy = React.lazy(() =>
  import('./components/LicensingPolicy').then((m) => ({ default: m.LicensingPolicy }))
);
const KycVerification = React.lazy(() =>
  import('./components/KycVerification').then((m) => ({ default: m.KycVerification }))
);
const CheckoutSuccess = React.lazy(() =>
  import('./components/CheckoutSuccess').then((m) => ({ default: m.CheckoutSuccess }))
);
const QrSynthesisGate = React.lazy(() =>
  import('./components/QrSynthesisGate').then((m) => ({ default: m.QrSynthesisGate }))
);
const CreativeServicesPage = React.lazy(() =>
  import('./components/CreativeServicesPage').then((m) => ({ default: m.CreativeServicesPage }))
);
const MembershipGateModal = React.lazy(() =>
  import('./components/MembershipGateModal').then((m) => ({ default: m.MembershipGateModal }))
);
const SecureOrderCheckoutModal = React.lazy(() =>
  import('./components/SecureOrderCheckoutModal').then((m) => ({ default: m.SecureOrderCheckoutModal }))
);

/**
 * Structural Skeleton Fallback (CLS Elimination):
 * Enforces rigid CSS aspect ratios, fixed container dimensions, and GPU-accelerated
 * placeholder skeletons for all dynamic views before content renders.
 */
const RouteFallback: React.FC<{ label?: string }> = ({ label = 'PORTAL' }) => (
  <div
    role="status"
    aria-label={`Loading ${label}`}
    className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6"
    style={{ minHeight: 'calc(100vh - 140px)' }}
  >
    {/* Breadcrumb / Top Bar Skeleton Placeholder */}
    <div className="flex items-center justify-between gap-3 w-full border-b border-white/10 pb-4">
      <div className="flex items-center gap-2.5">
        <div className="w-8 h-8 rounded-lg bg-cyan-950/40 border border-cyan-400/20 skeleton-shimmer shrink-0" />
        <div className="h-4 w-32 rounded bg-white/10 skeleton-shimmer" />
      </div>
      <div className="h-4 w-24 rounded bg-cyan-400/20 skeleton-shimmer" />
    </div>

    {/* Section Header Skeleton */}
    <div className="space-y-2">
      <div className="h-7 sm:h-9 w-64 max-w-[80%] rounded-lg bg-white/15 skeleton-shimmer" />
      <div className="h-4 w-96 max-w-[95%] rounded bg-white/5 skeleton-shimmer" />
    </div>

    {/* Primary Featured Card Skeleton with Rigid 16:9 Aspect Ratio */}
    <div className="relative w-full aspect-video sm:aspect-[21/9] max-h-[440px] rounded-2xl bg-[#060a14] border border-cyan-500/20 p-5 sm:p-7 flex flex-col justify-end overflow-hidden shadow-2xl skeleton-shimmer">
      <div className="space-y-3 z-10">
        <div className="h-3 w-28 rounded-full bg-cyan-400/30" />
        <div className="h-6 sm:h-8 w-72 max-w-[85%] rounded bg-white/20" />
        <div className="h-3.5 w-48 rounded bg-white/10" />
      </div>
    </div>

    {/* Grid Skeleton Cards with Rigid Pre-allocated Dimensions */}
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 pt-2">
      {[1, 2, 3].map((idx) => (
        <div
          key={idx}
          className="rounded-2xl bg-[#060a14] border border-white/10 p-5 space-y-3 min-h-[160px] flex flex-col justify-between overflow-hidden shadow-lg"
        >
          <div className="flex items-center justify-between">
            <div className="w-10 h-10 rounded-xl bg-white/5 skeleton-shimmer shrink-0" />
            <div className="w-16 h-3 rounded bg-cyan-400/20 skeleton-shimmer" />
          </div>
          <div className="space-y-2">
            <div className="h-4 w-3/4 rounded bg-white/15 skeleton-shimmer" />
            <div className="h-3 w-1/2 rounded bg-white/5 skeleton-shimmer" />
          </div>
        </div>
      ))}
    </div>

    {/* Subdued Status Badge Indicator */}
    <div className="flex items-center justify-center pt-4">
      <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-950/40 border border-cyan-400/20 text-[10px] font-mono text-cyan-300 uppercase tracking-widest">
        <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse" />
        INITIALIZING {label}
      </span>
    </div>
  </div>
);

/**
 * Intelligent Background Prefetcher (Full Site Hydration):
 * Triggers prefetching of all secondary views and heavy chunks the exact millisecond
 * the main header and app shell finish mounting.
 */
function prefetchFullSiteSecondaryViews() {
  if (typeof window === 'undefined') return;

  const prefetchChunks = () => {
    // Stage 1: Immediate secondary views (Creative Services, Vault Hub, Galaxy Navigator, Modals)
    const primaryTier = [
      () => import('./components/CreativeServicesPage'),
      () => import('./components/CommunityHub'),
      () => import('./components/GalaxyNavigator'),
      () => import('./components/MembershipGateModal'),
      () => import('./components/SecureOrderCheckoutModal'),
    ];

    // Stage 2: Deep secondary views & nested modules
    const secondaryTier = [
      () => import('./components/ContestLaunchpad'),
      () => import('./components/CreatorPortfolioView'),
      () => import('./components/AkinoyaPassportVerification'),
      () => import('./components/BingaaComicReader'),
      () => import('./components/CheckoutSuccess'),
      () => import('./components/PrivacyPolicy'),
      () => import('./components/LicensingPolicy'),
      () => import('./components/KycVerification'),
      () => import('./components/CreatorLeaderboard'),
      () => import('./components/LoreGovernancePortal'),
      () => import('./components/AkinoyaLabsHub'),
      () => import('./components/DriveFolderVault'),
      () => import('./components/WelcomeVisionPortal'),
      () => import('./components/PioneerLounge'),
    ];

    primaryTier.forEach((fn) => {
      try {
        fn().catch(() => {});
      } catch {}
    });

    const runSecondary = () => {
      secondaryTier.forEach((fn) => {
        try {
          fn().catch(() => {});
        } catch {}
      });
    };

    if ('requestIdleCallback' in window) {
      (window as any).requestIdleCallback(runSecondary, { timeout: 2000 });
    } else {
      setTimeout(runSecondary, 120);
    }
  };

  if ('requestIdleCallback' in window) {
    (window as any).requestIdleCallback(prefetchChunks, { timeout: 1000 });
  } else {
    setTimeout(prefetchChunks, 40);
  }
}
import { PioneerCampaignBanner } from './components/PioneerCampaignBanner';
import { useAuth } from './context/AuthContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { hasAnyStoredCertificate } from './utils/certificate';
import { soundManager } from './utils/audio';
import { scrollToVisualizerHub } from './utils/scroll';
import { checkIsInAppBrowser } from './utils/performance';
import { navigateToComicEdition } from './utils/pioneer';

export default function App() {
  const { user, profile, role, isAuthenticated, isVip, hasPendingVipInvitation, openAuthModal, isLoading } = useAuth();

  const scrollToTopInstant = () => {
    if (typeof window === 'undefined') return;
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
  };

  const isUserVip = Boolean(
    (Boolean(user || profile) && (
      isVip ||
      profile?.has_vip_pass === true ||
      profile?.is_vip === true ||
      role === 'VIP_GUEST' ||
      role === 'CREATOR' ||
      Boolean(profile?.vip_code_redeemed)
    )) ||
    hasAnyStoredCertificate() ||
    (typeof window !== 'undefined' &&
      (Boolean(localStorage.getItem('akinoya_patron_token')) ||
       Boolean(sessionStorage.getItem('akinoya_patron_token')) ||
       Boolean(localStorage.getItem('akinoya_bingaa_certificates')) ||
       Boolean(localStorage.getItem('sillow_vip_device_access') === 'true') ||
       Boolean(sessionStorage.getItem('akinoya_vip_unlocked') === 'true') ||
       Boolean(localStorage.getItem('sillow_vip_bound_token')) ||
       localStorage.getItem('akinoya_patron_role') === 'CREATOR' ||
       localStorage.getItem('akinoya_patron_role') === 'VIP_GUEST'))
  );

  // Persistent Public & Account Unlock:
  // Automatically bypass all lock gating if authenticated or local storage has an active session/unlock
  const [publicUnlocked, setPublicUnlocked] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      const searchParams = new URLSearchParams(window.location.search);
      const hash = window.location.hash.toLowerCase().replace('#', '');
      const path = window.location.pathname.toLowerCase();
      const isHub =
        path === '/visualizers' ||
        path === '/visualizer-hub' ||
        searchParams.get('subview') === 'hub' ||
        searchParams.get('tab') === 'visualizers' ||
        searchParams.get('tab') === 'visualizer-hub' ||
        hash === 'visualizer-hub' ||
        hash === 'visualizers' ||
        sessionStorage.getItem('akinoya_portal_pass_subview') === 'hub';

      const isEditionHash =
        hash === 'edition' ||
        hash === 'comic' ||
        searchParams.get('tab') === 'edition';

      const isPassHash =
        hash === 'pass' ||
        hash === 'pass-perks' ||
        searchParams.get('tab') === 'pass' ||
        searchParams.get('tab') === 'pass-perks';

      if (isEditionHash) {
        try {
          localStorage.setItem('akinoya_public_unlocked', 'true');
          sessionStorage.setItem('akinoya_public_unlocked', 'true');
          sessionStorage.setItem('akinoya_portal_active_tab', 'edition');
          sessionStorage.removeItem('akinoya_portal_pass_subview');
        } catch {}
        return true;
      }

      if (isPassHash) {
        try {
          localStorage.setItem('akinoya_public_unlocked', 'true');
          sessionStorage.setItem('akinoya_public_unlocked', 'true');
          sessionStorage.setItem('akinoya_portal_active_tab', 'pass');
          sessionStorage.setItem('akinoya_portal_pass_subview', 'overview');
        } catch {}
        return true;
      }

      if (isHub) {
        try {
          localStorage.setItem('akinoya_public_unlocked', 'true');
          sessionStorage.setItem('akinoya_public_unlocked', 'true');
          sessionStorage.setItem('akinoya_portal_pass_subview', 'hub');
          sessionStorage.setItem('akinoya_visualizers_unlocked', 'true');
        } catch {}
        return true;
      }

      return (
        localStorage.getItem('akinoya_public_unlocked') === 'true' ||
        sessionStorage.getItem('akinoya_public_unlocked') === 'true'
      );
    }
    return false;
  });

  // Intelligent Background Prefetching (Full Site Hydration):
  // Skipped on lightweight direct routes (/qr-synthesis-gate, /services) so initial FCP remains ultra-fast
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const normalizedPath = window.location.pathname.toLowerCase().replace(/\/+$/, '');
      const normalizedHash = window.location.hash.toLowerCase().replace(/^#/, '');
      if (
        normalizedPath === '/qr-synthesis-gate' ||
        normalizedPath === '/services' ||
        normalizedHash === 'services'
      ) {
        return;
      }
    }
    prefetchFullSiteSecondaryViews();
  }, []);

  // Listen to global logout event & reset state to public landing view (except on /qr-synthesis-gate)
  useEffect(() => {
    const handleLogoutSync = () => {
      const onQrGate =
        typeof window !== 'undefined' &&
        window.location.pathname.toLowerCase().replace(/\/+$/, '') === '/qr-synthesis-gate';
      if (onQrGate) {
        return;
      }
      setPublicUnlocked(false);
      setViewMode('orbit');
      setRoute('home');
      if (typeof window !== 'undefined' && window.location.pathname !== '/') {
        window.history.replaceState({}, '', '/');
      }
    };

    window.addEventListener('akinoya-auth-logout', handleLogoutSync);
    return () => window.removeEventListener('akinoya-auth-logout', handleLogoutSync);
  }, []);

  // Listen to post-auth navigation event to route directly to home ('/')
  useEffect(() => {
    const handleNavigateHome = () => {
      setRoute('home');
      if (typeof window !== 'undefined' && window.location.pathname !== '/') {
        window.history.replaceState({}, '', '/');
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    window.addEventListener('akinoya-navigate-home', handleNavigateHome);
    return () => window.removeEventListener('akinoya-navigate-home', handleNavigateHome);
  }, []);

  // Safe fallback if user state transitions to unauthenticated
  useEffect(() => {
    if (!isAuthenticated && !user && publicUnlocked) {
      if (
        typeof window !== 'undefined' &&
        !localStorage.getItem('akinoya_public_unlocked') &&
        !sessionStorage.getItem('akinoya_public_unlocked')
      ) {
        setPublicUnlocked(false);
      }
    }
  }, [isAuthenticated, user, publicUnlocked]);

  const isSiteUnlocked = Boolean(
    (isAuthenticated && Boolean(user || profile)) ||
    (role && role !== 'FREE') ||
    isUserVip ||
    (publicUnlocked &&
      typeof window !== 'undefined' &&
      (localStorage.getItem('akinoya_public_unlocked') === 'true' ||
        sessionStorage.getItem('akinoya_public_unlocked') === 'true'))
  );

  const [viewMode, setViewMode] = useState<'orbit' | 'surface' | 'planet'>('orbit');
  const [backdropOnly, setBackdropOnly] = useState<boolean>(false);

  // VIP Sub-view inside /verify route: 'passport' (HUD Certificate) | 'portal' (Personalized VIP Unlocked Portal)
  const [vipSubView, setVipSubView] = useState<'passport' | 'portal'>('passport');

  const [creatorUsername, setCreatorUsername] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      const path = window.location.pathname.toLowerCase();
      if (path.startsWith('/creators/')) {
        const u = window.location.pathname.replace(/^\/creators\/?/, '').split('/')[0].trim();
        if (u) return u;
      }
    }
    return 'odi';
  });

  const [route, setRoute] = useState<'home' | 'services' | 'privacy' | 'licensing' | 'kyc' | 'success' | 'verify' | 'community' | 'creators' | 'contest' | 'galaxy' | 'qr-synthesis-gate'>(() => {
    if (typeof window !== 'undefined') {
      const path = window.location.pathname.toLowerCase();
      const normalizedPath = path.replace(/\/+$/, '');
      const normalizedHash = window.location.hash.toLowerCase().replace(/^#/, '');
      if (normalizedPath === '/qr-synthesis-gate') return 'qr-synthesis-gate';
      if (normalizedPath === '/services' || path.startsWith('/services/') || normalizedHash === 'services') {
        return 'services';
      }
      const searchParams = new URLSearchParams(window.location.search);
      const isSupabaseAuth = Boolean(
        searchParams.get('type') ||
        searchParams.get('token_hash') ||
        searchParams.get('code') ||
        window.location.hash.includes('access_token')
      );
      if (path === '/galaxy' || path.startsWith('/galaxy')) return 'galaxy';
      if (path === '/contest' || path.startsWith('/contest/')) return 'contest';
      if (path === '/creators' || path.startsWith('/creators/')) return 'creators';
      if (path === '/community' || path.startsWith('/community/')) return 'community';
      if (path === '/my-world' || path.startsWith('/my-world')) {
        try {
          sessionStorage.setItem('akinoya_portal_active_tab', 'my-world');
          sessionStorage.setItem('akinoya_public_unlocked', 'true');
          localStorage.setItem('akinoya_public_unlocked', 'true');
        } catch {}
        return 'home';
      }
      if (path === '/auth/callback' || path.startsWith('/auth/callback') || path === '/update-password' || path.startsWith('/update-password') || isSupabaseAuth) {
        return 'home';
      }
      if (path === '/privacy' || path.startsWith('/privacy/')) return 'privacy';
      if (path === '/licensing' || path.startsWith('/licensing/')) return 'licensing';
      if (path === '/kyc' || path.startsWith('/kyc/')) return 'kyc';
      if (path === '/success' || path.startsWith('/success/')) return 'success';
      if (path === '/unlocked' || path.startsWith('/unlocked') || path === '/visualizers' || path === '/visualizer-hub') {
        try {
          localStorage.setItem('akinoya_public_unlocked', 'true');
          sessionStorage.setItem('akinoya_public_unlocked', 'true');
          sessionStorage.setItem('akinoya_portal_pass_subview', 'hub');
          sessionStorage.setItem('akinoya_portal_active_tab', 'pass');
          sessionStorage.setItem('akinoya_visualizers_unlocked', 'true');
        } catch {
          // ignore
        }
        return 'home';
      }
      const queryPassCandidate = (
        searchParams.get('nfc_token') ||
        searchParams.get('nfc') ||
        searchParams.get('pass') ||
        searchParams.get('token') ||
        ''
      ).trim().toUpperCase().replace(/^#/, '');
      const hasValidQueryPass = /^AKN-VIP-\d{4}-[A-Z]\d{3,4}$|^AKN-\d{4}$|^SM\d{3}-[A-Z0-9]{4}$/.test(queryPassCandidate);
      if (
        path === '/verify' ||
        path.startsWith('/verify/') ||
        path === '/vip' ||
        Boolean(searchParams.get('enc')) ||
        hasValidQueryPass
      ) {
        return 'verify';
      }
    }
    return 'home';
  });

  // Mobile In-App Browser (TikTok / Instagram / Facebook WebView) detection
  const [showInAppNotice, setShowInAppNotice] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return checkIsInAppBrowser() && sessionStorage.getItem('akinoya_dismiss_inapp_notice') !== 'true';
  });

  // Redirect incoming valid NFC token parameters from root domain directly to /verify/[id]
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const path = window.location.pathname.toLowerCase();
    const normalizedPath = path.replace(/\/+$/, '');
    if (normalizedPath === '/qr-synthesis-gate') {
      setRoute('qr-synthesis-gate');
      return;
    }
    const searchParams = new URLSearchParams(window.location.search);
    const isSupabaseAuth = Boolean(
      searchParams.get('type') ||
      searchParams.get('token_hash') ||
      searchParams.get('code') ||
      window.location.hash.includes('access_token')
    );

    if (path === '/auth/callback' || path.startsWith('/auth/callback') || path === '/update-password' || path.startsWith('/update-password') || isSupabaseAuth) {
      setRoute('home');
      return;
    }

    const token =
      searchParams.get('nfc_token') ||
      searchParams.get('nfc') ||
      searchParams.get('pass') ||
      searchParams.get('token');
    if (token) {
      const cleanToken = token.trim().toUpperCase().replace(/^#/, '');
      if (cleanToken === 'PATRON-TEST-ACCESS' || cleanToken === 'PATRON') {
        window.history.replaceState({}, '', '/');
        setRoute('home');
        return;
      }
      const isPassId = /^AKN-VIP-\d{4}-[A-Z]\d{3,4}$|^AKN-\d{4}$|^SM\d{3}-[A-Z0-9]{4}$/.test(cleanToken);
      if (isPassId) {
        window.history.replaceState({}, '', `/verify/${cleanToken}`);
        setRoute('verify');
      }
    }
  }, []);

  // Handle browser back/forward navigation & #services hash deep links
  useEffect(() => {
    const handlePopState = () => {
      const path = window.location.pathname.toLowerCase();
      const normalizedPath = path.replace(/\/+$/, '');
      const normalizedHash = window.location.hash.toLowerCase().replace(/^#/, '');
      if (normalizedPath === '/qr-synthesis-gate') {
        setRoute('qr-synthesis-gate');
        return;
      }
      if (normalizedPath === '/services' || path.startsWith('/services/') || normalizedHash === 'services') {
        setRoute('services');
        return;
      }
      const searchParams = new URLSearchParams(window.location.search);
      const isSupabaseAuth = Boolean(
        searchParams.get('type') ||
        searchParams.get('token_hash') ||
        searchParams.get('code') ||
        window.location.hash.includes('access_token')
      );
      const queryPassCandidate = (
        searchParams.get('nfc_token') ||
        searchParams.get('nfc') ||
        searchParams.get('pass') ||
        searchParams.get('token') ||
        ''
      ).trim().toUpperCase().replace(/^#/, '');
      const hasValidQueryPass = !isSupabaseAuth && /^AKN-VIP-\d{4}-[A-Z]\d{3,4}$|^AKN-\d{4}$|^SM\d{3}-[A-Z0-9]{4}$/.test(queryPassCandidate);

      if (path === '/galaxy' || path.startsWith('/galaxy')) {
        setRoute('galaxy');
      } else if (path === '/contest' || path.startsWith('/contest/')) {
        setRoute('contest');
      } else if (path === '/creators' || path.startsWith('/creators/')) {
        const u = window.location.pathname.replace(/^\/creators\/?/, '').split('/')[0].trim() || 'odi';
        setCreatorUsername(u);
        setRoute('creators');
      } else if (
        path === '/community' ||
        path.startsWith('/community/')
      ) {
        setRoute('community');
      } else if (path === '/privacy' || path.startsWith('/privacy/')) {
        setRoute('privacy');
      } else if (path === '/licensing' || path.startsWith('/licensing/')) {
        setRoute('licensing');
      } else if (path === '/kyc' || path.startsWith('/kyc/')) {
        setRoute('kyc');
      } else if (path === '/success' || path.startsWith('/success/')) {
        setRoute('success');
      } else if (path === '/my-world' || path.startsWith('/my-world')) {
        try {
          sessionStorage.setItem('akinoya_portal_active_tab', 'my-world');
          sessionStorage.setItem('akinoya_public_unlocked', 'true');
          localStorage.setItem('akinoya_public_unlocked', 'true');
        } catch {}
        setPublicUnlocked(true);
        setRoute('home');
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('akinoya-navigate-my-world'));
        }
      } else if (path === '/unlocked' || path.startsWith('/unlocked') || path === '/visualizers' || path === '/visualizer-hub') {
        handlePublicUnlockSuccess();
        if (typeof window !== 'undefined') {
          try {
            sessionStorage.setItem('akinoya_portal_active_tab', 'pass');
            sessionStorage.setItem('akinoya_portal_pass_subview', 'hub');
            sessionStorage.removeItem('akinoya_portal_scroll_y');
            sessionStorage.setItem('akinoya_visualizers_unlocked', 'true');
            sessionStorage.setItem('akinoya_public_unlocked', 'true');
            localStorage.setItem('akinoya_public_unlocked', 'true');
          } catch {}
        }
        setRoute('home');
        if (typeof window !== 'undefined') {
          setTimeout(() => {
            window.dispatchEvent(new CustomEvent('akinoya-open-visualizer-hub'));
            scrollToVisualizerHub(true);
          }, 50);
        }
      } else if (
        !isSupabaseAuth &&
        (path === '/verify' ||
         path.startsWith('/verify/') ||
         path === '/vip' ||
         Boolean(searchParams.get('enc')) ||
         hasValidQueryPass)
      ) {
        if (isUserVip && !searchParams.get('claim')) {
          handlePublicUnlockSuccess();
          navigateTo('home', '/?tab=assets#assets');
        } else {
          setRoute('verify');
        }
      } else {
        setRoute('home');
      }
    };

    window.addEventListener('popstate', handlePopState);
    window.addEventListener('hashchange', handlePopState);
    return () => {
      window.removeEventListener('popstate', handlePopState);
      window.removeEventListener('hashchange', handlePopState);
    };
  }, [isUserVip]);

  // Guard on verify route: if logged-in user already holds a verified pass, prevent claim loop and redirect to assets
  useEffect(() => {
    if (route === 'verify' && isUserVip) {
      if (typeof window !== 'undefined') {
        const searchParams = new URLSearchParams(window.location.search);
        if (!searchParams.get('claim')) {
          handlePublicUnlockSuccess();
          navigateTo('home', '/?tab=assets#assets');
        }
      }
    }
  }, [route, isUserVip]);

  // Global comic-first funnel listeners: redirect any legacy claim-world or edition events directly to /#edition
  useEffect(() => {
    const handleNavigateEdition = () => {
      try {
        localStorage.setItem('akinoya_public_unlocked', 'true');
        sessionStorage.setItem('akinoya_public_unlocked', 'true');
        sessionStorage.setItem('akinoya_portal_active_tab', 'edition');
        sessionStorage.removeItem('akinoya_portal_pass_subview');
      } catch {}
      setPublicUnlocked(true);
      setRoute('home');
    };
    const handleLegacyOpenClaim = () => {
      navigateToComicEdition();
    };
    window.addEventListener('akinoya-navigate-edition', handleNavigateEdition);
    window.addEventListener('akinoya-open-claim-world', handleLegacyOpenClaim);
    return () => {
      window.removeEventListener('akinoya-navigate-edition', handleNavigateEdition);
      window.removeEventListener('akinoya-open-claim-world', handleLegacyOpenClaim);
    };
  }, []);

  const navigateTo = (
    newRoute: 'home' | 'services' | 'privacy' | 'licensing' | 'kyc' | 'success' | 'verify' | 'community' | 'creators' | 'contest' | 'galaxy' | 'qr-synthesis-gate',
    path: string
  ) => {
    try {
      window.history.pushState({}, '', path);
    } catch {
      // Fallback
    }
    setRoute(newRoute);
    scrollToTopInstant();
  };

  // Force top-of-page scroll position (y = 0) on initial load, unlock transitions, and route changes
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if ('scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual';
    }
    try {
      sessionStorage.removeItem('akinoya_portal_scroll_y');
      sessionStorage.removeItem('akinoya_scroll_to_visualizer_archive');
    } catch {}
    scrollToTopInstant();
    const rafId = window.requestAnimationFrame(() => scrollToTopInstant());
    return () => window.cancelAnimationFrame(rafId);
  }, [route, isSiteUnlocked]);

  // Global custom navigation listener (used by embedded components such as CommunityHub footer, GalaxyNavigator & Creative Studio bar)
  useEffect(() => {
    const handleCustomRoute = (e: Event) => {
      const detail = (e as CustomEvent<{ route?: 'services' | 'licensing' | 'privacy' | 'kyc'; path?: string }>).detail;
      if (detail?.route && detail?.path) {
        navigateTo(detail.route, detail.path);
      }
    };
    window.addEventListener('akinoya-navigate-route', handleCustomRoute);
    return () => window.removeEventListener('akinoya-navigate-route', handleCustomRoute);
  }, []);

  // Keep browser document title aligned with active view
  useEffect(() => {
    if (typeof document === 'undefined') return;
    if (route === 'services') {
      document.title = 'Creative Direction & Production — Sillow Mill Studio';
    } else if (route === 'licensing') {
      document.title = 'License & @TAG Usage — Sillow Mill';
    } else if (route === 'privacy') {
      document.title = 'Privacy Policy — Sillow Mill';
    } else if (route === 'kyc') {
      document.title = 'KYC Verification — Sillow Mill';
    } else {
      document.title = 'Sillow Mill — Äkinoya';
    }
  }, [route]);

  const handleNavigateToWorlds = () => {
    soundManager.playTone(600, 0.04);
    try {
      sessionStorage.setItem('akinoya_portal_active_tab', 'my-world');
      sessionStorage.setItem('akinoya_public_unlocked', 'true');
      localStorage.setItem('akinoya_public_unlocked', 'true');
    } catch {
      // ignore
    }
    setPublicUnlocked(true);
    navigateTo('home', '/my-world');
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('akinoya-navigate-my-world'));
      scrollToTopInstant();
    }
  };

  const handleNavigateToPassperksHome = () => {
    soundManager.playTone(600, 0.04);
    try {
      const searchParams = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
      const fromParam = searchParams?.get('from');
      const savedFrom = typeof window !== 'undefined' ? sessionStorage.getItem('galaxy_return_from') : null;
      if (fromParam === 'worlds' || savedFrom === 'worlds') {
        try {
          sessionStorage.removeItem('galaxy_return_from');
        } catch {}
        handleNavigateToWorlds();
        return;
      }
      sessionStorage.setItem('akinoya_portal_active_tab', 'pass');
      sessionStorage.setItem('akinoya_portal_pass_subview', 'overview');
      sessionStorage.removeItem('akinoya_portal_scroll_y');
      sessionStorage.removeItem('akinoya_scroll_to_visualizer_archive');
    } catch {
      // ignore
    }
    navigateTo('home', '/');
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('akinoya-navigate-passperks-home'));
      scrollToTopInstant();
    }
  };

  const navigateToGalaxy = (planetId?: string, from?: string) => {
    const params = new URLSearchParams();
    if (planetId) params.set('planet', planetId);
    if (from) {
      params.set('from', from);
      try {
        sessionStorage.setItem('galaxy_return_from', from);
      } catch {}
    }
    const qs = params.toString();
    const targetPath = qs ? `/galaxy?${qs}` : '/galaxy';
    navigateTo('galaxy', targetPath);
  };

  const handlePublicUnlockSuccess = () => {
    try {
      localStorage.setItem('akinoya_public_unlocked', 'true');
      sessionStorage.setItem('akinoya_public_unlocked', 'true');
      sessionStorage.setItem('akinoya_portal_active_tab', 'pass');
      sessionStorage.setItem('akinoya_portal_pass_subview', 'overview');
      sessionStorage.removeItem('akinoya_scroll_to_visualizer_archive');
      sessionStorage.removeItem('akinoya_portal_scroll_y');
      if (typeof window !== 'undefined') {
        const url = new URL(window.location.href);
        if (url.hash === '#my-world' || url.searchParams.get('tab') === 'my-world' || url.searchParams.get('tab') === 'pass-perks' || !url.hash) {
          url.hash = 'pass';
          url.searchParams.delete('tab');
          window.history.replaceState(null, '', url.toString());
        }
      }
    } catch {
      // Fallback
    }
    setPublicUnlocked(true);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('akinoya-navigate-passperks-home'));
      scrollToTopInstant();
    }
  };

  const handleOpenVisualizerHub = () => {
    handlePublicUnlockSuccess();
    if (typeof window !== 'undefined') {
      try {
        sessionStorage.setItem('akinoya_portal_active_tab', 'pass');
        sessionStorage.setItem('akinoya_portal_pass_subview', 'hub');
        sessionStorage.removeItem('akinoya_portal_scroll_y');
        sessionStorage.setItem('akinoya_visualizers_unlocked', 'true');
        sessionStorage.setItem('akinoya_public_unlocked', 'true');
        localStorage.setItem('akinoya_public_unlocked', 'true');
      } catch {}
    }
    navigateTo('home', '/?tab=pass&subview=hub#visualizer-hub');
    if (typeof window !== 'undefined') {
      setTimeout(() => {
        window.dispatchEvent(new CustomEvent('akinoya-open-visualizer-hub'));
        scrollToVisualizerHub(true);
      }, 50);
    }
  };

  const handlePublicLock = () => {
    // If user is authenticated, NEVER force them into a locked state!
    if (isAuthenticated || Boolean(user || profile) || role !== 'FREE') {
      return;
    }
    try {
      localStorage.removeItem('akinoya_public_unlocked');
      sessionStorage.removeItem('akinoya_public_unlocked');
    } catch {
      // Fallback
    }
    setPublicUnlocked(false);
    setViewMode('orbit');
  };

  const isCanvasUnlocked = route === 'verify' ? true : isSiteUnlocked;
  const isVipRoute = route === 'verify';

  // Dedicated Hidden QR Synthesis Gate Route (/qr-synthesis-gate & /qr-synthesis-gate/)
  // Ultra-lightweight shell: no heavy planet canvas, no video preload, no public navigation leakage
  if (route === 'qr-synthesis-gate') {
    return (
      <ErrorBoundary>
        <React.Suspense
          fallback={
            <div className="min-h-[100dvh] w-full bg-[#040712] text-white flex items-center justify-center p-4">
              <div className="w-8 h-8 rounded-full border-2 border-cyan-400 border-t-transparent animate-spin" />
            </div>
          }
        >
          <QrSynthesisGate onNavigateHome={handleNavigateToPassperksHome} />
        </React.Suspense>
      </ErrorBoundary>
    );
  }

  return (
    <main className="app-shell relative min-h-[100dvh] w-full bg-[#050505] text-white flex flex-col justify-between selection:bg-cyan-500/30 selection:text-cyan-200">
      {/* Mobile In-App Browser (TikTok/Instagram) Recommendation Notice */}
      {showInAppNotice && (
        <aside
          role="note"
          aria-label="Browser recommendation"
          className="relative z-[70] w-full bg-gradient-to-r from-cyan-950 via-[#0a1224] to-cyan-950 border-b border-cyan-400/40 px-3 sm:px-6 py-2 text-center text-[11px] sm:text-xs font-mono text-cyan-200 flex items-center justify-between gap-3 shadow-[0_2px_15px_rgba(6,182,212,0.25)] shrink-0"
        >
          <div className="flex-1 flex items-center justify-center gap-2 truncate">
            <Compass className="w-3.5 h-3.5 text-cyan-400 shrink-0 animate-pulse" />
            <span className="truncate">
              For the full 60 FPS reactive audio experience, tap <strong>•••</strong> and select <em>&ldquo;Open in Safari / Chrome&rdquo;</em>
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              setShowInAppNotice(false);
              try {
                sessionStorage.setItem('akinoya_dismiss_inapp_notice', 'true');
              } catch {}
            }}
            className="p-1 rounded-md text-cyan-300 hover:text-white hover:bg-white/10 transition-colors shrink-0 cursor-pointer"
            aria-label="Dismiss notice"
            title="Dismiss notice"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </aside>
      )}

      {/* Creative Studio Top Announcement Bar (above main header, hidden inside fullscreen Galaxy & on /services itself) */}
      {!backdropOnly && route !== 'galaxy' && route !== 'services' && (
        <PioneerCampaignBanner
          isUnlocked={isSiteUnlocked}
          onNavigateToServices={() => navigateTo('services', '/services')}
        />
      )}

      {/* Global VIP Referral Invitation Top Banner */}
      {hasPendingVipInvitation && !isAuthenticated && (
        <div className="relative z-[60] w-full bg-gradient-to-r from-amber-950/95 via-yellow-950/90 to-amber-950/95 border-b border-amber-500/40 px-3 sm:px-6 py-2 sm:py-2.5 backdrop-blur-xl flex flex-wrap items-center justify-between gap-2 shadow-[0_4px_25px_rgba(245,158,11,0.25)] shrink-0">
          <div className="flex items-center gap-2.5 text-xs text-amber-200 font-sans min-w-0">
            <span className="p-1 rounded-md bg-yellow-400/20 text-yellow-400 shrink-0">
              <Sparkles className="w-3.5 h-3.5 animate-pulse" />
            </span>
            <span className="font-mono font-bold text-yellow-400 uppercase tracking-wider text-[11px] shrink-0">
              VIP Guest Pass Invited:
            </span>
            <span className="truncate text-white/90">
              Sign in to claim instant access to Creator Lab channels, exclusive audio masters &amp; visualizers.
            </span>
          </div>
          <button
            type="button"
            onClick={() => openAuthModal('signin')}
            className="px-3 py-1.5 rounded-lg bg-yellow-400 hover:bg-yellow-300 text-black font-mono font-bold text-[11px] tracking-wider transition-all cursor-pointer shadow-md shrink-0 flex items-center gap-1.5"
          >
            <span>Claim VIP Invitation</span>
            <ArrowRight className="w-3 h-3" />
          </button>
        </div>
      )}

      {/* Global NFC Magic Link Verification HUD Toast (Strictly restricted to explicit VIP access route) */}
      {isVipRoute && <NfcHudToast />}

      {/* Immersive Planet Äkinoya Canvas (hidden on Galaxy Navigator, Community Hub, and lightweight Creative Services routes) */}
      {route !== 'galaxy' && route !== 'community' && route !== 'services' && (
        <AkinoyaPlanetCanvas viewMode={viewMode} hideOverlay={backdropOnly} isUnlocked={isCanvasUnlocked} />
      )}

      {/* Top Bar Navigation (Zone 1, 2, 3) */}
      {!backdropOnly && route !== 'community' && route !== 'creators' && route !== 'contest' && route !== 'galaxy' && (
        <TopBar
          isUnlocked={isVipRoute || isUserVip ? true : isSiteUnlocked}
          isVip={isVipRoute || isUserVip}
          onNavigateHome={handleNavigateToPassperksHome}
          onNavigateToGalaxy={() => navigateToGalaxy()}
        />
      )}

      {/* Route-Based Dynamic Content */}
      <ErrorBoundary>
        {route === 'galaxy' ? (
          <div className="fixed inset-0 z-30 w-full h-full flex flex-col overflow-hidden bg-[#000000]">
            <React.Suspense fallback={<RouteFallback label="GALAXY NAVIGATOR" />}>
              <GalaxyNavigator
                onBackToHome={handleNavigateToPassperksHome}
                onBackToWorlds={handleNavigateToWorlds}
                onNavigateToContest={() => navigateTo('contest', '/contest')}
                onNavigateToCommunity={() => navigateTo('community', '/community')}
                onNavigateToVisualizerHub={handleOpenVisualizerHub}
                onOpenCreator={(u) => {
                  setCreatorUsername(u);
                  navigateTo('creators', `/creators/${u}`);
                }}
              />
            </React.Suspense>
          </div>
        ) : route === 'contest' ? (
          <div className="relative z-20 flex-1 w-full flex flex-col">
            <React.Suspense fallback={<RouteFallback label="CONTEST LAUNCHPAD" />}>
              <ContestLaunchpad
                onBackToHome={handleNavigateToPassperksHome}
                onNavigateToCommunity={() => navigateTo('community', '/community')}
                onNavigateToGalaxy={(id) => navigateToGalaxy(id)}
                onNavigateToCreator={(u) => {
                  setCreatorUsername(u);
                  navigateTo('creators', `/creators/${u}`);
                }}
              />
            </React.Suspense>
          </div>
        ) : route === 'creators' ? (
          <div className="relative z-20 flex-1 w-full flex flex-col">
            <React.Suspense fallback={<RouteFallback label="CREATOR PORTFOLIO" />}>
              <CreatorPortfolioView
                username={creatorUsername}
                onBackToCommunity={() => navigateTo('community', '/community')}
                onBackToHome={handleNavigateToPassperksHome}
                onNavigateToCreator={(u) => {
                  setCreatorUsername(u);
                  navigateTo('creators', `/creators/${u}`);
                }}
              />
            </React.Suspense>
          </div>
        ) : route === 'community' ? (
          <div className="relative z-20 flex-1 w-full flex flex-col">
            <React.Suspense fallback={<RouteFallback label="COMMUNITY HUB" />}>
              <CommunityHub
                onBackToHome={handleNavigateToPassperksHome}
                onOpenCreator={(u) => {
                  setCreatorUsername(u);
                  navigateTo('creators', `/creators/${u}`);
                }}
              />
            </React.Suspense>
          </div>
        ) : route === 'services' ? (
          <div className="relative z-20 flex-1 w-full flex flex-col">
            <React.Suspense fallback={<RouteFallback label="CREATIVE STUDIO" />}>
              <CreativeServicesPage
                onBackToHub={() => {
                  handlePublicUnlockSuccess();
                  handleNavigateToPassperksHome();
                }}
                onExploreVisualizerHub={handleOpenVisualizerHub}
                onNavigateLegal={(r, p) => navigateTo(r, p)}
              />
            </React.Suspense>
          </div>
        ) : route === 'privacy' ? (
          <div className="relative z-20 flex-1 w-full">
            <React.Suspense fallback={<RouteFallback label="PRIVACY POLICY" />}>
              <PrivacyPolicy onBackToHome={handleNavigateToPassperksHome} />
            </React.Suspense>
          </div>
        ) : route === 'licensing' ? (
          <div className="relative z-20 flex-1 w-full">
            <React.Suspense fallback={<RouteFallback label="LICENSING & @TAG POLICY" />}>
              <LicensingPolicy onBackToHome={handleNavigateToPassperksHome} />
            </React.Suspense>
          </div>
        ) : route === 'kyc' ? (
          <div className="relative z-20 flex-1 w-full">
            <React.Suspense fallback={<RouteFallback label="KYC VERIFICATION" />}>
              <KycVerification onBackToHome={handleNavigateToPassperksHome} />
            </React.Suspense>
          </div>
        ) : route === 'success' ? (
          <div className="relative z-20 flex-1 w-full">
            <React.Suspense fallback={<RouteFallback label="CHECKOUT" />}>
              <CheckoutSuccess
                onEnterPortal={() => {
                  handlePublicUnlockSuccess();
                  handleNavigateToPassperksHome();
                }}
                onBackToComic={handleNavigateToPassperksHome}
              />
            </React.Suspense>
          </div>
        ) : route === 'verify' ? (
          /* Exclusive VIP Verification & Personal Portal Route (/verify/[id]) */
          <div className="relative z-20 flex-1 w-full">
            {vipSubView === 'passport' ? (
              <React.Suspense fallback={<RouteFallback label="PASSPORT VERIFICATION" />}>
                <AkinoyaPassportVerification
                  tokenIdFromRoute={
                    typeof window !== 'undefined'
                      ? window.location.pathname.replace(/^\/verify\/?/, '').replace(/\/+$/, '').trim() || undefined
                      : undefined
                  }
                  onNavigateHome={handleNavigateToPassperksHome}
                  onOpenVisualizerHub={handleOpenVisualizerHub}
                />
              </React.Suspense>
            ) : (
              <div className="flex flex-col items-center justify-start py-5 sm:py-8 md:py-10 lg:py-14 px-4 sm:px-5 md:px-6 lg:px-8 max-w-7xl w-full mx-auto box-border">
                  <UnlockedExperience
                    isVip={true}
                    onLockPortal={() => setVipSubView('passport')}
                    onNavigateToPassport={() => setVipSubView('passport')}
                    onToggleViewMode={setViewMode}
                    currentViewMode={viewMode}
                    onNavigateToVerify={() => setVipSubView('passport')}
                    onNavigateToContest={() => navigateTo('contest', '/contest')}
                    onNavigateToGalaxy={(id, from) => navigateToGalaxy(id, from)}
                    onNavigateToCommunity={() => navigateTo('community', '/community')}
                  />
              </div>
            )}
          </div>
        ) : (
          /* Public Root Domain (100% Locked Site) */
          <div className={`relative z-20 flex-1 flex flex-col items-center ${isSiteUnlocked ? 'justify-start' : 'justify-center'} py-5 sm:py-8 md:py-10 lg:py-14 px-4 sm:px-5 md:px-6 lg:px-8 max-w-7xl w-full mx-auto box-border`}>
            <AnimatePresence mode="wait">
              {!isSiteUnlocked ? (
                <motion.div
                  key="gate-view"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0, scale: 0.96 }}
                  transition={{ duration: 0.5 }}
                  style={{
                    transform: 'translateZ(0)',
                    WebkitTransform: 'translateZ(0)',
                    willChange: 'transform, opacity',
                    backfaceVisibility: 'hidden',
                    WebkitBackfaceVisibility: 'hidden',
                  }}
                  className="w-full flex flex-col items-center page-transition-container"
                >
                  <ComingSoonGate
                    onUnlockSuccess={handlePublicUnlockSuccess}
                    onToggleBackdropMode={() => setBackdropOnly(!backdropOnly)}
                    backdropOnly={backdropOnly}
                  />

                  {/* Minimal atmospheric footer metadata beneath gate */}
                  {!backdropOnly && (
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.25, duration: 0.6 }}
                      className="mt-4 sm:mt-6 flex flex-wrap items-center justify-center gap-1.5 sm:gap-3 text-[10px] sm:text-[11px] font-mono text-white/50 tracking-wider text-center px-4"
                    >
                      <span>ÄKINOYA PROTOCOL</span>
                      <span className="text-white/20">·</span>
                      <span>RA 04h 35m / +16° 30'</span>
                      <span className="text-white/20">·</span>
                      <span className="text-cyan-400">RELEASE 2027</span>
                    </motion.div>
                  )}
                </motion.div>
              ) : (
                <motion.div
                  key="unlocked-view"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                  style={{
                    transform: 'translateZ(0)',
                    WebkitTransform: 'translateZ(0)',
                    willChange: 'transform, opacity',
                    backfaceVisibility: 'hidden',
                    WebkitBackfaceVisibility: 'hidden',
                  }}
                  className="w-full flex items-start justify-center page-transition-container"
                >
                  <UnlockedExperience
                    isVip={isUserVip}
                    onLockPortal={handlePublicLock}
                    onToggleViewMode={setViewMode}
                    currentViewMode={viewMode}
                    onNavigateToPassport={() => navigateTo('verify', '/verify')}
                    onNavigateToVerify={() => navigateTo('verify', '/verify')}
                    onNavigateToContest={() => navigateTo('contest', '/contest')}
                    onNavigateToGalaxy={(id, from) => navigateToGalaxy(id, from)}
                    onNavigateToCommunity={() => navigateTo('community', '/community')}
                  />
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}
      </ErrorBoundary>

      {/* Luxury Minimalist IP Protection & Legal Footer across all scrollable routes (/services renders its own frosted footer over its full-height 2 → 1 → 3 backdrop) */}
      {!backdropOnly && route !== 'community' && route !== 'galaxy' && route !== 'services' && (
        <SiteFooter variant="global" onNavigate={(r, p) => navigateTo(r, p)} />
      )}

      {/* Floating Audio Stop/Play Control (Always accessible while scrolling) */}
      {!backdropOnly && route !== 'community' && route !== 'creators' && (
        <FloatingAudioControl
          isGalaxy={route === 'galaxy'}
          hasBottomNav={Boolean(
            isSiteUnlocked && (route === 'home' || (route === 'verify' && vipSubView === 'portal'))
          )}
        />
      )}

      {/* Dynamic Modals (Code-Split via Suspense) */}
      <React.Suspense fallback={null}>
        <MembershipGateModal />
        <SecureOrderCheckoutModal />
      </React.Suspense>
    </main>
  );
}
