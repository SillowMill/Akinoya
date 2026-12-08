import React, { useState, useEffect, useRef, useMemo } from 'react';
import { motion } from 'motion/react';
import {
  Sparkles,
  Send,
  X,
  RotateCcw,
  CheckCircle2,
  Globe2,
  Layers,
  Camera,
  Heart,
  Lightbulb,
  Copy,
  Check,
  Beaker,
  Lock,
} from 'lucide-react';
import millAvatar from '../assets/images/mill_photo.jpg';
import { WizardAnswers, ChatMessage } from '../types/contest';
import { soundManager } from '../utils/audio';
import { formatAkinoyaPlanetName, derivePlanetAttributesFromHumanAnswers } from '../data/contest';
import { getStoredSectorClaim, saveSectorClaim, isVipAccount } from '../utils/pioneer';
import { validatePlanetName, validateUserText } from '../utils/profanityFilter';
import { PRELAUNCH_MESSAGE } from '../config/prelaunch';
import { useAuth } from '../context/AuthContext';

interface PlanetGeneratorChatProps {
  userDisplayName: string;
  isLocked?: boolean;
  skipAutoPrelaunchSync?: boolean;
  onComplete: (answers: WizardAnswers) => void;
  onClose: () => void;
}

interface StepConfig {
  step: number;
  title: string;
  category: string;
  prompt: string;
  placeholder: string;
  helperExample: string;
  icon: React.ElementType;
  field: keyof WizardAnswers;
  isFreeform?: boolean;
}

/**
 * Extracts candidate planet name and inner landscape vision from user input for Question 1.
 */
export function parsePlanetNameAndVision(input: string): { planetName: string; vision: string } {
  const trimmed = input.trim();
  // Delimiter match: "Aethelgard: A quiet star-desert..." or "Aethelgard - A quiet..." or "Aethelgard\nA quiet..."
  const delimiterMatch = trimmed.match(/^([^:\n—\-]+)[:\n—\-]\s*(.+)$/s);
  if (delimiterMatch) {
    const rawName = delimiterMatch[1].replace(/^(planet|world|sector)\s+/i, '').trim();
    const rawVision = delimiterMatch[2].trim();
    return { planetName: rawName, vision: rawVision };
  }
  // Dot match: "Aethelgard. A quiet star-desert..."
  const dotMatch = trimmed.match(/^([^.]+)\.\s*(.+)$/s);
  if (dotMatch) {
    const rawName = dotMatch[1].replace(/^(planet|world|sector)\s+/i, '').trim();
    const rawVision = dotMatch[2].trim();
    return { planetName: rawName, vision: rawVision };
  }
  // Fallback: whole input is candidate name
  const rawName = trimmed.replace(/^(planet|world|sector)\s+/i, '').trim();
  return { planetName: rawName, vision: trimmed };
}

/**
 * Retrieves handover data from the "Create Your Free World" widget if available.
 */
export function getHandoverData(): { planetName: string; biome: string; customBiome?: string; email?: string } | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw =
      sessionStorage.getItem('akinoya_mill_handover') ||
      sessionStorage.getItem('akinoya_worldbuild_handover');
    if (raw) {
      const parsed = JSON.parse(raw);
      const hasName = Boolean(parsed?.planetName && String(parsed.planetName).trim().length > 1);
      const hasBiome = Boolean(parsed?.biome && String(parsed.biome).trim().length > 0);
      if (hasName || hasBiome) {
        return {
          planetName: hasName ? formatAkinoyaPlanetName(parsed.planetName, false) : '',
          biome: parsed.biome || '🍄 Bioluminescent Crystal Forest',
          customBiome: parsed.customBiome || '',
          email: parsed.email || '',
        };
      }
    }
  } catch {}
  const claim = getStoredSectorClaim();
  if (claim?.sectorName && claim.sectorName.trim().length > 1 && claim.sectorName.toLowerCase() !== 'd') {
    return {
      planetName: formatAkinoyaPlanetName(claim.sectorName, false),
      biome: claim.biome || '🍄 Bioluminescent Crystal Forest',
      customBiome: '',
      email: claim.holderEmail || '',
    };
  }
  return null;
}

/**
 * Streamlined 5-Question Personality-Based Planet Generator for Mill
 * Designed around light, fun, and deep human questions to synthesize unique worlds.
 */
