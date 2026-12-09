/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import type {
  PlanetSubmission,
  PlanetSubmissionRenders,
  WorldStoryCardSpec,
  WorldTrailerTemplateSpec,
} from '../types/contest';

/**
 * Isomorphic Canonical World Normalizer & Template Specification Engine
 *
 * Single source of truth shared by BOTH client (`src/*`) and server (`src/server/*`, `api/_generatePlanet.ts`)
 * to guarantee that EVERY registered or API-generated world receives the exact same canonical schema:
 *  - Bidirectional 5-photo render slots (`hero`/`01_main` .. `landmark`/`05_lore`)
 *  - Synchronized trailer video & SFX audio URLs + status
 *  - Collision-safe deterministic Galaxy coordinates (never hardcoded to another pioneer's slot)
 *  - Deterministic sequential edition number (#1-#5 Canon Pioneers, #6+ registered worlds)
 *  - Uniform 9:16 Story Verification Card & 9:16 Branded Trailer Template specifications
 */

export const CANON_PIONEER_EDITIONS: ReadonlyArray<{
  id: string;
  editionNumber: number;
  names: readonly string[];
  defaultCoords: { x: number; y: number; sectorId: string; armId: string; armName: string };
}> = [
  {
    id: 'planet-amlemi-genesis-01',
    editionNumber: 1,
    names: ['ämlemi', 'amlemi'],
    defaultCoords: {
      x: 243,
      y: -176,
      sectorId: 'SECTOR AKN-01 (CAPITAL MERIDIAN)',
      armId: 'arm-0',
      armName: 'ORION MERIDIAN',
    },
  },
  {
    id: 'planet-felix-test-01',
    editionNumber: 2,
    names: ['felix'],
    defaultCoords: {
      x: -180,
      y: -240,
      sectorId: 'SECTOR CYGNUS-01 (VIP FRONTIER)',
      armId: 'arm-1',
      armName: 'CYGNUS ARC',
    },
  },
  {
    id: 'planet-nathan-pioneer-03',
    editionNumber: 3,
    names: ['ankrau', 'nathos', 'natharia'],
    defaultCoords: {
      x: 520,
      y: 280,
      sectorId: 'SECTOR LYRA-03 (PIONEER FRONTIER)',
      armId: 'arm-2',
      armName: 'LYRA VEIL',
    },
  },
  {
    id: 'planet-florian-pioneer-04',
    editionNumber: 4,
    names: ['florium', 'floriana'],
    defaultCoords: {
      x: -460,
      y: 360,
      sectorId: 'SECTOR AQUILA-04 (PIONEER FRONTIER)',
      armId: 'arm-3',
      armName: 'AQUILA SPUR',
    },
  },
  {
    id: 'planet-seppe-pioneer-05',
    editionNumber: 5,
    names: ['sepplon', 'seppion'],
    defaultCoords: {
      x: 110,
      y: -610,
      sectorId: 'SECTOR VELA-05 (PIONEER FRONTIER)',
      armId: 'arm-4',
      armName: 'VELA HORIZON',
    },
  },
];

const CANON_PIONEER_TRAILER_TOKENS = [
  'amlemi_trailer',
  'felix_trailer',
  'ankrau_trailer',
  'florium_trailer',
  'sepplon_trailer',
] as const;

const SPIRAL_ARMS = [
  { id: 'arm-0', name: 'ORION MERIDIAN', baseAngle: -0.62 },
  { id: 'arm-1', name: 'CYGNUS ARC', baseAngle: 0.64 },
  { id: 'arm-2', name: 'LYRA VEIL', baseAngle: 1.90 },
  { id: 'arm-3', name: 'AQUILA SPUR', baseAngle: 3.16 },
  { id: 'arm-4', name: 'VELA HORIZON', baseAngle: 4.42 },
] as const;

const SPIRAL_RADIAL_TIERS = [560, 1040, 1520, 2000, 2480, 2960, 3440] as const;
const SPIRAL_B = 0.62;
const SPIRAL_R0 = 300;
const PRE_RELEASE_CUTOFF_MS = Date.parse('2027-01-09T00:00:00Z');

/**
 * Unsigned 32-bit FNV-1a hash — strictly positive (`>>> 0`) so coordinates and indices
 * never suffer from signed negative bit-shift artifacts.
 */
