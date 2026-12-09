export interface PlanetSubmissionRenders {
  hero: string; // 1. Main Orbital Planet Render (01_main)
  flora: string; // 2. Botanical Flora System (02_flora)
  fauna: string; // 3. Exotic Fauna & Wildlife System (03_fauna)
  atmosphere: string; // 4. Cockpit / Ship Landing Atmosphere Detail (04_atmo)
  landmark: string; // 5. Lore Dossier Cover / Iconic Landmark Detail (05_lore)
  ecosystem?: string; // backwards compatibility alias
  videoUrl?: string; // 9:16 Vertical Viral Video Trailer (5s)
  video_url?: string;
  falVideoUrl?: string;
  videoStatus?: 'READY' | 'QUEUED_PENDING';
  sfxAudioUrl?: string; // Synchronized 5-Second AI Sound Effects Track (~$0.01-$0.03/gen)
  sfx_audio_url?: string;
  sfxStatus?: 'READY' | 'QUEUED_PENDING';
  '01_main'?: string;
  '02_flora'?: string;
  '03_fauna'?: string;
  '04_atmo'?: string;
  '04_atmosphere'?: string;
  '05_lore'?: string;
}

export interface WorldStoryCardSpec {
  aspectRatio: '9:16';
  resolution: '1080x1920';
  editionNumber: number;
  verificationCode: string;
  badgeLabel: string;
  shareUrl: string;
  slotLabels: [string, string, string, string, string];
  ready: boolean;
}

export interface WorldTrailerTemplateSpec {
  aspectRatio: '9:16';
  resolution: '1080x1920';
  durationMs: number;
  brandedOverlay: true;
  editionNumber: number;
  verificationCode: string;
  badgeLabel: string;
  ready: boolean;
}

export interface WizardAnswers {
  // 8 Human-Centric Questions
  relaxation?: string; // 1. Free time / relaxation activities
  creativeExpression?: string; // 2. Preferred art, music, or creative expressions
  naturalEnvironment?: string; // 3. Comforting natural environments / landscapes
  lifePhilosophy?: string; // 4. Personal life philosophy or guiding dream
  admiredCreature?: string; // 5. Admired animal or creature
  colorPalette?: string; // 6. Natural color preference
  resilienceStory?: string; // 7. Overcome challenge / resilience story
  futurePromise?: string; // 8. Future promise / message for the new world

  // Planetary attributes (derived or user-specified)
  planetName: string;
  atmosphere: string;
  flora: string;
  fauna: string;
  sonicVibe: string;
  visualAesthetic: string;
  landmark: string;
  additionalNotes: string;
  biome?: string;
  customBiome?: string;
  sectorName?: string;
}

export interface PlanetSubmission {
  id: string;
  userId: string;
  authorName: string;
  authorUsername: string;
  authorEmail?: string;
  authorAvatarGradient?: string;
  planetName: string;
  atmosphere: string;
  flora: string;
  fauna: string;
  sonicVibe: string;
  visualAesthetic: string;
  landmark: string;
  additionalNotes: string;
  biome?: string;
  customBiome?: string;
  sectorName?: string;
  humanAnswers?: WizardAnswers;
  futurePromise?: string;
  generatedLore: string;
  renders: PlanetSubmissionRenders;
  videoUrl?: string;
  videoStatus?: 'READY' | 'QUEUED_PENDING';
  sfxAudioUrl?: string;
  sfxStatus?: 'READY' | 'QUEUED_PENDING';
  coordX?: number;
  coordY?: number;
  coord_x?: number;
  coord_y?: number;
  sectorId?: string;
  armId?: string;
  armName?: string;
  votesCount: number;
  hasVoted?: boolean;
  isPioneer?: boolean;
  isVipPioneer?: boolean;
  is_vip_pioneer?: boolean;
  isSandbox?: boolean;
  pioneerBadge?: string;
  pioneer_badge?: string;
  /** Set by an admin after manual review to publish the world on the public Galaxy Navigator. */
  adminApproved?: boolean;
  isActivated?: boolean;
  generationStatus?: string;
  /** Deterministic sequential world edition number (#1..#5 Pioneers, #6+ registered worlds). */
  editionNumber?: number;
  /** Canonical 9:16 Story Verification Card specification applied uniformly to every world. */
  storyCard?: WorldStoryCardSpec;
  /** Canonical 9:16 Branded Trailer Template specification applied uniformly to every world. */
  trailerTemplate?: WorldTrailerTemplateSpec;
  status: 'SUBMITTED' | 'PUBLISHED' | 'FINALIST' | 'QUEUED' | 'LIVE_GALAXY';
  createdAt: string;
  votingDeadline: string; // 'June 30, 2027'
}

export interface ChatMessage {
  id: string;
  sender: 'mill' | 'user';
  text: string;
  step?: number;
  exampleToCopy?: string;
  timestamp: string;
  isStreaming?: boolean;
  options?: string[];
}
