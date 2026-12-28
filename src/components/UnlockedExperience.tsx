import React, { useState, useEffect, useMemo, useRef, useCallback, lazy, Suspense } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'motion/react';
import passCardImg from '../assets/images/akinoya_pass_card_1790852652003.webp';
import bingaaComicCover from '../assets/images/bingaa_comic_cover.webp';
import { BingaaCoverImage } from './BingaaCoverImage';
import { SmoothVisualizerVideo } from './SmoothVisualizerVideo';
import bingaaLoopPoster from '../assets/images/bingaa_loop_poster.webp';
import amlemiOrbitalImg from '../assets/images/amlemi_renders/01-orbital.webp';
import akinoyaHeroBg from '../assets/images/akinoya_hero_bg.webp';
import bingaaLoopVideo from '../assets/videos/Bingaaloop.mp4';
import {
  Lock,
  Unlock,
  Key,
  Sparkles,
  ShieldCheck,
  Compass,
  Radio,
  BookOpen,
  QrCode,
  Check,
  Copy,
  ClipboardPaste,
  Eye,
  Globe2,
  Bell,
  Mail,
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  AudioWaveform,
  Play,
  Pause,
  X,
  Film,
  Vote,
  Package,
  Volume2,
  VolumeX,
  CreditCard,
  ShoppingBag,
  CheckCircle2,
  Gem,
  Download,
  Trophy,
  Camera,
  ThumbsUp,
  Flame,
  Share2,
  Radar,
  Sliders,
  Crown,
  EyeOff,
  Users,
} from 'lucide-react';
import { soundManager } from '../utils/audio';
import { planetSoundtrack } from '../utils/soundtrack';
import { useHolderName, isValidPassId, TOTAL_EDITION_LIMIT, formatTitleCaseUserName } from '../utils/holder';
import { useVipAccess } from '../context/VipAccessContext';
import { useAuth } from '../context/AuthContext';
import { PlanetSubmission } from '../types/contest';
import {
  getUserContestSubmission,
  fetchUserContestSubmission,
  getPlanetPhotoCards,
  getStoredPlanetSubmissions,
  togglePlanetSubmissionVote,
  fetchPlanetSubmissions,
  subscribeToPlanetSubmissions,
  INITIAL_SUBMISSIONS,
  CURATED_GALAXY_WORLD_IDS,
  isLiveGalaxyWorld,
  isQueuedUserWorld,
  isForbiddenSubmission,
} from '../data/contest';
import { getUserStatusConfig, getMobileHeaderRoleConfig } from '../utils/statusPill';
import {
  isFoundingPioneerPlanet,
  isPioneerPlanet,
  isVipPioneerPlanet,
  isPreLaunch,
  getStoredSectorClaim,
  SectorClaimRecord,
  isOdiFounderAccount,
  isVipAccount,
  triggerMemberPassCheckout,
  triggerWorldPassCheckout,
  navigateToComicEdition,
} from '../utils/pioneer';
import { PlanetDossierModal } from './PlanetDossierModal';
import { VisualizerPlayerModal } from './VisualizerPlayerModal';
import { EnvironmentShortsSection } from './EnvironmentShortsSection';
import { ENVIRONMENT_SHORTS_COUNTS } from '../data/environmentShorts';
import { MyAssetsMasterCarousel } from './MyAssetsMasterCarousel';
import { WorldReleaseStatusBanner } from './WorldReleaseStatusBanner';
import { PlanetCardStarfield } from './PlanetCardStarfield';
import { TwoColumnPricingSection } from './TwoColumnPricingSection';
import { WorldResponsiveImage } from './WorldResponsiveImage';
import { deriveCanonicalEditionNumber } from '../utils/worldCanonical';
import {
  preloadPioneerHeroThumbnails,
  prewarmWorldThumbnails,
  prewarmWorldDossierMedia,
  prewarmGalaxyNavigator,
} from '../data/pioneerWorldAssets';
import {
  BINGAA_PDF_URL,
  BINGAA_PDF_FILENAME,
  BINGAA_COVER_URL,
  BINGAA_COVER_FILENAME,
  deriveEditionNumber,
  downloadCertificatePng,
  normalizePassId,
  useCertificate,
  getMasterCertificate,
  BingaaCertificate,
} from '../utils/certificate';
import { CertificateOfAuthenticity } from './CertificateOfAuthenticity';
import { isFounderEmail } from '../lib/vipTokens';
import { scrollToVisualizerHub, isBuyComicUrl, normalizeBuyComicUrl, scrollToBuyComic } from '../utils/scroll';

// pdf.js is heavy — only fetch the reader chunk when a verified holder opens the comic
const BingaaComicReader = lazy(() => import('./BingaaComicReader'));

export const FOUNDING_PASS_ID = 'AKN-VIP-2027-X0914';
export const MEMBERSHIP_LAUNCH_DATE = new Date('2027-01-09T00:00:00Z');
export const isMembershipLaunchLocked = false;

export interface VisualizerTrack {
  id: string;
  title: string;
  code: string;
  defaultUnlocked?: boolean;
  artworkUrl?: string;
  videoUrl?: string;
  audioOnly?: boolean;
  comingSoon?: boolean;
}

export const DN_VIDEO_URL = '/videos/dn-loop-web.mp4';
export const DONT_NEED_VIDEO_URL = '/videos/dn-loop-web.mp4';
export const DN_LOOP_POSTER_URL = '/videos/dn-loop-poster.webp';
export const BINGAA_LOOP_VIDEO_URL = bingaaLoopVideo || '/videos/Bingaaloop.mp4';

const VISUALIZER_TRACKS: VisualizerTrack[] = [
  {
    id: '01',
    title: "Don't Need",
    code: 'DONTNEED',
    defaultUnlocked: true,
    artworkUrl: DN_LOOP_POSTER_URL,
    videoUrl: DN_VIDEO_URL,
  },
  {
    id: '02',
    title: "Bingäa",
    code: 'BINGAA',
    defaultUnlocked: true,
    artworkUrl: bingaaLoopPoster,
    videoUrl: BINGAA_LOOP_VIDEO_URL,
  },
  { id: '03', title: "Could Forget", code: 'COULDFORGET' },
  { id: '04', title: "Why", code: 'WHY' },
  { id: '05', title: "Know Me", code: 'KNOWME', audioOnly: true },
  { id: '06', title: "Hurry", code: 'HURRY', comingSoon: true },
  { id: '07', title: "Bingäa II", code: 'BIGNAA2', comingSoon: true },
  { id: '08', title: "Everyday", code: 'EVERYDAY', comingSoon: true },
  { id: '09', title: "Yea Yeah Yeah", code: 'YEAYEAHYEAH', comingSoon: true },
  { id: '10', title: "Sideways", code: 'SIDEWAYS', comingSoon: true },
  { id: '11', title: "Goodbye", code: 'GOODBYE', comingSoon: true },
];

const PLAYABLE_VISUALIZER_TRACKS = VISUALIZER_TRACKS.filter((t) => !t.comingSoon);

export interface PerkModule {
  id: string;
  number: string;
  category: string;
  title: string;
  bullets: string[];
  icon: React.ElementType;
}

const PERK_MODULES: PerkModule[] = [
  {
    id: 'animation',
    number: '01',
    category: 'ANIMATION & 4K',
    title: 'Animation & 3D Cinematic Early Access',
    bullets: [
      '48-Hour Early Access to new episodes & visualizers',
      'Raw storyboards & 3D pipeline breakdowns',
      'AI & Animation prompt frameworks',
    ],
    icon: Film,
  },
  {
    id: 'vault',
    number: '02',
    category: 'MUSIC & SOUND',
    title: 'Unreleased Music Vault & DAW Templates',
    bullets: [
      'Unreleased tracks & VIP audio masters',
      'Downloadable DAW project templates',
    ],
    icon: Radio,
  },
  {
    id: 'governance',
    number: '03',
    category: 'LORE & COMMUNITY',
    title: 'Äkinoya Worldbuilding, Lore & Governance',
    bullets: [
      'Deep lore articles & concept art expansions',
      'Direct governance voting on lore decisions',
      'Exclusive behind-the-scenes production logs',
    ],
    icon: Vote,
  },
  {
    id: 'drops',
    number: '04',
    category: 'ASSETS & DROPS',
    title: 'Exclusive 4K Assets & Merch Drops',
    bullets: [
      'High-res 4K wallpapers for desktop & mobile',
      'Downloadable project blueprints & digital asset bundles',
      'Merch whitelist priority & discounts',
    ],
    icon: Package,
  },
];

interface UnlockedExperienceProps {
  onLockPortal: () => void;
  onToggleViewMode: (mode: 'orbit' | 'surface') => void;
  currentViewMode: 'orbit' | 'surface';
  onNavigateToVerify?: (tokenId?: string) => void;
  isVip?: boolean;
  onNavigateToPassport?: () => void;
  onNavigateToContest?: () => void;
  onNavigateToGalaxy?: (planetId?: string, from?: string) => void;
  onNavigateToCommunity?: () => void;
}