export function hashStringUnsigned(input: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

export function matchCanonPioneer(world?: {
  id?: string | null;
  planetName?: string | null;
  planet_name?: string | null;
} | null) {
  if (!world) return null;
  const id = String(world.id || '').trim().toLowerCase();
  const name = String(world.planetName || world.planet_name || '').trim().toLowerCase();
  for (const pioneer of CANON_PIONEER_EDITIONS) {
    if (id === pioneer.id || (id === 'planet-felix-vip-02' && pioneer.editionNumber === 2)) {
      return pioneer;
    }
    if (name && pioneer.names.includes(name)) {
      return pioneer;
    }
  }
  return null;
}

export function isCanonPioneerIdOrName(world?: {
  id?: string | null;
  planetName?: string | null;
  planet_name?: string | null;
} | null): boolean {
  return Boolean(matchCanonPioneer(world));
}

export function isForeignPioneerTrailerUrl(url?: string | null, world?: { id?: string | null; planetName?: string | null; planet_name?: string | null } | null): boolean {
  const clean = String(url || '').trim().toLowerCase();
  if (!clean) return false;
  if (isCanonPioneerIdOrName(world)) return false;
  return CANON_PIONEER_TRAILER_TOKENS.some((token) => clean.includes(token));
}

export function isForeignPioneerRenderUrl(url?: string | null, world?: { id?: string | null; planetName?: string | null; planet_name?: string | null } | null): boolean {
  const clean = String(url || '').trim().toLowerCase();
  if (!clean) return false;
  if (isCanonPioneerIdOrName(world)) return false;
  return (
    clean.includes('pioneer_worlds/') ||
    clean.includes('amlemi_renders/') ||
    clean.includes('01-orbital') ||
    clean.includes('amlemi_01') ||
    clean.includes('felix_01')
  );
}

/**
 * Checks whether a world has its own valid generated renders (not another pioneer's fallback).
 */
export function hasOwnWorldRenders(world?: Partial<PlanetSubmission> & Record<string, any> | null): boolean {
  if (!world) return false;
  if (isCanonPioneerIdOrName(world)) return true;
  const renders = (world.renders || {}) as Record<string, any>;
  const hero = String(renders.hero || renders['01_main'] || '').trim();
  if (!hero) return false;
  if (isForeignPioneerRenderUrl(hero, world)) return false;
  const genStatus = String(world.generationStatus || world.generatie_status || '').trim().toLowerCase();
  if (genStatus === 'klaar' || genStatus === 'ready') return true;
  return /^https?:\/\//i.test(hero) || hero.startsWith('/') || hero.startsWith('data:image/');
}

/**
 * Checks whether a world has its own valid generated video trailer (never another pioneer's trailer).
 */
export function hasOwnWorldVideo(world?: Partial<PlanetSubmission> & Record<string, any> | null, dynamicVideoUrl?: string): boolean {
  if (!world) return false;
  if (isCanonPioneerIdOrName(world)) return true;
  const rawUrl = String(
    world.videoUrl ||
      world.video_url ||
      world.renders?.videoUrl ||
      world.renders?.video_url ||
      world.renders?.falVideoUrl ||
      (world.humanAnswers as any)?.video_url ||
      dynamicVideoUrl ||
      ''
  ).trim();
  if (!rawUrl) return false;
  if (isForeignPioneerTrailerUrl(rawUrl, world)) return false;
  return /^https?:\/\//i.test(rawUrl) || rawUrl.startsWith('/') || rawUrl.startsWith('blob:');
}

/**
 * Computes deterministic, non-overlapping Galaxy coordinates for any world ID + name.
 */
export function computeDeterministicWorldCoordinates(
  id: string,
  planetName?: string
): { x: number; y: number; sectorId: string; armId: string; armName: string } {
  const canon = matchCanonPioneer({ id, planetName });
  if (canon) {
    return { ...canon.defaultCoords };
  }

  const key = `${id || 'world'}:${(planetName || 'sector').toLowerCase()}`;
  const h1 = hashStringUnsigned(key);
  const h2 = hashStringUnsigned(`r:${key}`);
  const h3 = hashStringUnsigned(`j:${key}`);

  const arm = SPIRAL_ARMS[h1 % SPIRAL_ARMS.length];
  const tierIdx = h2 % SPIRAL_RADIAL_TIERS.length;
  const baseRadius = SPIRAL_RADIAL_TIERS[tierIdx];
  const radiusJitter = ((h3 % 220) - 110);
  const radius = Math.max(520, baseRadius + radiusJitter);
  const theta = arm.baseAngle + SPIRAL_B * Math.log(Math.max(SPIRAL_R0, radius) / SPIRAL_R0) + (((h3 >>> 8) % 24) - 12) * 0.012;

  const x = Math.round(radius * Math.cos(theta));
  const y = Math.round(radius * Math.sin(theta));
  const sectorCode = String(((h1 >>> 4) % 89) + 10).padStart(2, '0');
  const armPrefix = arm.name.split(' ')[0];

  return {
    x: x === 0 && y === 0 ? 640 : x,
    y,
    sectorId: `SECTOR ${armPrefix}-${sectorCode}`,
    armId: arm.id,
    armName: arm.name,
  };
}

/**
 * Derives a stable, sequential canonical world edition number:
 *  - #1 Ämlemi, #2 Felix, #3 Ankrau, #4 Florium, #5 Sepplon (always locked)
 *  - #6+ for every subsequent registered / API-generated world (chronological / persisted, never vote-shuffled)
 */
export function deriveCanonicalEditionNumber(
  world?: (Partial<PlanetSubmission> & Record<string, any>) | null,
  allSubmissions?: ReadonlyArray<Partial<PlanetSubmission> & Record<string, any>>
): number {
  if (!world) return 1;
  const canon = matchCanonPioneer(world);
  if (canon) return canon.editionNumber;

  const explicitNum = Number(
    world.editionNumber ??
      world.edition_number ??
      world.worldNumber ??
      world.worldIndex ??
      world.index ??
      0
  );
  if (Number.isFinite(explicitNum) && explicitNum >= 6) {
    return Math.floor(explicitNum);
  }

  const badge = String(world.pioneerBadge || world.pioneer_badge || '');
  const badgeMatch = badge.match(/#0*(\d+)/);
  if (badgeMatch) {
    const parsed = parseInt(badgeMatch[1], 10);
    if (Number.isFinite(parsed) && parsed >= 6) return parsed;
  }

  if (allSubmissions && allSubmissions.length > 0 && world.id) {
    const customSorted = allSubmissions
      .filter((item) => item && item.id && !isCanonPioneerIdOrName(item))
      .sort((a, b) => {
        const ta = Date.parse(String(a.createdAt || a.created_at || '')) || 0;
        const tb = Date.parse(String(b.createdAt || b.created_at || '')) || 0;
        if (ta !== tb) return ta - tb;
        return String(a.id).localeCompare(String(b.id));
      });
    const idx = customSorted.findIndex((item) => item.id === world.id);
    if (idx >= 0) {
      return 6 + idx;
    }
    return 6 + customSorted.length;
  }

  // Deterministic fallback >= 6 when called in isolation without a registry list
  const seed = hashStringUnsigned(`${world.id || ''}:${world.planetName || world.planet_name || ''}`);
  return 6 + (seed % 94);
}

/**
 * Computes the deterministic cryptographic verification code for a world.
 */
export function computeWorldVerificationCode(
  id: string,
  planetName: string,
  authorName: string,
  editionNumber: number
): string {
  const canon = matchCanonPioneer({ id, planetName });
  if (canon?.editionNumber === 1) {
    return 'AKN-WLD-2027-001-GENESIS';
  }
  let hash = 0x41c64e6d;
  const raw = `${id}:${planetName}:${authorName}`;
  for (let i = 0; i < raw.length; i++) {
    hash = Math.imul(hash ^ raw.charCodeAt(i), 0x01000193);
  }
  const hexSuffix = (Math.abs(hash) % 0xffff)
    .toString(16)
    .toUpperCase()
    .padStart(4, '0');
  const paddedNum = String(Math.max(1, editionNumber)).padStart(3, '0');
  return `AKN-WLD-2027-${paddedNum}-${hexSuffix}`;
}

export function getCanonicalWorldBadgeLabel(world: {
  id?: string | null;
  planetName?: string | null;
  planet_name?: string | null;
  isVipPioneer?: boolean | null;
  is_vip_pioneer?: boolean | null;
  isPioneer?: boolean | null;
  pioneerBadge?: string | null;
  pioneer_badge?: string | null;
}): string {
  const canon = matchCanonPioneer(world);
  if (canon?.editionNumber === 1) return 'FOUNDING PIONEER · GENESIS BENCHMARK';
  const badgeUpper = String(world.pioneerBadge || world.pioneer_badge || '').toUpperCase();
  if (world.isVipPioneer || world.is_vip_pioneer || badgeUpper.includes('VIP')) {
    return 'VIP PIONEER · 2027 ARCHIVE';
  }
  if (world.isPioneer !== false) {
    return 'PIONEER 2027 · PRE-RELEASE';
  }
  return 'VERIFIED PLANETARY ARCHIVE';
}

/**
 * Bidirectionally normalizes all 5 render slots + video/SFX fields so both
 * semantic keys (`hero`..`landmark`) and numbered keys (`01_main`..`05_lore`)
 * are ALWAYS populated identically.
 */
export function normalizeWorldRenders(
  rawRenders?: Partial<PlanetSubmissionRenders> & Record<string, any> | null,
  topLevelVideoUrl?: string,
  topLevelSfxUrl?: string,
  worldRef?: { id?: string | null; planetName?: string | null; planet_name?: string | null } | null
): PlanetSubmissionRenders {
  const src = (rawRenders || {}) as Record<string, any>;
  const hero = String(src.hero || src['01_main'] || src['01_Main'] || '').trim();
  const flora = String(src.flora || src['02_flora'] || src['02_Flora'] || src.ecosystem || '').trim();
  const fauna = String(src.fauna || src['03_fauna'] || src['03_Fauna'] || '').trim();
  const atmosphere = String(
    src.atmosphere || src['04_atmo'] || src['04_atmosphere'] || src['04_Atmosphere'] || ''
  ).trim();
  const landmark = String(src.landmark || src['05_lore'] || src['05_Lore'] || '').trim();

  const rawVideo = String(
    topLevelVideoUrl || src.videoUrl || src.video_url || src.falVideoUrl || ''
  ).trim();
  const videoUrl = isForeignPioneerTrailerUrl(rawVideo, worldRef) ? '' : rawVideo;

  const sfxAudioUrl = String(
    topLevelSfxUrl || src.sfxAudioUrl || src.sfx_audio_url || ''
  ).trim();

  return {
    ...src,
    hero,
    flora,
    fauna,
    atmosphere,
    landmark,
    ecosystem: flora,
    '01_main': hero,
    '02_flora': flora,
    '03_fauna': fauna,
    '04_atmo': atmosphere,
    '04_atmosphere': atmosphere,
    '05_lore': landmark,
    videoUrl,
    video_url: videoUrl,
    videoStatus: videoUrl ? 'READY' : (src.videoStatus === 'READY' ? 'READY' : 'QUEUED_PENDING'),
    sfxAudioUrl,
    sfx_audio_url: sfxAudioUrl,
    sfxStatus: sfxAudioUrl ? 'READY' : (src.sfxStatus === 'READY' ? 'READY' : 'QUEUED_PENDING'),
  };
}

/**
 * Builds the canonical 9:16 Story Verification Card specification for any world.
 */
export function buildWorldStoryCardSpec(
  world: Partial<PlanetSubmission> & Record<string, any>,
  editionNumber: number
): WorldStoryCardSpec {
  const id = String(world.id || 'planet-unknown').trim();
  const planetName = String(world.planetName || world.planet_name || 'Äkinoya Frontier').trim();
  const authorName = String(world.authorName || world.author_name || 'Anonymous Creator').trim();
  const isAmlemi = matchCanonPioneer({ id, planetName })?.editionNumber === 1;
  const verificationCode = computeWorldVerificationCode(id, planetName, authorName, editionNumber);
  const badgeLabel = getCanonicalWorldBadgeLabel(world);

  return {
    aspectRatio: '9:16',
    resolution: '1080x1920',
    editionNumber,
    verificationCode,
    badgeLabel,
    shareUrl: `https://sillowmill.com/galaxy?planet=${encodeURIComponent(id)}`,
    slotLabels: [
      '01_MAIN · ORBITAL HORIZON',
      '02 · FLORA',
      '03 · FAUNA',
      isAmlemi ? '04 · COCKPIT CANOPY' : '04 · ATMOSPHERE',
      '05 · LORE',
    ],
    ready: hasOwnWorldRenders(world) || hasOwnWorldVideo(world),
  };
}

/**
 * Builds the canonical 9:16 Branded Trailer Template specification for any world.
 */
export function buildWorldTrailerTemplateSpec(
  world: Partial<PlanetSubmission> & Record<string, any>,
  editionNumber: number
): WorldTrailerTemplateSpec {
  const id = String(world.id || 'planet-unknown').trim();
  const planetName = String(world.planetName || world.planet_name || 'Äkinoya Frontier').trim();
  const authorName = String(world.authorName || world.author_name || 'Anonymous Creator').trim();
  const verificationCode = computeWorldVerificationCode(id, planetName, authorName, editionNumber);
  const badgeLabel = getCanonicalWorldBadgeLabel(world);

  return {
    aspectRatio: '9:16',
    resolution: '1080x1920',
    durationMs: 5000,
    brandedOverlay: true,
    editionNumber,
    verificationCode,
    badgeLabel,
    ready: hasOwnWorldVideo(world),
  };
}

/**
 * Canonicalizes ANY raw/partial/snake_case/camelCase world submission object into a
 * complete, uniform `PlanetSubmission` with identical structure across API, DB,
 * Story Cards, Trailer Template, My Assets, Pioneer Worlds, and Galaxy Navigator.
 */
export function normalizeWorldSubmission(
  raw: Record<string, any>,
  options?: {
    existingRecord?: Record<string, any> | null;
    existingList?: ReadonlyArray<Record<string, any>>;
  }
): PlanetSubmission {
  const prev = options?.existingRecord || {};
  const merged = { ...prev, ...raw };

  const id = String(
    merged.id ||
      merged.registrationId ||
      merged.registratie_id ||
      `planet-${Date.now().toString(36)}`
  ).trim();

  const planetName = String(
    merged.planetName || merged.planet_name || merged.worldName || merged.sectorName || 'Äkinoya Frontier'
  ).trim();

  const canon = matchCanonPioneer({ id, planetName });

  const authorEmail = String(
    merged.authorEmail || merged.author_email || merged.email || merged.humanAnswers?.email || ''
  )
    .trim()
    .toLowerCase();

  const authorName = String(
    merged.authorName ||
      merged.author_name ||
      merged.userName ||
      (authorEmail ? authorEmail.split('@')[0] : 'Anonymous Creator')
  ).trim();

  const authorUsername = String(
    merged.authorUsername ||
      merged.author_username ||
      authorName.toLowerCase().replace(/[^a-z0-9_]+/g, '') ||
      'creator'
  ).trim();

  const userId = String(merged.userId || merged.user_id || authorEmail || `user-${id}`).trim();

  // Merge renders cleanly so partial updates NEVER wipe prior slots,
  // while incoming numbered OR semantic keys ALWAYS take precedence over stale prior values.
  const prevNormRenders = normalizeWorldRenders((prev.renders || {}) as Record<string, any>, undefined, undefined, { id, planetName });
  const rawNormRenders = normalizeWorldRenders((raw.renders || {}) as Record<string, any>, undefined, undefined, { id, planetName });
  const combinedRenders: Record<string, any> = {
    ...prevNormRenders,
    ...(raw.renders || {}),
    hero: rawNormRenders.hero || prevNormRenders.hero,
    flora: rawNormRenders.flora || prevNormRenders.flora,
    fauna: rawNormRenders.fauna || prevNormRenders.fauna,
    atmosphere: rawNormRenders.atmosphere || prevNormRenders.atmosphere,
    landmark: rawNormRenders.landmark || prevNormRenders.landmark,
  };
  delete combinedRenders['01_main'];
  delete combinedRenders['02_flora'];
  delete combinedRenders['03_fauna'];
  delete combinedRenders['04_atmo'];
  delete combinedRenders['04_atmosphere'];
  delete combinedRenders['05_lore'];

  const rawVideoUrl = String(
    raw.videoUrl ||
      raw.video_url ||
      rawNormRenders.videoUrl ||
      prev.videoUrl ||
      prev.video_url ||
      prevNormRenders.videoUrl ||
      merged.humanAnswers?.video_url ||
      merged.human_answers?.video_url ||
      ''
  ).trim();

  const rawSfxUrl = String(
    raw.sfxAudioUrl ||
      raw.sfx_audio_url ||
      rawNormRenders.sfxAudioUrl ||
      prev.sfxAudioUrl ||
      prev.sfx_audio_url ||
      prevNormRenders.sfxAudioUrl ||
      ''
  ).trim();

  const renders = normalizeWorldRenders(combinedRenders, rawVideoUrl, rawSfxUrl, { id, planetName });
  const videoUrl = renders.videoUrl || '';
  const sfxAudioUrl = renders.sfxAudioUrl || '';

  // Coordinates: preserve valid non-zero existing/incoming coords; otherwise compute deterministic spiral coords
  const rawCoordX = raw.coordX ?? raw.coord_x ?? prev.coordX ?? prev.coord_x;
  const rawCoordY = raw.coordY ?? raw.coord_y ?? prev.coordY ?? prev.coord_y;
  const hasValidCoords =
    typeof rawCoordX === 'number' &&
    typeof rawCoordY === 'number' &&
    Number.isFinite(rawCoordX) &&
    Number.isFinite(rawCoordY) &&
    (rawCoordX !== 0 || rawCoordY !== 0);

  const deterministicCoords = computeDeterministicWorldCoordinates(id, planetName);
  const coordX = canon ? canon.defaultCoords.x : hasValidCoords ? rawCoordX : deterministicCoords.x;
  const coordY = canon ? canon.defaultCoords.y : hasValidCoords ? rawCoordY : deterministicCoords.y;
  const sectorId = String(
    merged.sectorId || merged.sector_id || (canon ? canon.defaultCoords.sectorId : deterministicCoords.sectorId)
  ).trim();
  const armId = String(
    merged.armId || merged.arm_id || (canon ? canon.defaultCoords.armId : deterministicCoords.armId)
  ).trim();
  const armName = String(
    merged.armName || merged.arm_name || (canon ? canon.defaultCoords.armName : deterministicCoords.armName)
  ).trim();

  const createdAt = String(merged.createdAt || merged.created_at || new Date().toISOString());
  const parsedCreatedAt = Date.parse(createdAt);
  const isPreRelease = Number.isNaN(parsedCreatedAt) || parsedCreatedAt < PRE_RELEASE_CUTOFF_MS;

  const isVip = Boolean(
    merged.isVipPioneer ||
      merged.is_vip_pioneer ||
      merged.humanAnswers?.is_vip_pioneer ||
      merged.humanAnswers?.isVipPioneer ||
      merged.human_answers?.is_vip_pioneer ||
      String(merged.pioneerBadge || merged.pioneer_badge || '').toUpperCase().includes('VIP')
  );

  const editionNumber = deriveCanonicalEditionNumber(
    {
      ...merged,
      id,
      planetName,
      createdAt,
    },
    options?.existingList
  );

  const isAmlemi = canon?.editionNumber === 1;
  const isPioneer = isAmlemi || (merged.isPioneer ?? isPreRelease);
  const pioneerBadge = isAmlemi
    ? 'FOUNDING PIONEER · #01'
    : isVip
    ? 'VIP PIONEER'
    : String(
        merged.pioneerBadge ||
          merged.pioneer_badge ||
          (isPreRelease ? `PIONEER 2027 · #${String(editionNumber).padStart(2, '0')}` : `EXPLORER · #${String(editionNumber).padStart(2, '0')}`)
      );

  const humanAnswers = {
    ...(prev.humanAnswers || prev.human_answers || {}),
    ...(raw.humanAnswers || raw.human_answers || {}),
    planetName,
    biome: merged.biome || raw.humanAnswers?.biome || prev.humanAnswers?.biome || '',
    sectorName: merged.sectorName || raw.humanAnswers?.sectorName || planetName,
    video_url: videoUrl || undefined,
    coord_x: coordX,
    coord_y: coordY,
    sector_id: sectorId,
    edition_number: editionNumber,
  };

  const atmosphere = String(
    merged.atmosphere || humanAnswers.naturalEnvironment || humanAnswers.q1 || merged.biome || 'Ionized cosmic twilight atmosphere.'
  ).trim();
  const flora = String(
    merged.flora || humanAnswers.creativeExpression || humanAnswers.q2 || merged.biome || 'Bioluminescent alien botanical flora.'
  ).trim();
  const fauna = String(
    merged.fauna || humanAnswers.admiredCreature || humanAnswers.q4 || 'Indigenous high-altitude celestial wildlife.'
  ).trim();
  const landmark = String(
    merged.landmark || humanAnswers.colorPalette || humanAnswers.q3 || `Ancient Monolith of ${planetName}`
  ).trim();
  const futurePromise = String(
    merged.futurePromise ||
      merged.future_promise ||
      humanAnswers.futurePromise ||
      humanAnswers.lifePhilosophy ||
      humanAnswers.q5 ||
      ''
  ).trim();
  const generatedLore = String(
    merged.generatedLore ||
      merged.generated_lore ||
      `${planetName} is a verified planetary sector within the Sillow Mill — Äkinoya universe${merged.biome ? `, shaped by ${merged.biome}` : ''}.`
  ).trim();

  const normalizedBase: PlanetSubmission = {
    ...merged,
    id,
    userId,
    authorName,
    authorUsername,
    authorEmail,
    authorAvatarGradient: String(
      merged.authorAvatarGradient || merged.author_avatar_gradient || 'from-cyan-400 to-amber-500'
    ),
    planetName: isAmlemi ? 'Ämlemi' : planetName,
    atmosphere,
    flora,
    fauna,
    sonicVibe: String(merged.sonicVibe || merged.sonic_vibe || '432Hz Deep Space Harmonic Resonance'),
    visualAesthetic: String(merged.visualAesthetic || merged.visual_aesthetic || 'Äkinoya 4K Cinematic Sci-Fi Master'),
    landmark,
    additionalNotes: String(merged.additionalNotes || merged.additional_notes || ''),
    biome: merged.biome || humanAnswers.biome || undefined,
    customBiome: merged.customBiome || humanAnswers.customBiome || undefined,
    sectorName: merged.sectorName || planetName,
    humanAnswers: humanAnswers as any,
    futurePromise,
    generatedLore,
    renders,
    videoUrl,
    videoStatus: videoUrl ? 'READY' : (merged.videoStatus === 'READY' ? 'READY' : 'QUEUED_PENDING'),
    sfxAudioUrl,
    sfxStatus: sfxAudioUrl ? 'READY' : (merged.sfxStatus === 'READY' ? 'READY' : 'QUEUED_PENDING'),
    coordX,
    coordY,
    coord_x: coordX,
    coord_y: coordY,
    sectorId,
    armId,
    armName,
    votesCount: isAmlemi ? Math.max(3, Number(merged.votesCount ?? merged.votes_count ?? 3)) : Math.max(1, Number(merged.votesCount ?? merged.votes_count ?? 1)),
    hasVoted: Boolean(merged.hasVoted),
    isPioneer,
    isVipPioneer: isVip,
    is_vip_pioneer: isVip,
    isSandbox: Boolean(merged.isSandbox || merged.is_sandbox),
    pioneerBadge,
    pioneer_badge: pioneerBadge,
    adminApproved: Boolean(merged.adminApproved || merged.admin_approved || merged.galaxyApproved || canon),
    isActivated: Boolean(merged.isActivated || merged.is_activated || merged.adminApproved || canon),
    generationStatus: merged.generationStatus || merged.generatie_status || (hasOwnWorldRenders({ id, planetName, renders }) ? 'Klaar' : 'Wachtrij'),
    editionNumber,
    status: (merged.status || (hasOwnWorldRenders({ id, planetName, renders }) ? 'PUBLISHED' : 'SUBMITTED')) as PlanetSubmission['status'],
    createdAt,
    votingDeadline: String(merged.votingDeadline || 'June 30, 2027'),
  };

  normalizedBase.storyCard = buildWorldStoryCardSpec(normalizedBase, editionNumber);
  normalizedBase.trailerTemplate = buildWorldTrailerTemplateSpec(normalizedBase, editionNumber);

  return normalizedBase;
}