export const WIZARD_STEPS: StepConfig[] = [
  {
    step: 1,
    title: 'Custom Planet Naming & Inner Landscape',
    category: 'PLANET NAME & INNER LANDSCAPE',
    prompt:
      'What is the name of your planet, and how do you envision its inner landscape?',
    placeholder: 'e.g. Aethelgard: A quiet, misty star-desert with serene crystals and a calm, philosophical vibe...',
    helperExample: 'Aethelgard: A quiet, misty star-desert with serene crystals and a calm, philosophical vibe.',
    icon: Globe2,
    field: 'naturalEnvironment',
  },
  {
    step: 2,
    title: 'Natural Force & Elemental Drive',
    category: 'ELEMENTAL DRIVE',
    prompt:
      'Which natural force or element matches your drive or hobbies best? (e.g., flowing plasma, freezing oceans, floating cosmic rocks, or ancient forests).',
    placeholder: 'e.g. Floating cosmic rocks with rings of gas and shooting stars...',
    helperExample: 'Floating cosmic rocks with rings of gas and shooting stars.',
    icon: Sparkles,
    field: 'creativeExpression',
  },
  {
    step: 3,
    title: 'Creative Palette & Spectra',
    category: 'COLOR PALETTE',
    prompt:
      'What color palette reflects your personality best when you are at your most creative? (e.g., deep steel-blue and gold, neon purple and emerald green, or warm copper and moonlight silver).',
    placeholder: 'e.g. Deep steel-blue with glowing gold energy lines and copper accents...',
    helperExample: 'Deep steel-blue with glowing gold energy lines and copper accents.',
    icon: Camera,
    field: 'colorPalette',
  },
  {
    step: 4,
    title: 'World Presence & Wildlife',
    category: 'PRESENCE & LIFE',
    prompt:
      'Would your world be a lonely, contemplative place for solo explorers, or burst with life, mysterious creatures, and flora?',
    placeholder: 'e.g. A contemplative place for lone explorers featuring giant monuments of light...',
    helperExample: 'A contemplative place for lone explorers featuring giant monuments of light.',
    icon: Heart,
    field: 'admiredCreature',
  },
  {
    step: 5,
    title: 'Life Motto & Planetary Creed',
    category: 'PLANETARY MOTTO',
    prompt:
      'If you could capture your life motto or vibe in one short sentence for this planet, what would it be? (e.g., \'Peace in the chaos\' or \'Always chasing the horizon\').',
    placeholder: 'e.g. Always chasing the horizon in the silence of the cosmos...',
    helperExample: 'Always chasing the horizon in the silence of the cosmos.',
    icon: Globe2,
    field: 'futurePromise',
    isFreeform: true,
  },
];

