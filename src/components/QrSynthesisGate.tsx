import React, { useState, useEffect, useRef, useMemo } from 'react';
import { createPortal } from 'react-dom';
import {
  QrCode,
  ShieldCheck,
  Lock,
  Sparkles,
  BookOpen,
  ArrowRight,
  Mail,
  KeyRound,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  Loader2,
  LogOut,
  Globe2,
  Compass,
  Sliders,
  RefreshCw,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { isFounderEmail } from '../lib/vipTokens';
import { navigateToComicEdition } from '../utils/pioneer';
import { soundManager } from '../utils/audio';
import { PlanetGeneratorChat } from './PlanetGeneratorChat';
import { HeaderStarfield } from './HeaderStarfield';
import {
  generatePlanetLore,
  savePlanetSubmission,
  formatAkinoyaPlanetName,
} from '../data/contest';
import { validatePlanetName, validateUserText } from '../utils/profanityFilter';
import { PlanetSubmission, WizardAnswers } from '../types/contest';
import {
  PRELAUNCH_GENERATION_LOCKED,
  PRELAUNCH_MESSAGE,
  ONE_WORLD_PER_ACCOUNT_MESSAGE,
  OFFICIAL_RELEASE_DATE_LABEL,
} from '../config/prelaunch';
import {
  isQrOpenEarlyAccessActive,
  QR_EARLY_ACCESS_CUTOFF_LABEL,
} from '../config/qrEarlyAccess';
import sillowMillLogoUrl from '../assets/images/Sillowmilllogo_header.webp?inline';
import millAvatar from '../assets/images/mill_photo.jpg';

type AdminPreviewState = 'live' | 'logged_out' | 'locked' | 'verified';

interface GateVerificationResult {
  authenticated: boolean;
  user_id: string | null;
  email: string | null;
  has_verified_comic_purchase: boolean;
  open_early_access_active?: boolean;
  early_access_granted?: boolean;
  early_access_cutoff_iso?: string;
  has_entitlement?: boolean;
  planet_claimed: boolean;
  can_create_planet: boolean;
  is_admin: boolean;
  comic_order_id: string | null;
  existing_planet: {
    id: string;
    planetName: string;
    createdAt?: string;
    status?: string;
  } | null;
}

const CUSTOM_BIOME_ID = 'choose-your-own';

const BIOME_PRESETS = [
  { id: 'bioluminescent-forest', label: '🍄 Bioluminescent Crystal Forest', vibe: 'Luminous emerald & cyan flora under ionized nebulae' },
  { id: 'obsidian-archipelago', label: '🌊 Obsidian Tidal Archipelago', vibe: 'Reflective volcanic glass islands and cobalt tides' },
  { id: 'floating-sanctuary', label: '🪐 Inverted Gravity Sky Sanctuary', vibe: 'Drifting quartz plateaus suspended in auroral mist' },
  { id: 'amber-dunes', label: '🏜️ Amber Singularity Desert', vibe: 'Incandescent dune seas & harmonic obsidian monoliths' },
  { id: CUSTOM_BIOME_ID, label: '✨ Choose Your Own', vibe: 'Describe your own planetary biome or atmosphere in your own words' },
];

function navigateDirectlyToMyAssets(): void {
  try {
    localStorage.setItem('akinoya_public_unlocked', 'true');
    sessionStorage.setItem('akinoya_public_unlocked', 'true');
    sessionStorage.removeItem('akinoya_portal_pass_subview');
    sessionStorage.setItem('akinoya_portal_active_tab', 'assets');
  } catch {}
  window.location.href = '/#assets';
}

function computeSectorCoords(seed: string): string {
  const s = (seed || 'AKINOYA').trim().toUpperCase();
  let hash = 0;
  for (let i = 0; i < s.length; i++) {
    hash = (hash * 31 + s.charCodeAt(i)) >>> 0;
  }
  const raH = String(hash % 24).padStart(2, '0');
  const raM = String((hash >>> 5) % 60).padStart(2, '0');
  const dec = String(((hash >>> 11) % 80) + 5).padStart(2, '0');
  const sign = hash % 2 === 0 ? '+' : '-';
  return `RA ${raH}h ${raM}m / ${sign}${dec}°`;
}

/**
 * Lightweight 60 FPS ambient starfield specifically for /qr-synthesis-gate:
 * - Caps devicePixelRatio strictly at 1.5 on mobile devices
 * - Automatically disables canvas loop when prefers-reduced-motion is active or hardwareConcurrency <= 4
 * - Zero layout thrashing; pauses when document is hidden
 */
const QrGateStarfield: React.FC<{ isLowEnd: boolean }> = React.memo(({ isLowEnd }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (isLowEnd) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    let rafId = 0;
    let isRunning = true;
    let resizeTimer: ReturnType<typeof setTimeout> | null = null;

    const isMobile = window.innerWidth < 768;
    const dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2);
    const starCount = isMobile ? 28 : 56;

    const stars = Array.from({ length: starCount }, () => ({
      xPct: Math.random(),
      yPct: Math.random(),
      r: Math.random() * (isMobile ? 1.2 : 1.6) + 0.4,
      baseAlpha: 0.25 + Math.random() * 0.45,
      speed: 0.008 + Math.random() * 0.015,
      phase: Math.random() * Math.PI * 2,
      color: Math.random() < 0.55 ? '255,255,255' : Math.random() < 0.7 ? '103,232,249' : '251,191,36',
    }));

    let width = window.innerWidth;
    let height = window.innerHeight;

    const sizeCanvas = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    sizeCanvas();

    const onResize = () => {
      if (resizeTimer) clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        if (window.innerWidth !== width) {
          sizeCanvas();
        }
      }, 250);
    };

    let frame = 0;
    const render = () => {
      if (!isRunning) return;
      frame++;
      ctx.clearRect(0, 0, width, height);
      for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        const alpha = s.baseAlpha * (0.65 + 0.35 * Math.sin(frame * s.speed + s.phase));
        ctx.beginPath();
        ctx.arc(s.xPct * width, s.yPct * height, s.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${s.color},${alpha.toFixed(3)})`;
        ctx.fill();
      }
      rafId = requestAnimationFrame(render);
    };

    const onVisibility = () => {
      if (document.hidden) {
        isRunning = false;
        cancelAnimationFrame(rafId);
      } else if (!isRunning) {
        isRunning = true;
        render();
      }
    };

    window.addEventListener('resize', onResize, { passive: true });
    document.addEventListener('visibilitychange', onVisibility);
    render();

    return () => {
      isRunning = false;
      cancelAnimationFrame(rafId);
      if (resizeTimer) clearTimeout(resizeTimer);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [isLowEnd]);

  if (isLowEnd) {
    return null;
  }

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none z-0"
      style={{ transform: 'translate3d(0,0,0)', willChange: 'transform' }}
    />
  );
});

export const QrSynthesisGate: React.FC<{ onNavigateHome?: () => void }> = ({ onNavigateHome }) => {
  const {
    user,
    profile,
    role,
    isAuthenticated,
    isLoading: authLoading,
    signInWithEmail,
    signUpWithEmail,
    signInWithGoogle,
    resetPasswordForEmail,
    signOut,
    updateProfile,
  } = useAuth();

  // Detect low-end device or reduced-motion preference once on mount for strict 60 FPS
  const isLowEnd = useMemo(() => {
    if (typeof window === 'undefined') return false;
    const reducedMotion = Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
    const cores = typeof navigator !== 'undefined' && navigator.hardwareConcurrency ? navigator.hardwareConcurrency : 8;
    return reducedMotion || cores <= 4;
  }, []);

  // Dynamically enforce <meta name="robots" content="noindex, nofollow"> while on /qr-synthesis-gate
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const prevTitle = document.title;
    document.title = 'QR Synthesis Gate — Sillow Mill · Äkinoya';

    const robotsMeta = document.querySelector('meta[name="robots"]');
    const googlebotMeta = document.querySelector('meta[name="googlebot"]');
    const prevRobots = robotsMeta?.getAttribute('content') || 'noai, noimageindex';
    const prevGooglebot = googlebotMeta?.getAttribute('content') || 'noai, noimageindex';

    if (robotsMeta) {
      robotsMeta.setAttribute('content', 'noindex, nofollow');
    } else {
      const m = document.createElement('meta');
      m.name = 'robots';
      m.content = 'noindex, nofollow';
      document.head.appendChild(m);
    }

    if (googlebotMeta) {
      googlebotMeta.setAttribute('content', 'noindex, nofollow');
    } else {
      const m = document.createElement('meta');
      m.name = 'googlebot';
      m.content = 'noindex, nofollow';
      document.head.appendChild(m);
    }

    return () => {
      document.title = prevTitle;
      document.querySelector('meta[name="robots"]')?.setAttribute('content', prevRobots);
      document.querySelector('meta[name="googlebot"]')?.setAttribute('content', prevGooglebot);
    };
  }, []);

  // Backend verification state
  const [verification, setVerification] = useState<GateVerificationResult | null>(null);
  const [isVerifying, setIsVerifying] = useState<boolean>(false);
  const [verifyError, setVerifyError] = useState<string | null>(null);

  // Owner / Admin Self-Testing state switcher
  const [adminOverride, setAdminOverride] = useState<AdminPreviewState>('live');

  const activeEmail = (user?.email || profile?.email || '').trim().toLowerCase();
  const isAdminAccount = Boolean(
    isAuthenticated &&
      (isFounderEmail(activeEmail) ||
        activeEmail === 'odi@sillowmill.com' ||
        activeEmail === 'sillowmill@gmail.com' ||
        activeEmail === 'odi.selis3@gmail.com' ||
        role === 'CREATOR' ||
        verification?.is_admin)
  );

  // Open Early-Access switch (auto-active before Jan 9, 2027 when OPEN_QR_EARLY_ACCESS = true)
  const clientEarlyAccessActive = useMemo(() => isQrOpenEarlyAccessActive(), []);
  const isEarlyAccessOpen = verification?.open_early_access_active ?? clientEarlyAccessActive;

  // Inline Login / Sign Up Form state (defaults to Create Account while Early Access is open)
  const [authTab, setAuthTab] = useState<'signin' | 'signup' | 'reset'>(() =>
    isQrOpenEarlyAccessActive() ? 'signup' : 'signin'
  );
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [confirmPasswordInput, setConfirmPasswordInput] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [authFormError, setAuthFormError] = useState<string | null>(null);
  const [authFormNotice, setAuthFormNotice] = useState<string | null>(null);

  // Planet Creator state (State A — Unlocked)
  const [planetNameDraft, setPlanetNameDraft] = useState('');
  const [selectedBiomeId, setSelectedBiomeId] = useState(BIOME_PRESETS[0].id);
  const [customBiomeDraft, setCustomBiomeDraft] = useState('');
  const [creatorError, setCreatorError] = useState<string | null>(null);
  const [isMillChatOpen, setIsMillChatOpen] = useState(false);
  const [isBindingPlanet, setIsBindingPlanet] = useState(false);
  const [mintedDossier, setMintedDossier] = useState<PlanetSubmission | null>(null);
  const [showGeneratedSoonPopup, setShowGeneratedSoonPopup] = useState(false);

  // Escape-to-close & scroll lock for "Your Planet will be generated soon" confirmation pop-up
  useEffect(() => {
    if (!showGeneratedSoonPopup || typeof document === 'undefined') return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowGeneratedSoonPopup(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [showGeneratedSoonPopup]);

  const selectedBiome = useMemo(
    () => BIOME_PRESETS.find((b) => b.id === selectedBiomeId) || BIOME_PRESETS[0],
    [selectedBiomeId]
  );

  const userDisplayName = profile?.first_name
    ? `${profile.first_name}${profile.last_name ? ` ${profile.last_name}` : ''}`
    : profile?.full_name || (activeEmail ? activeEmail.split('@')[0] : 'Architect');

  const usernameSlug =
    profile?.username ||
    (activeEmail ? activeEmail.split('@')[0].toLowerCase().replace(/[^a-z0-9]/g, '-') : 'creator');

  // Step 2: Backend Purchase Verification whenever authenticated user changes
  const runVerification = async () => {
    if (!isAuthenticated || (!user?.id && !activeEmail)) {
      setVerification(null);
      return;
    }

    setIsVerifying(true);
    setVerifyError(null);

    try {
      let bearerToken = '';
      try {
        if (isSupabaseConfigured) {
          const { data } = await supabase.auth.getSession();
          if (data?.session?.access_token) {
            bearerToken = data.session.access_token;
          }
        }
        if (!bearerToken && typeof window !== 'undefined') {
          bearerToken = localStorage.getItem('akinoya_session_token') || '';
        }
      } catch {
        // Proceed with user_id / email body payload
      }

      const res = await fetch('/api/qr-synthesis-gate/verify', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(bearerToken ? { Authorization: `Bearer ${bearerToken}` } : {}),
        },
        body: JSON.stringify({
          user_id: user?.id || profile?.id || null,
          email: activeEmail || null,
        }),
      });

      const data = await res.json().catch(() => null);
      if (res.ok && data?.success) {
        setVerification(data);
      } else {
        setVerifyError(data?.error || 'Could not verify comic ownership. Please try again.');
      }
    } catch (err: any) {
      setVerifyError(err?.message || 'Network error while verifying comic purchase.');
    } finally {
      setIsVerifying(false);
    }
  };

  useEffect(() => {
    if (authLoading) return;
    if (isAuthenticated && (user?.id || activeEmail)) {
      runVerification();
    } else {
      setVerification(null);
    }
  }, [authLoading, isAuthenticated, user?.id, activeEmail]);

  // Resolve effective visual state (respecting admin-only self-test override)
  const effectiveState: 'loading' | 'logged_out' | 'locked' | 'verified' | 'already_claimed' = useMemo(() => {
    if (isAdminAccount && adminOverride !== 'live') {
      if (adminOverride === 'logged_out') return 'logged_out';
      if (adminOverride === 'locked') return 'locked';
      return 'verified';
    }

    if (authLoading || (isAuthenticated && isVerifying && !verification)) {
      return 'loading';
    }
    if (!isAuthenticated || !user) {
      return 'logged_out';
    }
    if (!verification) {
      return 'loading';
    }
    const hasEntitlement = Boolean(
      verification.has_verified_comic_purchase ||
        verification.early_access_granted ||
        verification.has_entitlement
    );
    if (!hasEntitlement) {
      return 'locked';
    }
    if (verification.planet_claimed && !mintedDossier) {
      return 'already_claimed';
    }
    return 'verified';
  }, [isAdminAccount, adminOverride, authLoading, isAuthenticated, user, isVerifying, verification, mintedDossier]);

  // Inline Login / Sign Up / Password Reset submission
  const handleInlineAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthFormError(null);
    setAuthFormNotice(null);

    if (isAdminAccount && adminOverride === 'logged_out') {
      setAuthFormNotice('Admin Preview: Form validation active. Switch back to Live or another state in the Admin Bar above.');
      return;
    }

    if (authTab === 'signup') {
      if (passwordInput.length < 6) {
        setAuthFormError('Password must be at least 6 characters.');
        soundManager.playError();
        return;
      }
      if (passwordInput !== confirmPasswordInput) {
        setAuthFormError('Passwords do not match.');
        soundManager.playError();
        return;
      }
    }

    setAuthBusy(true);
    try {
      if (authTab === 'signin') {
        const res = await signInWithEmail(emailInput, passwordInput);
        if (!res.success) {
          setAuthFormError(res.error || 'Invalid email or password.');
          soundManager.playError();
        } else {
          soundManager.playUnlockChime();
          setAuthFormNotice(
            isEarlyAccessOpen
              ? 'Signed in — unlocking your free Early-Access planet slot...'
              : 'Signed in — verifying your physical Bingäa comic order...'
          );
        }
      } else if (authTab === 'signup') {
        const res = await signUpWithEmail(emailInput, passwordInput, firstName, lastName);
        if (!res.success) {
          setAuthFormError(res.error || 'Registration failed.');
          soundManager.playError();
        } else {
          soundManager.playUnlockChime();
          setAuthFormNotice(
            isEarlyAccessOpen
              ? 'Account created — unlocking your free Early-Access planet creator...'
              : 'Account created — checking your comic purchase status...'
          );
        }
      } else {
        const res = await resetPasswordForEmail(emailInput);
        if (!res.success) {
          setAuthFormError(res.error || 'Unable to send reset link.');
          soundManager.playError();
        } else {
          soundManager.playUnlockChime();
          setAuthFormNotice('Password reset link sent. Check your inbox.');
        }
      }
    } catch (err: any) {
      setAuthFormError(err?.message || 'Authentication error occurred.');
      soundManager.playError();
    } finally {
      setAuthBusy(false);
    }
  };

  const handleGoogleSignIn = async () => {
    if (isAdminAccount && adminOverride === 'logged_out') {
      setAuthFormNotice('Admin Preview: Google OAuth preserves /qr-synthesis-gate as redirect destination.');
      return;
    }
    setAuthFormError(null);
    setAuthBusy(true);
    try {
      const res = await signInWithGoogle();
      if (res?.error) {
        setAuthFormError(res.error.message || 'Google sign-in failed.');
      }
    } catch (err: any) {
      setAuthFormError(err?.message || 'Google sign-in failed.');
    } finally {
      setAuthBusy(false);
    }
  };

  // Launch Mill 5-Question Creator Wizard with optional pre-seeded planet name & biome
  const handleLaunchCreator = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setCreatorError(null);

    const isPreviewMode = isAdminAccount && adminOverride === 'verified';
    if (!isPreviewMode && verification?.planet_claimed) {
      setCreatorError(ONE_WORLD_PER_ACCOUNT_MESSAGE);
      soundManager.playError();
      return;
    }

    const trimmedName = planetNameDraft.trim();
    if (trimmedName) {
      const validation = validatePlanetName(trimmedName);
      if (!validation.isValid) {
        setCreatorError(validation.error || 'Please choose a different planet name.');
        soundManager.playError();
        return;
      }
    }

    const isCustomBiome = selectedBiomeId === CUSTOM_BIOME_ID;
    const trimmedCustomBiome = customBiomeDraft.trim();
    if (isCustomBiome) {
      const customBiomeValidation = validateUserText(
        trimmedCustomBiome,
        'your custom planetary biome',
        { required: true, minLength: 3, maxLength: 160 }
      );
      if (!customBiomeValidation.isValid) {
        setCreatorError(
          customBiomeValidation.error ||
            'Please describe your own planetary biome or atmosphere respectfully.'
        );
        soundManager.playError();
        return;
      }
    }

    const effectiveBiomeLabel = isCustomBiome
      ? `${selectedBiome.label}: ${trimmedCustomBiome}`
      : selectedBiome.label;

    try {
      const handoverPayload = JSON.stringify({
        planetName: trimmedName,
        biome: effectiveBiomeLabel,
        customBiome: isCustomBiome ? trimmedCustomBiome : '',
        coordinates: computeSectorCoords(trimmedName || activeEmail || 'AKINOYA'),
        email: activeEmail || '',
      });
      sessionStorage.setItem('akinoya_mill_handover', handoverPayload);
      sessionStorage.setItem('akinoya_worldbuild_handover', handoverPayload);
    } catch {
      // Safe fallback
    }

    soundManager.playTone(660, 0.08);
    setIsMillChatOpen(true);
  };

  // Handle Mill completion -> synthesize dossier + bind to user account on backend
  const handleCreatorComplete = async (answers: WizardAnswers) => {
    setIsMillChatOpen(false);
    setIsBindingPlanet(true);
    setCreatorError(null);

    const isCustomBiome = selectedBiomeId === CUSTOM_BIOME_ID;
    const trimmedCustomBiome = (answers.customBiome || customBiomeDraft || '').trim();
    const effectiveBiomeLabel =
      answers.biome && answers.biome.trim()
        ? answers.biome.trim()
        : isCustomBiome && trimmedCustomBiome
        ? `${selectedBiome.label}: ${trimmedCustomBiome}`
        : selectedBiome.label;

    const formattedName =
      formatAkinoyaPlanetName(answers.planetName || planetNameDraft, false) ||
      answers.planetName ||
      planetNameDraft ||
      'Äkinoya Frontier';
    const normalizedAnswers: WizardAnswers = {
      ...answers,
      planetName: formattedName,
      biome: effectiveBiomeLabel,
      customBiome: trimmedCustomBiome || undefined,
    };

    const q1Answer =
      normalizedAnswers.naturalEnvironment &&
      !/^calibrated to /i.test(normalizedAnswers.naturalEnvironment.trim())
        ? normalizedAnswers.naturalEnvironment.trim()
        : `${formattedName} — ${effectiveBiomeLabel}`;
    const q2Answer = (normalizedAnswers.creativeExpression || '').trim();
    const q3Answer = (normalizedAnswers.colorPalette || '').trim();
    const q4Answer = (normalizedAnswers.admiredCreature || '').trim();
    const q5Answer = (normalizedAnswers.futurePromise || normalizedAnswers.lifePhilosophy || '').trim();

    const enrichedHumanAnswers: WizardAnswers = {
      ...normalizedAnswers,
      naturalEnvironment: q1Answer,
      creativeExpression: q2Answer,
      colorPalette: q3Answer,
      admiredCreature: q4Answer,
      futurePromise: q5Answer,
      lifePhilosophy: q5Answer || normalizedAnswers.lifePhilosophy || '',
    };

    const lore = generatePlanetLore(enrichedHumanAnswers, userDisplayName);
    const submissionId = `PLN-2027-${Date.now().toString(36).toUpperCase()}`;

    const newDossier: PlanetSubmission = {
      id: submissionId,
      userId: user?.id || profile?.id || 'verified-owner',
      authorName: userDisplayName,
      authorUsername: usernameSlug,
      authorEmail: activeEmail || undefined,
      authorAvatarGradient: 'from-cyan-400 via-blue-500 to-indigo-600',
      planetName: formattedName,
      biome: effectiveBiomeLabel,
      customBiome: trimmedCustomBiome || undefined,
      sectorId: computeSectorCoords(formattedName),
      atmosphere:
        enrichedHumanAnswers.atmosphere ||
        q1Answer ||
        (isCustomBiome && trimmedCustomBiome ? trimmedCustomBiome : selectedBiome.vibe),
      flora: enrichedHumanAnswers.flora || q2Answer || effectiveBiomeLabel,
      fauna: enrichedHumanAnswers.fauna || q4Answer || 'Bioluminescent Celestial Fauna',
      sonicVibe: enrichedHumanAnswers.sonicVibe || '432Hz Deep Space Harmonic Resonance',
      visualAesthetic: enrichedHumanAnswers.visualAesthetic || 'Äkinoya 8K Master Photorealistic',
      landmark: enrichedHumanAnswers.landmark || q3Answer || 'Obsidian Meridian Spire',
      additionalNotes: enrichedHumanAnswers.additionalNotes || '',
      futurePromise: q5Answer,
      humanAnswers: enrichedHumanAnswers,
      generatedLore: lore,
      renders: {
        hero: '',
        flora: '',
        fauna: '',
        atmosphere: '',
        landmark: '',
        ecosystem: '',
      },
      votesCount: 1,
      status: 'SUBMITTED',
      votingDeadline: '2027-06-30T23:59:59Z',
      createdAt: new Date().toISOString(),
    };

    const isPreviewMode = isAdminAccount && adminOverride === 'verified';

    try {
      // Optional live render call only if prelaunch cost kill switch is explicitly off
      if (!PRELAUNCH_GENERATION_LOCKED && !isPreviewMode) {
        try {
          const genRes = await fetch('/api/generate-planet', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              ...normalizedAnswers,
              userId: newDossier.userId,
              email: activeEmail,
              planetName: formattedName,
              slot: 'hero',
            }),
          });
          const genJson = await genRes.json().catch(() => null);
          if (genRes.ok && genJson?.imageUrl) {
            newDossier.renders.hero = genJson.imageUrl;
          }
        } catch {
          // Safe fallback: dossier queued for post-launch generation & email notification
        }
      }

      // Bind planet slot on backend
      let bearerToken = '';
      try {
        if (isSupabaseConfigured) {
          const { data } = await supabase.auth.getSession();
          bearerToken = data?.session?.access_token || '';
        }
        if (!bearerToken && typeof window !== 'undefined') {
          bearerToken = localStorage.getItem('akinoya_session_token') || '';
        }
      } catch {}

      const claimRes = await fetch('/api/qr-synthesis-gate/claim', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(bearerToken ? { Authorization: `Bearer ${bearerToken}` } : {}),
        },
        body: JSON.stringify({
          user_id: user?.id || profile?.id || null,
          email: activeEmail || null,
          q1: q1Answer,
          q2: q2Answer,
          q3: q3Answer,
          q4: q4Answer,
          q5: q5Answer,
          answers: enrichedHumanAnswers,
          submission: newDossier,
          adminPreview: isPreviewMode,
        }),
      });
      const claimJson = await claimRes.json().catch(() => null);

      if (!claimRes.ok && !isPreviewMode) {
        const errMessage =
          claimRes.status === 409
            ? claimJson?.error || ONE_WORLD_PER_ACCOUNT_MESSAGE
            : claimJson?.error || 'Unable to verify and bind planet slot.';
        setCreatorError(errMessage);
        if (claimRes.status === 409) {
          setVerification((prev) =>
            prev
              ? {
                  ...prev,
                  planet_claimed: true,
                  can_create_planet: false,
                  existing_planet: claimJson?.existing_planet || prev.existing_planet,
                }
              : prev
          );
        }
        soundManager.playError();
        setIsBindingPlanet(false);
        return;
      }

      const canonicalDossier: PlanetSubmission =
        claimJson?.submission && claimJson.submission.id ? claimJson.submission : newDossier;

      if (!isPreviewMode) {
        // Authoritative backend save + Master Sheet write already succeeded inside /api/qr-synthesis-gate/claim
        await savePlanetSubmission(canonicalDossier, { skipServerSave: true });
        try {
          await updateProfile({
            claimed_sector: canonicalDossier.planetName || formattedName,
            has_submitted_contest: true,
            contest_submission_id: canonicalDossier.id,
            planet_claimed: true,
          });
        } catch {}
        setVerification((prev) =>
          prev
            ? {
                ...prev,
                planet_claimed: true,
                can_create_planet: false,
                existing_planet: {
                  id: canonicalDossier.id,
                  planetName: canonicalDossier.planetName || formattedName,
                  createdAt: canonicalDossier.createdAt,
                  status: 'SUBMITTED',
                },
              }
            : prev
        );
      }

      try {
        sessionStorage.removeItem('akinoya_mill_handover');
        sessionStorage.removeItem('akinoya_worldbuild_handover');
      } catch {}

      setMintedDossier(canonicalDossier);
      setShowGeneratedSoonPopup(true);
      soundManager.playUnlockChime();
    } catch (err: any) {
      setCreatorError(err?.message || 'Unexpected error while binding planet.');
      soundManager.playError();
    } finally {
      setIsBindingPlanet(false);
    }
  };

  // GPU-safe glass class that automatically drops heavy backdrop blur on low-end CPUs / reduced-motion
  const cardSurfaceClass = isLowEnd
    ? 'bg-[#070d1e]/98 border border-cyan-400/28 shadow-[0_16px_42px_rgba(0,0,0,0.8)]'
    : 'bg-[#070d1e]/92 backdrop-blur-xl border border-cyan-400/28 shadow-[0_24px_64px_rgba(0,0,0,0.85),0_0_40px_rgba(34,211,238,0.10)]';

  return (
    <div
      className="relative min-h-[100dvh] w-full bg-[#040712] text-white flex flex-col overflow-x-clip selection:bg-cyan-500/30 selection:text-cyan-200"
      style={{
        backgroundImage:
          'radial-gradient(ellipse 85% 55% at 50% -10%, rgba(30, 58, 138, 0.45), transparent 70%), radial-gradient(ellipse 65% 45% at 85% 95%, rgba(6, 182, 212, 0.16), transparent 65%)',
      }}
    >
      {/* Ultra-lightweight 60 FPS Starfield (auto-disabled when hardwareConcurrency <= 4 or prefers-reduced-motion) */}
      <QrGateStarfield isLowEnd={isLowEnd} />

      {/* Owner / Admin Self-Testing State Switcher Bar (Visible ONLY to Admin / Owner Accounts) */}
      {isAdminAccount && (
        <div
          role="region"
          aria-label="Admin Self-Testing State Switcher"
          className="relative z-40 w-full bg-[#0c1024]/95 border-b border-amber-400/40 px-4 sm:px-5 py-2.5"
        >
          <div className="max-w-[1120px] mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-[11px] font-mono text-amber-300 font-bold uppercase tracking-wider shrink-0">
              <Sliders className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span>Owner Self-Test Mode</span>
              <span className="px-2 py-0.5 rounded-full bg-emerald-950/90 border border-emerald-400/45 text-emerald-300 text-[9.5px] font-bold">
                {isEarlyAccessOpen ? 'Early Access Open' : 'Strict Comic Gate'}
              </span>
              <span className="text-white/40 hidden md:inline">({activeEmail})</span>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'live', label: 'Live Status' },
                  { id: 'logged_out', label: '1. Logged Out' },
                  { id: 'locked', label: '2. Logged In (No Comic — Locked)' },
                  { id: 'verified', label: '3. Logged In (Comic Verified — Unlocked)' },
                ] as const
              ).map((opt) => {
                const active = adminOverride === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      soundManager.playTone(620, 0.04);
                      setAdminOverride(opt.id);
                      setMintedDossier(null);
                      setAuthFormError(null);
                      setAuthFormNotice(null);
                      setCreatorError(null);
                    }}
                    className={`min-h-[38px] px-3 py-1.5 rounded-lg font-mono text-[11px] font-bold transition-transform duration-150 active:scale-[0.98] cursor-pointer ${
                      active
                        ? 'bg-amber-400 text-black shadow-[0_0_16px_rgba(245,158,11,0.45)]'
                        : 'bg-white/[0.06] hover:bg-white/[0.12] text-white/80 border border-white/15'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Framed Äkinoya Top Header Widget — Static in flow on mobile/tablet so it scrolls naturally */}
      <header className="relative xl:sticky xl:top-0 z-30 w-full px-3 sm:px-6 pt-3 sm:pt-4 pb-1 pointer-events-none">
        <div
          className="relative isolate overflow-hidden pointer-events-auto w-full md:max-w-[680px] lg:max-w-[1120px] mx-auto rounded-2xl bg-[#060c1a]/92 backdrop-blur-xl border border-cyan-400/25 shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_10px_32px_rgba(0,0,0,0.72),0_0_24px_rgba(34,211,238,0.08)] px-3 sm:px-5 py-1.5 sm:py-2"
          style={{
            transform: 'translateZ(0)',
            WebkitTransform: 'translateZ(0)',
            backfaceVisibility: 'hidden',
            WebkitBackfaceVisibility: 'hidden',
          }}
        >
          {/* Subtle Top-Edge Cyan Specular Hairline & Inner Glass Highlight */}
          <div
            aria-hidden="true"
            className="absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-cyan-400/65 to-transparent pointer-events-none z-10"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-b from-white/[0.04] via-transparent to-transparent pointer-events-none z-0"
          />

          {/* Subtle Main-Page Header Starfield Layer */}
          {!isLowEnd && (
            <div className="absolute inset-0 pointer-events-none z-0 overflow-hidden opacity-85">
              <HeaderStarfield />
            </div>
          )}

          <div className="relative z-10 flex items-center justify-between gap-2 sm:gap-4 min-w-0">
            <button
              type="button"
              onClick={() => {
                soundManager.playTone(580, 0.04);
                if (onNavigateHome) {
                  onNavigateHome();
                } else {
                  window.location.href = '/';
                }
              }}
              className="group flex items-center gap-2 xs:gap-2.5 sm:gap-3 min-h-[44px] text-left cursor-pointer shrink-0 min-w-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/70 rounded-lg"
              aria-label="Return to Sillow Mill home"
            >
              {/* Brand Emblem Housing (Desktop glass frame parity with TopBar, clean transparent mobile/tablet) */}
              <div className="relative w-6 h-6 sm:w-7 sm:h-7 lg:w-7.5 lg:h-7.5 rounded-lg bg-transparent border-0 lg:bg-gradient-to-br lg:from-white/[0.08] lg:via-white/[0.03] lg:to-transparent p-0.5 lg:p-1 lg:border lg:border-white/20 flex items-center justify-center shrink-0 lg:shadow-[0_0_12px_rgba(255,255,255,0.16)] group-hover:lg:border-amber-400/50 transition-all duration-300">
                <div className="hidden lg:block absolute inset-0 rounded-lg bg-gradient-to-tr from-transparent via-white/15 to-transparent pointer-events-none opacity-60 group-hover:opacity-100 transition-opacity" />
                <img
                  src={sillowMillLogoUrl}
                  alt="Sillow Mill Emblem"
                  width={128}
                  height={93}
                  loading="eager"
                  decoding="sync"
                  fetchPriority="high"
                  className="w-full h-full object-contain filter drop-shadow-[0_0_6px_rgba(255,255,255,0.58)] transition-transform duration-300 group-hover:scale-105"
                />
              </div>

              {/* Minimalist Reflective Chrome Vertical Divider */}
              <div
                className="h-3.5 sm:h-4 lg:h-4.5 w-[1px] bg-gradient-to-b from-white/10 via-white/45 to-white/10 shadow-[0_0_6px_rgba(255,255,255,0.3)] shrink-0"
                aria-hidden="true"
              />

              <span className="font-display font-bold tracking-[0.13em] sm:tracking-[0.17em] text-[12.5px] xs:text-[13.5px] sm:text-[15px] lg:text-base text-white group-hover:text-amber-200/95 transition-colors uppercase whitespace-nowrap leading-none">
                SILLOW MILL
              </span>
            </button>

            <div className="flex items-center gap-2 shrink-0">
              {/* Framed Äkinoya Gate Status Pill with Matching Main-Page Star/Sparkle Icon */}
              <span
                data-qr-gate-badge="true"
                className="relative inline-flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-[#071529]/95 via-[#091930]/92 to-[#071529]/95 border border-cyan-400/35 shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_0_18px_rgba(34,211,238,0.16)] text-cyan-200 font-mono text-[9.5px] xs:text-[10px] sm:text-[11px] font-bold tracking-[0.07em] sm:tracking-[0.12em] uppercase whitespace-nowrap leading-none"
              >
                <Sparkles
                  aria-hidden="true"
                  className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-amber-300 shrink-0 drop-shadow-[0_0_6px_rgba(251,191,36,0.55)]"
                />
                <span>QR Synthesis Gate</span>
              </span>

              {isAuthenticated && effectiveState !== 'logged_out' && (
                <button
                  type="button"
                  onClick={async () => {
                    await signOut();
                    setVerification(null);
                    setMintedDossier(null);
                  }}
                  className="min-h-[44px] px-3 py-1.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 hover:border-white/25 text-white/80 hover:text-white font-mono text-[11px] font-semibold flex items-center gap-1.5 transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/70"
                  title="Sign out"
                >
                  <LogOut className="w-3.5 h-3.5 shrink-0" />
                  <span className="hidden sm:inline">Sign Out</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Main Content Container (Mobile 360-767px full single-col, Tablet 680px centered, Desktop 1120px widescreen) */}
      <main className="relative z-10 flex-1 w-full px-4 sm:px-6 py-7 sm:py-10 lg:py-14 flex items-center justify-center">
        <div className="w-full md:max-w-[680px] lg:max-w-[1120px] mx-auto">
          {/* LOADING / VERIFYING STATE */}
          {effectiveState === 'loading' && (
            <div
              className={`w-full md:max-w-[540px] mx-auto rounded-3xl p-6 sm:p-8 text-center space-y-4 ${cardSurfaceClass}`}
              style={{ transform: 'translate3d(0,0,0)' }}
            >
              <div className="w-14 h-14 mx-auto rounded-2xl bg-cyan-950/90 border border-cyan-400/40 flex items-center justify-center">
                <Loader2 className="w-7 h-7 text-cyan-300 animate-spin" />
              </div>
              <h1 className="text-xl sm:text-2xl font-display font-extrabold text-white">
                {isEarlyAccessOpen ? 'Activating Your Planet Creator' : 'Verifying Physical Comic Ownership'}
              </h1>
              <p className="text-sm text-white/70 font-sans leading-relaxed">
                {isEarlyAccessOpen ? (
                  <>
                    Linking your account ({activeEmail || 'session'}) and unlocking your free Early-Access planet slot...
                  </>
                ) : (
                  <>
                    Checking your account ({activeEmail || 'session'}) against confirmed physical <em>Bingäa</em> comic orders...
                  </>
                )}
              </p>
            </div>
          )}

          {/* STEP 1: LOGGED OUT — INLINE CREATE ACCOUNT / SIGN IN FORM */}
          {effectiveState === 'logged_out' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 sm:gap-8 lg:gap-10 xl:gap-12 items-center">
              {/* Left Narrative Column */}
              <div className="lg:col-span-6 space-y-5 text-left">
                <span className="inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-3.5 py-1.5 rounded-full bg-cyan-950/75 border border-cyan-400/35 shadow-[0_0_20px_rgba(34,211,238,0.12)] text-cyan-200 font-mono text-[9.5px] sm:text-[11px] font-bold uppercase tracking-[0.06em] sm:tracking-[0.1em] whitespace-nowrap">
                  <QrCode className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
                  <span>
                    {isEarlyAccessOpen
                      ? 'Early Access Open · Free Until Jan 9, 2027'
                      : 'Physical Bingäa Comic · Final Page QR'}
                  </span>
                </span>

                <div className="space-y-3.5">
                  <h1 className="text-[26px] xs:text-[29px] sm:text-4xl lg:text-[42px] font-display font-black text-white leading-[1.12] tracking-tight">
                    {isEarlyAccessOpen ? 'Create your account to unlock your ' : 'Sign in to unlock your '}
                    <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-300 via-sky-200 to-amber-300">
                      Äkinoya Planet Creator
                    </span>
                  </h1>

                  <p className="text-sm sm:text-[15.5px] text-white/78 font-sans leading-[1.68] max-w-[540px]">
                    {isEarlyAccessOpen ? (
                      <>
                        You opened the exclusive <strong className="text-white font-semibold">Bingäa</strong> QR Synthesis Gate. Create a free Sillow Mill profile (or sign in) before{' '}
                        <strong className="text-cyan-200 font-semibold">{QR_EARLY_ACCESS_CUTOFF_LABEL}</strong> to immediately unlock{' '}
                        <strong className="text-amber-200 font-semibold">1 free custom planet creation</strong> — no book code or payment required.
                      </>
                    ) : (
                      <>
                        You scanned the exclusive QR code on the final page of the physical{' '}
                        <strong className="text-white font-semibold">Bingäa</strong> graphic novel. Sign in with the account you used to purchase your comic to verify ownership and synthesize your custom world.
                      </>
                    )}
                  </p>
                </div>

                {/* Feature Cards — Balanced Heights & Cyan/Gold Hairline Accents */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-1 items-stretch">
                  <div className="relative overflow-hidden h-full flex flex-col gap-2.5 p-4 sm:p-4.5 rounded-2xl bg-[#080f22]/85 border border-cyan-400/22 hover:border-cyan-400/40 shadow-[0_8px_28px_rgba(0,0,0,0.45)] transition-colors">
                    <div
                      aria-hidden="true"
                      className="absolute inset-x-5 top-0 h-px bg-gradient-to-r from-transparent via-cyan-400/55 to-transparent pointer-events-none"
                    />
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-xl bg-cyan-950/85 border border-cyan-400/35 text-cyan-300 flex items-center justify-center shrink-0 shadow-[0_0_12px_rgba(34,211,238,0.16)]">
                        <ShieldCheck className="w-4 h-4 shrink-0" />
                      </div>
                      <h2 className="text-cyan-200 font-mono text-xs font-bold tracking-wide leading-snug">
                        {isEarlyAccessOpen ? 'Instant Free Unlock' : 'Account-Verified Unlock'}
                      </h2>
                    </div>
                    <p className="text-[12.5px] sm:text-[13px] text-white/70 font-sans leading-relaxed">
                      {isEarlyAccessOpen
                        ? 'Sign up or sign in to automatically receive 1 free Early-Access planet creation slot.'
                        : 'Automatically matches your physical comic order to unlock 1 custom planet slot.'}
                    </p>
                  </div>

                  <div className="relative overflow-hidden h-full flex flex-col gap-2.5 p-4 sm:p-4.5 rounded-2xl bg-[#0c0f1e]/85 border border-amber-400/22 hover:border-amber-400/40 shadow-[0_8px_28px_rgba(0,0,0,0.45)] transition-colors">
                    <div
                      aria-hidden="true"
                      className="absolute inset-x-5 top-0 h-px bg-gradient-to-r from-transparent via-amber-400/55 to-transparent pointer-events-none"
                    />
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-xl bg-amber-950/75 border border-amber-400/35 text-amber-300 flex items-center justify-center shrink-0 shadow-[0_0_12px_rgba(251,191,36,0.16)]">
                        <BookOpen className="w-4 h-4 shrink-0" />
                      </div>
                      <h2 className="text-amber-200 font-mono text-xs font-bold tracking-wide leading-snug">
                        {isEarlyAccessOpen ? 'Bound to Your Profile' : 'Comic-Exclusive'}
                      </h2>
                    </div>
                    <p className="text-[12.5px] sm:text-[13px] text-white/70 font-sans leading-relaxed">
                      {isEarlyAccessOpen
                        ? 'Your custom world, lore dossier, and coordinates are permanently linked to your email.'
                        : 'Exclusively unlocked with the physical Bingäa comic — not sold separately.'}
                    </p>
                  </div>
                </div>
              </div>

              {/* Right Inline Sign Up / Sign In Card */}
              <div
                className={`lg:col-span-6 rounded-3xl p-5 sm:p-7 lg:p-8 space-y-5 relative overflow-hidden ${cardSurfaceClass}`}
                style={{ transform: 'translate3d(0,0,0)' }}
              >
                <div
                  aria-hidden="true"
                  className="absolute inset-x-10 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-cyan-400/85 to-transparent pointer-events-none"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-cyan-400/[0.05] to-transparent pointer-events-none"
                />

                {/* Mode Switcher Tabs (min-h-[46px] touch targets) */}
                <div className="relative grid grid-cols-2 gap-1.5 p-1.5 rounded-2xl bg-[#040712]/90 border border-white/12 shadow-inner">
                  {isEarlyAccessOpen ? (
                    <>
                      <button
                        type="button"
                        data-qr-auth-tab="signup"
                        onClick={() => {
                          setAuthTab('signup');
                          setAuthFormError(null);
                          setAuthFormNotice(null);
                        }}
                        className={`min-h-[46px] rounded-xl font-mono text-xs sm:text-[13px] font-extrabold uppercase tracking-[0.12em] transition-all duration-150 active:scale-[0.98] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/80 ${
                          authTab === 'signup'
                            ? 'bg-gradient-to-r from-cyan-400 via-sky-300 to-cyan-300 text-slate-950 shadow-[0_0_20px_rgba(34,211,238,0.35)]'
                            : 'text-white/65 hover:text-white hover:bg-white/[0.04]'
                        }`}
                      >
                        Create Account
                      </button>
                      <button
                        type="button"
                        data-qr-auth-tab="signin"
                        onClick={() => {
                          setAuthTab('signin');
                          setAuthFormError(null);
                          setAuthFormNotice(null);
                        }}
                        className={`min-h-[46px] rounded-xl font-mono text-xs sm:text-[13px] font-extrabold uppercase tracking-[0.12em] transition-all duration-150 active:scale-[0.98] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/80 ${
                          authTab === 'signin'
                            ? 'bg-gradient-to-r from-cyan-400 via-sky-300 to-cyan-300 text-slate-950 shadow-[0_0_20px_rgba(34,211,238,0.35)]'
                            : 'text-white/65 hover:text-white hover:bg-white/[0.04]'
                        }`}
                      >
                        Sign In
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        data-qr-auth-tab="signin"
                        onClick={() => {
                          setAuthTab('signin');
                          setAuthFormError(null);
                          setAuthFormNotice(null);
                        }}
                        className={`min-h-[46px] rounded-xl font-mono text-xs sm:text-[13px] font-extrabold uppercase tracking-[0.12em] transition-all duration-150 active:scale-[0.98] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/80 ${
                          authTab === 'signin'
                            ? 'bg-gradient-to-r from-cyan-400 via-sky-300 to-cyan-300 text-slate-950 shadow-[0_0_20px_rgba(34,211,238,0.35)]'
                            : 'text-white/65 hover:text-white hover:bg-white/[0.04]'
                        }`}
                      >
                        Sign In
                      </button>
                      <button
                        type="button"
                        data-qr-auth-tab="signup"
                        onClick={() => {
                          setAuthTab('signup');
                          setAuthFormError(null);
                          setAuthFormNotice(null);
                        }}
                        className={`min-h-[46px] rounded-xl font-mono text-xs sm:text-[13px] font-extrabold uppercase tracking-[0.12em] transition-all duration-150 active:scale-[0.98] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/80 ${
                          authTab === 'signup'
                            ? 'bg-gradient-to-r from-cyan-400 via-sky-300 to-cyan-300 text-slate-950 shadow-[0_0_20px_rgba(34,211,238,0.35)]'
                            : 'text-white/65 hover:text-white hover:bg-white/[0.04]'
                        }`}
                      >
                        Join
                      </button>
                    </>
                  )}
                </div>

                {/* Google OAuth Button */}
                {authTab !== 'reset' && (
                  <>
                    <button
                      type="button"
                      disabled={authBusy}
                      onClick={handleGoogleSignIn}
                      className="relative w-full min-h-[48px] px-4 py-3 rounded-xl bg-white hover:bg-slate-50 text-slate-950 border border-white/90 shadow-[0_6px_20px_rgba(0,0,0,0.35)] font-sans font-bold text-sm flex items-center justify-center gap-2.5 transition-all duration-150 active:scale-[0.99] cursor-pointer disabled:opacity-60 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#070d1e]"
                    >
                      <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                        <path
                          fill="#4285F4"
                          d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
                        />
                        <path
                          fill="#34A853"
                          d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
                        />
                        <path
                          fill="#FBBC05"
                          d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
                        />
                        <path
                          fill="#EA4335"
                          d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
                        />
                      </svg>
                      <span>Continue with Google</span>
                    </button>

                    <div className="flex items-center gap-3 text-[10.5px] font-mono tracking-[0.16em] text-white/45 uppercase">
                      <span className="h-px flex-1 bg-gradient-to-r from-transparent via-white/15 to-white/15" />
                      <span>or with email</span>
                      <span className="h-px flex-1 bg-gradient-to-l from-transparent via-white/15 to-white/15" />
                    </div>
                  </>
                )}

                <form onSubmit={handleInlineAuthSubmit} className="space-y-4">
                  {authTab === 'signup' && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div className="space-y-1.5">
                        <label htmlFor="qr-first-name" className="text-[11px] font-mono font-semibold uppercase tracking-[0.12em] text-white/78 block">
                          First Name
                        </label>
                        <input
                          id="qr-first-name"
                          type="text"
                          value={firstName}
                          onChange={(e) => setFirstName(e.target.value)}
                          placeholder="First name"
                          autoComplete="given-name"
                          required
                          className="w-full min-h-[48px] px-3.5 py-3 rounded-xl bg-[#040712]/85 border border-white/14 hover:border-white/25 focus:border-cyan-400/80 focus:bg-[#050a18] focus:ring-2 focus:ring-cyan-400/25 text-white placeholder:text-white/35 text-base font-sans focus:outline-none transition-colors"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label htmlFor="qr-last-name" className="text-[11px] font-mono font-semibold uppercase tracking-[0.12em] text-white/78 block">
                          Last Name
                        </label>
                        <input
                          id="qr-last-name"
                          type="text"
                          value={lastName}
                          onChange={(e) => setLastName(e.target.value)}
                          placeholder="Last name"
                          autoComplete="family-name"
                          className="w-full min-h-[48px] px-3.5 py-3 rounded-xl bg-[#040712]/85 border border-white/14 hover:border-white/25 focus:border-cyan-400/80 focus:bg-[#050a18] focus:ring-2 focus:ring-cyan-400/25 text-white placeholder:text-white/35 text-base font-sans focus:outline-none transition-colors"
                        />
                      </div>
                    </div>
                  )}

                  <div className="space-y-1.5">
                    <label htmlFor="qr-email" className="text-[11px] font-mono font-semibold uppercase tracking-[0.12em] text-white/78 flex items-center gap-1.5">
                      <Mail className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
                      <span>{isEarlyAccessOpen ? 'Account Email' : 'Buyer Account Email'}</span>
                    </label>
                    <input
                      id="qr-email"
                      type="email"
                      value={emailInput}
                      onChange={(e) => setEmailInput(e.target.value)}
                      placeholder="you@example.com"
                      autoComplete="email"
                      required
                      className="w-full min-h-[48px] px-3.5 py-3 rounded-xl bg-[#040712]/85 border border-white/14 hover:border-white/25 focus:border-cyan-400/80 focus:bg-[#050a18] focus:ring-2 focus:ring-cyan-400/25 text-white placeholder:text-white/35 text-base font-sans focus:outline-none transition-colors"
                    />
                  </div>

                  {authTab !== 'reset' && (
                    <div className="space-y-1.5">
                      <label htmlFor="qr-password" className="text-[11px] font-mono font-semibold uppercase tracking-[0.12em] text-white/78 flex items-center gap-1.5">
                        <KeyRound className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
                        <span>Password</span>
                      </label>
                      <div className="relative">
                        <input
                          id="qr-password"
                          type={showPassword ? 'text' : 'password'}
                          value={passwordInput}
                          onChange={(e) => setPasswordInput(e.target.value)}
                          placeholder="Minimum 6 characters"
                          autoComplete={authTab === 'signup' ? 'new-password' : 'current-password'}
                          required
                          className="w-full min-h-[48px] pl-3.5 pr-12 py-3 rounded-xl bg-[#040712]/85 border border-white/14 hover:border-white/25 focus:border-cyan-400/80 focus:bg-[#050a18] focus:ring-2 focus:ring-cyan-400/25 text-white placeholder:text-white/35 text-base font-sans focus:outline-none transition-colors"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((p) => !p)}
                          aria-label={showPassword ? 'Hide password' : 'Show password'}
                          className="absolute right-1 top-1/2 -translate-y-1/2 w-11 h-11 rounded-lg flex items-center justify-center text-white/60 hover:text-white hover:bg-white/[0.06] transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/70"
                        >
                          {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>
                  )}

                  {authTab === 'signup' && (
                    <div className="space-y-1.5">
                      <label htmlFor="qr-confirm-password" className="text-[11px] font-mono font-semibold uppercase tracking-[0.12em] text-white/78 block">
                        Confirm Password
                      </label>
                      <input
                        id="qr-confirm-password"
                        type={showPassword ? 'text' : 'password'}
                        value={confirmPasswordInput}
                        onChange={(e) => setConfirmPasswordInput(e.target.value)}
                        placeholder="Repeat password"
                        autoComplete="new-password"
                        required
                        className="w-full min-h-[48px] px-3.5 py-3 rounded-xl bg-[#040712]/85 border border-white/14 hover:border-white/25 focus:border-cyan-400/80 focus:bg-[#050a18] focus:ring-2 focus:ring-cyan-400/25 text-white placeholder:text-white/35 text-base font-sans focus:outline-none transition-colors"
                      />
                    </div>
                  )}

                  {authFormError && (
                    <div className="p-3.5 rounded-xl bg-rose-950/75 border border-rose-500/40 text-rose-200 text-xs font-mono flex items-start gap-2.5 leading-relaxed">
                      <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                      <span>{authFormError}</span>
                    </div>
                  )}

                  {authFormNotice && (
                    <div className="p-3.5 rounded-xl bg-emerald-950/75 border border-emerald-500/40 text-emerald-200 text-xs font-mono flex items-start gap-2.5 leading-relaxed">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                      <span>{authFormNotice}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={authBusy}
                    className="group w-full min-h-[52px] px-5 py-3.5 rounded-xl bg-gradient-to-r from-cyan-400 via-sky-300 to-cyan-300 hover:from-cyan-300 hover:via-sky-200 hover:to-cyan-200 text-slate-950 font-mono font-extrabold text-xs sm:text-[13px] uppercase tracking-[0.1em] flex items-center justify-center gap-2 transition-all duration-150 active:scale-[0.98] cursor-pointer shadow-[0_10px_28px_rgba(34,211,238,0.30)] hover:shadow-[0_12px_34px_rgba(34,211,238,0.45)] disabled:opacity-60 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#070d1e]"
                  >
                    {authBusy ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <>
                        <span>
                          {authTab === 'signin'
                            ? isEarlyAccessOpen
                              ? 'Sign In & Unlock Planet Creator'
                              : 'Sign In & Verify Comic'
                            : authTab === 'signup'
                            ? isEarlyAccessOpen
                              ? 'Create Free Account & Unlock'
                              : 'Join & Verify Comic'
                            : 'Send Password Reset Link'}
                        </span>
                        <ArrowRight className="w-4 h-4 shrink-0 transition-transform duration-150 group-hover:translate-x-0.5" />
                      </>
                    )}
                  </button>

                  <div className="flex items-center justify-between gap-3 pt-2 border-t border-white/8 text-xs font-mono text-white/65">
                    {authTab === 'signin' ? (
                      <button
                        type="button"
                        onClick={() => {
                          setAuthTab('reset');
                          setAuthFormError(null);
                          setAuthFormNotice(null);
                        }}
                        className="underline underline-offset-4 decoration-white/30 hover:decoration-cyan-300 hover:text-cyan-200 transition-colors cursor-pointer min-h-[44px] flex items-center px-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/70 rounded-md"
                      >
                        Forgot password?
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setAuthTab('signin');
                          setAuthFormError(null);
                          setAuthFormNotice(null);
                        }}
                        className="underline underline-offset-4 decoration-white/30 hover:decoration-cyan-300 hover:text-cyan-200 transition-colors cursor-pointer min-h-[44px] flex items-center px-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/70 rounded-md"
                      >
                        Back to Sign In
                      </button>
                    )}

                    <a
                      href="/#edition"
                      onClick={(e) => {
                        e.preventDefault();
                        navigateToComicEdition();
                      }}
                      className="text-amber-300 hover:text-amber-200 underline underline-offset-4 decoration-amber-300/45 hover:decoration-amber-200 transition-colors min-h-[44px] flex items-center px-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300/70 rounded-md"
                    >
                      Need the comic?
                    </a>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* STATE B: LOGGED IN — NO VERIFIED PHYSICAL COMIC PURCHASE (LOCKED) */}
          {effectiveState === 'locked' && (
            <div
              className={`w-full md:max-w-[680px] mx-auto rounded-3xl p-6 sm:p-8 lg:p-10 text-center space-y-6 relative overflow-hidden ${cardSurfaceClass}`}
              style={{ transform: 'translate3d(0,0,0)' }}
            >
              <div className="absolute inset-x-10 top-0 h-[2px] bg-gradient-to-r from-transparent via-amber-400 to-transparent pointer-events-none" />

              <div className="w-16 h-16 mx-auto rounded-2xl bg-amber-950/70 border-2 border-amber-400/50 flex items-center justify-center shadow-[0_0_24px_rgba(245,158,11,0.2)]">
                <Lock className="w-8 h-8 text-amber-300" />
              </div>

              <div className="space-y-2.5">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-950/80 border border-amber-400/40 text-amber-300 font-mono text-[11px] font-bold uppercase tracking-wider">
                  <span>Physical Comic Verification Required</span>
                </span>
                <h1 className="text-2xl sm:text-3xl font-display font-black text-white tracking-tight">
                  Synthesis Gate Locked
                </h1>
                <p className="text-sm sm:text-base text-white/80 font-sans leading-relaxed max-w-xl mx-auto">
                  This planet synthesis gate is <strong>exclusively unlocked for verified owners of the physical <em>Bingäa</em> comic book</strong> — planet creation is not sold separately.
                </p>
                <p className="text-xs sm:text-sm text-white/60 font-sans leading-relaxed max-w-lg mx-auto">
                  No confirmed physical <em>Bingäa</em> comic order was found for{' '}
                  <strong className="text-cyan-300 font-mono">{activeEmail || 'this account'}</strong>. Once your physical comic arrives, scan the QR code on the final page and sign in with the exact account used at checkout.
                </p>
              </div>

              {verifyError && (
                <div className="p-3 rounded-xl bg-rose-950/60 border border-rose-500/40 text-rose-200 text-xs font-mono">
                  {verifyError}
                </div>
              )}

              {/* Single Prominent Primary CTA -> /#edition */}
              <div className="pt-2 space-y-3">
                <a
                  href="/#edition"
                  onClick={(e) => {
                    e.preventDefault();
                    navigateToComicEdition();
                  }}
                  className="w-full sm:w-auto sm:min-w-[320px] min-h-[52px] px-7 py-3.5 rounded-2xl bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-300 hover:from-amber-300 hover:to-yellow-200 text-black font-mono font-black text-xs sm:text-sm uppercase tracking-wider inline-flex items-center justify-center gap-2.5 shadow-[0_0_28px_rgba(245,158,11,0.4)] transition-transform duration-150 active:scale-[0.98]"
                >
                  <BookOpen className="w-4 h-4 text-black shrink-0" />
                  <span>Catch your comic to create your world</span>
                  <ArrowRight className="w-4 h-4 text-black shrink-0" />
                </a>

                <div className="flex flex-wrap items-center justify-center gap-4 pt-2 text-xs font-mono text-white/55">
                  <button
                    type="button"
                    onClick={runVerification}
                    disabled={isVerifying}
                    className="inline-flex items-center gap-1.5 hover:text-cyan-300 cursor-pointer min-h-[44px] px-2"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isVerifying ? 'animate-spin' : ''}`} />
                    <span>Re-check order status</span>
                  </button>
                  <span className="text-white/20">·</span>
                  <button
                    type="button"
                    onClick={async () => {
                      if (isAdminAccount && adminOverride === 'locked') {
                        setAdminOverride('logged_out');
                        return;
                      }
                      await signOut();
                      setVerification(null);
                    }}
                    className="inline-flex items-center gap-1.5 hover:text-white cursor-pointer min-h-[44px] px-2"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Use a different account</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* STATE A (SUB-STATE): VERIFIED OWNER WHO ALREADY CLAIMED THEIR PLANET */}
          {effectiveState === 'already_claimed' && (
            <div
              className={`w-full md:max-w-[680px] mx-auto rounded-3xl p-6 sm:p-8 lg:p-10 text-center space-y-6 relative overflow-hidden ${cardSurfaceClass}`}
              style={{ transform: 'translate3d(0,0,0)' }}
            >
              <div className="absolute inset-x-10 top-0 h-[2px] bg-gradient-to-r from-transparent via-emerald-400 to-transparent pointer-events-none" />

              <div className="w-16 h-16 mx-auto rounded-2xl bg-emerald-950/80 border-2 border-emerald-400/50 flex items-center justify-center">
                <CheckCircle2 className="w-8 h-8 text-emerald-300" />
              </div>

              <div className="space-y-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-950/80 border border-emerald-400/40 text-emerald-300 font-mono text-[11px] font-bold uppercase tracking-wider">
                  <span>
                    {verification?.has_verified_comic_purchase
                      ? 'Comic Verified · Planet Bound'
                      : 'Early Access · Planet Bound'}
                  </span>
                </span>
                <h1 className="text-2xl sm:text-3xl font-display font-black text-white">
                  Your Planet Is Bound to Your Account
                </h1>
                <p className="text-sm sm:text-base text-white/75 font-sans leading-relaxed max-w-lg mx-auto">
                  {ONE_WORLD_PER_ACCOUNT_MESSAGE}
                  {verification?.existing_planet?.planetName ? (
                    <>
                      {' '}Your registered world is{' '}
                      <strong className="text-cyan-300">{verification.existing_planet.planetName}</strong>.
                    </>
                  ) : null}{' '}
                  {PRELAUNCH_MESSAGE}
                </p>
                <p className="text-xs font-mono text-amber-200/80 max-w-lg mx-auto">
                  World creation and email notifications begin after the official release on {OFFICIAL_RELEASE_DATE_LABEL}.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
                <a
                  href="/#assets"
                  onClick={(e) => {
                    e.preventDefault();
                    navigateDirectlyToMyAssets();
                  }}
                  className="w-full sm:w-auto min-h-[48px] px-6 py-3 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-black font-mono font-extrabold text-xs sm:text-sm uppercase tracking-wider inline-flex items-center justify-center gap-2 transition-transform duration-150 active:scale-[0.98]"
                >
                  <Globe2 className="w-4 h-4 shrink-0" />
                  <span>Open My World &amp; Vault</span>
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </a>
              </div>
            </div>
          )}

          {/* STATE A: VERIFIED PHYSICAL COMIC OWNER — UNLOCKED SYNTHESIS WORLD PLANET CREATOR */}
          {effectiveState === 'verified' && (
            <div className="space-y-6">
              {mintedDossier ? (
                /* POST-CREATION CONFIRMATION VIEW */
                <div
                  className={`w-full md:max-w-[780px] mx-auto rounded-3xl p-6 sm:p-8 lg:p-10 space-y-6 relative overflow-hidden ${cardSurfaceClass}`}
                  style={{ transform: 'translate3d(0,0,0)' }}
                >
                  <div className="absolute inset-x-10 top-0 h-[2px] bg-gradient-to-r from-transparent via-emerald-400 via-cyan-400 to-transparent pointer-events-none" />

                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-950/80 border border-emerald-400/50 text-emerald-300 font-mono text-[11px] font-bold uppercase tracking-wider">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                      <span>
                        {isAdminAccount && adminOverride === 'verified'
                          ? 'Admin Preview · Planet Synthesized'
                          : verification?.has_verified_comic_purchase
                          ? 'Verified Comic Owner · Planet Bound'
                          : 'Early Access · Planet Bound'}
                      </span>
                    </span>
                    <span className="text-xs font-mono text-cyan-300 font-bold">
                      {mintedDossier.sectorId}
                    </span>
                  </div>

                  <div className="p-4 rounded-2xl bg-gradient-to-r from-emerald-950/75 via-cyan-950/65 to-emerald-950/75 border border-emerald-400/45 flex items-start gap-3 text-left">
                    <Sparkles className="w-5 h-5 text-amber-300 shrink-0 mt-0.5" />
                    <div className="space-y-1 min-w-0">
                      <div className="text-sm sm:text-base font-display font-extrabold text-white">
                        Your Planet will be created soon
                      </div>
                      <p className="text-xs sm:text-sm text-white/80 font-sans leading-relaxed">
                        {PRELAUNCH_MESSAGE}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <h1 className="text-2xl sm:text-4xl font-display font-black text-white">
                      {mintedDossier.planetName}
                    </h1>
                    <p className="text-xs sm:text-sm font-mono text-white/60">
                      Architect: {mintedDossier.authorName} · Creation &amp; email notification after {OFFICIAL_RELEASE_DATE_LABEL}
                    </p>
                    {mintedDossier.biome && (
                      <p className="text-xs font-mono text-cyan-300/90">
                        Primary Biome: {mintedDossier.biome}
                      </p>
                    )}
                  </div>

                  <div className="p-4 sm:p-5 rounded-2xl bg-black/50 border border-white/10 space-y-2 text-left">
                    <div className="text-[11px] font-mono uppercase tracking-wider text-amber-300 font-bold">
                      Registered Planetary Lore
                    </div>
                    <p className="text-xs sm:text-sm text-white/85 font-sans leading-relaxed whitespace-pre-line">
                      {mintedDossier.generatedLore}
                    </p>
                  </div>

                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1">
                    <a
                      href="/#assets"
                      onClick={(e) => {
                        e.preventDefault();
                        navigateDirectlyToMyAssets();
                      }}
                      className="flex-1 min-h-[48px] px-6 py-3 rounded-xl bg-gradient-to-r from-cyan-400 to-sky-400 hover:from-cyan-300 hover:to-sky-300 text-black font-mono font-extrabold text-xs sm:text-sm uppercase tracking-wider inline-flex items-center justify-center gap-2 transition-transform duration-150 active:scale-[0.98]"
                    >
                      <Globe2 className="w-4 h-4 shrink-0" />
                      <span>Open My World &amp; Vault</span>
                      <ArrowRight className="w-4 h-4 shrink-0" />
                    </a>
                    {isAdminAccount && adminOverride === 'verified' && (
                      <button
                        type="button"
                        onClick={() => setMintedDossier(null)}
                        className="min-h-[48px] px-5 py-3 rounded-xl bg-white/10 hover:bg-white/15 border border-white/20 text-white font-mono text-xs font-bold cursor-pointer"
                      >
                        Reset Admin Test
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                /* UNLOCKED PLANET CREATOR LAUNCHPAD */
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
                  {/* Left: Verified Status + Synthesis Overview */}
                  <div className="lg:col-span-5 space-y-5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-950/85 border border-emerald-400/50 text-emerald-300 font-mono text-[11px] font-bold uppercase tracking-wider">
                        <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                        <span>
                          {verification?.has_verified_comic_purchase
                            ? 'Physical Bingäa Comic Verified'
                            : 'Early Access Active · Free Planet Slot'}
                        </span>
                      </span>
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-cyan-950/80 border border-cyan-400/40 text-cyan-300 font-mono text-[10.5px] font-bold uppercase">
                        1 Planet Slot Ready
                      </span>
                    </div>

                    <h1 className="text-2xl sm:text-3xl lg:text-4xl font-display font-black text-white leading-tight">
                      Synthesis World{' '}
                      <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-300 via-yellow-200 to-cyan-300">
                        Planet Creator
                      </span>
                    </h1>

                    <p className="text-sm sm:text-base text-white/75 font-sans leading-relaxed">
                      Welcome, <strong className="text-white">{userDisplayName}</strong>.{' '}
                      {verification?.has_verified_comic_purchase ? (
                        <>Your physical <em>Bingäa</em> comic ownership is confirmed.</>
                      ) : (
                        <>Your free Early-Access planet slot is unlocked via the <em>Bingäa</em> QR Gate.</>
                      )}{' '}
                      Name your sector below and launch <strong>Mill</strong> to synthesize and permanently bind your personal planet to your account.
                    </p>

                    <div className="p-4 rounded-2xl bg-white/[0.04] border border-white/10 flex items-center gap-3.5">
                      <img
                        src={millAvatar}
                        alt="Mill Planetary Synthesizer"
                        width={48}
                        height={48}
                        className="w-12 h-12 rounded-full object-cover border-2 border-cyan-400 shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="text-sm font-display font-bold text-white">Mill · Planetary AI</div>
                        <div className="text-xs font-mono text-cyan-300">
                          5-Question Synthesis Protocol · ~2 min
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Right: Creator Form Card */}
                  <div
                    className={`lg:col-span-7 rounded-3xl p-5 sm:p-7 space-y-5 relative overflow-hidden ${cardSurfaceClass}`}
                    style={{ transform: 'translate3d(0,0,0)' }}
                  >
                    <div className="absolute inset-x-8 top-0 h-[2px] bg-gradient-to-r from-transparent via-amber-400 via-cyan-400 to-transparent pointer-events-none" />

                    <form onSubmit={handleLaunchCreator} className="space-y-4">
                      <div className="space-y-1.5">
                        <label
                          htmlFor="qr-planet-name"
                          className="text-xs font-mono uppercase tracking-wider text-white/75 block"
                        >
                          Planet Name (Optional — or decide with Mill)
                        </label>
                        <input
                          id="qr-planet-name"
                          type="text"
                          value={planetNameDraft}
                          onChange={(e) => {
                            setPlanetNameDraft(e.target.value);
                            if (creatorError) setCreatorError(null);
                          }}
                          maxLength={40}
                          placeholder="e.g. Vaelora, Nyxion, Soläri..."
                          className="w-full min-h-[48px] px-4 py-3 rounded-xl bg-black/60 border border-white/15 focus:border-cyan-400 text-white text-base font-sans focus:outline-none"
                        />
                      </div>

                      <div className="space-y-2">
                        <label
                          htmlFor="qr-planet-biome"
                          className="text-xs font-mono uppercase tracking-wider text-white/75 block"
                        >
                          Primary Planetary Biome
                        </label>
                        <select
                          id="qr-planet-biome"
                          value={selectedBiomeId}
                          onChange={(e) => {
                            setSelectedBiomeId(e.target.value);
                            if (creatorError) setCreatorError(null);
                          }}
                          className="w-full min-h-[48px] px-4 py-3 rounded-xl bg-black/60 border border-white/15 focus:border-cyan-400 text-white text-base font-sans focus:outline-none cursor-pointer"
                        >
                          {BIOME_PRESETS.map((b) => (
                            <option key={b.id} value={b.id} className="bg-[#050812] text-white">
                              {b.label}
                            </option>
                          ))}
                        </select>
                        <p className="text-xs text-white/55 font-sans">{selectedBiome.vibe}</p>

                        {selectedBiomeId === CUSTOM_BIOME_ID && (
                          <div className="pt-1 space-y-1.5">
                            <label
                              htmlFor="qr-custom-biome"
                              className="text-[11px] font-mono uppercase tracking-wider text-cyan-300/90 block"
                            >
                              Describe your own planetary biome or atmosphere
                            </label>
                            <input
                              id="qr-custom-biome"
                              type="text"
                              value={customBiomeDraft}
                              onChange={(e) => {
                                setCustomBiomeDraft(e.target.value);
                                if (creatorError) setCreatorError(null);
                              }}
                              maxLength={160}
                              placeholder="Describe your own planetary biome or atmosphere (e.g. Crystalline aurora glaciers over singing magma canyons...)"
                              className="w-full min-h-[48px] px-4 py-3 rounded-xl bg-cyan-950/35 border border-cyan-400/45 focus:border-cyan-300 text-white text-sm sm:text-base font-sans placeholder:text-white/40 focus:outline-none shadow-[0_0_20px_rgba(34,211,238,0.12)]"
                            />
                          </div>
                        )}
                      </div>

                      <div className="p-3.5 rounded-xl bg-black/45 border border-white/10 flex items-center justify-between gap-2 text-xs font-mono">
                        <span className="flex items-center gap-2 text-white/70">
                          <Compass className="w-4 h-4 text-cyan-400 shrink-0" />
                          <span>Assigned Coordinates</span>
                        </span>
                        <span className="text-cyan-300 font-bold">
                          {computeSectorCoords(planetNameDraft || activeEmail || 'AKINOYA')}
                        </span>
                      </div>

                      {creatorError && (
                        <div className="p-3 rounded-xl bg-rose-950/70 border border-rose-500/40 text-rose-200 text-xs font-mono flex items-start gap-2">
                          <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                          <span>{creatorError}</span>
                        </div>
                      )}

                      <button
                        type="submit"
                        disabled={isBindingPlanet}
                        className="w-full min-h-[52px] px-6 py-3.5 rounded-2xl bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-300 hover:from-amber-300 hover:to-yellow-200 text-black font-mono font-black text-xs sm:text-sm uppercase tracking-wider flex items-center justify-center gap-2.5 shadow-[0_0_28px_rgba(245,158,11,0.45)] transition-transform duration-150 active:scale-[0.98] cursor-pointer disabled:opacity-60"
                      >
                        {isBindingPlanet ? (
                          <>
                            <Loader2 className="w-4 h-4 animate-spin" />
                            <span>Binding Planet to Your Account...</span>
                          </>
                        ) : (
                          <>
                            <Sparkles className="w-4 h-4 text-black shrink-0" />
                            <span>Launch Mill Planet Creator</span>
                            <ArrowRight className="w-4 h-4 text-black shrink-0" />
                          </>
                        )}
                      </button>

                      <p className="text-[11px] font-mono text-white/55 text-center leading-relaxed">
                        Your synthesized planet will be bound permanently to{' '}
                        <span className="text-cyan-300">{activeEmail || 'your account'}</span> (1 world per account).
                        Actual creation &amp; email notification begin after the official release on{' '}
                        <span className="text-amber-300">{OFFICIAL_RELEASE_DATE_LABEL}</span>.
                      </p>
                    </form>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </main>

      {/* Mill 5-Question Planetary Synthesis Wizard Modal */}
      {isMillChatOpen && (
        <PlanetGeneratorChat
          userDisplayName={userDisplayName}
          isLocked={false}
          skipAutoPrelaunchSync={true}
          onComplete={handleCreatorComplete}
          onClose={() => setIsMillChatOpen(false)}
        />
      )}

      {/* Post-Synthesis Confirmation Pop-Up ("Your Planet will be generated soon") */}
      {typeof document !== 'undefined' &&
        showGeneratedSoonPopup &&
        mintedDossier &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="planet-generated-soon-title"
            data-planet-generated-popup="true"
            style={{ zIndex: 150000 }}
            onClick={() => setShowGeneratedSoonPopup(false)}
            className="fixed inset-0 z-[150000] flex items-center justify-center p-4 bg-black/85 backdrop-blur-md"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              style={{ transform: 'translate3d(0,0,0)' }}
              className="relative w-full max-w-lg max-h-[90dvh] overflow-y-auto overflow-x-hidden rounded-3xl bg-gradient-to-b from-[#0a1628] via-[#060c19] to-[#04070f] border border-emerald-400/50 shadow-[0_24px_80px_rgba(0,0,0,0.95),0_0_50px_rgba(16,185,129,0.22)] p-6 sm:p-7 text-center space-y-5 text-white box-border"
            >
              <div
                aria-hidden="true"
                className="absolute inset-0 overflow-hidden rounded-3xl pointer-events-none"
              >
                <div className="absolute inset-x-10 top-0 h-[2px] bg-gradient-to-r from-transparent via-emerald-400 via-cyan-300 to-transparent rounded-full" />
                <div className="absolute -top-24 -right-24 w-56 h-56 rounded-full bg-emerald-500/15 blur-3xl" />
                <div className="absolute -bottom-24 -left-24 w-56 h-56 rounded-full bg-cyan-500/12 blur-3xl" />
              </div>

              <button
                type="button"
                onClick={() => setShowGeneratedSoonPopup(false)}
                aria-label="Close confirmation pop-up"
                className="absolute top-3.5 right-3.5 z-20 min-w-[44px] min-h-[44px] w-11 h-11 rounded-xl bg-white/8 hover:bg-white/15 border border-white/15 hover:border-emerald-400/50 text-white/80 hover:text-white flex items-center justify-center transition-colors cursor-pointer touch-manipulation"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="relative z-10 space-y-4">
                <div className="w-16 h-16 mx-auto rounded-2xl bg-emerald-950/90 border-2 border-emerald-400/55 flex items-center justify-center shadow-[0_0_28px_rgba(16,185,129,0.3)]">
                  <CheckCircle2 className="w-8 h-8 text-emerald-300" />
                </div>

                <div className="space-y-2">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-950/85 border border-emerald-400/45 text-emerald-300 font-mono text-[10.5px] font-extrabold uppercase tracking-wider">
                    <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                    <span>Planet Bound · Queued for Creation</span>
                  </span>

                  <h2
                    id="planet-generated-soon-title"
                    className="text-2xl sm:text-3xl font-display font-black text-white leading-tight"
                  >
                    Your Planet will be created soon
                  </h2>
                </div>

                <div className="rounded-2xl bg-black/50 border border-cyan-400/25 p-4 text-left space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                    <span className="text-cyan-300 font-bold uppercase tracking-wider">Registered World</span>
                    <span className="text-white/60">{mintedDossier.sectorId}</span>
                  </div>
                  <div className="text-base sm:text-lg font-display font-black text-white">
                    {mintedDossier.planetName}
                  </div>
                  <div className="text-xs font-mono text-white/60 break-all">
                    Linked to: <span className="text-cyan-200">{activeEmail || mintedDossier.authorEmail || userDisplayName}</span>
                  </div>
                </div>

                <p className="text-xs sm:text-sm text-white/80 font-sans leading-relaxed">
                  {PRELAUNCH_MESSAGE}
                </p>
                <p className="text-[11px] font-mono text-amber-200/80">
                  World creation and email notification begin after the official release on {OFFICIAL_RELEASE_DATE_LABEL}.
                </p>

                <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => setShowGeneratedSoonPopup(false)}
                    className="flex-1 min-h-[48px] px-5 py-3 rounded-xl bg-gradient-to-r from-cyan-400 to-sky-400 hover:from-cyan-300 hover:to-sky-300 text-black font-mono font-extrabold text-xs uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-[0.98]"
                  >
                    <Sparkles className="w-4 h-4 shrink-0" />
                    <span>View My Planet Dossier</span>
                  </button>
                  <a
                    href="/#assets"
                    onClick={(e) => {
                      e.preventDefault();
                      navigateDirectlyToMyAssets();
                    }}
                    className="min-h-[48px] px-5 py-3 rounded-xl bg-white/10 hover:bg-white/15 border border-white/20 text-white font-mono font-bold text-xs uppercase tracking-wider inline-flex items-center justify-center gap-2 transition-colors"
                  >
                    <Globe2 className="w-4 h-4 shrink-0" />
                    <span>Open My World &amp; Vault</span>
                  </a>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};

export default QrSynthesisGate;