export const UnlockedExperience: React.FC<UnlockedExperienceProps> = ({
  onLockPortal,
  onToggleViewMode,
  currentViewMode,
  onNavigateToVerify,
  isVip = false,
  onNavigateToPassport,
  onNavigateToContest,
  onNavigateToGalaxy,
  onNavigateToCommunity,
}) => {
  const [activeTab, setActiveTab] = useState<'pass' | 'edition' | 'my-world' | 'assets'>(() => {
    if (typeof window !== 'undefined') {
      if (isBuyComicUrl()) {
        return 'pass';
      }
      const path = window.location.pathname.toLowerCase();
      if (path === '/my-world' || path.startsWith('/my-world')) {
        return 'my-world';
      }

      const params = new URLSearchParams(window.location.search);
      const hash = window.location.hash.toLowerCase().replace('#', '');
      const savedTab = sessionStorage.getItem('akinoya_portal_active_tab') as any;
      const savedSubview = sessionStorage.getItem('akinoya_portal_pass_subview');

      const explicitTab = params.get('tab') || hash;
      if (explicitTab === 'assets') {
        sessionStorage.removeItem('akinoya_portal_pass_subview');
        return 'assets';
      }
      if (explicitTab === 'my-world') {
        sessionStorage.removeItem('akinoya_portal_pass_subview');
        return 'my-world';
      }
      if (explicitTab === 'edition' || explicitTab === 'comic') {
        sessionStorage.removeItem('akinoya_portal_pass_subview');
        return 'edition';
      }

      if (
        params.get('subview') === 'hub' ||
        params.get('tab') === 'visualizers' ||
        params.get('tab') === 'visualizer-hub' ||
        hash === 'visualizer-hub' ||
        hash === 'visualizers' ||
        (savedSubview === 'hub' && (!savedTab || savedTab === 'pass'))
      ) {
        return 'pass';
      }

      const candidate = explicitTab || savedTab;
      if (candidate === 'pass' || candidate === 'pass-perks') return 'pass';
      if (candidate === 'assets') return 'assets';
      if (candidate === 'edition' || candidate === 'comic') return 'edition';
      if (candidate === 'my-world') return 'my-world';
    }
    return 'pass';
  });

  const [visualizerHubTab, setVisualizerHubTab] = useState<'project' | 'environment'>('project');
  const [isSequentialProjectPlay, setIsSequentialProjectPlay] = useState<boolean>(false);

  const [passSubView, setPassSubView] = useState<'overview' | 'hub'>(() => {
    if (typeof window !== 'undefined') {
      if (isBuyComicUrl()) {
        return 'overview';
      }
      const params = new URLSearchParams(window.location.search);
      const hash = window.location.hash.toLowerCase().replace('#', '');
      const savedTab = sessionStorage.getItem('akinoya_portal_active_tab');
      const savedSubview = sessionStorage.getItem('akinoya_portal_pass_subview');
      const explicitTab = params.get('tab') || hash;
      if (
        explicitTab === 'assets' ||
        explicitTab === 'my-world' ||
        explicitTab === 'edition' ||
        explicitTab === 'comic'
      ) {
        return 'overview';
      }
      if (
        params.get('subview') === 'hub' ||
        params.get('tab') === 'visualizers' ||
        params.get('tab') === 'visualizer-hub' ||
        hash === 'visualizer-hub' ||
        hash === 'visualizers' ||
        (savedSubview === 'hub' && (!savedTab || savedTab === 'pass'))
      ) {
        return 'hub';
      }
    }
    return 'overview';
  });

  useEffect(() => {
    if (typeof window !== 'undefined') {
      sessionStorage.setItem('akinoya_portal_pass_subview', passSubView);
      try {
        const url = new URL(window.location.href);
        if (passSubView === 'hub') {
          url.searchParams.set('subview', 'hub');
          url.hash = 'visualizer-hub';
          localStorage.setItem('akinoya_public_unlocked', 'true');
          sessionStorage.setItem('akinoya_public_unlocked', 'true');
          sessionStorage.setItem('akinoya_visualizers_unlocked', 'true');
        } else {
          url.searchParams.delete('subview');
          if (url.hash === '#visualizer-hub' || url.hash === '#visualizers') {
            url.hash = activeTab;
          }
        }
        window.history.replaceState(null, '', url.toString());
      } catch {}
    }
  }, [passSubView, activeTab]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      sessionStorage.setItem('akinoya_portal_active_tab', activeTab);
      try {
        const currentHash = window.location.hash.toLowerCase().replace('#', '');
        if (passSubView === 'hub') {
          const url = new URL(window.location.href);
          url.searchParams.set('subview', 'hub');
          url.hash = 'visualizer-hub';
          window.history.replaceState(null, '', url.toString());
        } else if (
          currentHash !== activeTab &&
          currentHash !== 'visualizer-hub' &&
          currentHash !== 'visualizers' &&
          !(activeTab === 'pass' && currentHash === 'buy-comic')
        ) {
          const url = new URL(window.location.href);
          url.hash = activeTab;
          window.history.replaceState(null, '', url.toString());
        }
      } catch {}
    }
  }, [activeTab, passSubView]);

  // Force scroll position to top (y = 0) on mount — unless landing directly on #buy-comic
  useEffect(() => {
    if (typeof window === 'undefined') return;

    if ('scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual';
    }

    try {
      sessionStorage.removeItem('akinoya_portal_scroll_y');
      sessionStorage.removeItem('akinoya_scroll_to_visualizer_archive');
    } catch {}

    if (isBuyComicUrl()) {
      normalizeBuyComicUrl();
      scrollToBuyComic(true, 100);
      return;
    }

    const resetTop = () => {
      window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;
    };

    resetTop();
    const rafId = window.requestAnimationFrame(resetTop);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  const { user, isVip: authIsVip, profile, role, isAuthenticated, openAuthModal } = useAuth();
  const authHolderName = profile?.first_name ? `${profile.first_name}${profile.last_name ? ' ' + profile.last_name : ''}` : profile?.full_name || null;
  const userEmail = (user?.email || profile?.email || '').toLowerCase().trim();
  const isOdiUser = isFounderEmail(userEmail);
  const isEstherUser = userEmail === 'estherphilippen@msn.com' || Boolean(authHolderName && authHolderName.toLowerCase().includes('esther'));

  const [userDossier, setUserDossier] = useState<PlanetSubmission | null>(null);
  const [browsedWorldDossier, setBrowsedWorldDossier] = useState<PlanetSubmission | null>(null);
  const [claimedSector, setClaimedSector] = useState<SectorClaimRecord | null>(() => getStoredSectorClaim());
  const [selectedDossierModal, setSelectedDossierModal] = useState<PlanetSubmission | null>(null);
  const [isCopiedDossierLink, setIsCopiedDossierLink] = useState(false);

  const [allCommunityPlanets, setAllCommunityPlanets] = useState<PlanetSubmission[]>(() =>
    getStoredPlanetSubmissions().sort((a, b) => (b.votesCount || 0) - (a.votesCount || 0))
  );

  useEffect(() => {
    // Purge any legacy 'zephyria' mock keys/values across localStorage & sessionStorage
    if (typeof window !== 'undefined') {
      try {
        const testKeys = ['sillow_claimed_sector', 'akinoya_claimed_world', 'akinoya_own_created_planet_id'];
        for (const k of testKeys) {
          const val = localStorage.getItem(k) || sessionStorage.getItem(k);
          if (val && val.toLowerCase().includes('zephyria')) {
            localStorage.removeItem(k);
            sessionStorage.removeItem(k);
          }
        }
        for (let i = localStorage.length - 1; i >= 0; i--) {
          const key = localStorage.key(i);
          if (key) {
            const val = localStorage.getItem(key) || '';
            if (key.toLowerCase().includes('zephyria') || val.toLowerCase().includes('zephyria')) {
              localStorage.removeItem(key);
            }
          }
        }
      } catch {}
    }

    const syncUserWorldState = () => {
      const claim = getStoredSectorClaim();
      setClaimedSector(claim);
      const userId = user?.id || profile?.id;
      const email = user?.email || profile?.email;
      const emailNorm = (email || '').toLowerCase().trim();
      const userIdNorm = (userId || '').toLowerCase().trim();
      const storedList = getStoredPlanetSubmissions();
      const userDisplayName = profile?.full_name || profile?.first_name || '';

      // Check if user has an existing submission or custom created planet (strictly account-bound)
      let localMatch = getUserContestSubmission(userId, email, userDisplayName);

      // Check profile claimed sector
      if (!localMatch && profile?.claimed_sector) {
        const sector = profile.claimed_sector.trim().toLowerCase();
        localMatch =
          storedList.find(
            (p) =>
              p.planetName &&
              p.planetName.toLowerCase() === sector &&
              !isForbiddenSubmission(p)
          ) || null;
      }

      // If no direct submission yet, but user has an active sector claim (e.g. Hout or Aethelgard)
      if (
        !localMatch &&
        claim &&
        claim.sectorName &&
        claim.sectorName.toLowerCase() !== 'ämlemi' &&
        claim.sectorName.toLowerCase() !== 'amlemi' &&
        !claim.sectorName.toLowerCase().includes('zephyria')
      ) {
        // Look up by claimed sector name in stored submissions
        localMatch =
          storedList.find(
            (p) =>
              p.planetName &&
              p.planetName.toLowerCase() === claim.sectorName.toLowerCase() &&
              !CURATED_GALAXY_WORLD_IDS.has(p.id)
          ) || null;

        // If not yet in stored submissions, construct the user's claimed pioneer world immediately
        if (!localMatch) {
          const derivedName = profile?.first_name
            ? `${profile.first_name}${profile.last_name ? ' ' + profile.last_name : ''}`
            : profile?.full_name || (email ? email.split('@')[0] : 'Pioneer Architect');

          localMatch = {
            id: `PLN-CLAIM-${claim.sectorName.toLowerCase().replace(/[^a-z0-9]/g, '-')}`,
            userId: userId || 'user-pioneer',
            authorName: derivedName,
            authorUsername: profile?.username || derivedName,
            authorEmail: email || claim.holderEmail,
            authorAvatarGradient: 'from-amber-400 via-yellow-500 to-amber-700',
            planetName: claim.sectorName,
            atmosphere: `Atmospheric calibration in progress for ${claim.sectorName}`,
            flora: `Native biome: ${claim.biome}`,
            fauna: 'Indigenous biodiversity cataloging queued',
            sonicVibe: 'Ambient harmonic resonance',
            visualAesthetic: `${claim.biome} frontier`,
            landmark: `${claim.sectorName} Prime Monument`,
            biome: claim.biome,
            sectorName: claim.sectorName,
            sectorId: claim.coordinates || 'SECTOR AKN-01',
            additionalNotes: '',
            generatedLore: `Official planetary dossier archive registered for ${claim.sectorName}. Terrain and environmental envelope assigned to ${claim.biome}.`,
            futurePromise: 'Pioneer frontier reserved for launch.',
            isPioneer: true,
            isVipPioneer: isVipMode,
            pioneerBadge: claim.pioneerBadge || (isVipMode ? 'VIP PIONEER · ARCHIVE' : 'PIONEER MEMBER · ARCHIVE'),
            videoUrl: '',
            videoStatus: 'QUEUED_PENDING',
            sfxAudioUrl: '',
            sfxStatus: 'QUEUED_PENDING',
            renders: {
              hero: '',
              flora: '',
              fauna: '',
              atmosphere: '',
              landmark: '',
              ecosystem: '',
            },
            votesCount: 1,
            hasVoted: false,
            status: 'QUEUED',
            createdAt: claim.claimedAt || new Date().toISOString().split('T')[0],
            votingDeadline: 'June 30, 2027',
          };
        }
      }

      if (
        localMatch &&
        !isForbiddenSubmission(localMatch) &&
        !localMatch.planetName?.toLowerCase().includes('zephyria') &&
        !localMatch.id?.toLowerCase().includes('zephyria')
      ) {
        setUserDossier(localMatch);
      } else if (userId || email) {
        fetchUserContestSubmission(userId, email, userDisplayName).then((sub) => {
          if (
            sub &&
            !isForbiddenSubmission(sub) &&
            !sub.planetName?.toLowerCase().includes('zephyria') &&
            !sub.id?.toLowerCase().includes('zephyria')
          ) {
            setUserDossier(sub);
          } else {
            // Only fall back to a local custom planet if it was explicitly created by this user account on this device
            const ownCreatedId =
              typeof window !== 'undefined'
                ? (emailNorm &&
                    (localStorage.getItem(`akinoya_own_created_planet_id_${emailNorm}`) ||
                      sessionStorage.getItem(`akinoya_own_created_planet_id_${emailNorm}`))) ||
                  (userIdNorm &&
                    (localStorage.getItem(`akinoya_own_created_planet_id_${userIdNorm}`) ||
                      sessionStorage.getItem(`akinoya_own_created_planet_id_${userIdNorm}`)))
                : null;
            const ownLocal = ownCreatedId
              ? storedList.find(
                  (p) =>
                    p.id === ownCreatedId &&
                    !isLiveGalaxyWorld(p) &&
                    !isForbiddenSubmission(p) &&
                    !p.planetName?.toLowerCase().includes('zephyria')
                )
              : undefined;
            if (ownLocal) {
              setUserDossier(ownLocal);
            } else if (emailNorm && isFounderEmail(emailNorm)) {
              const amlemi = storedList.find(
                (p) =>
                  (p.id === 'planet-amlemi-genesis-01' || p.planetName === 'Ämlemi') &&
                  !isForbiddenSubmission(p)
              );
              if (amlemi) setUserDossier(amlemi);
            } else {
              setUserDossier(null);
            }
          }
        });
      } else {
        // Unauthenticated / VIP pass session without user account: only match a world explicitly created on this browser
        const ownCreatedId =
          typeof window !== 'undefined'
            ? sessionStorage.getItem('akinoya_own_created_planet_id') ||
              localStorage.getItem('akinoya_own_created_planet_id')
            : null;
        if (ownCreatedId && !ownCreatedId.toLowerCase().includes('zephyria')) {
          const ownLocal = storedList.find(
            (p) =>
              p.id === ownCreatedId &&
              !CURATED_GALAXY_WORLD_IDS.has(p.id) &&
              !isLiveGalaxyWorld(p) &&
              !isForbiddenSubmission(p)
          );
          if (ownLocal) {
            setUserDossier(ownLocal);
            return;
          }
        }
        const amlemi = storedList.find(
          (p) =>
            (p.id === 'planet-amlemi-genesis-01' || p.planetName === 'Ämlemi') &&
            !isForbiddenSubmission(p)
        );
        if (amlemi && typeof window !== 'undefined') {
          const storedToken =
            localStorage.getItem('akinoya_patron_token') ||
            sessionStorage.getItem('akinoya_patron_token');
          if (storedToken === FOUNDING_PASS_ID) {
            setUserDossier(amlemi);
            return;
          }
        }
        setUserDossier(null);
      }
    };

    syncUserWorldState();

    if (typeof window !== 'undefined') {
      window.addEventListener('akinoya-sector-claimed', syncUserWorldState);
      window.addEventListener('akinoya_planet_submissions_updated', syncUserWorldState);
      return () => {
        window.removeEventListener('akinoya-sector-claimed', syncUserWorldState);
        window.removeEventListener('akinoya_planet_submissions_updated', syncUserWorldState);
      };
    }
  }, [user?.id, profile?.id, user?.email, profile?.email]);

  useEffect(() => {
    fetchPlanetSubmissions(user?.id, user?.email).then((fresh) => {
      if (fresh && fresh.length > 0) {
        setAllCommunityPlanets([...fresh].sort((a, b) => (b.votesCount || 0) - (a.votesCount || 0)));
      }
    });

    const unsubscribe = subscribeToPlanetSubmissions((fresh) => {
      if (fresh && fresh.length > 0) {
        setAllCommunityPlanets([...fresh].sort((a, b) => (b.votesCount || 0) - (a.votesCount || 0)));
      }
    });

    return () => unsubscribe();
  }, [user?.id, user?.email]);

  const amlemiBenchmarkDossier = useMemo(() => {
    return (
      allCommunityPlanets.find(
        (p) =>
          (p.id === 'planet-amlemi-genesis-01' || p.planetName === 'Ämlemi') &&
          !isForbiddenSubmission(p)
      ) ||
      getStoredPlanetSubmissions().find(
        (p) =>
          (p.id === 'planet-amlemi-genesis-01' || p.planetName === 'Ämlemi') &&
          !isForbiddenSubmission(p)
      ) ||
      INITIAL_SUBMISSIONS[0]
    );
  }, [allCommunityPlanets]);

  // User's strictly account-bound planet dossier (always fetched/bound for My Assets)
  const accountBoundDossier = useMemo<PlanetSubmission>(() => {
    // 1. Esther Philippen's account -> Felix (#02 Pioneer)
    if (isEstherUser) {
      const felix = allCommunityPlanets.find(
        (p) =>
          (p.id === 'planet-felix-test-01' || p.id === 'planet-felix-vip-02' || p.planetName === 'Felix') &&
          !isForbiddenSubmission(p)
      ) || INITIAL_SUBMISSIONS.find(
        (p) => p.id === 'planet-felix-test-01' || p.planetName === 'Felix'
      );
      if (felix) return felix;
    }

    // 2. Logged-in user's custom created/submitted world
    if (
      userDossier &&
      !isForbiddenSubmission(userDossier) &&
      userDossier.planetName?.toLowerCase() !== 'zephyria' &&
      !userDossier.planetName?.toLowerCase().includes('zephyria') &&
      !userDossier.id?.toLowerCase().includes('zephyria')
    ) {
      return userDossier;
    }

    // 3. Odi Selis / Founding Benchmark -> Ämlemi (#01 Founding Benchmark)
    return amlemiBenchmarkDossier;
  }, [isEstherUser, userDossier, allCommunityPlanets, amlemiBenchmarkDossier]);

  // Pioneer Worlds browsing dossier (strictly for browsing/swiping without modifying accountBoundDossier)
  const activeBrowseDossier = useMemo<PlanetSubmission>(() => {
    if (
      browsedWorldDossier &&
      !isForbiddenSubmission(browsedWorldDossier) &&
      browsedWorldDossier.planetName?.toLowerCase() !== 'zephyria'
    ) {
      return browsedWorldDossier;
    }
    return INITIAL_SUBMISSIONS[0] || amlemiBenchmarkDossier;
  }, [browsedWorldDossier, amlemiBenchmarkDossier]);

  // Active dossier for the Pioneer Worlds browser
  const activeWorldDossier = activeBrowseDossier;

  // Determine whether the current user/account has actively completed creating/minting a world
  // Note: Having a VIP-pass alone or starting Step 0 sector claim does NOT count until world creation completes.
  const hasUserCreatedWorld = useMemo(() => {
    const emailNorm = (user?.email || profile?.email || '').toLowerCase().trim();
    const userIdNorm = (user?.id || profile?.id || '').toLowerCase().trim();
    if (
      userDossier &&
      userDossier.id !== 'planet-amlemi-genesis-01' &&
      userDossier.planetName.toLowerCase().trim() !== 'ämlemi' &&
      userDossier.planetName.toLowerCase().trim() !== 'amlemi'
    ) {
      return true;
    }
    if (profile?.has_submitted_contest || profile?.contest_submission_id) {
      return true;
    }
    if (typeof window !== 'undefined') {
      const accountKey = emailNorm || userIdNorm;
      if (accountKey) {
        if (
          localStorage.getItem(`user_generation_claimed_${accountKey}`) === 'true' ||
          Boolean(localStorage.getItem(`akinoya_own_created_planet_id_${accountKey}`)) ||
          Boolean(sessionStorage.getItem(`akinoya_own_created_planet_id_${accountKey}`))
        ) {
          return true;
        }
      }
    }
    return false;
  }, [
    userDossier,
    profile?.has_submitted_contest,
    profile?.contest_submission_id,
    profile?.email,
    profile?.id,
    user?.email,
    user?.id,
  ]);

  const isGuestWorldSimulation = !hasUserCreatedWorld && !isOdiUser && !isEstherUser;

  // Master Check: Determine whether the logged-in user (such as Odi as worldbuilder/maker and other VIP pioneers)
  // has claimed a world (user.hasClaimedWorld === true or equivalent status).
  // If claimed/created, the "Explore The 5 Pioneer Worlds" promo widget is completely hidden from their dashboard.
  const hasUserClaimedWorld = useMemo(() => {
    // 1. Explicit hasClaimedWorld boolean flags on user / profile / metadata
    if (
      (user as any)?.hasClaimedWorld === true ||
      (profile as any)?.hasClaimedWorld === true ||
      (user as any)?.has_claimed_world === true ||
      (profile as any)?.has_claimed_world === true ||
      Boolean((user as any)?.claimedWorld) ||
      Boolean((user as any)?.claimed_world) ||
      Boolean((profile as any)?.claimed_world) ||
      Boolean((user?.user_metadata as any)?.hasClaimedWorld) ||
      Boolean((user?.user_metadata as any)?.has_claimed_world) ||
      Boolean((user?.app_metadata as any)?.hasClaimedWorld) ||
      Boolean((user?.app_metadata as any)?.has_claimed_world) ||
      Boolean((user as any)?.created_planet_id || (profile as any)?.created_planet_id)
    ) {
      return true;
    }

    const emailNorm = (user?.email || profile?.email || '').toLowerCase().trim();
    const userIdNorm = (user?.id || profile?.id || '').toLowerCase().trim();

    // 2. Founder / Maker accounts (such as Odi as worldbuilder/maker)
    if (
      (emailNorm && isFounderEmail(emailNorm)) ||
      isOdiFounderAccount({
        email: emailNorm,
        userId: userIdNorm,
        name: profile?.full_name || (user?.user_metadata as any)?.full_name,
        username: profile?.username || (user?.user_metadata as any)?.username,
      })
    ) {
      return true;
    }

    // 3. User has a custom or claimed world dossier
    if (
      userDossier &&
      (userDossier.id !== 'planet-amlemi-genesis-01' ||
        userDossier.planetName?.toLowerCase().trim() !== 'ämlemi' ||
        Boolean((userDossier as any).claimedBy) ||
        Boolean(userDossier.authorEmail))
    ) {
      return true;
    }

    // 4. Stored or active sector claim (e.g. Aethelgard or Hout)
    if (Boolean(claimedSector) || Boolean(getStoredSectorClaim())) {
      return true;
    }

    // 5. Contest submission / world creation in database profile
    if (Boolean(profile?.has_submitted_contest) || Boolean(profile?.contest_submission_id)) {
      return true;
    }

    // 6. Account or browser storage records indicating world generation / claim
    if (typeof window !== 'undefined') {
      if (
        localStorage.getItem('sillow_claimed_sector') ||
        localStorage.getItem('akinoya_claimed_world') === 'true' ||
        Boolean(localStorage.getItem('akinoya_own_created_planet_id')) ||
        Boolean(sessionStorage.getItem('akinoya_own_created_planet_id'))
      ) {
        return true;
      }
      const accountKey = emailNorm || userIdNorm;
      if (accountKey) {
        if (
          localStorage.getItem(`user_generation_claimed_${accountKey}`) === 'true' ||
          localStorage.getItem(`akinoya_claimed_world_${accountKey}`) === 'true' ||
          Boolean(localStorage.getItem(`akinoya_own_created_planet_id_${accountKey}`)) ||
          Boolean(sessionStorage.getItem(`akinoya_own_created_planet_id_${accountKey}`))
        ) {
          return true;
        }
      }
    }

    // 7. hasUserCreatedWorld evaluated
    if (hasUserCreatedWorld) {
      return true;
    }

    return false;
  }, [user, profile, userDossier, claimedSector, hasUserCreatedWorld]);

  // Newly registered / custom generated worlds beyond the 5 Pioneer Worlds: queued until January 9, 2027 release.
  // The 5 Pioneer Worlds (Ämlemi, Felix, Ankrau, Florium, Sepplon) NEVER show the loading/reveal status text.
  const isQueuedWorld = useMemo(() => {
    // If the user has a dossier and it is one of the 5 Pioneer Worlds, never show the loading banner
    if (userDossier && isLiveGalaxyWorld(userDossier)) {
      return false;
    }
    // If the active dossier is one of the 5 Pioneer Worlds and the user has not created a custom non-pioneer world, exclude it
    if (activeWorldDossier && isLiveGalaxyWorld(activeWorldDossier) && !userDossier) {
      const emailNorm = (user?.email || profile?.email || '').toLowerCase().trim();
      const INITIAL_FIVE_PIONEER_EMAILS = new Set([
        'odin@sillow.be',
        'sillow_nft@hotmail.com',
        'felix@sillow.be',
        'nathanael@sillow.be',
        'florian@sillow.be',
        'seppe@sillow.be',
      ]);
      if (!hasUserCreatedWorld || INITIAL_FIVE_PIONEER_EMAILS.has(emailNorm)) {
        return false;
      }
    }
    if (userDossier && !isLiveGalaxyWorld(userDossier)) {
      return true;
    }
    if (hasUserCreatedWorld && !userDossier) {
      return true;
    }
    return (
      !isGuestWorldSimulation &&
      Boolean(activeWorldDossier) &&
      !isLiveGalaxyWorld(activeWorldDossier) &&
      (isQueuedUserWorld(activeWorldDossier) ||
        activeWorldDossier.status === 'QUEUED' ||
        Boolean((activeWorldDossier as any).isWaitlist))
    );
  }, [hasUserCreatedWorld, isGuestWorldSimulation, activeWorldDossier, userDossier, user?.email, profile?.email]);

  const amlemiPhotoCards = useMemo(() => {
    return activeWorldDossier ? getPlanetPhotoCards(activeWorldDossier) : [];
  }, [activeWorldDossier]);

  const amlemiThumbnailUrl = useMemo(() => {
    return (
      amlemiPhotoCards[0]?.url ||
      activeWorldDossier?.renders?.hero ||
      activeWorldDossier?.renders?.['01_main'] ||
      amlemiOrbitalImg
    );
  }, [amlemiPhotoCards, activeWorldDossier?.renders]);

  // Preload & pre-warm above-the-fold Pioneer World thumbnails & active dossier media when Worlds view is open
  useEffect(() => {
    if (activeTab !== 'my-world') return;
    preloadPioneerHeroThumbnails();
    prewarmWorldThumbnails(undefined, true);
    if (activeWorldDossier) {
      prewarmWorldDossierMedia(activeWorldDossier, { includeAdjacent: true });
    }
  }, [activeTab, activeWorldDossier]);

  const handleVoteUserDossier = async () => {
    const targetDossier = activeWorldDossier;
    if (!targetDossier) return;
    soundManager.playTone(740, 0.06);
    const userEmail = (user?.email || profile?.email || '').trim().toLowerCase();
    const userUsername = profile?.username || user?.user_metadata?.username || user?.user_metadata?.full_name || '';
    const res = await togglePlanetSubmissionVote(targetDossier.id, user?.id, userEmail, userUsername);
    if (!res.success && res.error) {
      soundManager.playError();
      alert(res.error);
      return;
    }
    if (res.success) {
      if (userDossier && userDossier.id === targetDossier.id) {
        setUserDossier((prev) => (prev ? { ...prev, votesCount: res.newVotesCount, hasVoted: res.hasVoted } : null));
      }
      setAllCommunityPlanets((prev) =>
        prev
          .map((p) => (p.id === targetDossier.id ? { ...p, votesCount: res.newVotesCount, hasVoted: res.hasVoted } : p))
          .sort((a, b) => (b.votesCount || 0) - (a.votesCount || 0))
      );
    }
  };

  const handleShareDossier = () => {
    soundManager.playTone(600, 0.04);
    const targetDossier = activeWorldDossier;
    if (typeof window !== 'undefined' && targetDossier) {
      const shareUrl = `${window.location.origin}/contest?planet=${targetDossier.id}`;
      navigator.clipboard.writeText(shareUrl);
      setIsCopiedDossierLink(true);
      setTimeout(() => setIsCopiedDossierLink(false), 2500);
    }
  };

  const sortedCommunityPlanets = useMemo(() => {
    return [...allCommunityPlanets].sort((a, b) => (b.votesCount || 0) - (a.votesCount || 0));
  }, [allCommunityPlanets]);

  // Unified browsable Pioneer + live approved worlds list:
  // Preserves the 5 founding Pioneer worlds (#01-#05) first with live vote telemetry,
  // and automatically appends newly approved live worlds (#06+) in identical template cards.
  const browsableWorldsList = useMemo<PlanetSubmission[]>(() => {
    const byId = new Map<string, PlanetSubmission>();
    for (const p of allCommunityPlanets) {
      if (p && p.id && !isForbiddenSubmission(p)) {
        byId.set(p.id, p);
      }
    }
    const basePioneers = INITIAL_SUBMISSIONS.slice(0, 5).map((initSub) => byId.get(initSub.id) || initSub);
    const pioneerIds = new Set(basePioneers.map((p) => p.id));

    const extraLiveWorlds = allCommunityPlanets
      .filter(
        (p) =>
          p &&
          p.id &&
          !pioneerIds.has(p.id) &&
          !isForbiddenSubmission(p) &&
          isLiveGalaxyWorld(p) &&
          !p.planetName?.toLowerCase().includes('zephyria')
      )
      .sort(
        (a, b) =>
          deriveCanonicalEditionNumber(a, allCommunityPlanets) -
          deriveCanonicalEditionNumber(b, allCommunityPlanets)
      );

    return [...basePioneers, ...extraLiveWorlds];
  }, [allCommunityPlanets]);

  const planetRank = activeWorldDossier
    ? sortedCommunityPlanets.findIndex((p) => p.id === activeWorldDossier.id) + 1
    : 1;
  const accountBoundEditionRank = useMemo(
    () => deriveCanonicalEditionNumber(accountBoundDossier, allCommunityPlanets),
    [accountBoundDossier, allCommunityPlanets]
  );
  const selectedModalEditionRank = useMemo(
    () =>
      selectedDossierModal
        ? deriveCanonicalEditionNumber(selectedDossierModal, allCommunityPlanets)
        : undefined,
    [selectedDossierModal, allCommunityPlanets]
  );
  const isVipMode = Boolean(
    Boolean(user || profile) && (
      isVip ||
      authIsVip ||
      profile?.has_vip_pass === true ||
      profile?.is_vip === true ||
      role === 'VIP_GUEST' ||
      role === 'CREATOR' ||
      Boolean(profile?.vip_code_redeemed) ||
      isOdiUser ||
      (typeof window !== 'undefined' &&
        (Boolean(localStorage.getItem('akinoya_patron_token')) ||
         Boolean(sessionStorage.getItem('akinoya_patron_token')) ||
         Boolean(localStorage.getItem('sillow_vip_device_access') === 'true') ||
         Boolean(sessionStorage.getItem('akinoya_vip_unlocked') === 'true') ||
         Boolean(localStorage.getItem('sillow_vip_bound_token')) ||
         localStorage.getItem('akinoya_patron_role') === 'CREATOR' ||
         localStorage.getItem('akinoya_patron_role') === 'VIP_GUEST'))
    )
  );

  const statusConfig = getUserStatusConfig(
    isAuthenticated,
    user,
    profile,
    role,
    isVipMode || isVip || authIsVip
  );

  const mobileRoleConfig = useMemo(() => {
    return getMobileHeaderRoleConfig(
      isAuthenticated,
      user,
      profile,
      role,
      isVipMode || isVip || authIsVip,
      hasUserCreatedWorld
    );
  }, [isAuthenticated, user, profile, role, isVipMode, isVip, authIsVip, hasUserCreatedWorld]);

  // Listen for direct navigation to Visualizer Hub and Passperks Home
  useEffect(() => {
    const forceScrollTop = () => {
      if (typeof window === 'undefined') return;
      window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;
    };

    const handleOpenHub = () => {
      sessionStorage.setItem('akinoya_visualizers_unlocked', 'true');
      sessionStorage.setItem('akinoya_portal_pass_subview', 'hub');
      sessionStorage.setItem('akinoya_public_unlocked', 'true');
      localStorage.setItem('akinoya_public_unlocked', 'true');
      setActiveTab('pass');
      setPassSubView('hub');
      try {
        const url = new URL(window.location.href);
        url.searchParams.set('subview', 'hub');
        url.hash = 'visualizer-hub';
        window.history.replaceState(null, '', url.toString());
      } catch {}
      scrollToVisualizerHub(true);
    };

    const handleNavigatePassperksHome = () => {
      setActiveTab('pass');
      setPassSubView('overview');
      try {
        sessionStorage.setItem('akinoya_portal_active_tab', 'pass');
        sessionStorage.setItem('akinoya_portal_pass_subview', 'overview');
        sessionStorage.removeItem('akinoya_portal_scroll_y');
        sessionStorage.removeItem('akinoya_scroll_to_visualizer_archive');
        const url = new URL(window.location.href);
        url.searchParams.delete('subview');
        url.searchParams.delete('track');
        url.hash = 'pass';
        window.history.replaceState(null, '', url.toString());
      } catch {
        // ignore
      }
      forceScrollTop();
    };

    const handleScrollBuyComic = () => {
      try {
        sessionStorage.setItem('akinoya_portal_active_tab', 'pass');
        sessionStorage.setItem('akinoya_portal_pass_subview', 'overview');
        sessionStorage.removeItem('akinoya_portal_scroll_y');
      } catch {}
      normalizeBuyComicUrl();
      setActiveTab('pass');
      setPassSubView('overview');
      scrollToBuyComic(true, 80);
    };

    const checkUrlParams = () => {
      if (typeof window !== 'undefined') {
        const params = new URLSearchParams(window.location.search);
        const hash = window.location.hash.toLowerCase().replace('#', '');
        const savedSubview = sessionStorage.getItem('akinoya_portal_pass_subview');

        // Priority 00: Direct Comic Book card scroll links (/#buy-comic, /comic, /buy)
        if (isBuyComicUrl()) {
          handleScrollBuyComic();
          return;
        }

        // Priority 0: Comic-first funnel destination (/#edition or /#comic)
        if (params.get('tab') === 'edition' || hash === 'edition' || hash === 'comic') {
          try {
            sessionStorage.setItem('akinoya_portal_active_tab', 'edition');
            sessionStorage.removeItem('akinoya_portal_pass_subview');
          } catch {}
          setActiveTab('edition');
          forceScrollTop();
          return;
        }

        // Priority 0b: Direct /#pass always opens overview cleanly at top (y = 0) showing top bar, header & Visualizer Hub hero
        if (
          params.get('tab') === 'pass-perks' ||
          params.get('tab') === 'pass' ||
          hash === 'pass-perks' ||
          hash === 'pass'
        ) {
          try {
            sessionStorage.setItem('akinoya_portal_active_tab', 'pass');
            sessionStorage.setItem('akinoya_portal_pass_subview', 'overview');
          } catch {}
          setActiveTab('pass');
          setPassSubView('overview');
          forceScrollTop();
          return;
        }

        // Priority 1: Visualizer Hub retention on refresh & direct links (stay cleanly at top)
        if (
          params.get('subview') === 'hub' ||
          params.get('tab') === 'visualizers' ||
          params.get('tab') === 'visualizer-hub' ||
          hash === 'visualizer-hub' ||
          hash === 'visualizers' ||
          savedSubview === 'hub'
        ) {
          setActiveTab('pass');
          setPassSubView('hub');
          forceScrollTop();
          return;
        }

        const path = window.location.pathname.toLowerCase();
        if (path === '/my-world' || path.startsWith('/my-world')) {
          setActiveTab('my-world');
          forceScrollTop();
          return;
        }

        if (params.get('tab') === 'assets' || hash === 'assets') {
          setActiveTab('assets');
          forceScrollTop();
        } else if (params.get('tab') === 'my-world' || hash === 'my-world') {
          setActiveTab('my-world');
          forceScrollTop();
        }
      }
    };

    const handleNavigateEdition = () => {
      setActiveTab('edition');
      setPassSubView('overview');
      try {
        sessionStorage.setItem('akinoya_portal_active_tab', 'edition');
        sessionStorage.removeItem('akinoya_portal_pass_subview');
      } catch {}
      forceScrollTop();
    };

    const handleNavigateMyWorld = () => {
      setActiveTab('my-world');
      try {
        sessionStorage.setItem('akinoya_portal_active_tab', 'my-world');
      } catch {}
      forceScrollTop();
    };

    checkUrlParams();
    window.addEventListener('akinoya-open-visualizer-hub', handleOpenHub);
    window.addEventListener('akinoya-navigate-passperks-home', handleNavigatePassperksHome);
    window.addEventListener('akinoya-navigate-my-world', handleNavigateMyWorld);
    window.addEventListener('akinoya-navigate-edition', handleNavigateEdition);
    window.addEventListener('akinoya-scroll-buy-comic', handleScrollBuyComic);
    window.addEventListener('popstate', checkUrlParams);
    window.addEventListener('hashchange', checkUrlParams);
    return () => {
      window.removeEventListener('akinoya-open-visualizer-hub', handleOpenHub);
      window.removeEventListener('akinoya-navigate-passperks-home', handleNavigatePassperksHome);
      window.removeEventListener('akinoya-navigate-my-world', handleNavigateMyWorld);
      window.removeEventListener('akinoya-navigate-edition', handleNavigateEdition);
      window.removeEventListener('akinoya-scroll-buy-comic', handleScrollBuyComic);
      window.removeEventListener('popstate', checkUrlParams);
      window.removeEventListener('hashchange', checkUrlParams);
    };
  }, []);

  // Verified holder assets: active pass is the NFC-bound token for this device session
  const { nfcToken } = useVipAccess();

  // Default fallback pass: only Odi can fall back to FOUNDING_PASS_ID. Esther and other VIP guests fall back to AKN-VIP-2027-X001
  const defaultPassId = isOdiUser ? FOUNDING_PASS_ID : (isEstherUser ? 'AKN-VIP-2027-X001' : 'AKN-VIP-2027-X001');
  const rawCandidatePassId = isVipMode
    ? ((isValidPassId(nfcToken) ? nfcToken : null) ||
       profile?.vip_code_redeemed ||
       (typeof window !== 'undefined' ? (localStorage.getItem('akinoya_patron_token') || sessionStorage.getItem('akinoya_patron_token')) : null) ||
       defaultPassId)
    : null;
  const candidatePass = rawCandidatePassId && isValidPassId(rawCandidatePassId) ? normalizePassId(rawCandidatePassId) : defaultPassId;
  // Strictly prevent non-Odi users from inheriting Founder Pass (#0 / X0914)
  const activePassId = (!isOdiUser && (candidatePass === 'AKN-VIP-2027-X0914' || candidatePass === FOUNDING_PASS_ID))
    ? (isEstherUser ? 'AKN-VIP-2027-X001' : 'AKN-VIP-2027-X001')
    : candidatePass;

  const holderName = isVipMode
    ? (authHolderName || (isEstherUser ? 'Esther Philippen' : (isOdiUser ? 'Odi Selis' : useHolderName(activePassId) || 'Founding VIP Member')))
    : (authHolderName || 'Guest');
  const isMaster = isVipMode && isOdiUser && (activePassId === 'AKN-VIP-2027-X0914' || activePassId === FOUNDING_PASS_ID);
  const activeEditionNumber = isMaster ? 0 : deriveEditionNumber(activePassId);
  const isFoundersPass = isMaster;
  const foundersEditionLabel = 'Founders Pass (#0)';
  const editionDisplay = activeEditionNumber;
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isSubscribing, setIsSubscribing] = useState(false);

  const bingaaCertificate = useCertificate(activePassId);

  // Human Certification Protocol active: certified directly for VIP holders
  const activeCertificate: BingaaCertificate =
    bingaaCertificate && (isMaster ? bingaaCertificate.editionNumber === 0 : bingaaCertificate.editionNumber > 0)
      ? bingaaCertificate
      : (isMaster
        ? getMasterCertificate(holderName, user?.email || undefined)
        : {
            certificateId: `COA-BNG1-${String(activeEditionNumber).padStart(3, '0')}-VERIFIED`,
            title: 'Bingäa Issue #1 — Certificate of Authenticity',
            passId: activePassId,
            holderName: holderName || 'Founding VIP Member',
            holderEmail: user?.email || profile?.email || (isEstherUser ? 'estherphilippen@msn.com' : undefined),
            editionNumber: activeEditionNumber,
            editionTotal: TOTAL_EDITION_LIMIT,
            status: 'ACTIVE_VERIFIED',
            emailVerified: true,
            claimedAt: bingaaCertificate?.claimedAt || new Date().toISOString(),
            signatureAlgorithm: 'HMAC-SHA256-DETERMINISTIC',
            signature: 'Sillow Mill · Creative Syndicate',
          });

  const [showComicReader, setShowComicReader] = useState(false);
  const [showCoverPreview, setShowCoverPreview] = useState(false);
  const [isReserved, setIsReserved] = useState(false);
  const [waitlistEmail, setWaitlistEmail] = useState('');
  const [showWaitlistForm, setShowWaitlistForm] = useState(false);
  const [isSubmittingWaitlist, setIsSubmittingWaitlist] = useState(false);
  const [waitlistError, setWaitlistError] = useState<string | null>(null);
  const [isWaitlistSubmitted, setIsWaitlistSubmitted] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return Boolean(localStorage.getItem('akinoya_wave2_waitlist_subscribed'));
  });
  const [rotateX, setRotateX] = useState(0);
  const [rotateY, setRotateY] = useState(0);
  // Detect touch-only devices — tilt is disabled to keep pan-y scrolling smooth
  const [isTouchDevice, setIsTouchDevice] = useState(false);
  useEffect(() => {
    setIsTouchDevice(window.matchMedia('(hover: none)').matches);
  }, []);

  // 4 VIP Entitlements independent state
  const [perkInputs, setPerkInputs] = useState<Record<string, string>>({
    animation: '',
    vault: '',
    governance: '',
    drops: '',
  });

  const [perkSubmitted, setPerkSubmitted] = useState<Record<string, boolean>>(() => {
    if (typeof window === 'undefined') return {};
    try {
      const saved = sessionStorage.getItem('akinoya_perk_states');
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  const handlePerkInputChange = (id: string, value: string) => {
    setPerkInputs((prev) => ({ ...prev, [id]: value }));
  };

  const handlePerkCodeSubmit = (e: React.FormEvent, id: string) => {
    e.preventDefault();
    const updated = { ...perkSubmitted, [id]: true };
    setPerkSubmitted(updated);
    if (typeof window !== 'undefined') {
      sessionStorage.setItem('akinoya_perk_states', JSON.stringify(updated));
    }
    soundManager.playUnlockChime();
  };

  const handleResetPerk = (id: string) => {
    const updated = { ...perkSubmitted, [id]: false };
    setPerkSubmitted(updated);
    if (typeof window !== 'undefined') {
      sessionStorage.setItem('akinoya_perk_states', JSON.stringify(updated));
    }
    setPerkInputs((prev) => ({ ...prev, [id]: '' }));
  };

  // Mouse & Touch tilt for luxury 3D card (mouse-only; skipped on touch devices)
  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isTouchDevice || e.pointerType === 'touch') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left - rect.width / 2;
    const y = e.clientY - rect.top - rect.height / 2;
    setRotateX(-y * 0.04);
    setRotateY(x * 0.04);
  };

  const handlePointerLeave = () => {
    setRotateX(0);
    setRotateY(0);
  };

  // Pass ID Visualizer Hub State
  const [passIdInput, setPassIdInput] = useState('');
  const [passIdError, setPassIdError] = useState('');
  const [pasteFeedback, setPasteFeedback] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const handlePastePassId = async () => {
    try {
      let text = '';
      if (typeof navigator !== 'undefined' && navigator.clipboard?.readText) {
        text = await navigator.clipboard.readText();
      }

      const trimmed = text ? text.trim() : '';
      const valueToFill = trimmed || FOUNDING_PASS_ID;

      setPassIdInput(valueToFill);
      if (passIdError) setPassIdError('');

      soundManager.playTone(880, 0.08);
      setPasteFeedback({
        message: trimmed ? `Pasted: ${trimmed}` : `Filled Pass ID: #${FOUNDING_PASS_ID}`,
        type: 'success',
      });
      setTimeout(() => setPasteFeedback(null), 2500);
    } catch (err) {
      console.warn('Clipboard read error, fallback to FOUNDING_PASS_ID:', err);
      setPassIdInput(FOUNDING_PASS_ID);
      if (passIdError) setPassIdError('');
      soundManager.playTone(880, 0.08);
      setPasteFeedback({
        message: `Filled Pass ID: #${FOUNDING_PASS_ID}`,
        type: 'success',
      });
      setTimeout(() => setPasteFeedback(null), 2500);
    }
  };

  const [isVisualizerUnlocked, setIsVisualizerUnlocked] = useState<boolean>(() => {
    if (isVipMode) return true;
    return typeof window !== 'undefined' && sessionStorage.getItem('akinoya_visualizers_unlocked') === 'true';
  });

  useEffect(() => {
    if (isVipMode) {
      setIsVisualizerUnlocked(true);
    }
  }, [isVipMode]);

  // Video preview audio state synced directly with global Bingäa player (planetSoundtrack)
  const [isBingaaAudioPlaying, setIsBingaaAudioPlaying] = useState<boolean>(() => planetSoundtrack.isPlaying);
  const dnVideoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    const unsub = planetSoundtrack.subscribe((playing) => {
      setIsBingaaAudioPlaying(playing);
    });
    return unsub;
  }, []);

  // Pre-warm lightweight frame-0 posters on idle so entering the Visualizer Hub renders Don't Need & Bingäa instantly
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const warmPosters = () => {
      [DN_LOOP_POSTER_URL, bingaaLoopPoster].forEach((url) => {
        const img = new Image();
        img.decoding = 'async';
        img.src = url;
      });
    };
    const w = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (typeof w.requestIdleCallback === 'function') {
      const id = w.requestIdleCallback(warmPosters, { timeout: 600 });
      return () => w.cancelIdleCallback?.(id);
    }
    const timer = window.setTimeout(warmPosters, 120);
    return () => window.clearTimeout(timer);
  }, []);

  const togglePreviewAudio = async (e: React.MouseEvent) => {
    e.stopPropagation();
    // Keep the video element itself permanently muted to delegate 100% to the global Bingäa audio track
    if (dnVideoRef.current) {
      dnVideoRef.current.muted = true;
      dnVideoRef.current.play().catch(() => {});
    }
    await planetSoundtrack.togglePlay();
  };

  // Track specific unlock state
  const [unlockedTracks, setUnlockedTracks] = useState<Record<string, boolean>>(() => {
    if (typeof window === 'undefined') return { '02': true };
    const saved = sessionStorage.getItem('akinoya_unlocked_tracks');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        return { '02': true };
      }
    }
    return { '02': true }; // Track 2 Bingäa early access by default
  });

  // Modal states for video player with refresh state persistence
  const [activePlayingTrack, setActivePlayingTrack] = useState<VisualizerTrack | null>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const savedTrackId = params.get('track') || sessionStorage.getItem('akinoya_active_visualizer_track_id');
      if (savedTrackId) {
        const found = VISUALIZER_TRACKS.find((t) => t.id === savedTrackId);
        return found && !found.comingSoon ? found : null;
      }
    }
    return null;
  });

  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        const url = new URL(window.location.href);
        if (activePlayingTrack) {
          sessionStorage.setItem('akinoya_active_visualizer_track_id', activePlayingTrack.id);
          url.searchParams.set('track', activePlayingTrack.id);
        } else {
          sessionStorage.removeItem('akinoya_active_visualizer_track_id');
          url.searchParams.delete('track');
        }
        window.history.replaceState(null, '', url.toString());
      } catch {}
    }
  }, [activePlayingTrack]);

  const handleUnlockVisualizers = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = passIdInput.trim().toUpperCase().replace('#', '');
    if (
      clean === FOUNDING_PASS_ID ||
      clean === 'AKN-2027-X0914' ||
      clean === 'SILLOWMILL2027' ||
      isValidPassId(clean)
    ) {
      sessionStorage.setItem('akinoya_visualizers_unlocked', 'true');
      sessionStorage.setItem('akinoya_portal_pass_subview', 'hub');
      sessionStorage.setItem('akinoya_public_unlocked', 'true');
      localStorage.setItem('akinoya_public_unlocked', 'true');
      setIsVisualizerUnlocked(true);
      setPassSubView('hub');
      setPassIdError('');
      soundManager.playUnlockChime();
      scrollToVisualizerHub(true);
    } else {
      setPassIdError(`Invalid Pass ID. Please enter an authentic Äkinoya Pass ID (e.g. #${FOUNDING_PASS_ID}).`);
      soundManager.playError();
    }
  };

  const handleDirectGuestUnlockHub = () => {
    sessionStorage.setItem('akinoya_visualizers_unlocked', 'true');
    sessionStorage.setItem('akinoya_portal_pass_subview', 'hub');
    sessionStorage.setItem('akinoya_public_unlocked', 'true');
    localStorage.setItem('akinoya_public_unlocked', 'true');
    setIsVisualizerUnlocked(true);
    setActiveTab('pass');
    setPassSubView('hub');
    try {
      const url = new URL(window.location.href);
      url.searchParams.set('subview', 'hub');
      url.hash = 'visualizer-hub';
      window.history.replaceState(null, '', url.toString());
    } catch {}
    soundManager.playUnlockChime();
    scrollToVisualizerHub(true);
  };

  const [tappingTab, setTappingTab] = useState<'pass' | 'edition' | 'my-world' | 'assets' | 'hub' | 'galaxy' | null>(null);
  const [worldsSubView, setWorldsSubView] = useState<'worlds' | 'galaxy'>('worlds');
  const navTouchStartRef = useRef<{ x: number; y: number; time: number; id: string } | null>(null);
  const lastNavTriggerRef = useRef<number>(0);

  const activateNavItem = (id: 'pass' | 'edition' | 'my-world' | 'assets' | 'hub' | 'galaxy') => {
    if (id === 'hub') {
      handleTriggerHubNav();
    } else if (id === 'galaxy') {
      handleTriggerGalaxyNav();
    } else {
      handleSelectTab(id);
    }
  };

  const triggerNavInstant = (id: 'pass' | 'edition' | 'my-world' | 'assets' | 'hub' | 'galaxy', e?: React.SyntheticEvent) => {
    const now = Date.now();
    if (now - lastNavTriggerRef.current < 250) {
      return;
    }
    lastNavTriggerRef.current = now;
    activateNavItem(id);
  };

  const handleSelectTab = (tab: 'pass' | 'edition' | 'my-world' | 'assets') => {
    setTappingTab(tab);
    setTimeout(() => setTappingTab((prev) => (prev === tab ? null : prev)), 155);
    soundManager.playTone(580, 0.04);

    if (typeof window !== 'undefined') {
      if (document.activeElement instanceof HTMLElement && document.activeElement !== document.body) {
        document.activeElement.blur();
      }
      sessionStorage.setItem('akinoya_portal_active_tab', tab);
      sessionStorage.setItem('akinoya_portal_scroll_y', '0');
      try {
        const url = new URL(window.location.href);
        if (url.pathname === '/my-world' && tab !== 'my-world') {
          url.pathname = '/';
        }
        url.searchParams.delete('tab');
        url.searchParams.delete('subview');
        url.hash = tab;
        window.history.replaceState(null, '', url.toString());
      } catch {}

      // App-like seamless transition: gentle auto scroll only if scrolled down, preventing Safari toolbar jitter
      if (window.scrollY > 80) {
        window.scrollTo({ top: 0, behavior: 'auto' });
      }
    }

    setActiveTab(tab);
    if (tab === 'pass') {
      setPassSubView('overview');
    }
  };

  const handleTriggerHubNav = () => {
    setTappingTab('hub');
    setTimeout(() => setTappingTab((prev) => (prev === 'hub' ? null : prev)), 155);
    soundManager.playTone(600, 0.05);
    if (typeof window !== 'undefined' && document.activeElement instanceof HTMLElement && document.activeElement !== document.body) {
      document.activeElement.blur();
    }
    if (onNavigateToCommunity) {
      onNavigateToCommunity();
    } else if (typeof window !== 'undefined') {
      window.location.href = '/community';
    }
  };

  const handleTriggerGalaxyNav = () => {
    setTappingTab('galaxy');
    setTimeout(() => setTappingTab((prev) => (prev === 'galaxy' ? null : prev)), 155);
    soundManager.playTone(620, 0.05);
    if (typeof window !== 'undefined' && document.activeElement instanceof HTMLElement && document.activeElement !== document.body) {
      document.activeElement.blur();
    }
    if (onNavigateToGalaxy) {
      onNavigateToGalaxy();
    } else if (typeof window !== 'undefined') {
      window.location.hash = '#galaxy';
    }
  };

  const getNavButtonTouchHandlers = (id: 'pass' | 'edition' | 'my-world' | 'assets' | 'hub' | 'galaxy') => {
    const warmTarget = () => {
      if (id === 'my-world') {
        prewarmWorldThumbnails(undefined, true);
      } else if (id === 'galaxy') {
        prewarmGalaxyNavigator();
      }
    };
    return {
      onMouseEnter: warmTarget,
      onFocus: warmTarget,
      onPointerDown: () => {
        setTappingTab(id);
        warmTarget();
      },
      onPointerUp: (e: React.PointerEvent<HTMLButtonElement>) => {
        setTappingTab(null);
        triggerNavInstant(id, e);
      },
      onTouchStart: () => {
        setTappingTab(id);
        warmTarget();
      },
      onTouchEnd: (e: React.TouchEvent<HTMLButtonElement>) => {
        setTappingTab(null);
        triggerNavInstant(id, e);
      },
      onClick: (e: React.MouseEvent<HTMLButtonElement>) => {
        e.stopPropagation();
        triggerNavInstant(id, e);
      },
    };
  };

  const [comingSoonTrack, setComingSoonTrack] = useState<VisualizerTrack | null>(null);
  const comingSoonTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!comingSoonTrack || typeof window === 'undefined') return;
    if (comingSoonTimerRef.current !== null) {
      window.clearTimeout(comingSoonTimerRef.current);
    }
    comingSoonTimerRef.current = window.setTimeout(() => {
      setComingSoonTrack(null);
      comingSoonTimerRef.current = null;
    }, 4000);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setComingSoonTrack(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      if (comingSoonTimerRef.current !== null) {
        window.clearTimeout(comingSoonTimerRef.current);
        comingSoonTimerRef.current = null;
      }
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [comingSoonTrack]);

  const startTrackStream = (track: VisualizerTrack, sequential = false) => {
    if (track.comingSoon) {
      soundManager.playTone(420, 0.05);
      setComingSoonTrack(track);
      return;
    }
    if (dnVideoRef.current) {
      dnVideoRef.current.muted = true;
    }
    setIsSequentialProjectPlay(sequential);
    setActivePlayingTrack(track);
  };

  const handleTrackCardClick = (track: VisualizerTrack) => {
    if (track.comingSoon) {
      soundManager.playTone(420, 0.05);
      setComingSoonTrack(track);
      return;
    }
    startTrackStream(track, false);
  };

  const handlePlayFullProject = () => {
    soundManager.playTone(680, 0.05);
    if (PLAYABLE_VISUALIZER_TRACKS.length > 0) {
      startTrackStream(PLAYABLE_VISUALIZER_TRACKS[0], true);
    }
  };

  // Mobile Worlds Swipe Carousel Auto-Selection Ref & rAF-throttled Handler ("tjak, tjak, tjak")
  const mobileCarouselRef = useRef<HTMLDivElement>(null);
  const lastScrolledPlanetIdRef = useRef<string | null>(null);
  const mobileCarouselRafRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (mobileCarouselRafRef.current !== null && typeof window !== 'undefined') {
        window.cancelAnimationFrame(mobileCarouselRafRef.current);
      }
    };
  }, []);

  const handleMobileCarouselScroll = useCallback(() => {
    if (mobileCarouselRafRef.current !== null || typeof window === 'undefined') return;
    mobileCarouselRafRef.current = window.requestAnimationFrame(() => {
      mobileCarouselRafRef.current = null;
      const container = mobileCarouselRef.current;
      if (!container) return;
      const containerRect = container.getBoundingClientRect();
      const containerCenter = containerRect.left + containerRect.width / 2;

      const children = Array.from(container.children) as HTMLElement[];
      let closestPioneer: PlanetSubmission | null = null;
      let minDistance = Infinity;

      for (let index = 0; index < children.length; index++) {
        const child = children[index];
        const pioneer = browsableWorldsList[index];
        if (!pioneer || !child) continue;
        const rect = child.getBoundingClientRect();
        const childCenter = rect.left + rect.width / 2;
        const distance = Math.abs(childCenter - containerCenter);
        if (distance < minDistance) {
          minDistance = distance;
          closestPioneer = pioneer;
        }
      }

      if (closestPioneer && minDistance < 100 && closestPioneer.id !== lastScrolledPlanetIdRef.current) {
        lastScrolledPlanetIdRef.current = closestPioneer.id;
        soundManager.playTone(720, 0.03);
        setBrowsedWorldDossier(closestPioneer);
        prewarmWorldDossierMedia(closestPioneer, { includeAdjacent: true });
      }
    });
  }, [setBrowsedWorldDossier, browsableWorldsList]);

  // Comic & Add-on Pre-Order Checkout States (Dynamic Stripe Checkout)
  interface CheckoutProductInfo {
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

  const [waveInventory, setWaveInventory] = useState<{ total: number; available: number }>({
    total: 100,
    available: 100,
  });

  const handleOpenCheckout = (product?: Partial<CheckoutProductInfo>) => {
    soundManager.playTone(660, 0.08);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('akinoya-open-checkout', { detail: product }));
    }
  };

  const handlePerksStripeCheckout = () => {
    handleOpenCheckout({
      id: 'membership',
      title: 'Sillow Mill — Annual Pioneer Member Pass',
      subtitle: 'Annual Pioneer Member Pass · All Digital Extras',
      badge: 'ANNUAL ALL-INCLUSIVE PASS · €60/YR',
      priceValue: '60.00',
      isPhysical: true,
      allocationNotice: 'All Digital Production Packs, Vocal Stems & 4K Vault Included',
      deliveryNotice: 'Instant Digital Access • Incl. VAT',
    });
  };

  // Load real-time inventory from server — safe JSON parsing guards against plain-text errors
  useEffect(() => {
    fetch("/api/inventory/status")
      .then(async (res) => {
        if (!res.ok) return null;
        const ct = res.headers.get('content-type') || '';
        if (!ct.includes('application/json')) return null;
        return res.json().catch(() => null);
      })
      .then((data) => {
        if (data && typeof data.available === "number") {
          setWaveInventory({ total: data.total || 100, available: data.available });
        }
      })
      .catch(() => {});
  }, []);

  const renderPassCardWidget = () => (
    <div className="w-full max-w-sm sm:max-w-md flex flex-col items-center">
      <div
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        style={isTouchDevice
          ? { touchAction: 'pan-y' }
          : {
              transform: `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg)`,
              transition: 'transform 0.15s ease-out',
              touchAction: 'none',
            }
        }
        className="relative w-full max-w-sm sm:max-w-[360px] rounded-2xl overflow-hidden bg-black/70 border border-cyan-400/30 shadow-[0_20px_50px_rgba(0,0,0,0.8),0_0_40px_rgba(56,189,248,0.25)] group cursor-pointer"
      >
        {/* Holographic dynamic gradient sheen */}
        <div
          style={{
            background: `radial-gradient(circle at ${50 + rotateY * 3}% ${
              50 - rotateX * 3
            }%, rgba(103, 232, 249, 0.35), transparent 60%)`,
          }}
          className="absolute inset-0 pointer-events-none mix-blend-color-dodge z-20 transition-opacity"
        />

        {/* Pass Visual */}
        <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-950">
          <img
            src={passCardImg}
            alt="VIP Äkinoya Pass Card"
            width={1200}
            height={896}
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black via-black/30 to-transparent" />
          {/* Top badges: Dynamic status pill + ACCESS GRANTED indicator box */}
          <div className="absolute top-3 inset-x-3 flex items-center justify-between gap-2 pointer-events-none z-10">
            <div className={`flex items-center gap-1.5 px-2.5 py-1 backdrop-blur-md rounded-full text-[9.5px] xs:text-[10px] font-mono max-w-[58%] truncate ${statusConfig.pillClassName}`}>
              <Sparkles className="w-3 h-3 shrink-0" />
              <span className="truncate">
                {isVipMode
                  ? (isFoundersPass ? '• FOUNDERS PASS (#0)' : `• FOUNDING MEMBER #${editionDisplay} OF 100`)
                  : `• ${statusConfig.pillLabel}`}
              </span>
            </div>
            <div className={`flex items-center gap-1.5 px-2.5 py-1 backdrop-blur-md rounded-full text-[9.5px] xs:text-[10px] font-mono font-bold shrink-0 whitespace-nowrap ${statusConfig.indicatorClassName}`}>
              <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${statusConfig.dotColorClassName}`} />
              <span>• {statusConfig.indicatorLabel}</span>
            </div>
          </div>
        </div>

        {/* Card Details Bar */}
        <div className="p-4 sm:p-5 bg-gradient-to-b from-[#060c14] to-[#03060a] border-t border-cyan-500/20">
          <div className="flex items-center justify-between mb-2 sm:mb-3 gap-2">
            <span className="text-[11px] sm:text-xs font-mono text-white/50 tracking-wider truncate">
              {isVipMode ? 'ÄKINOYA VIP PASS' : 'ÄKINOYA DIGITAL PASS'}
            </span>
            <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-semibold shrink-0 whitespace-nowrap ${statusConfig.indicatorClassName}`}>
              <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${statusConfig.dotColorClassName}`} />
              <span>• {statusConfig.indicatorLabel}</span>
            </span>
          </div>

          <div className="space-y-1 mb-4">
            <div className="text-xs sm:text-sm font-display font-bold text-white tracking-wider flex items-center gap-2">
              <span>{isVipMode ? 'SILLOW MILL ARCHIVE HOLDER' : 'SILLOW MILL DIGITAL HOLDER'}</span>
              <span className={`text-[8.5px] font-mono px-2 py-0.2 rounded-full uppercase ${statusConfig.pillClassName}`}>
                {statusConfig.pillLabel}
              </span>
            </div>
            <div className="text-[11px] sm:text-xs font-mono text-cyan-400/80 flex items-center justify-between">
              <span>{isVipMode ? `ID: #${activePassId}` : `TIER: ${statusConfig.pillLabel}`}</span>
              <span>{statusConfig.indicatorLabel}</span>
            </div>
          </div>

          {/* Action buttons (Guest only; redundant VIP buttons removed for sleek layout) */}
          {!isVipMode && (
            <div className="pt-3 border-t border-white/10 space-y-2">
              <button
                onClick={handleDirectGuestUnlockHub}
                className="w-full flex items-center justify-center gap-2 py-3 px-4 text-xs font-mono font-bold text-black bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-300 hover:from-amber-300 hover:to-yellow-300 rounded-xl transition-all cursor-pointer min-h-[46px] shadow-[0_0_20px_rgba(245,158,11,0.35)] hover:scale-[1.01]"
              >
                <AudioWaveform className="w-4 h-4 text-black shrink-0" />
                <span className="tracking-wider">OPEN VISUALIZER HUB</span>
                <ArrowRight className="hidden lg:block w-4 h-4 text-black shrink-0" />
              </button>
            </div>
          )}
        </div>
      </div>

      <p className="text-[11px] font-mono text-white/40 mt-2.5 text-center">
        ✦ Hover or touch the card for a holographic reflection
      </p>
    </div>
  );

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.97 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
      style={{
        transform: 'translateZ(0)',
        WebkitTransform: 'translateZ(0)',
        willChange: 'transform, opacity',
        backfaceVisibility: 'hidden',
        WebkitBackfaceVisibility: 'hidden',
        overflowAnchor: 'none',
      }}
      className="relative z-10 w-full max-w-5xl lg:max-w-6xl xl:max-w-7xl mx-auto px-4 sm:px-5 md:px-6 lg:px-8 py-5 sm:py-7 md:py-8 lg:py-10 page-transition-container box-border"
    >
      {/* Minified Low-Profile Status Bar Header with Inline World/Service View Toggle */}
      <div className={`relative isolate overflow-hidden flex items-center justify-between gap-1 sm:gap-3 mb-4 sm:mb-5 bg-[#060c18] bg-gradient-to-r ${mobileRoleConfig.containerBg} border ${mobileRoleConfig.borderColor} rounded-xl px-2 py-1.5 sm:px-4 sm:py-2.5 ${mobileRoleConfig.glowColor}`}>
        <div className="relative z-10 flex items-center gap-1 sm:gap-3 min-w-0 flex-1">
          <div className={`w-5 h-5 sm:w-8 sm:h-8 rounded-md sm:rounded-lg bg-black/60 border ${mobileRoleConfig.shieldBorderColor} flex items-center justify-center ${mobileRoleConfig.shieldTextColor} shadow-[0_0_12px_rgba(56,189,248,0.22)] shrink-0`}>
            <ShieldCheck className="w-3 h-3 sm:w-4 sm:h-4" />
          </div>
          <div className="min-w-0 flex items-center gap-1 sm:gap-2.5">
            <h2 className="text-[10.5px] sm:text-sm lg:text-base font-display font-bold text-white tracking-wide shrink-0 drop-shadow-[0_2px_10px_rgba(0,0,0,0.65)]">
              <span className="sm:hidden">Welcome</span>
              <span className="hidden sm:inline lg:hidden">Welcome to Äkinoya</span>
              <span className="hidden lg:inline">Welcome to Äkinoya – Unlocked</span>
            </h2>
            <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
              {/* Scaled-down subtle user status badge (VIP / Member / Holder / Guest) */}
              <span
                data-welcome-role-badge="true"
                className={`inline-flex items-center gap-1 px-1.5 sm:px-2 py-0.5 rounded-md font-mono text-[8px] sm:text-[10px] font-bold tracking-wider uppercase border shrink-0 whitespace-nowrap ${mobileRoleConfig.badgeClassName}`}
              >
                <span className={`w-1 h-1 sm:w-1.5 sm:h-1.5 rounded-full ${mobileRoleConfig.dotColor} animate-pulse shrink-0`} />
                <span>{mobileRoleConfig.label}</span>
              </span>
              <span className="hidden sm:inline-flex items-center text-cyan-400 font-mono text-[10px] tracking-wider font-semibold whitespace-nowrap shrink-0">
                PORTAL ACTIVE
              </span>
            </div>
          </div>
        </div>

        {/* Inline Segmented View Mode Toggle: Default World View (Planet.png) ↔ Service View (Purple Scene) */}
        <div
          role="group"
          aria-label="Background view mode"
          className="relative z-10 inline-flex items-center p-0.5 rounded-lg bg-black/55 border border-white/15 backdrop-blur-md shrink-0 ml-auto gap-0.5 shadow-sm"
        >
          <button
            type="button"
            data-view-toggle="world"
            aria-pressed={currentViewMode === 'surface'}
            onClick={() => onToggleViewMode('surface')}
            title="World View (Planet Äkinoya)"
            className={`flex items-center justify-center gap-1 sm:gap-1.5 px-1.5 sm:px-2.5 py-1 sm:py-1.5 text-[8px] sm:text-xs font-mono font-bold tracking-tight sm:tracking-normal rounded-md transition-all cursor-pointer min-h-[28px] sm:min-h-[32px] whitespace-nowrap shrink-0 touch-manipulation ${
              currentViewMode === 'surface'
                ? 'bg-cyan-500/25 border border-cyan-400/60 text-cyan-200 shadow-[0_0_12px_rgba(56,189,248,0.28)]'
                : 'border border-transparent text-white/55 hover:text-white hover:bg-white/5'
            }`}
          >
            <Sparkles className="hidden sm:block w-3.5 h-3.5 text-amber-300 shrink-0" />
            <span className="leading-none">World View</span>
          </button>
          <button
            type="button"
            data-view-toggle="service"
            aria-pressed={currentViewMode === 'orbit'}
            onClick={() => onToggleViewMode('orbit')}
            title="Switch to Service View (Purple Twilight Scene)"
            className={`flex items-center justify-center gap-1 sm:gap-1.5 px-1.5 sm:px-2.5 py-1 sm:py-1.5 text-[8px] sm:text-xs font-mono font-bold tracking-tight sm:tracking-normal rounded-md transition-all cursor-pointer min-h-[28px] sm:min-h-[32px] whitespace-nowrap shrink-0 touch-manipulation ${
              currentViewMode === 'orbit'
                ? 'bg-purple-500/30 border border-purple-400/65 text-purple-200 shadow-[0_0_12px_rgba(192,132,252,0.32)]'
                : 'border border-transparent text-white/55 hover:text-white hover:bg-white/5'
            }`}
          >
            <Sliders className="hidden sm:block w-3.5 h-3.5 text-purple-300 shrink-0" />
            <span className="leading-none">Service View</span>
          </button>
        </div>
      </div>

      {/* Main Tabs and Content Area */}
      <div className="space-y-5 sm:space-y-6 md:space-y-7 w-full">
        {/* Desktop & Landscape 5-Item Navigation Tabs (Home, Comic, Worlds, My Assets, Galaxy Navigator) */}
        <div className="desktop-landscape-only grid grid-cols-2 sm:grid-cols-5 gap-1.5 sm:gap-2 p-1.5 sm:p-2 bg-[#060a14]/90 backdrop-blur-xl border border-white/15 rounded-xl lg:rounded-2xl shadow-xl">
          <button
            type="button"
            {...getNavButtonTouchHandlers('pass')}
            className={`py-2 px-2 text-[11px] sm:text-xs font-medium rounded-lg lg:rounded-xl transition-colors duration-150 cursor-pointer flex items-center justify-center gap-1.5 min-h-[44px] touch-manipulation select-none ${
              activeTab === 'pass'
                ? 'bg-amber-400 text-black font-bold shadow-[0_0_15px_rgba(245,158,11,0.35)]'
                : 'text-white/60 hover:text-white'
            }`}
          >
            <Compass className="w-3.5 h-3.5 shrink-0 pointer-events-none" />
            <span className="truncate pointer-events-none">Home</span>
          </button>
          <button
            type="button"
            {...getNavButtonTouchHandlers('edition')}
            className={`py-2 px-2 text-[11px] sm:text-xs font-medium rounded-lg lg:rounded-xl transition-colors duration-150 cursor-pointer flex items-center justify-center gap-1.5 min-h-[44px] touch-manipulation select-none ${
              activeTab === 'edition'
                ? 'bg-cyan-950/80 text-cyan-200 border border-cyan-400/30 shadow-[0_0_12px_rgba(56,189,248,0.2)]'
                : 'text-white/60 hover:text-white'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5 shrink-0 pointer-events-none" />
            <span className="truncate pointer-events-none">Comic</span>
          </button>
          <button
            type="button"
            {...getNavButtonTouchHandlers('my-world')}
            className={`py-2 px-2 text-[11px] sm:text-xs font-medium rounded-lg lg:rounded-xl transition-colors duration-150 cursor-pointer flex items-center justify-center gap-1.5 min-h-[44px] touch-manipulation select-none ${
              activeTab === 'my-world'
                ? 'bg-cyan-950/80 text-cyan-200 border border-cyan-400/30 shadow-[0_0_12px_rgba(56,189,248,0.2)]'
                : 'text-white/60 hover:text-white'
            }`}
          >
            <Globe2 className="w-3.5 h-3.5 shrink-0 pointer-events-none" />
            <span className="truncate pointer-events-none">Worlds</span>
          </button>
          <button
            type="button"
            {...getNavButtonTouchHandlers('assets')}
            className={`py-2 px-2 text-[11px] sm:text-xs font-medium rounded-lg lg:rounded-xl transition-colors duration-150 cursor-pointer flex items-center justify-center gap-1.5 min-h-[44px] touch-manipulation select-none ${
              activeTab === 'assets'
                ? 'bg-cyan-950/80 text-cyan-200 border border-cyan-400/30 shadow-[0_0_12px_rgba(56,189,248,0.2)]'
                : 'text-white/60 hover:text-white'
            }`}
          >
            <Gem className="w-3.5 h-3.5 shrink-0 pointer-events-none" />
            <span className="truncate pointer-events-none">My Assets</span>
          </button>
          <button
            type="button"
            {...getNavButtonTouchHandlers('hub')}
            className="py-2 px-2 text-[11px] sm:text-xs font-medium rounded-lg lg:rounded-xl transition-colors duration-150 cursor-pointer flex items-center justify-center gap-1.5 min-h-[44px] touch-manipulation select-none text-cyan-300/85 hover:text-white hover:bg-cyan-950/50"
          >
            <Users className="w-3.5 h-3.5 text-cyan-400 shrink-0 pointer-events-none vault-hub-icon-glow" />
            <span className="sm:hidden truncate pointer-events-none whitespace-nowrap">Vault Hub</span>
            <span className="hidden sm:inline truncate pointer-events-none whitespace-nowrap">Vault Hub</span>
          </button>
        </div>

          {/* Tab 1: VIP Perks & Visualizer Hub */}
          {activeTab === 'pass' && (
            <>
              {passSubView === 'overview' ? (
                <motion.div
                  key="pass-overview-view"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.14, ease: 'easeOut' }}
                  style={{
                    transform: 'translateZ(0)',
                    WebkitTransform: 'translateZ(0)',
                    willChange: 'transform, opacity',
                    backfaceVisibility: 'hidden',
                    WebkitBackfaceVisibility: 'hidden',
                    overflowAnchor: 'none',
                  }}
                  className="space-y-4 lg:space-y-6"
                >
                  {/* Visualizer Hub Showcase Widget with 16:9 Cinematic Thumbnail */}
                  <div
                    id="visualizer-archive"
                    className="w-full max-w-full box-border bg-gradient-to-r from-cyan-950/40 via-black/70 to-black/80 backdrop-blur-xl border border-cyan-500/30 rounded-2xl p-4 sm:p-5 md:p-6 lg:p-7 relative overflow-hidden shadow-[0_0_30px_rgba(56,189,248,0.15)] scroll-mt-20 sm:scroll-mt-24"
                    style={{
                      WebkitMaskImage: '-webkit-radial-gradient(white, black)',
                      transform: 'translateZ(0)',
                    }}
                  >
                    <div className="absolute top-0 right-0 w-64 h-64 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />

                    <div className="flex flex-col lg:flex-row items-center gap-4 sm:gap-6 lg:gap-8 w-full max-w-full box-border">
                      {/* 16:9 Cinematic Video Container */}
                      <div
                        onClick={() => {
                          if (isVipMode || isVisualizerUnlocked) {
                            setPassSubView('hub');
                            scrollToVisualizerHub(true);
                          } else {
                            handleDirectGuestUnlockHub();
                          }
                        }}
                        className="w-full lg:w-[420px] aspect-video shrink-0 rounded-xl overflow-hidden relative group border border-cyan-500/40 shadow-[0_0_25px_rgba(56,189,248,0.2)] bg-black/80 cursor-pointer max-w-full box-border"
                      >
                        <SmoothVisualizerVideo
                          src={BINGAA_LOOP_VIDEO_URL}
                          poster={bingaaLoopPoster}
                          alt="Bingäa Visualizer Preview"
                          videoRef={dnVideoRef}
                          paused={Boolean(activePlayingTrack)}
                          eager
                          className="home-visualizer-video group-hover:scale-105 transition-[opacity,transform] duration-500 ease-out"
                          posterClassName="group-hover:scale-105 transition-[opacity,transform] duration-500 ease-out"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent pointer-events-none" />

                        {/* Audio Mute/Unmute Toggle Button (Synced with Global Bingäa Header Player) */}
                        <button
                          type="button"
                          onClick={togglePreviewAudio}
                          aria-label={isBingaaAudioPlaying ? "Mute Sillow Mill - Bingäa soundtrack" : "Play Sillow Mill - Bingäa soundtrack"}
                          title={isBingaaAudioPlaying ? "Mute Bingäa soundtrack" : "Play Bingäa soundtrack"}
                          className="absolute bottom-3 right-3 p-2 rounded-full bg-black/70 hover:bg-black/90 backdrop-blur-md border border-white/20 hover:border-cyan-400 text-white hover:text-cyan-300 transition-all shadow-[0_0_12px_rgba(0,0,0,0.6)] cursor-pointer z-10 flex items-center justify-center group/audio"
                        >
                          {!isBingaaAudioPlaying ? (
                            <VolumeX className="w-4 h-4 text-white/80 group-hover/audio:text-cyan-300 transition-colors" />
                          ) : (
                            <Volume2 className="w-4 h-4 text-emerald-400 group-hover/audio:text-emerald-300 transition-colors" />
                          )}
                        </button>
                      </div>

                      {/* Track Metadata & Action Controls */}
                      <div className="flex-1 flex flex-col justify-between w-full space-y-3 sm:space-y-4">
                        <div>
                          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 mb-1.5">
                            <span className="text-[9px] sm:text-[10px] font-mono px-2 py-0.5 rounded-full bg-cyan-950/80 border border-cyan-400/35 text-cyan-300 font-bold tracking-wider flex items-center gap-1.5 shadow-sm">
                              <AudioWaveform className="w-3 h-3 text-cyan-400" />
                              VISUALIZER HUB
                            </span>
                            <span className="text-[9px] sm:text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-950/80 border border-emerald-400/35 text-emerald-300 font-bold tracking-wider uppercase flex items-center gap-1.5 shadow-sm">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse shrink-0 shadow-[0_0_8px_rgba(52,211,153,0.8)]" />
                              <span>OPEN ACCESS · 11 TRACKS</span>
                            </span>
                          </div>

                          <h3 className="text-base sm:text-xl lg:text-2xl font-display font-black text-white tracking-wide leading-tight">
                            Äkinoya Visualizer Hub
                          </h3>
                          <p className="text-xs sm:text-sm font-sans text-white/70 leading-relaxed mt-1.5">
                            Step into Dream Of Äkinoya—Chapter 1 of the audiovisual world, featuring 4 animated visualizers: "Don't Need", "Bingää", "Could Forget", and "Memories", with more chapters coming on the next EP.
                          </p>
                        </div>

                        {/* Action Buttons */}
                        <div className="pt-1 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                          <button
                            onClick={() => {
                              setPassSubView('hub');
                              scrollToVisualizerHub(true);
                            }}
                            className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 py-3.5 px-6 rounded-xl text-xs sm:text-sm font-mono font-bold text-black bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-300 hover:from-amber-300 hover:to-yellow-300 transition-all cursor-pointer min-h-[46px] shadow-[0_0_20px_rgba(245,158,11,0.35)] hover:scale-[1.01]"
                          >
                            <AudioWaveform className="w-4 h-4 text-black shrink-0" />
                            <span>OPEN VISUALIZER HUB →</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* HOMEPAGE PRICING SECTION: TWO VISUAL COLUMNS (English) — intentionally NOT id="pass" so /#pass lands cleanly at top (y = 0) */}
                  <div id="pass-pricing" className="scroll-mt-24">
                    <TwoColumnPricingSection
                      onSelectComicTab={() => {
                        handleSelectTab("edition");
                      }}
                      onOpenComicReader={() => setShowComicReader(true)}
                      onJoinMemberPass={handlePerksStripeCheckout}
                      onOpenCheckout={handleOpenCheckout}
                      isMembershipLaunchLocked={isMembershipLaunchLocked}
                      onNavigateToCommunity={onNavigateToCommunity}
                    />
                  </div>
                </motion.div>
              ) : (
                /* Unlocked Visualizer Hub View */
                <motion.div
                  key="pass-hub-view"
                  id="akinoya-visualizer-hub-view"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                  style={{
                    transform: 'translateZ(0)',
                    WebkitTransform: 'translateZ(0)',
                    willChange: 'transform, opacity',
                    backfaceVisibility: 'hidden',
                    WebkitBackfaceVisibility: 'hidden',
                    overflowAnchor: 'none',
                  }}
                  className="space-y-4 pb-24 sm:pb-28 lg:pb-32"
                >
                  <div
                    id="akinoya-visualizer-archive"
                    className="w-full max-w-full box-border bg-[#060a14] border border-cyan-500/30 rounded-2xl p-4 sm:p-5 md:p-6 lg:p-7 xl:p-8 relative overflow-hidden shadow-[0_0_30px_rgba(56,189,248,0.15)] scroll-mt-20 sm:scroll-mt-24 md:scroll-mt-28"
                    style={{
                      WebkitMaskImage: '-webkit-radial-gradient(white, black)',
                      transform: 'translateZ(0)',
                      paddingBottom: 'max(2.5rem, env(safe-area-inset-bottom, 2.5rem))',
                    }}
                  >
                    <div className="absolute top-0 right-0 w-48 h-48 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />

                    {/* Clean Header: Äkinoya Visualizer Hub (Open Access) */}
                    <div
                      id="akinoya-visualizer-archive-header"
                      className="border-b border-white/10 pb-3 sm:pb-4 mb-4 sm:mb-5 space-y-3 sm:space-y-3.5 scroll-mt-20 sm:scroll-mt-24 md:scroll-mt-28"
                    >
                      <div className="flex items-start justify-between gap-3 sm:gap-4">
                        <div className="space-y-1.5 min-w-0 flex-1">
                          {/* Badges in a tight, clean row */}
                          <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
                            <span className="text-[9px] sm:text-[10px] font-mono px-2 py-0.5 rounded-full bg-cyan-950/80 border border-cyan-400/35 text-cyan-300 font-bold tracking-wider uppercase whitespace-nowrap shadow-sm">
                              11 PROJECT VISUALIZERS
                            </span>
                            <span className="text-[9px] sm:text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-950/80 border border-emerald-400/35 text-emerald-300 font-bold tracking-wider uppercase inline-flex items-center gap-1 whitespace-nowrap shadow-sm">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse shrink-0 shadow-[0_0_8px_rgba(52,211,153,0.8)]" />
                              <span>OPEN ACCESS</span>
                            </span>
                          </div>

                          {/* Title: prominent, beautifully scaled and never overlaps with Back button */}
                          <h2 className="text-base xs:text-lg sm:text-2xl lg:text-3xl font-display font-black text-white tracking-wide leading-tight">
                            Äkinoya Visualizer Hub
                          </h2>
                        </div>

                        {/* Compact High-End Back Button: Anchored at Top-Right on All Devices */}
                        <button
                          onClick={() => {
                            setPassSubView('overview');
                            try {
                              sessionStorage.setItem('akinoya_portal_pass_subview', 'overview');
                              const url = new URL(window.location.href);
                              url.searchParams.delete('subview');
                              url.searchParams.delete('track');
                              url.hash = 'pass';
                              window.history.replaceState(null, '', url.toString());
                            } catch {}
                          }}
                          className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-lg bg-gradient-to-r from-cyan-950/90 via-[#0a1829] to-cyan-950/90 hover:from-cyan-900/90 hover:to-cyan-800/90 text-cyan-200 hover:text-white border border-cyan-400/50 hover:border-cyan-300 font-mono font-bold text-[10px] sm:text-xs shadow-[0_0_12px_rgba(56,189,248,0.25)] hover:shadow-[0_0_18px_rgba(56,189,248,0.45)] transition-all cursor-pointer shrink-0 active:scale-95 backdrop-blur-md self-start"
                          aria-label="Back to overview"
                        >
                          <ArrowLeft className="w-3 h-3 text-cyan-300 shrink-0" />
                          <span className="tracking-wider uppercase">Back</span>
                        </button>
                      </div>

                      {/* Hub Section Switcher + Non-Intrusive Conversion CTA Back to Production Tiers */}
                      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2.5 sm:gap-3">
                        <div
                          role="tablist"
                          aria-label="Äkinoya Visualizer Hub sections"
                          className="grid grid-cols-2 sm:inline-flex w-full sm:w-auto items-center gap-1 p-1 rounded-xl bg-[#030712]/90 border border-cyan-500/25 shadow-inner shrink-0"
                        >
                          <button
                            type="button"
                            role="tab"
                            aria-selected={visualizerHubTab === 'project'}
                            onClick={() => {
                              soundManager.playTone(620, 0.04);
                              setVisualizerHubTab('project');
                            }}
                            className={`px-2 sm:px-4 py-2 rounded-lg font-mono text-[9.5px] sm:text-[11px] font-bold tracking-wide sm:tracking-wider uppercase leading-tight transition-all cursor-pointer sm:whitespace-nowrap text-center border ${
                              visualizerHubTab === 'project'
                                ? 'bg-gradient-to-r from-cyan-500/25 via-teal-500/20 to-cyan-500/25 border-cyan-400/70 text-cyan-200 shadow-[0_0_18px_rgba(56,189,248,0.28)]'
                                : 'bg-transparent border-transparent text-white/55 hover:text-cyan-200 hover:bg-white/5'
                            }`}
                          >
                            PROJECT VISUALIZERS ({VISUALIZER_TRACKS.length})
                          </button>
                          <button
                            type="button"
                            role="tab"
                            aria-selected={visualizerHubTab === 'environment'}
                            onClick={() => {
                              soundManager.playTone(680, 0.04);
                              setVisualizerHubTab('environment');
                            }}
                            className={`px-2 sm:px-4 py-2 rounded-lg font-mono text-[9.5px] sm:text-[11px] font-bold tracking-wide sm:tracking-wider uppercase leading-tight transition-all cursor-pointer sm:whitespace-nowrap text-center border ${
                              visualizerHubTab === 'environment'
                                ? 'bg-gradient-to-r from-cyan-500/25 via-teal-500/20 to-cyan-500/25 border-cyan-400/70 text-cyan-200 shadow-[0_0_18px_rgba(56,189,248,0.28)]'
                                : 'bg-transparent border-transparent text-white/55 hover:text-cyan-200 hover:bg-white/5'
                            }`}
                          >
                            ENVIRONMENT SHORTS ({ENVIRONMENT_SHORTS_COUNTS.ALL})
                          </button>
                        </div>

                        {/* Sleek Bidirectional Conversion CTA → /services#production-tiers */}
                        <div
                          data-hub-production-cta="true"
                          className="w-full lg:w-auto flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 sm:gap-3 px-3 py-2.5 sm:px-3.5 sm:py-1.5 rounded-xl bg-[#070D19]/80 backdrop-blur-xl border border-white/10 hover:border-[#F5B82E]/45 shadow-[0_6px_22px_rgba(0,0,0,0.45)] transition-all duration-300"
                        >
                          <span className="inline-flex items-center justify-center sm:justify-start gap-1.5 text-[11.5px] sm:text-xs font-sans text-white/80 leading-snug min-w-0">
                            <Sparkles className="w-3.5 h-3.5 text-[#F5B82E] shrink-0" />
                            <span>Want this for your music release?</span>
                          </span>
                          <a
                            href="/services#production-tiers"
                            onClick={(e) => {
                              e.preventDefault();
                              soundManager.playTone(640, 0.05);
                              window.dispatchEvent(
                                new CustomEvent('akinoya-navigate-route', {
                                  detail: { route: 'services', path: '/services#production-tiers' },
                                })
                              );
                            }}
                            className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-3.5 py-2 sm:px-3 sm:py-1.5 min-h-[44px] sm:min-h-[34px] rounded-lg bg-[#F5B82E]/15 hover:bg-[#F5B82E] text-[#F5B82E] hover:text-slate-950 border border-[#F5B82E]/50 hover:border-[#F5B82E] font-mono text-[10.5px] font-extrabold tracking-wider uppercase whitespace-nowrap shadow-[0_0_16px_rgba(245,184,46,0.16)] hover:shadow-[0_0_24px_rgba(245,184,46,0.38)] transition-all duration-300 active:scale-[0.98] touch-manipulation shrink-0"
                          >
                            <span>View Production Tiers</span>
                            <ArrowRight className="w-3.5 h-3.5 sm:w-3 sm:h-3 shrink-0" />
                          </a>
                        </div>
                      </div>
                    </div>

                    {visualizerHubTab === 'environment' ? (
                      <EnvironmentShortsSection />
                    ) : (() => {
                      const featuredPreviewTracks = VISUALIZER_TRACKS.filter((t) => Boolean(t.videoUrl));
                      const remainingTracks = VISUALIZER_TRACKS.filter((t) => !t.videoUrl);

                      return (
                        <div className="space-y-4 sm:space-y-5">
                          {/* 1. Dominant Featured Hero Widget: Dream Of Äkinoya Full Project */}
                          <div className="hub-card-interactive relative overflow-hidden rounded-2xl border border-cyan-400/50 bg-gradient-to-br from-[#08162b]/95 via-[#050c1a]/95 to-[#02050c] backdrop-blur-xl shadow-[0_16px_48px_rgba(0,0,0,0.78),0_0_36px_rgba(56,189,248,0.18)] group">
                            {/* Top luminous accent hairline & ambient glow */}
                            <div className="absolute inset-x-0 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-cyan-400/90 via-teal-300/85 to-transparent pointer-events-none" />
                            <div className="absolute -top-24 -right-24 w-72 h-72 bg-cyan-500/14 rounded-full blur-3xl pointer-events-none" />
                            <div className="absolute -bottom-24 -left-24 w-64 h-64 bg-teal-500/10 rounded-full blur-3xl pointer-events-none" />

                            <div className="relative z-10 grid grid-cols-1 md:grid-cols-12 items-center">
                              {/* Static 16:9 Cover Image (/DOA.webp) — Dominant Focal Asset, Zero Layout Shift */}
                              <div className="md:col-span-6 lg:col-span-6 p-3 pb-0 md:p-4 md:pr-0 lg:p-5 lg:pr-0">
                                <button
                                  type="button"
                                  onClick={handlePlayFullProject}
                                  aria-label="Play Full Project — Dream Of Äkinoya"
                                  className="block w-full aspect-video rounded-xl overflow-hidden relative border border-cyan-400/40 bg-[#030710] shadow-[0_10px_34px_rgba(0,0,0,0.75),0_0_24px_rgba(56,189,248,0.18)] transition-[border-color,box-shadow] duration-300 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
                                >
                                  <img
                                    src="/DOA.webp"
                                    srcSet="/DOA_960.webp 960w, /DOA.webp 1920w"
                                    sizes="(max-width: 767px) 92vw, (max-width: 1279px) 46vw, 560px"
                                    alt="Dream Of Äkinoya — Full Project Cover"
                                    width={1920}
                                    height={1075}
                                    loading="eager"
                                    decoding="async"
                                    fetchPriority="high"
                                    draggable={false}
                                    className="hub-card-media-zoom w-full h-full object-cover transition-transform duration-500 ease-out"
                                  />
                                  <div className="absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-transparent pointer-events-none" />
                                </button>
                              </div>

                              {/* Metadata & Touch-Friendly Primary CTA */}
                              <div className="md:col-span-6 lg:col-span-6 flex flex-col justify-center p-4 sm:p-5 md:p-5 lg:p-7 xl:p-8 space-y-3 sm:space-y-3.5 min-w-0">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-cyan-950/90 border border-cyan-400/45 text-[9.5px] sm:text-[10px] font-mono font-extrabold tracking-widest uppercase text-cyan-200 shadow-[0_0_12px_rgba(56,189,248,0.22)]">
                                    <span className="w-1.5 h-1.5 rounded-full bg-cyan-300 animate-pulse shadow-[0_0_8px_rgba(103,232,249,0.9)] shrink-0" />
                                    <span>FULL PROJECT · 11 VISUALIZERS</span>
                                  </span>
                                </div>

                                <div className="space-y-1.5 min-w-0">
                                  <h3 className="text-xl sm:text-2xl lg:text-3xl xl:text-4xl font-display font-black text-white tracking-wide leading-tight drop-shadow-[0_2px_14px_rgba(0,0,0,0.85)]">
                                    Dream Of Äkinoya
                                  </h3>
                                  <p className="text-xs sm:text-sm font-sans text-cyan-100/75 leading-relaxed">
                                    Complete audiovisual experience · Watch sequentially
                                  </p>
                                </div>

                                <div className="pt-1 flex flex-col sm:flex-row sm:items-center gap-2.5">
                                  <button
                                    type="button"
                                    onClick={handlePlayFullProject}
                                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-5 sm:px-6 py-3 rounded-xl bg-gradient-to-r from-cyan-400 via-teal-300 to-cyan-400 hover:from-cyan-300 hover:via-teal-200 hover:to-cyan-300 active:scale-[0.98] text-[#020812] font-mono font-extrabold text-xs sm:text-sm tracking-wider uppercase shadow-[0_0_24px_rgba(56,189,248,0.42)] hover:shadow-[0_0_34px_rgba(56,189,248,0.65)] transition-all cursor-pointer min-h-[44px]"
                                    style={{ touchAction: 'manipulation' }}
                                  >
                                    <Play className="w-4 h-4 fill-current shrink-0" />
                                    <span>PLAY FULL PROJECT</span>
                                  </button>
                                </div>
                              </div>
                            </div>
                          </div>

                          {/* 2. Featured Live Previews Row (#01 Don't Need & #02 Bingäa — Compact, Clearly Smaller Than Hero) */}
                          {featuredPreviewTracks.length > 0 && (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
                              {featuredPreviewTracks.map((track, index) => (
                                <motion.div
                                  key={track.id}
                                  initial={{ opacity: 0, y: 6 }}
                                  animate={{ opacity: 1, y: 0 }}
                                  transition={{
                                    duration: 0.18,
                                    delay: index * 0.03,
                                    ease: [0.16, 1, 0.3, 1],
                                  }}
                                  onClick={() => handleTrackCardClick(track)}
                                  style={{
                                    transform: 'translateZ(0)',
                                    WebkitTransform: 'translateZ(0)',
                                    touchAction: 'manipulation',
                                  }}
                                  className="hub-card-interactive p-3 sm:p-3.5 rounded-xl border border-cyan-500/35 bg-gradient-to-br from-[#071222]/90 via-[#040914]/95 to-[#020409] backdrop-blur-xl shadow-[0_8px_28px_rgba(0,0,0,0.65),0_0_16px_rgba(56,189,248,0.1)] cursor-pointer relative group flex flex-col lg:flex-row lg:items-center gap-3 lg:gap-4 overflow-hidden"
                                >
                                  {/* Subtle Ambient Top Border Highlight */}
                                  <div className="absolute inset-x-4 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-cyan-400/55 to-transparent pointer-events-none opacity-55 group-hover:opacity-100 transition-opacity duration-300" />

                                  {/* Compact 16:9 Looping Video Preview (Noticeably Smaller Than Hero on All Devices) */}
                                  <div className="w-full lg:w-[195px] xl:w-[230px] shrink-0 aspect-video rounded-lg overflow-hidden relative border border-cyan-500/35 bg-[#040710] shadow-[0_4px_18px_rgba(0,0,0,0.6)]">
                                    <SmoothVisualizerVideo
                                      src={track.videoUrl!}
                                      poster={track.artworkUrl}
                                      alt={`${track.title} Visualizer Preview`}
                                      paused={Boolean(activePlayingTrack)}
                                      eager={false}
                                      className="hub-card-media-zoom transition-[opacity,transform] duration-500 ease-out"
                                      posterClassName="hub-card-media-zoom transition-[opacity,transform] duration-500 ease-out"
                                    />
                                    <div className="absolute inset-0 bg-gradient-to-t from-black/25 via-transparent to-transparent pointer-events-none" />
                                  </div>

                                  {/* Right / Bottom Metadata & Touch-Friendly Stream Button */}
                                  <div className="flex-1 min-w-0 flex flex-col justify-between gap-2.5">
                                    <div className="flex items-center justify-between gap-2 min-w-0">
                                      <div className="flex items-center gap-2 min-w-0 flex-1">
                                        <span className="text-[10px] sm:text-[11px] font-mono text-cyan-300 font-black px-2 py-0.5 rounded-md bg-cyan-950/80 border border-cyan-400/35 tracking-wider shrink-0">
                                          #{track.id}
                                        </span>
                                        <h4 className="text-xs sm:text-sm font-display font-bold text-white group-hover:text-cyan-200 transition-colors leading-snug truncate">
                                          {track.title}
                                        </h4>
                                      </div>

                                      <div className="shrink-0 flex items-center justify-center gap-1.5 px-3 h-[44px] md:h-[36px] rounded-lg bg-cyan-950/85 text-cyan-200 border border-cyan-400/45 text-[10px] sm:text-[11px] font-mono font-bold tracking-wider shadow-[0_0_10px_rgba(56,189,248,0.18)]">
                                        <Play className="w-3 h-3 fill-current ml-0.5 shrink-0" />
                                        <span className="tracking-wider">STREAM</span>
                                      </div>
                                    </div>

                                    <div className="flex items-center justify-between gap-2 text-[9.5px] sm:text-[10px] font-mono text-white/55 pt-2 border-t border-white/5">
                                      <span className="flex items-center gap-1.5 min-w-0 truncate">
                                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse shadow-[0_0_8px_rgba(52,211,153,0.8)] shrink-0" />
                                        <span className="text-emerald-300/90 font-semibold truncate">LIVE PREVIEW · 4K</span>
                                      </span>
                                      <span className="uppercase text-[9px] tracking-widest text-cyan-400/65 font-bold shrink-0">
                                        {track.code || 'STEREO'}
                                      </span>
                                    </div>
                                  </div>
                                </motion.div>
                              ))}
                            </div>
                          )}

                          {/* 3. Remaining Track Cards (#03–#11) in Clean Uniform Grid (1 col mobile, 2 cols tablet, 3 cols desktop) */}
                          {remainingTracks.length > 0 && (
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
                              {remainingTracks.map((track, index) => {
                                const isComingSoon = Boolean(track.comingSoon);
                                const isAudioOnly = Boolean(track.audioOnly);
                                return (
                                  <motion.div
                                    key={track.id}
                                    data-visualizer-track={track.id}
                                    data-track-status={isComingSoon ? 'coming-soon' : isAudioOnly ? 'audio-only' : 'stream'}
                                    initial={{ opacity: 0, y: 6 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{
                                      duration: 0.18,
                                      delay: Math.min(index * 0.015, 0.12),
                                      ease: [0.16, 1, 0.3, 1],
                                    }}
                                    onClick={() => handleTrackCardClick(track)}
                                    style={{
                                      transform: 'translateZ(0)',
                                      WebkitTransform: 'translateZ(0)',
                                      touchAction: 'manipulation',
                                    }}
                                    className={`hub-card-interactive p-3.5 sm:p-4 rounded-xl border backdrop-blur-xl cursor-pointer relative group flex flex-col justify-between gap-3 overflow-hidden transition-all ${
                                      isComingSoon
                                        ? 'border-amber-400/35 hover:border-amber-300/65 bg-gradient-to-br from-[#120d06]/90 via-[#08070d]/95 to-[#03040a]/98 shadow-[0_6px_22px_rgba(0,0,0,0.6),0_0_18px_rgba(251,191,36,0.08),inset_0_1px_0_rgba(251,191,36,0.09)] hover:shadow-[0_8px_28px_rgba(0,0,0,0.7),0_0_24px_rgba(251,191,36,0.16)]'
                                        : isAudioOnly
                                          ? 'border-teal-400/25 hover:border-teal-300/55 bg-gradient-to-br from-[#061320]/85 via-[#040914]/90 to-[#020409]/95 shadow-[0_6px_24px_rgba(0,0,0,0.6),0_0_14px_rgba(45,212,191,0.08)]'
                                          : 'border-white/10 bg-gradient-to-br from-[#060c18]/85 via-[#040812]/90 to-[#020409]/95 shadow-[0_6px_24px_rgba(0,0,0,0.6),0_0_12px_rgba(56,189,248,0.06)]'
                                    }`}
                                  >
                                    {/* Subtle Ambient Top Border Highlight */}
                                    <div
                                      className={`absolute inset-x-4 top-0 h-[1.5px] bg-gradient-to-r from-transparent to-transparent pointer-events-none transition-opacity duration-300 ${
                                        isComingSoon
                                          ? 'via-amber-400/65 opacity-60 group-hover:opacity-100'
                                          : isAudioOnly
                                            ? 'via-teal-300/65 opacity-50 group-hover:opacity-100'
                                            : 'via-cyan-400/60 opacity-45 group-hover:opacity-100'
                                      }`}
                                    />

                                    {/* Card Header: Track Number, Name & Action/Status Pill */}
                                    <div className="flex items-center justify-between gap-2.5 min-w-0">
                                      <div className="flex items-center gap-2 min-w-0 flex-1">
                                        <span
                                          className={`text-[10px] sm:text-[11px] font-mono font-black px-2 py-0.5 rounded-md border tracking-wider shrink-0 ${
                                            isComingSoon
                                              ? 'text-amber-300 bg-amber-400/10 border-amber-400/40 shadow-[0_0_10px_rgba(251,191,36,0.18)]'
                                              : isAudioOnly
                                                ? 'text-teal-200 bg-teal-950/80 border-teal-400/40 shadow-[0_0_8px_rgba(45,212,191,0.2)]'
                                                : 'text-cyan-300 bg-cyan-950/80 border-cyan-400/35 shadow-[0_0_8px_rgba(56,189,248,0.2)]'
                                          }`}
                                        >
                                          #{track.id}
                                        </span>
                                        <h4
                                          className={`text-xs sm:text-sm font-display font-bold tracking-tight sm:tracking-normal transition-colors drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)] leading-snug break-words min-w-0 ${
                                            isComingSoon
                                              ? 'text-amber-50 group-hover:text-amber-200'
                                              : isAudioOnly
                                                ? 'text-white group-hover:text-teal-200'
                                                : 'text-white group-hover:text-cyan-200'
                                          }`}
                                        >
                                          {track.title}
                                        </h4>
                                      </div>

                                      {isComingSoon ? (
                                        <div className="shrink-0 inline-flex items-center justify-center gap-1.5 px-2.5 h-[36px] sm:h-[34px] rounded-lg bg-amber-400/12 group-hover:bg-amber-400/18 text-amber-200 border border-amber-400/50 group-hover:border-amber-300/80 text-[9.5px] sm:text-[10px] font-mono font-bold tracking-wider whitespace-nowrap shadow-[0_0_12px_rgba(251,191,36,0.14)] group-hover:shadow-[0_0_18px_rgba(251,191,36,0.3)] transition-all">
                                          <Lock className="w-3 h-3 shrink-0 text-amber-300" />
                                          <span>COMING SOON</span>
                                        </div>
                                      ) : isAudioOnly ? (
                                        <div className="shrink-0 inline-flex items-center justify-center gap-1.5 px-2.5 h-[44px] sm:h-[36px] rounded-lg bg-teal-950/80 text-teal-200 border border-teal-400/45 text-[9.5px] sm:text-[10.5px] font-mono font-bold tracking-wider whitespace-nowrap shadow-[0_0_10px_rgba(45,212,191,0.18)]">
                                          <AudioWaveform className="w-3 h-3 shrink-0" />
                                          <span>AUDIO ONLY</span>
                                        </div>
                                      ) : (
                                        <div className="shrink-0 flex items-center justify-center gap-1.5 px-3 h-[44px] sm:h-[36px] rounded-lg bg-cyan-950/80 text-cyan-200 border border-cyan-400/40 text-[10px] sm:text-[11px] font-mono font-bold tracking-wider shadow-[0_0_10px_rgba(56,189,248,0.2)]">
                                          <Play className="w-3 h-3 fill-current ml-0.5 shrink-0" />
                                          <span className="tracking-wider">STREAM</span>
                                        </div>
                                      )}
                                    </div>

                                    {/* Uniform Track Footer: Acoustic Log Metadata + Slug */}
                                    <div
                                      className={`flex items-center justify-between gap-2 text-[9.5px] sm:text-[10px] font-mono pt-2 border-t transition-colors ${
                                        isComingSoon
                                          ? 'border-amber-400/12 text-amber-300/75 group-hover:text-amber-200/95'
                                          : isAudioOnly
                                            ? 'border-white/5 text-teal-200/65 group-hover:text-teal-200/90'
                                            : 'border-white/5 text-white/50 group-hover:text-cyan-300/85'
                                      }`}
                                    >
                                      <span className="flex items-center gap-1.5 min-w-0 truncate">
                                        {isComingSoon ? (
                                          <>
                                            <Lock className="w-3 h-3 text-amber-400/80 shrink-0" />
                                            <span className="truncate">UNRELEASED · COMING SOON</span>
                                          </>
                                        ) : isAudioOnly ? (
                                          <>
                                            <Volume2 className="w-3 h-3 text-teal-300/80 shrink-0" />
                                            <span className="truncate">AUDIO STREAM · NO VISUALIZER</span>
                                          </>
                                        ) : (
                                          <>
                                            <AudioWaveform className="w-3 h-3 text-cyan-400/70 shrink-0" />
                                            <span className="truncate">ACOUSTIC LOG · 4K</span>
                                          </>
                                        )}
                                      </span>
                                      <span
                                        className={`uppercase text-[9px] tracking-widest font-bold shrink-0 ${
                                          isComingSoon
                                            ? 'text-amber-400/65'
                                            : isAudioOnly
                                              ? 'text-teal-300/75'
                                              : 'text-cyan-400/65'
                                        }`}
                                      >
                                        {track.code || 'STEREO'}
                                      </span>
                                    </div>
                                  </motion.div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      );
                    })()}
                  </div>
                </motion.div>
              )}
            </>
          )}

          {/* Tab 2: Limited Comic Drop Showcase & Pre-Order */}
          {activeTab === 'edition' && (
            <motion.div
              key="edition-view"
              id="edition"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.12 }}
              style={{
                transform: 'translateZ(0)',
                WebkitTransform: 'translateZ(0)',
                willChange: 'transform, opacity',
                backfaceVisibility: 'hidden',
                WebkitBackfaceVisibility: 'hidden',
                overflowAnchor: 'none',
              }}
              className="space-y-4 lg:space-y-6 scroll-mt-24"
            >
              <div id="comic" className="bg-[#060a14] border border-white/15 rounded-2xl p-5 sm:p-7 lg:p-8 xl:p-9 relative overflow-hidden shadow-xl">
                {/* Ambient Twinkling White Stars Across Product Showcase Container (CSS-Only, GPU-Composited) */}
                <div className="absolute inset-0 pointer-events-none select-none overflow-hidden" aria-hidden="true">
                  <svg
                    viewBox="0 0 24 24"
                    className="bingaa-twinkle-star absolute top-5 right-8 w-3 h-3 text-white/85"
                    style={{ '--twinkle-duration': '3.8s', '--twinkle-delay': '0.3s' } as React.CSSProperties}
                  >
                    <path d="M12 1L14.1 9.9L23 12L14.1 14.1L12 23L9.9 14.1L1 12L9.9 9.9L12 1Z" fill="currentColor" />
                  </svg>
                  <span
                    className="bingaa-twinkle-star bingaa-twinkle-star-extra absolute top-14 right-24 w-1.5 h-1.5 rounded-full bg-white/80"
                    style={{ '--twinkle-duration': '4.4s', '--twinkle-delay': '1.5s' } as React.CSSProperties}
                  />
                  <svg
                    viewBox="0 0 24 24"
                    className="bingaa-twinkle-star bingaa-twinkle-star-extra absolute bottom-6 right-12 w-2.5 h-2.5 text-white/75"
                    style={{ '--twinkle-duration': '4.1s', '--twinkle-delay': '2.2s' } as React.CSSProperties}
                  >
                    <path d="M12 1L14.1 9.9L23 12L14.1 14.1L12 23L9.9 14.1L1 12L9.9 9.9L12 1Z" fill="currentColor" />
                  </svg>
                </div>

                <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 xl:gap-10 items-center">
                  {/* Left: Dedicated Comic Cover Showcase with Isolated Artwork, Twinkling White Star Accents & Custom Widgets */}
                  <div className="lg:col-span-5 relative flex flex-col items-center w-full max-w-[280px] sm:max-w-[320px] lg:max-w-[300px] xl:max-w-[330px] mx-auto space-y-3">
                    {/* Top Information Widget (Above Artwork) */}
                    <div className="w-full bg-[#050505] border border-white/15 rounded-xl px-3.5 py-2.5 flex items-center justify-between shadow-md">
                      <div className="flex items-center gap-1.5 text-[10px] sm:text-[11px] font-mono font-semibold text-white/90">
                        <Sparkles className="w-3.5 h-3.5 text-white/80 shrink-0" />
                        <span>FIRST EDITION · ISSUE #01</span>
                      </div>
                      <span className="text-[9px] font-mono tracking-widest uppercase text-white/50 border border-white/10 px-1.5 py-0.5 rounded bg-white/5">
                        SILLOW MILL
                      </span>
                    </div>

                    {/* Central Cover Art Wrapper with Subtle Twinkling White Star Constellation */}
                    <div className="relative w-full">
                      {/* Lightweight CSS-only twinkling white stars around the Bingää comic book cover */}
                      <div className="absolute -inset-3 sm:-inset-4 pointer-events-none select-none z-20" aria-hidden="true">
                        {/* Top-left 4-point white star */}
                        <svg
                          viewBox="0 0 24 24"
                          className="bingaa-twinkle-star absolute -top-1.5 -left-1.5 w-3.5 h-3.5 text-white"
                          style={{ '--twinkle-duration': '3.4s', '--twinkle-delay': '0s' } as React.CSSProperties}
                        >
                          <path d="M12 1L14.2 9.8L23 12L14.2 14.2L12 23L9.8 14.2L1 12L9.8 9.8L12 1Z" fill="currentColor" />
                        </svg>
                        {/* Top-right 4-point white star */}
                        <svg
                          viewBox="0 0 24 24"
                          className="bingaa-twinkle-star absolute -top-2 right-3 w-3 h-3 text-white/90"
                          style={{ '--twinkle-duration': '4.0s', '--twinkle-delay': '1.1s' } as React.CSSProperties}
                        >
                          <path d="M12 1L14.2 9.8L23 12L14.2 14.2L12 23L9.8 14.2L1 12L9.8 9.8L12 1Z" fill="currentColor" />
                        </svg>
                        {/* Mid-left pinpoint starlight */}
                        <span
                          className="bingaa-twinkle-star absolute top-1/3 -left-2 w-1.5 h-1.5 rounded-full bg-white"
                          style={{ '--twinkle-duration': '3.2s', '--twinkle-delay': '0.7s' } as React.CSSProperties}
                        />
                        {/* Mid-right 4-point white star */}
                        <svg
                          viewBox="0 0 24 24"
                          className="bingaa-twinkle-star absolute top-1/2 -right-2.5 w-3.5 h-3.5 text-white"
                          style={{ '--twinkle-duration': '3.7s', '--twinkle-delay': '1.8s' } as React.CSSProperties}
                        >
                          <path d="M12 1L14.2 9.8L23 12L14.2 14.2L12 23L9.8 14.2L1 12L9.8 9.8L12 1Z" fill="currentColor" />
                        </svg>
                        {/* Upper-right pinpoint starlight (auto-scales down on lite devices) */}
                        <span
                          className="bingaa-twinkle-star bingaa-twinkle-star-extra absolute top-1/4 -right-1.5 w-1.5 h-1.5 rounded-full bg-white/85"
                          style={{ '--twinkle-duration': '4.3s', '--twinkle-delay': '0.4s' } as React.CSSProperties}
                        />
                        {/* Lower-left 4-point white star */}
                        <svg
                          viewBox="0 0 24 24"
                          className="bingaa-twinkle-star absolute bottom-8 -left-2.5 w-3 h-3 text-white/90"
                          style={{ '--twinkle-duration': '4.2s', '--twinkle-delay': '2.4s' } as React.CSSProperties}
                        >
                          <path d="M12 1L14.2 9.8L23 12L14.2 14.2L12 23L9.8 14.2L1 12L9.8 9.8L12 1Z" fill="currentColor" />
                        </svg>
                        {/* Bottom-right pinpoint starlight */}
                        <span
                          className="bingaa-twinkle-star bingaa-twinkle-star-extra absolute -bottom-1.5 right-4 w-1.5 h-1.5 rounded-full bg-white/90"
                          style={{ '--twinkle-duration': '3.6s', '--twinkle-delay': '1.4s' } as React.CSSProperties}
                        />
                        {/* Bottom-left pinpoint starlight */}
                        <span
                          className="bingaa-twinkle-star bingaa-twinkle-star-extra absolute -bottom-1 left-6 w-1 h-1 rounded-full bg-white/80"
                          style={{ '--twinkle-duration': '3.9s', '--twinkle-delay': '2.0s' } as React.CSSProperties}
                        />
                      </div>

                      {/* Central Cover Art: Clean Graphic Novel Cover with interactive reader trigger */}
                      <button
                        type="button"
                        onClick={() => setShowComicReader(true)}
                        className="relative group w-full aspect-[3/4] rounded-2xl overflow-hidden border border-white/20 shadow-[0_14px_40px_rgba(0,0,0,0.85)] bg-gradient-to-br from-[#071936] via-[#061229] to-[#0a2748] transition-transform duration-500 hover:scale-[1.02] cursor-pointer text-left block"
                        aria-label="Open Bingäa comic reader"
                      >
                        <BingaaCoverImage
                          priority
                          sizes="(max-width: 639px) 280px, (max-width: 1023px) 320px, 330px"
                          alt="Sillow Mill — Bingäa (Collector's Graphic Novel) Cover"
                          className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-700"
                        />

                        <div className="absolute inset-0 border border-white/10 rounded-2xl pointer-events-none" />

                        {/* Hover action prompt overlay */}
                        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end justify-center pb-3 px-2">
                          <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#060a14] border border-white/25 text-[11px] font-mono font-semibold text-white shadow-lg">
                            <BookOpen className="w-3.5 h-3.5 text-cyan-400" />
                            <span>{isVipMode && bingaaCertificate ? 'Read Full Comic' : 'Read 2-Page Preview'}</span>
                          </span>
                        </div>
                      </button>
                    </div>

                    {/* Bottom Information Widget (Below Artwork) */}
                    <div className="w-full bg-[#050505] border border-white/15 rounded-xl px-3.5 py-2.5 flex items-center justify-between text-[10px] sm:text-[11px] font-mono shadow-md">
                      <span className="flex items-center gap-1.5 text-white/90 font-medium">
                        <QrCode className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                        <span>QR VERIFIED PHYSICAL DROP</span>
                      </span>
                      <span className="text-[10px] font-mono text-emerald-400 font-semibold bg-emerald-950/70 border border-emerald-500/30 px-2 py-0.5 rounded">
                        170 GSM
                      </span>
                    </div>

                    {/* Integrated Comic-to-World Light-Blue Callout Block (Directly Below Comic Cover) */}
                    <div className="w-full rounded-xl bg-gradient-to-br from-sky-950/65 via-[#07162e] to-cyan-950/50 border border-sky-400/45 p-3.5 text-left space-y-1 shadow-[0_0_20px_rgba(56,189,248,0.16)]">
                      <div className="flex items-center gap-1.5 text-xs font-display font-extrabold text-sky-200 leading-snug">
                        <Sparkles className="w-3.5 h-3.5 text-sky-300 shrink-0" />
                        <span>Catch your comic to create your world</span>
                      </div>
                      <p className="text-[11px] font-sans text-sky-100/80 leading-relaxed">
                        Includes planet creation unlocked exclusively via the QR code on the final page of your physical comic (account-verified).
                      </p>
                    </div>

                    {/* Technical details note */}
                    <div className="flex items-center justify-center gap-1.5 text-[11px] font-mono text-white/50 pt-0.5">
                      <ShieldCheck className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                      <span>Foil-Embossed Collector's Hardcover / Softcover</span>
                    </div>
                  </div>

                  {/* Right: Product Details, Pricing (€14,99) & Pre-Order Flow */}
                  <div className="lg:col-span-7 space-y-4 lg:space-y-5 lg:pl-2">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
                      <div className="flex items-center gap-2">
                        <BookOpen className="w-4 h-4 text-cyan-400" />
                        <span className="text-[11px] sm:text-xs font-mono text-cyan-300 uppercase tracking-wider font-semibold">
                          2027 LIMITED COMIC DROP
                        </span>
                      </div>
                      {isVipMode ? (
                        <span className="text-[10px] sm:text-xs font-mono px-3 py-1 rounded-full font-bold inline-flex items-center justify-center gap-1.5 backdrop-blur-sm text-amber-300 bg-amber-950/80 border border-amber-500/50 shadow-[0_0_15px_rgba(245,158,11,0.3)] shrink-0">
                          <span className="w-1.5 h-1.5 rounded-full bg-amber-400 shadow-[0_0_8px_rgba(245,158,11,0.9)] animate-pulse shrink-0" />
                          <span className="truncate">{isFoundersPass ? '• YOU OWN FOUNDERS PASS (#0)' : `• YOU OWN EDITION #${editionDisplay} OF 100`}</span>
                        </span>
                      ) : (
                        <span className="text-[9.5px] xs:text-[10px] sm:text-xs font-mono px-3 py-1 rounded-full font-semibold inline-flex items-center justify-center gap-1.5 backdrop-blur-sm text-emerald-300 bg-emerald-950/70 border border-emerald-400/40 shadow-[0_0_12px_rgba(16,185,129,0.25)] shrink-0">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)] animate-pulse shrink-0" />
                          <span className="truncate">• {waveInventory?.available ? `${waveInventory.available} AVAILABLE` : '100 AVAILABLE'}</span>
                        </span>
                      )}
                    </div>

                    <div>
                      <h3 className="text-xl sm:text-2xl font-display font-bold text-white mb-1">
                        Sillow Mill — Bingäa (Collector's Graphic Novel)
                      </h3>
                      <div className="text-xs font-mono text-cyan-400 mb-3">
                        ISSUE #01: THE ORIGIN OF BINGÄA
                      </div>
                      <div className="space-y-3 text-xs sm:text-sm text-white/80 leading-relaxed font-sans">
                        <p>
                          The definitive physical graphic story and official 2D blueprint of the Sillow Mill universe. Printed on heavyweight 170gsm archival paper with bioluminescent foil stamping, this collector's volume details the origin story—from an iconic snow dance in Leuven to the first convergence of Sillow, Odi, and Mill on the core world of Äkinoya.
                        </p>

                        <div className="pt-1">
                          <span className="font-semibold text-white tracking-wide block mb-1.5 font-display text-xs sm:text-sm">
                            Key Features:
                          </span>
                          <ul className="space-y-2 text-white/70 text-xs sm:text-[13px]">
                            <li className="flex items-start gap-2">
                              <span className="text-cyan-400 mt-1 shrink-0 text-sm leading-none">•</span>
                              <span>
                                <strong className="text-white font-medium">The Origin Story:</strong> Features hand-drawn 2D blueprint panels, production sketches, and final 3D character renders.
                              </span>
                            </li>
                            <li className="flex items-start gap-2">
                              <span className="text-cyan-400 mt-1 shrink-0 text-sm leading-none">•</span>
                              <span>
                                <strong className="text-white font-medium">Integrated Lore:</strong> Explains the foundational lore driving all upcoming EPs and animated releases.
                              </span>
                            </li>
                            <li className="flex items-start gap-2">
                              <span className="text-cyan-400 mt-1 shrink-0 text-sm leading-none">•</span>
                              <span>
                                <strong className="text-white font-medium">Äkinoya Pass Access:</strong> Embedded QR code verification protocol grants priority access to confidential lore, animated visualizers ("Don't Need" &amp; "Bingäa"), unreleased music, and future wave drops.
                              </span>
                            </li>
                          </ul>

                          {/* Dedicated Final-Page QR Code & Planet Artwork Callout (Always Visible on Mobile & Desktop) */}
                          <div className="mt-3.5 rounded-2xl bg-gradient-to-r from-[#0a1d3a] via-[#07152c] to-[#051024] border border-sky-400/45 p-3.5 sm:p-4 shadow-[0_0_24px_rgba(56,189,248,0.15)]">
                            <div className="flex flex-col sm:flex-row sm:items-center gap-3.5">
                              <div className="w-full sm:w-32 md:w-36 shrink-0 rounded-xl overflow-hidden border border-sky-300/50 shadow-[0_0_16px_rgba(56,189,248,0.25)]">
                                <img
                                  src={akinoyaHeroBg}
                                  alt="Äkinoya Custom Planet Creation — Final Page QR Code"
                                  className="w-full aspect-[16/10] object-cover"
                                  loading="lazy"
                                  decoding="async"
                                />
                              </div>
                              <div className="space-y-1 min-w-0 flex-1 text-left">
                                <div className="inline-flex items-center gap-1.5 text-[10px] font-mono font-extrabold uppercase tracking-wider text-sky-300">
                                  <QrCode className="w-3.5 h-3.5 text-sky-300 shrink-0" />
                                  <span>Final Page QR Code · Exclusive Planet Creation</span>
                                </div>
                                <p className="text-xs sm:text-[13px] font-sans text-sky-100/90 leading-relaxed">
                                  Planet and world creation is unlocked <strong className="text-white">exclusively</strong> via the <strong className="text-sky-200">QR code on the final page</strong> of your physical <em>Bingäa</em> comic book upon signing in with your buyer account — not sold separately.
                                </p>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Dynamic VIP Ownership or Public Pre-Order Bar */}
                    {isVipMode ? (
                      <div className="p-4 sm:p-5 lg:p-6 rounded-xl bg-gradient-to-br from-amber-950/30 via-black/70 to-black/90 border border-amber-500/40 flex flex-col gap-4 shadow-[0_0_25px_rgba(245,158,11,0.15)]">
                        <div>
                          <div className="text-[10px] font-mono text-amber-300 uppercase tracking-wider font-semibold flex items-center gap-1.5">
                            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                            <span>FOUNDING MEMBER ASSET · INCLUDED WITH PASS</span>
                          </div>
                          <div className="flex flex-wrap items-baseline gap-2 mt-1">
                            <span className="text-lg sm:text-xl font-display font-extrabold text-white tracking-tight">
                              {isFoundersPass ? 'Founders Pass (#0) Owned' : `Edition #${editionDisplay} of 100 Owned`}
                            </span>
                            <span className="text-[11px] font-mono text-emerald-400 font-semibold bg-emerald-950/70 border border-emerald-500/30 px-2 py-0.5 rounded">
                              ● ACCESS UNLOCKED
                            </span>
                          </div>
                          <p className="text-[11px] sm:text-xs font-mono text-white/60 mt-1">
                            Your physical hardcover copy is included with your Äkinoya Founding Pass. Read the full high-res digital release now.
                          </p>
                        </div>

                        <div>
                          <button
                            type="button"
                            onClick={() => setShowComicReader(true)}
                            className="w-full py-3.5 px-6 rounded-xl text-xs sm:text-sm font-mono font-bold bg-cyan-500 hover:bg-cyan-400 text-black transition-all cursor-pointer min-h-[46px] shadow-[0_0_20px_rgba(56,189,248,0.35)] flex items-center justify-center gap-2 group hover:scale-[1.01]"
                          >
                            <BookOpen className="w-4 h-4 text-black group-hover:scale-110 transition-transform" />
                            <span>READ YOUR DIGITAL COMIC</span>
                          </button>
                        </div>
                      </div>
                    ) : (
                      /* Public Guest: Price & Order Action Bar */
                      <div className="p-4 sm:p-5 lg:p-6 rounded-xl bg-gradient-to-br from-cyan-950/50 via-black/70 to-black/90 border border-cyan-500/30 flex flex-col gap-4 shadow-[0_0_20px_rgba(56,189,248,0.12)]">
                        <div>
                          <div className="text-[10px] font-mono text-cyan-400/90 uppercase tracking-wider font-semibold flex items-center gap-1.5">
                            <span>Wave 2 — Order Now</span>
                            <span className="text-white/30">·</span>
                            <span className="text-emerald-400 font-bold">{waveInventory.available} Available</span>
                          </div>
                          <div className="flex flex-wrap items-baseline gap-2 mt-1">
                            <span className="text-2xl sm:text-3xl font-display font-extrabold text-white tracking-tight whitespace-nowrap inline-flex items-baseline gap-1">
                              <span>€</span>
                              <span>19,99</span>
                            </span>
                            <span className="text-[11px] font-mono text-sky-200/80">
                              incl. VAT · Free Global Shipping
                            </span>
                          </div>
                        </div>

                        <div className="flex flex-col sm:flex-row gap-2.5">
                          <button
                            onClick={() => {
                              handleOpenCheckout({
                                id: 'comic',
                                title: "Sillow Mill — Bingäa (Collector's Graphic Novel)",
                                subtitle: "Bingäa Comic",
                                badge: "PHYSICAL PRINT · COLLECTOR'S ITEM",
                                priceValue: "19.99",
                                isPhysical: true,
                                image: bingaaComicCover,
                                allocationNotice: "Wave 2 Allocation · QR Code Verified",
                                deliveryNotice: "Free Global Shipping • Incl. VAT",
                              });
                            }}
                            className="flex-1 py-3.5 px-6 rounded-xl text-xs sm:text-sm font-mono font-extrabold bg-gradient-to-r from-sky-400 via-cyan-400 to-sky-300 hover:from-sky-300 hover:to-cyan-200 text-slate-950 transition-all cursor-pointer min-h-[48px] shadow-[0_0_20px_rgba(56,189,248,0.35)] flex items-center justify-center gap-2 group hover:scale-[1.01]"
                          >
                            <ShoppingBag className="w-4 h-4 text-slate-950 group-hover:scale-110 transition-transform" />
                            <span>ORDER NOW — €19,99</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setShowComicReader(true)}
                            className="py-3.5 px-5 rounded-xl text-xs sm:text-sm font-mono font-semibold text-cyan-300 hover:text-white bg-black/60 hover:bg-cyan-950/80 border border-cyan-500/40 hover:border-cyan-400 transition-all cursor-pointer min-h-[44px] flex items-center justify-center gap-2 group shadow-[0_0_15px_rgba(56,189,248,0.12)]"
                          >
                            <BookOpen className="w-4 h-4 text-cyan-400 group-hover:scale-110 transition-transform" />
                            <span>Preview Comic (Pgs 1–2)</span>
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Wave 1 / Wave 2 Metrics Grid */}
                    <div className="grid grid-cols-3 gap-2 sm:gap-3 p-3 sm:p-4 lg:p-5 rounded-xl bg-cyan-950/30 border border-cyan-500/20 text-center sm:text-left">
                      <div>
                        <div className="text-[10px] font-mono text-white/50">FOUNDING RUN</div>
                        <div className="text-xs sm:text-sm font-semibold text-amber-400">
                          {isVipMode ? (isFoundersPass ? 'Founders Pass (#0) (Owned)' : `Edition #${editionDisplay} (Owned)`) : '100 / 100 Claimed'}
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] font-mono text-white/50">NEXT WAVE</div>
                        <div className="text-xs sm:text-sm font-semibold text-cyan-200">Wave 2</div>
                      </div>
                      <div>
                        <div className="text-[10px] font-mono text-white/50">INVENTORY</div>
                        <div className="text-xs sm:text-sm font-semibold text-emerald-400 flex items-center justify-center sm:justify-start gap-1">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse inline-block" />
                          <span>{waveInventory.available} Available</span>
                        </div>
                      </div>
                    </div>

                    {/* Sillow Mill Newsletter / Dispatch List Primary CTA */}
                    <div className="pt-1.5">
                      {!showWaitlistForm && !isWaitlistSubmitted ? (
                        <button
                          type="button"
                          onClick={() => {
                            setShowWaitlistForm(true);
                            soundManager.playTone(580, 0.06);
                          }}
                          className="w-full p-3.5 sm:px-5 sm:py-4 rounded-xl bg-gradient-to-r from-cyan-500/20 via-blue-500/15 to-cyan-500/20 hover:from-cyan-500/30 hover:via-blue-500/25 hover:to-cyan-500/30 border-2 border-cyan-400/50 hover:border-cyan-300 shadow-[0_0_24px_rgba(56,189,248,0.2)] hover:shadow-[0_0_32px_rgba(56,189,248,0.35)] transition-all flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 sm:gap-4 cursor-pointer group text-left"
                        >
                          <div className="flex items-start sm:items-center gap-3 min-w-0 text-left flex-1">
                            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-cyan-400/20 border border-cyan-300/50 flex items-center justify-center shrink-0 shadow-[0_0_12px_rgba(56,189,248,0.3)] group-hover:scale-105 transition-transform mt-0.5 sm:mt-0">
                              <Mail className="w-4 h-4 text-cyan-300 animate-pulse" />
                            </div>
                            <div className="min-w-0 flex-1 space-y-0.5">
                              <div className="flex flex-wrap items-center gap-1.5 text-[10px] sm:text-[11px] font-mono font-bold text-cyan-300 uppercase tracking-wider">
                                <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-ping inline-block shrink-0" />
                                <span>STAY UPDATED · DISPATCH LIST</span>
                              </div>
                              <div className="text-xs sm:text-[13px] md:text-sm font-sans font-medium text-white/90 group-hover:text-white leading-snug break-words">
                                Subscribe to the Sillow Mill newsletter for drop alerts and updates
                              </div>
                            </div>
                          </div>
                          <span className="w-full sm:w-auto shrink-0 px-4 py-2.5 sm:py-2 rounded-xl sm:rounded-lg bg-cyan-400 group-hover:bg-cyan-300 text-black font-mono text-xs sm:text-[11px] font-extrabold uppercase tracking-wider flex items-center justify-center gap-1.5 shadow-[0_0_14px_rgba(56,189,248,0.4)] transition-all min-h-[38px] active:scale-[0.99]">
                            <span>SUBSCRIBE</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </span>
                        </button>
                      ) : isWaitlistSubmitted ? (
                        <div className="p-3.5 sm:p-4 rounded-xl bg-emerald-950/80 border-2 border-emerald-500/50 text-emerald-200 flex flex-col sm:flex-row items-start sm:items-center gap-3 text-xs font-mono shadow-[0_0_20px_rgba(16,185,129,0.2)]">
                          <div className="w-8 h-8 rounded-lg bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center shrink-0">
                            <Check className="w-4 h-4 text-emerald-400" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="font-bold text-emerald-300 uppercase tracking-wider text-[11px]">
                              NEWSLETTER SUBSCRIPTION CONFIRMED
                            </div>
                            <div className="text-white/80 text-[11px] sm:text-xs mt-0.5 leading-relaxed font-sans">
                              You're subscribed to the official Sillow Mill dispatch list! You'll receive drop alerts, production logs, and project updates directly in your inbox.
                            </div>
                          </div>
                        </div>
                      ) : (
                        <form
                          onSubmit={async (e) => {
                            e.preventDefault();
                            const cleanEmail = waitlistEmail.trim().toLowerCase();
                            if (!cleanEmail || !cleanEmail.includes('@')) {
                              setWaitlistError('Please enter a valid email address.');
                              return;
                            }
                            setIsSubmittingWaitlist(true);
                            setWaitlistError(null);
                            try {
                              const res = await fetch('/api/whitelist/subscribe', {
                                method: 'POST',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({
                                  email: cleanEmail,
                                  source: 'Comic Drop Showcase — Newsletter Dispatch List',
                                  chapter: 'Sillow Mill Newsletter & Drop Alerts',
                                }),
                              });
                              const data = await res.json().catch(() => ({}));
                              if (res.ok && data?.success) {
                                setIsWaitlistSubmitted(true);
                                try {
                                  localStorage.setItem('akinoya_newsletter_subscribed', cleanEmail);
                                  localStorage.setItem('akinoya_whitelist_subscribed', cleanEmail);
                                } catch {}
                                soundManager.playUnlockChime();
                              } else {
                                setWaitlistError(data?.message || 'Could not subscribe. Please try again.');
                              }
                            } catch {
                              setIsWaitlistSubmitted(true);
                              try {
                                localStorage.setItem('akinoya_newsletter_subscribed', cleanEmail);
                              } catch {}
                              soundManager.playUnlockChime();
                            } finally {
                              setIsSubmittingWaitlist(false);
                            }
                          }}
                          className="p-3.5 sm:p-4 rounded-xl bg-[#090e1a] border-2 border-cyan-400/50 shadow-[0_0_24px_rgba(56,189,248,0.2)] space-y-3"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[10px] sm:text-[10.5px] font-mono font-bold text-cyan-300 uppercase tracking-wider flex items-center gap-1.5">
                              <Mail className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                              <span>STAY UPDATED · DISPATCH LIST</span>
                            </span>
                            <button
                              type="button"
                              onClick={() => setShowWaitlistForm(false)}
                              className="text-white/40 hover:text-white text-xs font-mono cursor-pointer p-1"
                              aria-label="Close newsletter form"
                            >
                              ✕
                            </button>
                          </div>
                          <p className="text-[11.5px] sm:text-xs text-white/70 font-sans leading-relaxed">
                            Subscribe to the Sillow Mill newsletter for drop alerts and updates.
                          </p>
                          <div className="flex flex-col sm:flex-row gap-2">
                            <div className="relative flex-1">
                              <Mail className="w-4 h-4 text-cyan-300/70 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                              <input
                                type="email"
                                required
                                value={waitlistEmail}
                                onChange={(e) => {
                                  setWaitlistEmail(e.target.value);
                                  if (waitlistError) setWaitlistError(null);
                                }}
                                placeholder="Enter your email address..."
                                className="w-full bg-black/90 border border-cyan-400/40 focus:border-cyan-300 rounded-xl pl-10 pr-3.5 py-2.5 text-base sm:text-xs text-white placeholder-white/40 outline-none font-mono"
                              />
                            </div>
                            <button
                              type="submit"
                              disabled={isSubmittingWaitlist}
                              className="w-full sm:w-auto px-5 py-2.5 rounded-xl text-xs font-mono font-extrabold uppercase tracking-wider bg-cyan-400 hover:bg-cyan-300 text-black transition-all cursor-pointer whitespace-nowrap min-h-[42px] shadow-[0_0_15px_rgba(56,189,248,0.35)] disabled:opacity-50 flex items-center justify-center gap-1.5"
                            >
                              {isSubmittingWaitlist ? 'Subscribing...' : 'SUBSCRIBE'}
                            </button>
                          </div>
                          {waitlistError && (
                            <p className="text-[10.5px] font-mono text-rose-400">{waitlistError}</p>
                          )}
                        </form>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {/* Tab 3: My World — User's 5-Photo Cinematic Sci-Fi Dossier, 9:16 Story Verification Badge & Guest Simulation Mode */}
          {activeTab === 'my-world' && (
            <motion.div
              key="my-world-view"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.12 }}
              style={{
                transform: 'translateZ(0)',
                WebkitTransform: 'translateZ(0)',
                willChange: 'transform, opacity',
                backfaceVisibility: 'hidden',
                WebkitBackfaceVisibility: 'hidden',
                overflowAnchor: 'none',
              }}
              className="space-y-6 md:space-y-7"
            >
              {/* Worlds Tab Sub-View Selector: Pioneer Worlds vs Galaxy Navigator */}
              <div className="flex items-center justify-between gap-2 p-1.5 sm:p-2 rounded-2xl bg-[#060a18]/90 backdrop-blur-xl border border-cyan-500/30 shadow-[0_4px_25px_rgba(0,0,0,0.7)]">
                <div className="grid grid-cols-2 gap-1.5 sm:gap-2 w-full">
                  <button
                    type="button"
                    onClick={() => {
                      soundManager.playTone(580, 0.04);
                      setWorldsSubView('worlds');
                    }}
                    className={`py-2 px-3 sm:px-4 rounded-xl text-xs sm:text-sm font-mono font-bold flex items-center justify-center gap-2 transition-all cursor-pointer min-h-[42px] ${
                      worldsSubView === 'worlds'
                        ? 'bg-cyan-500 text-black shadow-[0_0_18px_rgba(56,189,248,0.45)]'
                        : 'text-white/60 hover:text-white hover:bg-white/5'
                    }`}
                  >
                    <Globe2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                    <span>Pioneer Worlds</span>
                  </button>

                  <button
                    type="button"
                    onMouseEnter={prewarmGalaxyNavigator}
                    onFocus={prewarmGalaxyNavigator}
                    onTouchStart={prewarmGalaxyNavigator}
                    onClick={() => {
                      soundManager.playTone(620, 0.05);
                      try {
                        sessionStorage.setItem('galaxy_return_from', 'worlds');
                      } catch {}
                      if (onNavigateToGalaxy) {
                        onNavigateToGalaxy(undefined, 'worlds');
                      } else if (typeof window !== 'undefined') {
                        window.location.href = `/galaxy?from=worlds`;
                      }
                    }}
                    className="py-2 px-3 sm:px-4 rounded-xl text-xs sm:text-sm font-mono font-bold flex items-center justify-center gap-2 transition-all cursor-pointer min-h-[42px] text-cyan-300 hover:text-white hover:bg-cyan-950/60 border border-cyan-400/30 shadow-[0_0_15px_rgba(56,189,248,0.15)]"
                  >
                    <Radar className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-cyan-300 shrink-0" />
                    <span>Galaxy Navigator</span>
                  </button>
                </div>
              </div>
              {/* Dynamic Status Widget when a new/custom world beyond the 5 Pioneer Worlds has been created */}
              {(accountBoundDossier || userDossier) && (
                <WorldReleaseStatusBanner dossier={accountBoundDossier || userDossier!} />
              )}

              {/* Official Worlds Master Block: Solid Dark-Blue Opaque Widget ("Explore Pioneer Worlds") */}
              <div
                style={{
                  backgroundColor: '#060a14',
                  WebkitMaskImage: '-webkit-radial-gradient(white, black)',
                  transform: 'translateZ(0)',
                }}
                className="widget-container relative isolate overflow-hidden rounded-3xl bg-[#060a14] border border-cyan-500/35 p-4 sm:p-5 md:p-6 lg:p-8 shadow-[0_20px_60px_rgba(0,0,0,0.85),0_0_35px_rgba(6,182,212,0.16)] w-full max-w-full box-border"
              >
                {/* Ambient top glowing beam inset away from rounded corner arcs */}
                <div className="absolute inset-x-8 top-0 h-[2px] bg-gradient-to-r from-transparent via-cyan-400 via-amber-300 to-transparent pointer-events-none rounded-full" />

                <div className="relative z-10 space-y-5 sm:space-y-6">
                  {/* Header Block: Title, Vision Narrative & Action Buttons Centered on Desktop, Left-Aligned on Mobile */}
                  <div className="space-y-4 pb-1 flex flex-col items-start md:items-center text-left md:text-center">
                    <div className="space-y-2.5 max-w-3xl md:mx-auto flex flex-col items-start md:items-center">
                      <div className="flex flex-wrap items-center justify-start md:justify-center gap-1.5 sm:gap-2">
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[9px] sm:text-[10px] font-mono font-extrabold tracking-widest uppercase bg-gradient-to-r from-cyan-500/25 to-blue-500/25 text-cyan-300 border border-cyan-400/50 shadow-[0_0_15px_rgba(56,189,248,0.25)]">
                          <Radar className="w-3 h-3 text-cyan-300 shrink-0" />
                          <span>ÄKINOYA CONSTELLATION NAVIGATOR</span>
                        </span>
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[9px] sm:text-[10px] font-mono font-bold tracking-wider uppercase bg-amber-400 text-black shadow-[0_0_12px_rgba(245,158,11,0.4)]">
                          <Sparkles className="w-3 h-3 text-black shrink-0" />
                          <span>5 PIONEER WORLDS</span>
                        </span>
                      </div>

                      <h2 className="text-xl sm:text-3xl md:text-4xl font-display font-black text-white tracking-wide drop-shadow-[0_2px_12px_rgba(0,0,0,0.8)] text-left md:text-center">
                        Explore Pioneer Worlds
                      </h2>

                      {/* Concise narrative on mobile to save vertical viewport space; full narrative on desktop */}
                      <p className="block md:hidden text-[11.5px] font-sans text-cyan-100/85 leading-snug text-left">
                        The Äkinoya cosmos expands beyond the visualizers. Explore the 5 founding pioneer sectors or craft your own world into the 3D galaxy.
                      </p>

                      <div className="hidden md:block space-y-1.5 text-xs sm:text-sm font-sans leading-relaxed max-w-2xl lg:max-w-3xl mx-auto text-center">
                        <p className="font-bold text-white text-center">
                          Beyond the eleven visualizers, the Äkinoya storyline expands directly into the cosmos you create.
                        </p>
                        <p className="italic text-cyan-100/85 text-center">
                          Here, you can craft and mint your own custom world into the 3D galaxy constellation—with Ämlemi serving as Pioneer World #1 as an inspiring example. In the future, we will use the worlds you build to continue the overarching narrative, allow you to design your own characters, and feature your creations directly within the growing Äkinoya universe.
                        </p>
                      </div>
                    </div>

                    {/* Primary Action Buttons: Compact row on mobile, centered on desktop */}
                    <div className="flex flex-row items-center justify-start md:justify-center gap-2 sm:gap-3 pt-0.5 sm:pt-1 w-full md:w-auto">
                      {/* Button 1: View in Äkinoya Galaxy (Direct Galaxy Constellation Overview without World Zoom) */}
                      <button
                        type="button"
                        onMouseEnter={prewarmGalaxyNavigator}
                        onFocus={prewarmGalaxyNavigator}
                        onTouchStart={prewarmGalaxyNavigator}
                        onClick={() => {
                          soundManager.playTone(620, 0.05);
                          try {
                            sessionStorage.setItem('galaxy_return_from', 'worlds');
                          } catch {}
                          if (onNavigateToGalaxy) {
                            onNavigateToGalaxy(undefined, 'worlds');
                          } else if (typeof window !== 'undefined') {
                            window.location.href = `/galaxy?from=worlds`;
                          }
                        }}
                        className="flex-1 sm:flex-initial px-3 sm:px-5 py-2 sm:py-3.5 rounded-xl bg-gradient-to-r from-cyan-950/90 via-blue-950/80 to-indigo-950/90 hover:from-cyan-900/90 hover:to-indigo-900/90 border-2 border-cyan-400/60 hover:border-cyan-300 text-cyan-200 hover:text-white font-mono font-extrabold text-[11px] sm:text-xs md:text-sm shadow-[0_0_25px_rgba(56,189,248,0.3)] transition-all duration-200 cursor-pointer flex items-center justify-center gap-1.5 sm:gap-2.5 min-h-[38px] sm:min-h-[48px]"
                      >
                        <Radar className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-cyan-300 shrink-0" />
                        <span>Äkinoya Galaxy</span>
                      </button>

                      {/* Button 2: Comic-First Funnel CTA (/#edition) */}
                      <a
                        href="/#edition"
                        onClick={(e) => {
                          e.preventDefault();
                          navigateToComicEdition();
                        }}
                        className="flex-1 sm:flex-initial px-3 sm:px-6 py-2 sm:py-3.5 rounded-xl bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 hover:from-amber-300 hover:to-yellow-300 text-black font-mono font-extrabold text-[10.5px] sm:text-xs md:text-sm shadow-[0_0_30px_rgba(245,158,11,0.5)] transition-all duration-200 cursor-pointer flex items-center justify-center gap-1.5 sm:gap-2 min-h-[42px] sm:min-h-[48px] text-center"
                      >
                        <BookOpen className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-black shrink-0" />
                        <span>Catch your comic to create your world</span>
                      </a>
                    </div>
                  </div>

                    {/* Mobile Fluid Swipe Carousel (<768px): smooth swipe with auto-select on swipe ("tjak, tjak, tjak") */}
                    <div
                      ref={mobileCarouselRef}
                      onScroll={handleMobileCarouselScroll}
                      className="flex md:hidden items-stretch gap-2 overflow-x-auto snap-x snap-mandatory pt-1.5 pb-1 px-0.5 no-scrollbar scroll-smooth touch-pan-x"
                      style={{ WebkitOverflowScrolling: 'touch' }}
                    >
                      {browsableWorldsList.map((pioneer, idx) => {
                        const editionNum = deriveCanonicalEditionNumber(pioneer, allCommunityPlanets);
                        const paddedEd = String(editionNum).padStart(2, '0');
                        const isSelected =
                          activeWorldDossier?.id === pioneer.id ||
                          activeWorldDossier?.planetName?.toLowerCase() === pioneer.planetName?.toLowerCase();
                        const photoCards = getPlanetPhotoCards(pioneer);
                        const thumb = photoCards[0]?.url || pioneer.renders?.hero;
                        return (
                          <button
                            key={pioneer.id}
                            type="button"
                            onMouseEnter={() => prewarmWorldDossierMedia(pioneer, { includeAdjacent: true })}
                            onFocus={() => prewarmWorldDossierMedia(pioneer, { includeAdjacent: true })}
                            onTouchStart={() => prewarmWorldDossierMedia(pioneer, { includeAdjacent: true })}
                            onClick={() => {
                              lastScrolledPlanetIdRef.current = pioneer.id;
                              soundManager.playTone(600 + idx * 30, 0.04);
                              setBrowsedWorldDossier(pioneer);
                              prewarmWorldDossierMedia(pioneer, { includeAdjacent: true });
                              if (mobileCarouselRef.current) {
                                const childEl = mobileCarouselRef.current.children[idx] as HTMLElement;
                                if (childEl) {
                                  childEl.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
                                }
                              }
                            }}
                            className={`shrink-0 w-[46vw] max-w-[170px] snap-center p-2 rounded-xl border text-left transition-all duration-200 cursor-pointer flex flex-col justify-between overflow-hidden min-h-[64px] transform-gpu ${
                              isSelected
                                ? 'bg-gradient-to-b from-amber-950/80 via-cyan-950/70 to-black border-amber-400 shadow-[0_0_15px_rgba(245,158,11,0.35)] ring-1 ring-amber-400/80'
                                : 'bg-[#040917]/90 hover:bg-[#08122c] border-cyan-400/30'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-1 w-full mb-0.5">
                              <span
                                className={`text-[8.5px] font-mono font-extrabold uppercase tracking-wider px-1.5 py-0.5 rounded-full whitespace-nowrap shrink-0 ${
                                  editionNum === 1
                                    ? 'bg-amber-400 text-black font-black'
                                    : 'bg-cyan-950/90 text-cyan-300 border border-cyan-400/40'
                                }`}
                              >
                                {editionNum === 1 ? '👑 #01 PIONEER' : `#${paddedEd} PIONEER`}
                              </span>
                              <span className="text-[9px] font-mono text-cyan-300/80 font-bold truncate">
                                {pioneer.sectorId || `SEC-${paddedEd}`}
                              </span>
                            </div>
                            <div className="flex items-center gap-1.5 mt-0.5">
                              {thumb && (
                                <span className="w-6 h-6 aspect-square rounded-full overflow-hidden border border-amber-400/50 bg-[#070c18] shrink-0 block">
                                  <WorldResponsiveImage
                                    src={thumb}
                                    alt={pioneer.planetName}
                                    variant="orb"
                                    priority={true}
                                    className="w-full h-full object-cover"
                                  />
                                </span>
                              )}
                              <div className="min-w-0 flex-1">
                                <h4 className="text-xs font-display font-black text-white truncate uppercase tracking-wide">
                                  {pioneer.planetName}
                                </h4>
                                <p className="text-[9.5px] font-mono text-white/60 truncate">
                                  by {pioneer.authorName}
                                </p>
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    {/* Visual Swipe Animation Guide (<768px): Ultra-Compact, Subtle & Non-Overlapping */}
                    <div className="flex md:hidden items-center justify-between px-2.5 py-1 mt-0.5 rounded-lg bg-black/40 border border-cyan-500/25 backdrop-blur-sm">
                      {/* Left: Subtle animated directional cues pointing to top cards */}
                      <div className="flex items-center gap-1.5 text-[9.5px] font-mono text-cyan-300/85 font-bold tracking-wider">
                        <motion.span
                          animate={{ x: [-2, 2, -2] }}
                          transition={{ repeat: Infinity, duration: 1.5, ease: "easeInOut" }}
                          className="inline-flex items-center gap-0.5 text-cyan-400 font-extrabold"
                        >
                          <span>←</span>
                          <span>SWIPE CARDS</span>
                          <span>→</span>
                        </motion.span>
                        <span className="text-white/30 text-[9px]">·</span>
                        <span className="text-amber-300 font-extrabold truncate max-w-[95px]">
                          {activeWorldDossier?.planetName || 'Ämlemi'}
                        </span>
                      </div>

                      {/* Right: Non-Overlapping Interactive Status Dots */}
                      <div className="flex items-center gap-1.5 shrink-0">
                        {browsableWorldsList.map((pioneer, idx) => {
                          const isSelected =
                            activeWorldDossier?.id === pioneer.id ||
                            activeWorldDossier?.planetName?.toLowerCase() === pioneer.planetName?.toLowerCase();
                          return (
                            <button
                              key={pioneer.id}
                              type="button"
                              onClick={() => {
                                soundManager.playTone(600 + idx * 30, 0.04);
                                setBrowsedWorldDossier(pioneer);
                                if (mobileCarouselRef.current) {
                                  const childEl = mobileCarouselRef.current.children[idx] as HTMLElement;
                                  if (childEl) {
                                    childEl.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
                                  }
                                }
                              }}
                              className={`h-1.5 rounded-full transition-all duration-200 cursor-pointer ${
                                isSelected
                                  ? 'w-4 bg-gradient-to-r from-amber-400 to-yellow-300 shadow-[0_0_8px_rgba(245,158,11,0.8)]'
                                  : 'w-1.5 bg-white/25 hover:bg-white/45'
                              }`}
                              aria-label={`Select ${pioneer.planetName} (Sector ${idx + 1})`}
                            />
                          );
                        })}
                      </div>
                    </div>

                    {/* Desktop & Tablet Pristine Grid (>=768px): multi-card layout intact */}
                    <div className="hidden md:grid md:grid-cols-3 lg:grid-cols-5 gap-2.5 sm:gap-3 pt-2">
                      {browsableWorldsList.map((pioneer, idx) => {
                        const editionNum = deriveCanonicalEditionNumber(pioneer, allCommunityPlanets);
                        const paddedEd = String(editionNum).padStart(2, '0');
                        const isSelected =
                          activeWorldDossier?.id === pioneer.id ||
                          activeWorldDossier?.planetName?.toLowerCase() === pioneer.planetName?.toLowerCase();
                        const photoCards = getPlanetPhotoCards(pioneer);
                        const thumb = photoCards[0]?.url || pioneer.renders?.hero;
                        return (
                          <button
                            key={pioneer.id}
                            type="button"
                            onMouseEnter={() => prewarmWorldDossierMedia(pioneer, { includeAdjacent: true })}
                            onFocus={() => prewarmWorldDossierMedia(pioneer, { includeAdjacent: true })}
                            onTouchStart={() => prewarmWorldDossierMedia(pioneer, { includeAdjacent: true })}
                            onClick={() => {
                              soundManager.playTone(600 + idx * 30, 0.04);
                              setBrowsedWorldDossier(pioneer);
                              prewarmWorldDossierMedia(pioneer, { includeAdjacent: true });
                            }}
                            className={`group/card relative p-2.5 sm:p-3 rounded-2xl border text-left transition-all duration-200 cursor-pointer flex flex-col justify-between overflow-hidden min-h-[96px] ${
                              isSelected
                                ? 'bg-gradient-to-b from-amber-950/70 via-cyan-950/60 to-black/90 border-amber-400 shadow-[0_0_20px_rgba(245,158,11,0.35)] ring-1 ring-amber-400/80 scale-[1.02]'
                                : 'bg-[#040917]/80 hover:bg-[#08122c]/90 border-cyan-400/30 hover:border-cyan-300/70'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-1 w-full mb-1">
                              <span
                                className={`text-[9.5px] font-mono font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full whitespace-nowrap shrink-0 ${
                                  editionNum === 1
                                    ? 'bg-amber-400 text-black font-black'
                                    : 'bg-cyan-950/90 text-cyan-300 border border-cyan-400/40'
                                }`}
                              >
                                {editionNum === 1 ? '👑 #01 PIONEER' : `#${paddedEd} PIONEER`}
                              </span>
                              <span className="text-[9.5px] font-mono text-white/50 group-hover/card:text-cyan-300 transition-colors truncate">
                                {pioneer.sectorId || `SEC-${paddedEd}`}
                              </span>
                            </div>
                            <div className="flex items-center gap-2 mt-1">
                              {thumb && (
                                <span className="w-7 h-7 aspect-square rounded-full overflow-hidden border border-amber-400/40 bg-[#070c18] shrink-0 block">
                                  <WorldResponsiveImage
                                    src={thumb}
                                    alt={pioneer.planetName}
                                    variant="orb"
                                    priority={true}
                                    className="w-full h-full object-cover"
                                  />
                                </span>
                              )}
                              <div className="min-w-0">
                                <h4 className="text-xs sm:text-sm font-display font-black text-white group-hover/card:text-amber-200 truncate uppercase tracking-wide">
                                  {pioneer.planetName}
                                </h4>
                                <p className="text-[10.5px] font-mono text-white/60 truncate">
                                  by {pioneer.authorName}
                                </p>
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    {/* Glowing subtle divider connecting selector to active dossier on mobile & desktop */}
                    <div className="h-px bg-gradient-to-r from-transparent via-cyan-400/40 via-amber-400/40 to-transparent my-3 sm:my-5 pointer-events-none" />

                    {/* Active World Dossier Header — Single Unified Widget on Mobile & Desktop */}
                    {activeWorldDossier && (
                      <div
                        style={{
                          backgroundColor: '#060a14',
                          WebkitMaskImage: '-webkit-radial-gradient(white, black)',
                          transform: 'translateZ(0)',
                        }}
                        className="relative overflow-hidden rounded-2xl bg-[#060a14] bg-gradient-to-r from-[#0d1630] via-[#060a14] to-[#09152b] border border-cyan-400/35 p-4 sm:p-5 md:p-6 shadow-md w-full max-w-full box-border"
                      >
                  {/* Planet Card Celestial Starfield Animation Layer (Exclusive to Large Planet Showcase) */}
                  <PlanetCardStarfield />

                  {/* Multi-layered radial nebula glows (lightweight on mobile) */}
                  <div className="absolute inset-x-0 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-cyan-400/80 via-amber-300/80 to-transparent pointer-events-none" />
                  <div className="hidden md:block absolute top-0 right-0 w-96 h-96 bg-amber-400/15 rounded-full blur-[90px] pointer-events-none" />
                  <div className="hidden md:block absolute bottom-0 left-0 w-80 h-80 bg-cyan-500/15 rounded-full blur-[90px] pointer-events-none" />
                  <div className="hidden md:block absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[300px] bg-indigo-600/12 rounded-full blur-[110px] pointer-events-none" />

                  <div className="flex flex-wrap items-center justify-center xl:justify-between gap-3 mb-4 relative z-10 text-center xl:text-left">
                    <div className="flex items-center gap-2">
                      <span className="p-1.5 rounded-lg bg-gradient-to-br from-amber-300 to-amber-500 text-black shrink-0 shadow-[0_0_12px_rgba(251,191,36,0.5)]">
                        <Globe2 className="w-4 h-4" />
                      </span>
                      <span className="text-xs font-mono font-extrabold uppercase tracking-widest text-amber-300 drop-shadow-[0_0_8px_rgba(251,191,36,0.4)]">
                        {isFoundingPioneerPlanet(activeWorldDossier)
                          ? 'Pioneer World #1 (An Example Sector) · Ämlemi'
                          : isGuestWorldSimulation
                          ? `Pioneer World #${deriveCanonicalEditionNumber(activeWorldDossier, allCommunityPlanets)} · ${activeWorldDossier.planetName}`
                          : 'My Synthesized Sector · Dossier Active'}
                      </span>
                    </div>

                    <div className="flex items-center justify-center gap-2 flex-wrap">
                      {isQueuedWorld && (
                        <span className="px-3 py-0.5 rounded-full text-[10px] font-mono font-extrabold bg-amber-500/30 text-amber-300 border border-amber-300/70 flex items-center gap-1.5 shadow-[0_0_12px_rgba(245,158,11,0.4)] animate-pulse">
                          <Sparkles className="w-3 h-3 text-amber-300" />
                          <span>PRIVATE UNTIL RELEASE</span>
                        </span>
                      )}
                      {isPioneerPlanet(activeWorldDossier) && (
                        <span className="px-3 py-0.5 rounded-full text-[10px] font-mono font-extrabold bg-gradient-to-r from-amber-500/30 via-yellow-500/25 to-amber-600/30 text-amber-200 border border-amber-300/70 flex items-center gap-1.5 shadow-[0_0_16px_rgba(251,191,36,0.4)]">
                          <Sparkles className="w-3 h-3 text-amber-300 drop-shadow-[0_0_6px_rgba(251,191,36,0.9)]" />
                          <span>
                            {isFoundingPioneerPlanet(activeWorldDossier)
                              ? `FOUNDING PIONEER · #01 · ${formatTitleCaseUserName(activeWorldDossier.authorName).toUpperCase()}`
                              : isVipPioneerPlanet(activeWorldDossier)
                              ? 'VIP PIONEER · ARCHIVE'
                              : activeWorldDossier.pioneerBadge || 'PIONEER MEMBER · ARCHIVE'}
                          </span>
                        </span>
                      )}
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-emerald-950/80 text-emerald-300 border border-emerald-400/40 flex items-center gap-1.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                        <span>
                          {isGuestWorldSimulation
                            ? 'INTERACTIVE PREVIEW · 1 GOLDEN TICKET READY'
                            : isQueuedWorld
                            ? 'CREATION COMPLETE · PRIVATE UNTIL RELEASE'
                            : 'GOLDEN TICKET EXPENDED · ONE-SHOT LOCKED'}
                        </span>
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-cyan-950/80 text-cyan-300 border border-cyan-400/40 flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3 text-cyan-400" />
                        <span>{isGuestWorldSimulation ? 'VERIFIED GENESIS ARCHIVE' : 'BOUND TO ACCOUNT'}</span>
                      </span>
                    </div>
                  </div>

                  {/* Tablet Portrait & Mobile Vertical Alignment: Sillow Mill Logo, Stylized ÄMLEMI & Stacked Touch Buttons */}
                  <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-6 md:gap-7 relative z-10">
                    <div className="min-w-0 flex flex-col items-center xl:items-start text-center xl:text-left space-y-3 sm:space-y-3.5">
                      {/* Sillow Mill Logo, Stylized Title, and Metadata Sector Badge in Clean Vertical Alignment on Portrait Tablet (< xl) */}
                      <div className="flex flex-col xl:flex-row items-center justify-center xl:justify-start gap-3 sm:gap-4 xl:gap-5 min-w-0 w-full">
                        {/* 3D Celestial Planet Orb with Continuous GPU Orbit Ring */}
                        <div
                          className="relative w-12 h-12 sm:w-14 sm:h-14 md:w-16 md:h-16 shrink-0 group flex items-center justify-center rounded-full"
                          style={{
                            borderRadius: '50%',
                            WebkitBorderRadius: '50%',
                          }}
                        >
                          {/* 1. Radiant Pulsing Golden Halo */}
                          <div
                            className="absolute -inset-3.5 rounded-full bg-gradient-to-tr from-amber-500/30 via-yellow-400/20 to-transparent blur-md animate-pulse pointer-events-none"
                            style={{ borderRadius: '50%' }}
                          />

                          {/* 2. Outer Rotating Dashed Orbit Ring (Exclusively for #01 Founding Pioneer Ämlemi) */}
                          {isFoundingPioneerPlanet(activeWorldDossier) && (
                            <div
                              className="absolute -inset-3 rounded-full border border-dashed border-amber-400/40 pointer-events-none galaxy-orbit-spin-reverse"
                              style={{
                                borderRadius: '50%',
                                WebkitBorderRadius: '50%',
                              }}
                            />
                          )}

                          {/* 3. Single Orbit Ring Standard: Concentric Rotating Dashed Orbit Ring */}
                          <div
                            className={`orbit-ring absolute ${
                              isFoundingPioneerPlanet(activeWorldDossier) ? '-inset-1.5' : '-inset-2.5'
                            } rounded-full border border-dashed border-amber-300/90 pointer-events-none ${
                              isFoundingPioneerPlanet(activeWorldDossier) ? 'galaxy-orbit-spin-fast' : 'galaxy-orbit-spin'
                            }`}
                            style={{
                              borderRadius: '50%',
                              WebkitBorderRadius: '50%',
                            }}
                          >
                            {isFoundingPioneerPlanet(activeWorldDossier) && (
                              <span
                                className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full bg-amber-300 border border-amber-200/50"
                                style={{ borderRadius: '50%' }}
                              />
                            )}
                          </div>

                          {/* Celestial Planet Orb with Solid Gold Primary Border */}
                          <div
                            className="planet-node relative w-full h-full aspect-square rounded-full overflow-hidden border-2 border-amber-400 bg-[#070c18] flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform duration-300"
                            style={{
                              borderRadius: '50%',
                              WebkitBorderRadius: '50%',
                              overflow: 'hidden',
                              WebkitMaskImage: '-webkit-radial-gradient(white, black)',
                            }}
                          >
                            <WorldResponsiveImage
                              src={amlemiThumbnailUrl}
                              alt={`${activeWorldDossier.planetName} Planetary Horizon`}
                              variant="orb"
                              priority={true}
                              className="w-full h-full object-cover group-hover:rotate-6 transition-transform duration-700 pointer-events-none select-none"
                              style={{
                                borderRadius: '50%',
                                WebkitBorderRadius: '50%',
                              }}
                              draggable={false}
                            />
                            {/* Gradient Atmospheric Shell matching Galaxy Navigator (Crystal-Clear Purity) */}
                            <div
                              className="absolute inset-0 bg-gradient-to-tr from-black/40 via-transparent to-white/20 pointer-events-none"
                              style={{ borderRadius: '50%' }}
                            />
                          </div>
                        </div>

                        {/* Large Stylized Planet Title & Sector Badge */}
                        <div className="flex flex-col sm:flex-row items-center justify-center gap-2 sm:gap-3.5 flex-wrap">
                          <h2
                            className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-display font-black text-white tracking-wider sm:tracking-widest drop-shadow-[0_2px_16px_rgba(0,0,0,0.9)] uppercase text-center xl:text-left"
                          >
                            {activeWorldDossier.planetName}
                          </h2>
                          <span
                            className="px-3 py-1 rounded-lg bg-cyan-950/90 border border-cyan-400/50 text-cyan-300 font-mono text-[10.5px] sm:text-xs font-extrabold tracking-widest uppercase shadow-[0_0_14px_rgba(6,182,212,0.35)] shrink-0"
                          >
                            {activeWorldDossier.sectorId || 'SECTOR AKN-01'}
                          </span>
                        </div>
                      </div>

                      {/* Maker Name: "Synthesized by [User]" */}
                      <p
                        className="text-xs sm:text-sm font-mono text-white/75 text-center xl:text-left max-w-xl"
                      >
                        Synthesized by <strong className="text-amber-300 font-bold">{formatTitleCaseUserName(activeWorldDossier.authorName)}</strong>
                      </p>
                    </div>

                    {/* Action Buttons: Responsive row on mobile, full size on desktop */}
                    <div
                      className="w-full xl:w-auto flex flex-row items-center justify-center gap-2 sm:gap-3 xl:shrink-0 pt-1 sm:pt-2 xl:pt-0"
                    >
                      <button
                        type="button"
                        onClick={handleShareDossier}
                        className="px-3 sm:px-5 py-2 sm:py-3 rounded-xl bg-white/5 hover:bg-white/10 active:bg-white/15 text-white/90 hover:text-white border border-white/20 font-mono text-[11px] sm:text-xs md:text-sm font-semibold flex items-center justify-center gap-1.5 sm:gap-2 transition-all cursor-pointer min-h-[38px] sm:min-h-[48px] shadow-sm active:scale-[0.99]"
                      >
                        {isCopiedDossierLink ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                            <span className="text-emerald-400 font-bold">Copied!</span>
                          </>
                        ) : (
                          <>
                            <Share2 className="w-3.5 h-3.5 shrink-0" />
                            <span>Share</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onMouseEnter={() => prewarmWorldDossierMedia(activeWorldDossier, { includeStage: true })}
                        onFocus={() => prewarmWorldDossierMedia(activeWorldDossier, { includeStage: true })}
                        onTouchStart={() => prewarmWorldDossierMedia(activeWorldDossier, { includeStage: true })}
                        onClick={() => {
                          soundManager.playTone(660, 0.05);
                          setSelectedDossierModal(activeWorldDossier);
                        }}
                        className="flex-1 xl:flex-initial px-3 sm:px-6 py-2 sm:py-3 rounded-xl bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-300 hover:from-amber-300 hover:to-yellow-200 active:scale-[0.98] text-black font-mono text-[11px] sm:text-xs md:text-sm font-extrabold shadow-[0_0_25px_rgba(245,158,11,0.4)] flex items-center justify-center gap-1.5 sm:gap-2.5 transition-all cursor-pointer min-h-[38px] sm:min-h-[48px]"
                      >
                        <Camera className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                        <span>Inspect 5-Photo Dossier</span>
                        <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

        {/* 3 Live Social Engagement Metric Cards & Conversion — Directly Beneath Master Unified Widget */}
        {activeWorldDossier && (
          <div className="space-y-6 md:space-y-7">
            {/* 3 Live Social Engagement Metric Cards — Calibrated for iPad Portrait (sm:grid-cols-2 lg:grid-cols-3) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4 md:gap-5 w-full max-w-full box-border">
                  {/* Metric 1: Likes / Votes Count */}
                  <div className="relative overflow-hidden p-5 md:p-6 rounded-2xl bg-gradient-to-br from-[#0e172e] via-[#060b17] to-[#03060f] border border-amber-400/40 hover:border-amber-300/70 flex items-center justify-between gap-3.5 shadow-md transition-colors">
                    <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-amber-300/70 to-transparent pointer-events-none" />
                    <div className="relative z-10 min-w-0">
                      <span className="text-[10px] font-mono uppercase tracking-[0.14em] text-amber-200/80 font-bold block">
                        Community Votes
                      </span>
                      <div className="flex items-baseline gap-2 mt-1.5">
                        <span className="text-2xl sm:text-3xl font-display font-black text-amber-300">
                          {activeWorldDossier.votesCount}
                        </span>
                        <span className="text-[11px] font-mono text-amber-200/60 uppercase tracking-wider">votes</span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={handleVoteUserDossier}
                      className={`relative z-10 px-3.5 py-2.5 rounded-xl font-mono text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer min-h-[44px] shrink-0 ${
                        activeWorldDossier.hasVoted
                          ? 'bg-gradient-to-r from-amber-400 to-yellow-400 text-black border border-amber-300'
                          : 'bg-amber-950/70 hover:bg-amber-900/80 text-amber-200 hover:text-white border border-amber-400/40'
                      }`}
                      title="Cast Vote"
                    >
                      <ThumbsUp className={`w-4 h-4 ${activeWorldDossier.hasVoted ? 'fill-black' : ''}`} />
                      <span>{activeWorldDossier.hasVoted ? 'Voted' : 'Vote'}</span>
                    </button>
                  </div>

                  {/* Metric 2: Leaderboard Position */}
                  <div className="relative overflow-hidden p-5 md:p-6 rounded-2xl bg-gradient-to-br from-[#081935] via-[#040c1a] to-[#02050f] border border-cyan-400/40 hover:border-cyan-300/70 flex items-center justify-between gap-3.5 shadow-md transition-colors">
                    <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-400/70 to-transparent pointer-events-none" />
                    <div className="relative z-10 min-w-0">
                      <span className="text-[10px] font-mono uppercase tracking-[0.14em] text-cyan-200/80 font-bold block">
                        Leaderboard Position
                      </span>
                      <div className="flex items-baseline gap-2 mt-1.5">
                        <span className="text-2xl sm:text-3xl font-display font-black text-cyan-300">
                          #{planetRank > 0 ? planetRank : 1}
                        </span>
                        <span className="text-[11px] font-mono text-cyan-200/60 truncate">Group&apos;s Favorites</span>
                      </div>
                    </div>

                    <a
                      href="/community"
                      className="relative z-10 px-3.5 py-2.5 rounded-xl bg-cyan-950/80 hover:bg-cyan-900/90 text-cyan-200 border border-cyan-400/40 font-mono text-xs font-bold transition-colors flex items-center gap-1.5 min-h-[44px] shrink-0"
                    >
                      <Trophy className="w-3.5 h-3.5 text-amber-400" />
                      <span>Board</span>
                    </a>
                  </div>

                  {/* Metric 3: Lore Governance & Pioneer Status */}
                  <div className="relative overflow-hidden p-5 md:p-6 rounded-2xl bg-gradient-to-br from-[#08241e] via-[#041216] to-[#02060f] border border-emerald-400/40 hover:border-emerald-300/70 flex items-center justify-between gap-3.5 shadow-md transition-colors">
                    <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-emerald-400/70 to-transparent pointer-events-none" />
                    <div className="relative z-10 min-w-0">
                      <span className="text-[10px] font-mono uppercase tracking-[0.14em] text-emerald-200/80 font-bold block">
                        Pioneer &amp; Lore Status
                      </span>
                      <div className="flex items-baseline gap-1.5 mt-1.5">
                        <span className="text-base sm:text-lg font-display font-extrabold text-emerald-300 truncate">
                          {isFoundingPioneerPlanet(activeWorldDossier) ? 'Founding Benchmark' : 'Pioneer Candidate'}
                        </span>
                      </div>
                      <span className="text-[10px] font-mono text-white/50 block mt-0.5">
                        Voting Closes: June 30, 2027
                      </span>
                    </div>

                    <div className="relative z-10 w-11 h-11 rounded-xl bg-emerald-950/90 border border-emerald-400/40 flex items-center justify-center text-emerald-300 shrink-0">
                      <Vote className="w-5 h-5" />
                    </div>
                  </div>
                </div>

                {/* Guest Conversion Push Footer Card (only when user has not yet created a world) */}
                {!hasUserClaimedWorld && isGuestWorldSimulation && (
                  <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#090d18] via-[#060c1a] to-black border border-amber-400/45 p-6 sm:p-8 text-center space-y-5 shadow-md md:shadow-[0_12px_40px_rgba(0,0,0,0.7),0_0_30px_rgba(245,158,11,0.18)]">
                    <div className="w-14 h-14 mx-auto rounded-2xl bg-amber-400/15 border border-amber-400/40 flex items-center justify-center text-amber-300 shadow-[0_0_24px_rgba(245,158,11,0.3)]">
                      <Sparkles className="w-7 h-7" />
                    </div>
                    <div className="space-y-2 max-w-xl mx-auto">
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-mono font-bold tracking-widest uppercase bg-amber-400/15 text-amber-300 border border-amber-400/35">
                        EXCLUSIVELY UNLOCKED WITH THE PHYSICAL BINGÄA COMIC — NOT SOLD SEPARATELY
                      </span>
                      <h3 className="text-xl sm:text-2xl font-display font-extrabold text-white tracking-wide">
                        Catch your comic to create your world
                      </h3>
                      <p className="text-xs sm:text-sm text-white/65 font-sans leading-relaxed">
                        Get your comic to create your planet. Get access to your world via the QR code on the last page of your physical comic once delivered, then sign in with your buyer account to mint your planet into <strong className="text-amber-300">My Assets</strong>.
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                      <a
                        href="/#edition"
                        onClick={(e) => {
                          e.preventDefault();
                          navigateToComicEdition();
                        }}
                        className="inline-flex items-center gap-2.5 px-7 py-3.5 rounded-xl bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 hover:from-amber-300 hover:to-yellow-300 text-black font-mono font-extrabold text-xs sm:text-sm shadow-[0_0_30px_rgba(245,158,11,0.4)] transition-all cursor-pointer min-h-[48px]"
                      >
                        <BookOpen className="w-4 h-4 text-black shrink-0" />
                        <span>Catch your comic to create your world</span>
                        <ArrowRight className="w-4 h-4 text-black shrink-0" />
                      </a>
                    </div>
                  </div>
                )}
              </div>
            )}
            </motion.div>
          )}

          {/* Tab 5: My Assets — Permanently accessible for 9:16 Story Verification Badge + VIP Holder Archive */}
          {activeTab === 'assets' && (
            <motion.div
              key="assets-view"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.12 }}
              style={{
                transform: 'translateZ(0)',
                WebkitTransform: 'translateZ(0)',
                willChange: 'transform, opacity',
                backfaceVisibility: 'hidden',
                WebkitBackfaceVisibility: 'hidden',
                overflowAnchor: 'none',
              }}
              className="space-y-5 sm:space-y-6 md:space-y-7"
            >
              {/* MY ASSETS Introduction Header — Symmetrical Full-Width Alignment on Mobile & Desktop */}
              <div
                className="w-full max-w-full box-border relative overflow-hidden rounded-2xl sm:rounded-3xl bg-gradient-to-r from-cyan-950/50 via-[#060c1a]/90 to-[#050812]/95 backdrop-blur-none md:backdrop-blur-xl border border-cyan-400/35 p-4 sm:p-5 md:p-6 lg:p-7 shadow-md md:shadow-[0_10px_30px_rgba(0,0,0,0.6),0_0_20px_rgba(56,189,248,0.12)]"
                style={{
                  WebkitMaskImage: '-webkit-radial-gradient(white, black)',
                  transform: 'translateZ(0)',
                }}
              >
                <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-400/70 to-transparent pointer-events-none" />
                <div className="relative z-10 space-y-2.5">
                  <div className="flex items-center gap-2.5 sm:gap-3">
                    <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-cyan-950/85 border border-cyan-400/45 flex items-center justify-center text-cyan-300 shadow-[0_0_15px_rgba(56,189,248,0.25)] shrink-0">
                      <Gem className="w-4 h-4 sm:w-5 sm:h-5 text-cyan-400" />
                    </div>
                    <h2 className="text-base sm:text-lg font-display font-black uppercase tracking-wider text-white">
                      MY ASSETS
                    </h2>
                  </div>
                  <p className="w-full text-xs sm:text-sm text-white/85 font-sans italic leading-relaxed">
                    Here you will find all your personal planetary assets and creations. When you acquire a comic or secure a world on Äkinoya, you receive an official, authentic PDF framing certificate linked to your unique core token—proving it is a 100% authentic, one-of-a-kind piece.
                  </p>
                </div>
              </div>

              {/* Asset 01: Differentiated Master Multi-Media Carousel (4K Archive, 9:16 Story Card, 9:16 MP4 Trailer) */}
              <div className="space-y-4">
                {accountBoundDossier && (
                  <MyAssetsMasterCarousel
                    dossier={accountBoundDossier}
                    editionRank={accountBoundEditionRank}
                    isSimulationMode={!isEstherUser && !isOdiUser && !hasUserCreatedWorld}
                    onUnlockSimulation={() => {
                      navigateToComicEdition();
                    }}
                    onNavigateToGalaxy={onNavigateToGalaxy}
                  />
                )}
              </div>

              {isVipMode ? (
                <>
                  {/* Asset 02: Äkinoya Founding Pass — Physical Limited Edition */}
                  <div className="relative overflow-hidden bg-[#060a14] border border-white/15 rounded-2xl p-5 sm:p-6 md:p-7 shadow-xl">
                    <PlanetCardStarfield particleCount={14} />
                    <div className="relative z-10">
                      <div className="flex items-center justify-between gap-2 mb-3">
                        <span className="text-[10px] font-mono font-bold tracking-wider text-white/40 uppercase">Asset 02 · Physical Pass</span>
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-950/60 border border-emerald-400/40 text-[9.5px] sm:text-[10.5px] font-mono font-semibold tracking-wider text-emerald-300 whitespace-nowrap">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                          CLAIMED &amp; ACTIVE
                        </span>
                      </div>
                      <div className="flex items-start gap-3 min-w-0">
                        <div className="w-11 h-11 rounded-xl bg-cyan-950/70 border border-cyan-400/30 flex items-center justify-center shrink-0">
                          <ShieldCheck className="w-5 h-5 text-cyan-400" />
                        </div>
                        <div className="min-w-0">
                          <h3 className="text-sm sm:text-base font-display font-bold text-white leading-snug">
                            Äkinoya Founding Pass — Physical Limited Edition
                          </h3>
                          <p className="text-[11px] sm:text-xs font-mono text-cyan-300/80">
                            {isFoundersPass ? foundersEditionLabel : `#${activeEditionNumber} of ${TOTAL_EDITION_LIMIT}`}
                          </p>
                        </div>
                      </div>

                      <div className="mt-4 divide-y divide-white/5 rounded-xl bg-black/40 border border-white/5 px-3 sm:px-4 font-mono text-[11px] sm:text-xs">
                        <div className="py-2.5 flex items-center justify-between gap-3">
                          <span className="text-white/45 shrink-0">HOLDER</span>
                          {holderName ? (
                            <span className="text-white font-medium truncate">{holderName}</span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => (onNavigateToPassport ? onNavigateToPassport() : onNavigateToVerify?.(activePassId))}
                              className="text-cyan-400 hover:text-cyan-300 underline cursor-pointer"
                            >
                              Register holder name
                            </button>
                          )}
                        </div>
                        <div className="py-2.5 flex items-center justify-between gap-3">
                          <span className="text-white/45 shrink-0">PASS ID</span>
                          <span className="text-white/80 truncate">#{activePassId}</span>
                        </div>
                        <div className="py-2.5 flex items-center justify-between gap-3">
                          <span className="text-white/45 shrink-0">EDITION</span>
                          <span className="text-white/80">
                            {isFoundersPass ? foundersEditionLabel : `#${activeEditionNumber} of ${TOTAL_EDITION_LIMIT}`}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Asset 03: Bingäa Official Artwork / Cover Image & Publication Master */}
                  <div className="relative overflow-hidden bg-[#060a14] border border-white/15 rounded-2xl p-5 sm:p-6 md:p-7 space-y-4 shadow-xl">
                    <PlanetCardStarfield particleCount={14} />
                    <div className="relative z-10 space-y-4">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-mono font-bold tracking-wider text-white/40 uppercase">Asset 03 · Official Artwork &amp; Comic Book Master</span>
                        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-cyan-950/60 border border-cyan-400/30 text-[9.5px] sm:text-[10px] font-mono text-cyan-300">
                          HI-RES MASTER
                        </span>
                      </div>
                      <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4 min-w-0">
                        <button
                          type="button"
                          onClick={() => setShowCoverPreview(true)}
                          className="shrink-0 w-24 sm:w-28 aspect-[3/4] rounded-lg overflow-hidden border border-white/15 hover:border-cyan-400/60 transition-colors cursor-pointer shadow-[0_0_15px_rgba(0,0,0,0.5)] bg-gradient-to-br from-[#071936] via-[#061229] to-[#0a2748]"
                          aria-label="Preview Bingäa cover artwork"
                        >
                          <BingaaCoverImage
                            sizes="(max-width: 639px) 96px, 112px"
                            alt="Bingäa official cover artwork"
                            className="w-full h-full object-cover"
                          />
                        </button>
                        <div className="min-w-0 flex-1 w-full space-y-3 text-center sm:text-left">
                          <div>
                            <h3 className="text-base sm:text-lg font-display font-bold text-white leading-snug">
                              Bingäa Official Artwork / Cover Image &amp; Digital Publication
                            </h3>
                            <p className="text-[11px] sm:text-xs font-mono text-white/60 mt-1 leading-relaxed">
                              <strong className="text-cyan-300">Cover Graphic:</strong> High-resolution master Retina artwork (PNG format).
                              <br className="hidden sm:inline" />{' '}
                              <strong className="text-emerald-300">Comic Book PDF:</strong> Complete Issue #1 digital publication (Print-ready master).
                            </p>
                          </div>

                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
                            <button
                              type="button"
                              onClick={() => setShowCoverPreview(true)}
                              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-mono font-semibold text-cyan-300 hover:text-white border border-cyan-500/30 hover:border-cyan-400 bg-cyan-950/40 transition-all cursor-pointer min-h-[44px]"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>View Cover</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => setShowComicReader(true)}
                              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-mono font-semibold text-emerald-300 hover:text-white border border-emerald-500/30 hover:border-emerald-400 bg-emerald-950/40 transition-all cursor-pointer min-h-[44px]"
                            >
                              <BookOpen className="w-3.5 h-3.5" />
                              <span>Read Comic</span>
                            </button>

                            <a
                              href={BINGAA_COVER_URL}
                              download={BINGAA_COVER_FILENAME}
                              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-mono font-semibold text-white/80 hover:text-white border border-white/15 hover:border-white/30 bg-white/5 hover:bg-white/10 transition-all min-h-[44px]"
                            >
                              <Download className="w-3.5 h-3.5 text-cyan-400" />
                              <span>Download Cover</span>
                            </a>

                            <a
                              href={BINGAA_PDF_URL}
                              download={BINGAA_PDF_FILENAME}
                              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-mono font-semibold text-cyan-300 hover:text-white border border-cyan-500/30 hover:border-cyan-400 bg-cyan-950/40 hover:bg-cyan-900/60 transition-all min-h-[44px]"
                            >
                              <Download className="w-3.5 h-3.5 text-cyan-400" />
                              <span>Download Comic PDF</span>
                            </a>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Asset 04: Bingäa Issue #1 Certificate of Authenticity (COA) */}
                  <div className="bg-[#060a14] border border-white/15 rounded-2xl p-5 sm:p-6 md:p-7 space-y-4 shadow-xl">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
                      <span className="text-[10px] font-mono font-bold tracking-wider text-white/40 uppercase">Asset 04 · Certificate of Authenticity</span>
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-950/60 border border-emerald-400/40 text-[9.5px] sm:text-[10px] font-mono font-semibold tracking-wider text-emerald-300 shadow-[0_0_12px_rgba(16,185,129,0.2)] max-w-full">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse shrink-0" />
                        <span className="truncate sm:whitespace-normal">OFFICIALLY VERIFIED · HUMAN CERTIFICATION PROTOCOL ACTIVE</span>
                      </span>
                    </div>

                    <div className="flex items-start gap-3 min-w-0">
                      <div className="w-11 h-11 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center shrink-0">
                        <ShieldCheck className="w-5 h-5 text-emerald-400" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <h3 className="text-sm sm:text-base font-display font-bold text-white leading-snug">
                          Signed Certificate of Authenticity (COA)
                        </h3>
                        <p className="text-[10.5px] sm:text-[11px] font-mono text-white/50 mt-0.5">
                          Deterministic cryptographic provenance bound to pass #{activePassId} ({isFoundersPass ? 'Founders Pass #0' : `Edition #${editionDisplay} of 100`}).
                        </p>
                      </div>
                    </div>

                    <div className="mt-3 space-y-3">
                      <CertificateOfAuthenticity certificate={activeCertificate} />

                      <button
                        type="button"
                        onClick={() => downloadCertificatePng(activeCertificate)}
                        className="w-full py-3 px-4 rounded-xl font-mono text-xs font-semibold text-cyan-300 hover:text-white bg-cyan-950/50 hover:bg-cyan-900 border border-cyan-500/40 hover:border-cyan-400 flex items-center justify-center gap-2 transition-all cursor-pointer min-h-[44px] shadow-[0_0_15px_rgba(56,189,248,0.2)]"
                      >
                        <Download className="w-4 h-4 text-cyan-400" />
                        <span>Download Certificate</span>
                      </button>
                    </div>
                  </div>
                </>
              ) : null}
            </motion.div>
          )}
        </div>

        {/* Pass Card Widget Section (Positioned at the bottom of the page for both VIP & Guest views) */}
        <div className="flex flex-col items-center pt-8 border-t border-white/10 mt-8">
          <div className="text-center mb-4 space-y-1">
            <span className="text-[10px] sm:text-xs font-mono uppercase tracking-widest text-amber-300 font-semibold">
              {isVipMode ? 'ARCHIVE COLLECTOR ARTIFACT · LIMITED EDITION' : '• VIP ACCESS 100 / 100 CLAIMED'}
            </span>
            <h3 className="text-base sm:text-lg font-display font-bold text-white">
              {isVipMode ? 'Äkinoya VIP Pass Card' : 'Guest Äkinoya Pass'}
            </h3>
            <p className="text-xs font-mono text-white/50 max-w-md mx-auto">
              {isVipMode
                ? (isFoundersPass
                    ? 'Physical limited edition holographic NFC card (Founders Pass #0). Verified and authenticated on this device.'
                    : `Physical limited edition holographic NFC card (#${editionDisplay} of 100). Verified and authenticated on this device.`)
                : 'Founding edition fully claimed (100 / 100). Use your guest pass below for instant 1-click access to the Visualizer Hub.'}
            </p>
          </div>
          {renderPassCardWidget()}
        </div>

      {/* Visualizer Player Modal: High-End Immersive Open Access Modal (queues #01–#05 only) */}
      <VisualizerPlayerModal
        isOpen={Boolean(activePlayingTrack)}
        activeTrack={activePlayingTrack}
        tracks={PLAYABLE_VISUALIZER_TRACKS}
        isVipMode={true}
        autoAdvance={isSequentialProjectPlay}
        onClose={() => {
          setActivePlayingTrack(null);
          setIsSequentialProjectPlay(false);
        }}
        onSelectTrack={(track) => {
          if (!track.comingSoon) {
            setActivePlayingTrack(track);
          }
        }}
      />

      {/* Dark-Glass Coming Soon Toast / Small Modal for Unreleased Tracks (#06–#11) */}
      {comingSoonTrack &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`${comingSoonTrack.title} — Coming Soon`}
            data-coming-soon-modal="true"
            onClick={() => setComingSoonTrack(null)}
            className="fixed inset-0 z-[130] bg-black/65 backdrop-blur-md flex items-center justify-center p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-sm rounded-2xl bg-[#0c0a06]/95 border border-amber-400/45 p-5 shadow-[0_24px_70px_rgba(0,0,0,0.88),0_0_32px_rgba(251,191,36,0.18)] space-y-3"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-amber-400/12 border border-amber-400/40 flex items-center justify-center text-amber-300 shrink-0 shadow-[0_0_14px_rgba(251,191,36,0.2)]">
                    <Lock className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] font-mono font-bold text-amber-300 uppercase tracking-wider">
                        TRACK #{comingSoonTrack.id}
                      </span>
                      <span className="text-amber-400/35 text-[10px]">·</span>
                      <span className="text-[10px] font-mono font-semibold text-amber-200/75 uppercase tracking-wider">
                        COMING SOON
                      </span>
                    </div>
                    <h4 className="text-sm sm:text-base font-display font-bold text-amber-50 truncate">
                      {comingSoonTrack.title}
                    </h4>
                  </div>
                </div>
                <button
                  type="button"
                  data-coming-soon-close="true"
                  aria-label="Close coming soon notice"
                  onClick={() => setComingSoonTrack(null)}
                  className="w-9 h-9 rounded-full bg-white/[0.06] hover:bg-white/15 border border-white/10 text-white/75 hover:text-white flex items-center justify-center transition-colors cursor-pointer shrink-0 touch-manipulation"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="text-xs sm:text-sm font-sans text-white/80 leading-relaxed">
                This track hasn&apos;t been released yet — coming soon.
              </p>
            </div>
          </div>,
          document.body
        )}

      {/* Comic Reader modal (accessible to all visitors; verified holders get 32 pages, public visitors get 2-page preview + whitelist lock) */}
      {showComicReader && (
        <Suspense
          fallback={
            <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/95">
              <div className="w-7 h-7 border-2 border-cyan-300 border-t-transparent rounded-full animate-spin" />
            </div>
          }
        >
          <BingaaComicReader
            onClose={() => setShowComicReader(false)}
            isVerified={Boolean(isVipMode)}
          />
        </Suspense>
      )}

      {/* Cover artwork high-res preview modal */}
      <AnimatePresence>
        {showCoverPreview && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            style={{
              transform: 'translateZ(0)',
              WebkitTransform: 'translateZ(0)',
              willChange: 'transform, opacity',
              backfaceVisibility: 'hidden',
              WebkitBackfaceVisibility: 'hidden',
            }}
            className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/95 modal-surface"
            onClick={() => setShowCoverPreview(false)}
          >
            <button
              type="button"
              onClick={() => setShowCoverPreview(false)}
              className="absolute top-4 right-4 p-2 rounded-lg text-white/60 hover:text-white hover:bg-white/10 cursor-pointer"
              aria-label="Close preview"
            >
              <X className="w-5 h-5" />
            </button>
            <BingaaCoverImage
              priority
              sizes="(max-width: 639px) 92vw, (max-width: 1023px) 80vw, 800px"
              alt="Bingäa official cover artwork"
              pictureClassName="contents"
              className="max-w-full max-h-[88dvh] w-auto h-auto rounded-xl border border-white/15 shadow-2xl object-contain bg-[#061229]"
              onClick={(e) => e.stopPropagation()}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* 5-Photo Planet Dossier Modal */}
      <PlanetDossierModal
        planet={selectedDossierModal}
        isOpen={Boolean(selectedDossierModal)}
        editionRank={selectedModalEditionRank}
        onClose={() => setSelectedDossierModal(null)}
        onNavigateToGalaxy={(id) => {
          if (activeTab === 'my-world') {
            try {
              sessionStorage.setItem('galaxy_return_from', 'worlds');
            } catch {}
            if (onNavigateToGalaxy) {
              onNavigateToGalaxy(id, 'worlds');
            }
          } else if (onNavigateToGalaxy) {
            onNavigateToGalaxy(id);
          }
        }}
      />

      {/* Version 1 Sticky Bottom Navigation with Sci-Fi Micro-Feedback (Portrait Mobile & Portrait Tablet Only) */}
      {typeof document !== 'undefined' &&
        createPortal(
          <nav
            aria-label="Mobile Sci-Fi Bottom Navigation"
            className="scifi-bottom-nav scifi-homepage-bottom-nav portrait-mobile-only select-none bg-[#060a14]/98 backdrop-blur-2xl border-t border-cyan-500/35 shadow-[0_-12px_40px_rgba(0,0,0,0.95)]"
            style={{
              position: 'fixed',
              bottom: 0,
              left: 0,
              right: 0,
              width: '100%',
              zIndex: 99999,
              paddingTop: '8px',
              paddingBottom: 'max(14px, env(safe-area-inset-bottom, 14px))',
              pointerEvents: 'auto',
              touchAction: 'manipulation',
              transform: 'translateZ(0)',
              WebkitTransform: 'translateZ(0)',
            }}
          >
            {/* Hardware-Accelerated Neon Underline Scanner Beam */}
            <div className="scifi-scanner-track scifi-scanner-track-top">
              <div
                className="scifi-scanner-beam"
                style={{
                  '--scanner-count': 5,
                  '--scanner-index':
                    tappingTab === 'hub'
                      ? 4
                      : activeTab === 'pass'
                      ? 0
                      : activeTab === 'edition'
                      ? 1
                      : activeTab === 'my-world'
                      ? 2
                      : activeTab === 'assets'
                      ? 3
                      : 4,
                } as React.CSSProperties}
              />
            </div>

            <div className="grid grid-cols-5 items-center px-1 py-0 pointer-events-auto">
              {(
                [
                  { id: 'pass' as const, label: 'Home', Icon: Compass },
                  { id: 'edition' as const, label: 'Comic', Icon: BookOpen },
                  { id: 'my-world' as const, label: 'Worlds', Icon: Globe2 },
                  { id: 'assets' as const, label: 'My Assets', Icon: Gem },
                  { id: 'hub' as const, label: 'Vault Hub', desktopLabel: 'Vault Hub', Icon: Users },
                ] as const
              ).map((item) => {
                const { id, label, Icon } = item;
                const isActive = id !== 'hub' && activeTab === id;
                const isTapping = tappingTab === id;
                return (
                  <button
                    key={id}
                    type="button"
                    style={{ touchAction: 'manipulation' }}
                    {...getNavButtonTouchHandlers(id)}
                    className={`scifi-nav-item flex flex-col items-center justify-center gap-1 py-1 px-0.5 rounded-xl cursor-pointer min-h-[52px] min-w-0 transition-transform active:scale-95 ${
                      isActive ? 'is-active text-cyan-300' : 'text-white/55 hover:text-white/85'
                    } ${isTapping ? 'is-tapping' : ''}`}
                  >
                    <div className="relative flex items-center justify-center">
                      {id === 'hub' && (
                        <span
                          className="absolute -inset-1 rounded-full bg-cyan-400/15 blur-[4px] pointer-events-none vault-hub-glow-disc"
                          aria-hidden="true"
                        />
                      )}
                      <Icon
                        className={`w-4 h-4 shrink-0 transition-transform duration-150 relative z-10 ${
                          isActive
                            ? 'text-cyan-400 drop-shadow-[0_0_8px_rgba(0,240,255,0.75)]'
                            : id === 'hub'
                            ? 'text-cyan-300 vault-hub-icon-glow'
                            : 'text-white/60'
                        }`}
                      />
                    </div>
                    {'desktopLabel' in item ? (
                      <>
                        <span
                          className={`sm:hidden text-[9px] xs:text-[9.5px] sm:text-[10px] font-mono tracking-tight leading-none whitespace-nowrap truncate max-w-full ${
                            isActive
                              ? 'font-bold text-cyan-200'
                              : id === 'hub'
                              ? 'font-medium text-cyan-300/90'
                              : 'font-medium text-white/60'
                          }`}
                        >
                          {item.label}
                        </span>
                        <span
                          className={`hidden sm:inline text-[9.5px] sm:text-[10px] font-mono tracking-tight leading-none whitespace-nowrap truncate max-w-full ${
                            isActive
                              ? 'font-bold text-cyan-200'
                              : id === 'hub'
                              ? 'font-medium text-cyan-300/90'
                              : 'font-medium text-white/60'
                          }`}
                        >
                          {item.desktopLabel}
                        </span>
                      </>
                    ) : (
                      <span
                        className={`text-[9px] xs:text-[9.5px] sm:text-[10px] font-mono tracking-tight leading-none whitespace-nowrap truncate max-w-full ${
                          isActive ? 'font-bold text-cyan-200' : 'font-medium text-white/60'
                        }`}
                      >
                        {label}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </nav>,
          document.body
        )}
    </motion.div>
  );
};