export const PlanetGeneratorChat: React.FC<PlanetGeneratorChatProps> = ({
  userDisplayName,
  isLocked,
  skipAutoPrelaunchSync = false,
  onComplete,
  onClose,
}) => {
  const initialClaim = getStoredSectorClaim();
  const designatedPlanetName = formatAkinoyaPlanetName(initialClaim?.sectorName || '', false) || 'Äkinoya Frontier Sector';
  const { user, profile, role, isVip } = useAuth();
  const isUserVip = Boolean(
    isVip ||
    profile?.has_vip_pass ||
    profile?.is_vip ||
    isVipAccount(user, profile, role, isVip)
  );

  const isEffectiveLocked = Boolean(isLocked);

  // Form-to-Mill Handover detection (from "Create Your Free World" widget)
  const handover = useMemo(() => getHandoverData(), []);
  const initialPlanetName = handover?.planetName || (initialClaim?.sectorName && initialClaim.sectorName.length > 1 && initialClaim.sectorName.toLowerCase() !== 'd' ? formatAkinoyaPlanetName(initialClaim.sectorName, false) : '');
  const initialBiome = handover?.biome || initialClaim?.biome || '🍄 Bioluminescent Crystal Forest';
  const initialCustomBiome = handover?.customBiome || '';
  const hasHandover = Boolean(initialPlanetName && initialPlanetName.trim().length > 1);

  // If planetName and biome were already provided in the Claim widget, skip Question 1 and advance directly to Question 2 (Elemental Drive)
  const [currentStepIndex, setCurrentStepIndex] = useState<number>(() => (hasHandover ? 1 : 0));
  const [answers, setAnswers] = useState<WizardAnswers>(() => {
    return {
      relaxation: '',
      creativeExpression: '',
      naturalEnvironment: hasHandover
        ? `${initialPlanetName} — ${initialBiome}${initialCustomBiome && !initialBiome.includes(initialCustomBiome) ? `: ${initialCustomBiome}` : ''}`
        : '',
      lifePhilosophy: '',
      admiredCreature: '',
      colorPalette: '',
      resilienceStory: '',
      futurePromise: '',
      planetName: initialPlanetName || '',
      atmosphere: initialCustomBiome || '',
      flora: '',
      fauna: '',
      sonicVibe: '',
      visualAesthetic: '',
      landmark: '',
      additionalNotes: '',
      biome: initialBiome,
      customBiome: initialCustomBiome,
      sectorName: initialPlanetName || '',
    };
  });

  const [inputVal, setInputVal] = useState<string>('');
  const [isSynthesizing, setIsSynthesizing] = useState<boolean>(false);
  const [isMillTyping, setIsMillTyping] = useState<boolean>(false);
  const [copiedExample, setCopiedExample] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const chatScrollRef = useRef<HTMLDivElement>(null);

  const currentStep = WIZARD_STEPS[currentStepIndex];

  // Initialize Mill's opening transmission with realistic human typing animation
  useEffect(() => {
    soundManager.playTone(660, 0.08);

    if (isEffectiveLocked) {
      setMessages([
        {
          id: 'msg-locked',
          sender: 'mill',
          text: `⚠️ SUBMISSION LOCKED — 1 OF 1 TICKET USED\n\nGreetings ${userDisplayName || 'Architect'}. Your single Golden Ticket planet entry for this account has already been synthesized and permanently registered to the Lore Governance Council.\n\nTo preserve API token limits and maintain true digital scarcity, each account is strictly restricted to one planetary creation. You can inspect your active 5-photo planetary dossier directly on your dashboard.\n\n💡 Tip: Toggle "SANDBOX MODE" in the top bar to test the 5-question flow freely without consuming tickets!`,
          timestamp: 'Just now',
        },
      ]);
      return;
    }

    // Initial human touch typing effect
    setIsMillTyping(true);
    const greetingTimer = setTimeout(() => {
      setIsMillTyping(false);
      soundManager.playTone(720, 0.06);

      if (hasHandover) {
        // Form-to-Mill Handover: Mill directly acknowledges the known planet & biome and immediately asks Question 2
        const greetingText = `Greetings ${userDisplayName || 'Architect'}. I am Mill, your AI worldbuilding companion for Planet Äkinoya.\n\nI see you have paired "${initialPlanetName}" with the ${initialBiome} biome. Let us shape its coordinates and details further!\n\nQuestion 02 of 05 (${WIZARD_STEPS[1].title}):\n${WIZARD_STEPS[1].prompt}`;

        setMessages([
          {
            id: 'msg-greeting',
            sender: 'mill',
            text: greetingText,
            step: 2,
            exampleToCopy: WIZARD_STEPS[1].helperExample,
            timestamp: 'Just now',
          },
        ]);
      } else {
        const greetingText = `Greetings ${userDisplayName || 'Architect'}. I am Mill, your AI worldbuilding companion for Planet Äkinoya.\n\nWe will explore 5 light, fun, and deep personality questions to synthesize your custom 5-photo 4K dossier, 9:16 viral trailer, and registered lore.\n\nQuestion 01 of 05 (${WIZARD_STEPS[0].title}):\n${WIZARD_STEPS[0].prompt}`;

        setMessages([
          {
            id: 'msg-greeting',
            sender: 'mill',
            text: greetingText,
            step: 1,
            exampleToCopy: WIZARD_STEPS[0].helperExample,
            timestamp: 'Just now',
          },
        ]);
      }
    }, 1100);

    return () => clearTimeout(greetingTimer);
  }, [userDisplayName, isLocked, hasHandover, initialPlanetName, initialBiome]);

  // Auto-scroll chat to bottom on new messages, typing events, or synthesis
  useEffect(() => {
    if (chatScrollRef.current) {
      chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
    }
  }, [messages, isMillTyping, isSynthesizing]);

  // Copy helper example into input field and system clipboard with feedback
  const handleCopyAndAdoptExample = (exampleText: string) => {
    if (!exampleText) return;
    soundManager.playTone(660, 0.04);
    setInputVal(exampleText);
    if (navigator?.clipboard?.writeText) {
      navigator.clipboard.writeText(exampleText).catch(() => {});
    }
    setCopiedExample(exampleText);
    setTimeout(() => {
      setCopiedExample(null);
    }, 2200);
  };

  // Handle advancing step with an answer, realistic human touch typing indicator
  const handleAnswer = (answerText: string) => {
    const trimmed = answerText.trim();
    if (!trimmed || isMillTyping) return;

    soundManager.playTone(740, 0.05);

    // 1. QUESTION 1: Custom Planet Naming & Inner Landscape with strict profanity validation
    if (currentStepIndex === 0) {
      const { planetName: candidateName, vision } = parsePlanetNameAndVision(trimmed);
      const validation = validatePlanetName(candidateName);
      const visionValidation = validateUserText(vision || trimmed, 'your planetary vision', {
        required: true,
        minLength: 2,
        maxLength: 600,
      });

      if (!validation.isValid || !visionValidation.isValid) {
        soundManager.playTone(340, 0.12);
        const userMsg: ChatMessage = {
          id: `usr-${Date.now()}`,
          sender: 'user',
          text: trimmed,
          timestamp: 'Just now',
        };
        setInputVal('');
        setMessages((prev) => [...prev, userMsg]);
        setIsMillTyping(true);

        setTimeout(() => {
          setIsMillTyping(false);
          const errorMsg: ChatMessage = {
            id: `mill-val-err-${Date.now()}`,
            sender: 'mill',
            text: `⚠️ ${(!validation.isValid ? validation.error : visionValidation.error) || 'Please provide a valid, respectful planet designation (e.g. "Aethelgard: A quiet, misty star-desert...").'}\n\nQuestion 01 of 05 (${WIZARD_STEPS[0].title}):\n${WIZARD_STEPS[0].prompt}`,
            step: 1,
            exampleToCopy: WIZARD_STEPS[0].helperExample,
            timestamp: 'Just now',
          };
          setMessages((prev) => [...prev, errorMsg]);
        }, 900);
        return;
      }

      // Valid custom planet name!
      const formattedName = formatAkinoyaPlanetName(candidateName, false);
      const claim = getStoredSectorClaim();
      saveSectorClaim({
        sectorName: formattedName,
        biome: answers.biome || initialBiome || claim?.biome || '🍄 Bioluminescent Crystal Forest',
        coordinates: claim?.coordinates || 'SECTOR AKN-01',
        claimedAt: new Date().toISOString(),
        pioneerBadge: claim?.pioneerBadge || (isUserVip ? 'VIP PIONEER' : 'FOUNDING PIONEER'),
      });

      const userMsg: ChatMessage = {
        id: `usr-${Date.now()}`,
        sender: 'user',
        text: trimmed,
        timestamp: 'Just now',
      };

      const nextAnswers: WizardAnswers = {
        ...answers,
        planetName: formattedName,
        sectorName: formattedName,
        biome: answers.biome || initialBiome,
        customBiome: answers.customBiome || initialCustomBiome,
        naturalEnvironment: vision || trimmed,
      };
      setAnswers(nextAnswers);
      setInputVal('');
      setMessages((prev) => [...prev, userMsg]);

      // Advance to Question 2
      const nextStepIdx = 1;
      setCurrentStepIndex(nextStepIdx);
      const nextStepConfig = WIZARD_STEPS[nextStepIdx];
      setIsMillTyping(true);

      setTimeout(() => {
        setIsMillTyping(false);
        soundManager.playTone(820, 0.06);

        const millNextMsg: ChatMessage = {
          id: `mill-${Date.now()}`,
          sender: 'mill',
          text: `Planet designation "${formattedName}" registered.\n\nQuestion 0${nextStepConfig.step} of 05 (${nextStepConfig.title}):\n${nextStepConfig.prompt}`,
          step: nextStepConfig.step,
          exampleToCopy: nextStepConfig.helperExample,
          timestamp: 'Just now',
        };
        setMessages((prev) => [...prev, millNextMsg]);
      }, 1200);
      return;
    }

    // 2. QUESTIONS 2 through 5 — strict profanity & content check before saving:
    const answerValidation = validateUserText(trimmed, currentStep.title, {
      required: true,
      minLength: 2,
      maxLength: 800,
    });
    if (!answerValidation.isValid) {
      soundManager.playTone(340, 0.12);
      const userMsg: ChatMessage = {
        id: `usr-${Date.now()}`,
        sender: 'user',
        text: trimmed,
        timestamp: 'Just now',
      };
      setInputVal('');
      setMessages((prev) => [...prev, userMsg]);
      setIsMillTyping(true);

      setTimeout(() => {
        setIsMillTyping(false);
        const errorMsg: ChatMessage = {
          id: `mill-val-err-${Date.now()}`,
          sender: 'mill',
          text: `⚠️ ${answerValidation.error || 'Please keep your planetary answers respectful and creative.'}\n\nQuestion 0${currentStep.step} of 05 (${currentStep.title}):\n${currentStep.prompt}`,
          step: currentStep.step,
          exampleToCopy: currentStep.helperExample,
          timestamp: 'Just now',
        };
        setMessages((prev) => [...prev, errorMsg]);
      }, 800);
      return;
    }

    const userMsg: ChatMessage = {
      id: `usr-${Date.now()}`,
      sender: 'user',
      text: trimmed,
      timestamp: 'Just now',
    };

    const nextAnswers: WizardAnswers = {
      ...answers,
      [currentStep.field]: trimmed,
    };
    setAnswers(nextAnswers);
    setInputVal('');
    setMessages((prev) => [...prev, userMsg]);

    const nextStepIdx = currentStepIndex + 1;

    // Start realistic typing indicator
    setIsMillTyping(true);

    if (nextStepIdx < WIZARD_STEPS.length) {
      setCurrentStepIndex(nextStepIdx);
      const nextStepConfig = WIZARD_STEPS[nextStepIdx];

      setTimeout(() => {
        setIsMillTyping(false);
        soundManager.playTone(820, 0.06);

        const millNextMsg: ChatMessage = {
          id: `mill-${Date.now()}`,
          sender: 'mill',
          text: `Recorded. Thank you.\n\nQuestion 0${nextStepConfig.step} of 05 (${nextStepConfig.title}):\n${nextStepConfig.prompt}`,
          step: nextStepConfig.step,
          exampleToCopy: nextStepConfig.helperExample,
          timestamp: 'Just now',
        };
        setMessages((prev) => [...prev, millNextMsg]);
      }, 1300);
    } else {
      // Completed all 5 personality-driven questions!
      const claim = getStoredSectorClaim();
      const completeAnswers = derivePlanetAttributesFromHumanAnswers({
        ...nextAnswers,
        biome: nextAnswers.biome || initialBiome || claim?.biome || '',
        customBiome: nextAnswers.customBiome || initialCustomBiome || '',
        sectorName: nextAnswers.sectorName || nextAnswers.planetName || designatedPlanetName,
      });
      setAnswers(completeAnswers);

      setTimeout(() => {
        setIsMillTyping(false);
        setIsSynthesizing(true);
        soundManager.playUnlockChime();

        // Automated Pre-Launch Centrale Master Sheet Submission (skipped when parent /qr-synthesis-gate/claim owns authoritative submit)
        if (!skipAutoPrelaunchSync) {
          try {
            const userEmail = (user?.email || profile?.email || '').trim().toLowerCase();
            const pName = completeAnswers.planetName || designatedPlanetName;
            fetch('/api/prelaunch/submission', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                userId: user?.id || profile?.id || '',
                userName: userDisplayName || 'Pioneer Architect',
                email: userEmail,
                worldName: pName,
                biome: completeAnswers.biome || initialBiome,
                customBiome: completeAnswers.customBiome || initialCustomBiome,
                sectorId: (completeAnswers as any).sectorId || claim?.coordinates || 'AKN-01',
                q1: completeAnswers.naturalEnvironment || completeAnswers.atmosphere,
                q2: completeAnswers.creativeExpression || completeAnswers.flora,
                q3: completeAnswers.colorPalette || completeAnswers.landmark,
                q4: completeAnswers.admiredCreature || completeAnswers.fauna,
                q5: completeAnswers.futurePromise || completeAnswers.lifePhilosophy,
                humanAnswers: completeAnswers,
                answers: completeAnswers,
              }),
            }).catch((err) => console.warn('[PlanetGeneratorChat] Pre-launch sheets sync notice:', err));
          } catch (syncErr) {
            console.warn('[PlanetGeneratorChat] Dispatch notice:', syncErr);
          }
        }

        const finalMsg: ChatMessage = {
          id: `mill-done-${Date.now()}`,
          sender: 'mill',
          text: `Your world is synthesized! All 5 Worldbuilding Protocol answers recorded for ${completeAnswers.planetName}.\n\n${PRELAUNCH_MESSAGE}\n\nSynthesizing your planetary lore dossier and registered archive...`,
          timestamp: 'Just now',
        };
        setMessages((prev) => [...prev, finalMsg]);

        // Hand off to parent synthesis engine
        setTimeout(() => {
          onComplete(completeAnswers);
        }, 1300);
      }, 1400);
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputVal.trim() || isLocked || isMillTyping) return;
    handleAnswer(inputVal);
  };

  const handleReset = () => {
    if (isLocked) return;
    soundManager.playTone(400, 0.06);
    const claim = getStoredSectorClaim();
    const pName = initialPlanetName || formatAkinoyaPlanetName(claim?.sectorName || designatedPlanetName, false);
    const bName = initialBiome || claim?.biome || 'Bioluminescent Canopy';

    if (hasHandover && pName) {
      setCurrentStepIndex(1);
      setAnswers({
        relaxation: '',
        creativeExpression: '',
        naturalEnvironment: `${pName} — ${bName}`,
        lifePhilosophy: '',
        admiredCreature: '',
        colorPalette: '',
        resilienceStory: '',
        futurePromise: '',
        planetName: pName,
        atmosphere: '',
        flora: '',
        fauna: '',
        sonicVibe: '',
        visualAesthetic: '',
        landmark: '',
        additionalNotes: '',
        biome: bName,
        sectorName: pName,
      });
      setInputVal('');
      setIsMillTyping(true);

      setTimeout(() => {
        setIsMillTyping(false);
        setMessages([
          {
            id: `reset-${Date.now()}`,
            sender: 'mill',
            text: `Protocol recalibrated for "${pName}". I see you have paired "${pName}" with the ${bName} biome. Let us continue with:\n\nQuestion 02 of 05 (${WIZARD_STEPS[1].title}):\n${WIZARD_STEPS[1].prompt}`,
            step: 2,
            exampleToCopy: WIZARD_STEPS[1].helperExample,
            timestamp: 'Just now',
          },
        ]);
      }, 900);
      return;
    }

    setCurrentStepIndex(0);
    setAnswers({
      relaxation: '',
      creativeExpression: '',
      naturalEnvironment: '',
      lifePhilosophy: '',
      admiredCreature: '',
      colorPalette: '',
      resilienceStory: '',
      futurePromise: '',
      planetName: pName,
      atmosphere: '',
      flora: '',
      fauna: '',
      sonicVibe: '',
      visualAesthetic: '',
      landmark: '',
      additionalNotes: '',
      biome: bName,
      sectorName: pName,
    });
    setInputVal('');
    setIsMillTyping(true);

    setTimeout(() => {
      setIsMillTyping(false);
      setMessages([
        {
          id: `reset-${Date.now()}`,
          sender: 'mill',
          text: `Protocol recalibrated for "${pName}". Let us begin anew with the 5 personality questions:\n\nQuestion 01 of 05 (${WIZARD_STEPS[0].title}):\n${WIZARD_STEPS[0].prompt}`,
          step: 1,
          exampleToCopy: WIZARD_STEPS[0].helperExample,
          timestamp: 'Just now',
        },
      ]);
    }, 900);
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col md:items-center md:justify-center bg-black/85 backdrop-blur-xl p-0 md:p-4 overflow-x-hidden">
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 20 }}
        transition={{ duration: 0.25 }}
        className="w-full md:max-w-3xl h-[100dvh] md:h-[90vh] md:max-h-[820px] bg-[#050811] border-0 md:border border-cyan-500/30 rounded-none md:rounded-2xl shadow-2xl flex flex-col overflow-hidden box-border"
      >
        {/* Chatbot Header */}
        <header className="px-4 sm:px-6 py-3.5 bg-[#070b16] border-b border-white/10 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="relative shrink-0">
              <div className="w-10 h-10 rounded-full overflow-hidden border-2 border-cyan-400 shadow-[0_0_15px_rgba(56,189,248,0.4)]">
                <img src={millAvatar} alt="Mill" className="w-full h-full object-cover" />
              </div>
              <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-emerald-400 rounded-full border-2 border-black animate-pulse" />
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-display font-bold text-white tracking-wide truncate">
                  Mill · Planetary AI Guide
                </h3>
                <span className="px-1.5 py-0.2 rounded text-[9.5px] font-mono font-bold bg-cyan-950 text-cyan-300 border border-cyan-400/40 shrink-0">
                  ONLINE
                </span>
              </div>
              <p className="text-[11px] font-mono text-white/50 truncate">
                5 Personality Questions (~3 Mins) · 1 Golden Ticket
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {!isEffectiveLocked && (
              <button
                type="button"
                onClick={handleReset}
                className="p-2 rounded-lg text-white/50 hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
                title="Reset Questionnaire"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg text-white/50 hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
              title="Close Chat"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </header>

        {/* Wizard Progress Ribbon (5 Steps) */}
        {!isEffectiveLocked && (
          <div className="px-4 sm:px-6 py-2 bg-black/40 border-b border-white/5 flex items-center justify-between gap-2 text-xs font-mono shrink-0">
            <div className="flex items-center gap-2 text-cyan-300">
              <span className="font-bold">QUESTION {Math.min(currentStepIndex + 1, 5)} OF 5:</span>
              <span className="text-white/80 truncate max-w-[200px] sm:max-w-none">
                {currentStep ? currentStep.title : 'Synthesizing World'}
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              {WIZARD_STEPS.map((s, idx) => (
                <span
                  key={s.step}
                  className={`w-2.5 h-2.5 rounded-full transition-all ${
                    idx < currentStepIndex
                      ? 'bg-cyan-400 shadow-[0_0_8px_rgba(56,189,248,0.7)]'
                      : idx === currentStepIndex
                      ? 'bg-amber-400 animate-pulse scale-110 shadow-[0_0_8px_rgba(245,158,11,0.8)]'
                      : 'bg-white/20'
                  }`}
                />
              ))}
            </div>
          </div>
        )}

        {/* Message Feed Area */}
        <div
          ref={chatScrollRef}
          className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 box-border scroll-smooth"
        >
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex items-start gap-3 ${
                msg.sender === 'user' ? 'justify-end' : 'justify-start'
              }`}
            >
              {msg.sender === 'mill' && (
                <div className="w-8 h-8 rounded-full overflow-hidden border border-cyan-400/60 shrink-0 shadow-sm mt-0.5">
                  <img src={millAvatar} alt="Mill" className="w-full h-full object-cover" />
                </div>
              )}

              <div
                className={`max-w-[85%] sm:max-w-[78%] rounded-2xl p-4 text-xs sm:text-sm font-sans whitespace-pre-line leading-relaxed shadow-md ${
                  msg.sender === 'user'
                    ? 'bg-gradient-to-r from-cyan-600 to-indigo-600 text-white rounded-tr-none'
                    : 'bg-[#0b1020] border border-cyan-500/20 text-white/90 rounded-tl-none'
                }`}
              >
                <div>{msg.text}</div>

                {/* Interactive Copyable Example Card inside Mill's question bubbles */}
                {msg.exampleToCopy && (
                  <div className="mt-3 p-2.5 sm:p-3 rounded-xl bg-black/60 border border-cyan-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                    <div className="flex items-start gap-1.5 min-w-0">
                      <Lightbulb className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                      <span className="text-white/80 italic font-sans leading-relaxed text-[11px] sm:text-xs">
                        &ldquo;{msg.exampleToCopy}&rdquo;
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-auto">
                      <button
                        type="button"
                        onClick={() => handleCopyAndAdoptExample(msg.exampleToCopy!)}
                        className="px-2.5 py-1 rounded-lg bg-cyan-950/90 hover:bg-cyan-900 border border-cyan-400/50 text-cyan-200 hover:text-white font-mono text-[10px] sm:text-[10.5px] font-bold transition-all flex items-center gap-1 cursor-pointer active:scale-95"
                        title="Copy example to clipboard and fill answer input"
                      >
                        {copiedExample === msg.exampleToCopy ? (
                          <>
                            <Check className="w-3 h-3 text-emerald-400" />
                            <span className="text-emerald-300">COPIED &amp; LOADED!</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3 text-cyan-300" />
                            <span>COPY EXAMPLE</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ))}

          {/* Realistic Human Touch Typing Animation */}
          {isMillTyping && (
            <div className="flex items-start gap-3 justify-start animate-fade-in">
              <div className="w-8 h-8 rounded-full overflow-hidden border border-cyan-400/60 shrink-0 shadow-sm mt-0.5">
                <img src={millAvatar} alt="Mill" className="w-full h-full object-cover" />
              </div>

              <div className="bg-[#0b1020] border border-cyan-500/30 rounded-2xl rounded-tl-none p-3.5 px-4.5 shadow-md flex items-center gap-2">
                <span className="text-[11px] font-mono text-cyan-300 font-semibold tracking-wide">
                  Mill is typing
                </span>
                <span className="flex items-center gap-1.5 pl-1">
                  <span
                    className="w-2 h-2 rounded-full bg-cyan-400 animate-bounce"
                    style={{ animationDuration: '900ms', animationDelay: '0ms' }}
                  />
                  <span
                    className="w-2 h-2 rounded-full bg-cyan-400 animate-bounce"
                    style={{ animationDuration: '900ms', animationDelay: '200ms' }}
                  />
                  <span
                    className="w-2 h-2 rounded-full bg-cyan-400 animate-bounce"
                    style={{ animationDuration: '900ms', animationDelay: '400ms' }}
                  />
                </span>
              </div>
            </div>
          )}

          {/* Synthesis Loader */}
          {isSynthesizing && (
            <div className="flex items-center gap-3 p-4 rounded-xl bg-cyan-950/40 border border-cyan-400/30 text-cyan-300 text-xs font-mono animate-pulse">
              <Sparkles className="w-4 h-4 animate-spin text-cyan-400 shrink-0" />
              <span>Mill is aligning your 5 personality answers with the Äkinoya 8K Master Engine to synthesize your 5-photo dossier...</span>
            </div>
          )}
        </div>

        {/* Input Bar Form */}
        <footer className="p-3 sm:p-4 bg-[#070b16] border-t border-white/10 shrink-0 box-border space-y-2">
          {isEffectiveLocked ? (
            <div className="py-2.5 px-3 text-center text-xs font-mono text-amber-300 flex flex-col sm:flex-row items-center justify-between gap-2 bg-amber-950/40 rounded-xl border border-amber-500/30">
              <span className="flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span>One-Shot Ticket Locked</span>
              </span>
            </div>
          ) : currentStepIndex < WIZARD_STEPS.length ? (
            <form onSubmit={handleFormSubmit} className="space-y-2">
              {/* Helper Example Adopt Banner */}
              <div className="flex items-center justify-between text-[11px] font-mono text-white/60 px-1">
                <span className="flex items-center gap-1.5 text-cyan-300">
                  <Lightbulb className="w-3.5 h-3.5 text-amber-400" />
                  <span>Inspiration Example Available</span>
                </span>
                <button
                  type="button"
                  onClick={() => handleCopyAndAdoptExample(currentStep.helperExample)}
                  className="px-2.5 py-0.5 rounded bg-white/5 hover:bg-white/15 border border-white/10 text-cyan-300 hover:text-cyan-200 transition-colors cursor-pointer text-[10.5px] font-mono flex items-center gap-1"
                >
                  <Copy className="w-3 h-3 text-cyan-400" />
                  <span>{copiedExample === currentStep.helperExample ? 'Copied & Loaded!' : 'Adopt Helper Example'}</span>
                </button>
              </div>

              <div className="flex items-center gap-2">
                {currentStep.isFreeform ? (
                  <textarea
                    rows={2}
                    value={inputVal}
                    disabled={isMillTyping}
                    onChange={(e) => setInputVal(e.target.value)}
                    placeholder={currentStep.placeholder}
                    className="flex-1 bg-black/60 border border-white/15 focus:border-cyan-400 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-white placeholder-white/30 outline-none font-sans resize-none min-h-[48px] disabled:opacity-50"
                  />
                ) : (
                  <input
                    type="text"
                    value={inputVal}
                    disabled={isMillTyping}
                    onChange={(e) => setInputVal(e.target.value)}
                    placeholder={currentStep.placeholder}
                    className="flex-1 min-h-[48px] bg-black/60 border border-white/15 focus:border-cyan-400 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-white placeholder-white/30 outline-none font-sans disabled:opacity-50"
                  />
                )}

                <button
                  type="submit"
                  disabled={!inputVal.trim() || isMillTyping}
                  className="min-h-[48px] px-4 sm:px-6 rounded-xl bg-cyan-400 hover:bg-cyan-300 disabled:opacity-30 text-black font-mono font-bold text-xs transition-all cursor-pointer flex items-center justify-center gap-1.5 shrink-0 shadow-[0_0_15px_rgba(56,189,248,0.3)]"
                >
                  <span>Submit</span>
                  <Send className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="flex items-center justify-between text-[10.5px] font-mono text-white/50 px-1">
                <span className="text-cyan-400 font-semibold">5 questions · Deep personality synthesis</span>
                <span>Press Enter ↵ to submit</span>
              </div>
            </form>
          ) : (
            <div className="py-2 text-center text-xs font-mono text-emerald-400 flex items-center justify-center gap-2">
              <CheckCircle2 className="w-4 h-4" />
              <span>5-Question Protocol Completed — Initializing Sci-Fi Synthesizer...</span>
            </div>
          )}
        </footer>
      </motion.div>
    </div>
  );
};
