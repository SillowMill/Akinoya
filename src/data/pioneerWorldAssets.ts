/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { PlanetSubmissionRenders } from '../types/contest';
import amlemiLegacyOrbital from '../assets/images/amlemi_renders/01-orbital.webp';
import amlemiLegacyBotanical from '../assets/images/amlemi_renders/02-botanical.webp';
import amlemiLegacyFauna from '../assets/images/amlemi_renders/03-fauna.webp';
import amlemiLegacyCockpit from '../assets/images/amlemi_renders/04-cockpit.webp';
import amlemiLegacyMonument from '../assets/images/amlemi_renders/05-monument.webp';
import akinoyaHeroWebp from '../assets/images/akinoya_hero_bg.webp';

export type PioneerWorldKey = 'amlemi' | 'felix' | 'ankrau' | 'florium' | 'sepplon';
export type PioneerSlotKey = 'hero' | 'flora' | 'fauna' | 'atmosphere' | 'landmark';

export interface ResponsiveWorldImageAsset {
  world: PioneerWorldKey;
  slot: PioneerSlotKey;
  /** Full-resolution WebP URL (canonical storage & canvas/download fallback) */
  src: string;
  /** Compact 320w AVIF thumbnail URL (~10-18 KB) */
  thumbAvif: string;
  /** Compact 320w WebP thumbnail URL (~9-19 KB) */
  thumbWebp: string;
  /** Medium 768w AVIF URL for mobile/tablet stage views */
  mediumAvif: string;
  /** Medium 768w WebP URL for mobile/tablet stage views */
  mediumWebp: string;
  /** Full-resolution 1376w AVIF URL */
  fullAvif: string;
  /** Full-resolution 1376w WebP URL */
  fullWebp: string;
  /** Responsive AVIF srcset (320w, 768w, 1376w) */
  avifSrcSet: string;
  /** Responsive WebP srcset (320w, 768w, 1376w) */
  webpSrcSet: string;
  /** Thumbnail-only AVIF srcset (320w, 768w) to guarantee orbs/thumbs stay ultra-light */
  thumbAvifSrcSet: string;
  /** Thumbnail-only WebP srcset (320w, 768w) */
  thumbWebpSrcSet: string;
  width: number;
  height: number;
}

export interface PioneerWorldAssetSet {
  id: string;
  key: PioneerWorldKey;
  hero: ResponsiveWorldImageAsset;
  flora: ResponsiveWorldImageAsset;
  fauna: ResponsiveWorldImageAsset;
  atmosphere: ResponsiveWorldImageAsset;
  landmark: ResponsiveWorldImageAsset;
}

const PIONEER_ASSET_GLOB = import.meta.glob<string>(
  '../assets/images/pioneer_worlds/**/*.{avif,webp}',
  { eager: true, import: 'default' }
);

const SLOT_FILE_PREFIX: Record<PioneerSlotKey, string> = {
  hero: '01_hero',
  flora: '02_flora',
  fauna: '03_fauna',
  atmosphere: '04_atmo',
  landmark: '05_landmark',
};

function resolveBundledAsset(
  world: PioneerWorldKey,
  slot: PioneerSlotKey,
  size: '320' | '768' | 'full',
  ext: 'avif' | 'webp'
): string {
  const path = `../assets/images/pioneer_worlds/${world}/${world}_${SLOT_FILE_PREFIX[slot]}_${size}.${ext}`;
  return PIONEER_ASSET_GLOB[path] || '';
}

function buildSlotAsset(world: PioneerWorldKey, slot: PioneerSlotKey): ResponsiveWorldImageAsset {
  const thumbAvif = resolveBundledAsset(world, slot, '320', 'avif');
  const thumbWebp = resolveBundledAsset(world, slot, '320', 'webp');
  const mediumAvif = resolveBundledAsset(world, slot, '768', 'avif');
  const mediumWebp = resolveBundledAsset(world, slot, '768', 'webp');
  const fullAvif = resolveBundledAsset(world, slot, 'full', 'avif');
  const fullWebp = resolveBundledAsset(world, slot, 'full', 'webp');

  return {
    world,
    slot,
    src: fullWebp,
    thumbAvif,
    thumbWebp,
    mediumAvif,
    mediumWebp,
    fullAvif,
    fullWebp,
    avifSrcSet: `${thumbAvif} 320w, ${mediumAvif} 768w, ${fullAvif} 1376w`,
    webpSrcSet: `${thumbWebp} 320w, ${mediumWebp} 768w, ${fullWebp} 1376w`,
    thumbAvifSrcSet: `${thumbAvif} 320w, ${mediumAvif} 768w`,
    thumbWebpSrcSet: `${thumbWebp} 320w, ${mediumWebp} 768w`,
    width: 1376,
    height: 768,
  };
}

function buildWorldAssetSet(id: string, key: PioneerWorldKey): PioneerWorldAssetSet {
  return {
    id,
    key,
    hero: buildSlotAsset(key, 'hero'),
    flora: buildSlotAsset(key, 'flora'),
    fauna: buildSlotAsset(key, 'fauna'),
    atmosphere: buildSlotAsset(key, 'atmosphere'),
    landmark: buildSlotAsset(key, 'landmark'),
  };
}

export const PIONEER_WORLD_ASSET_SETS: Record<string, PioneerWorldAssetSet> = {
  'planet-amlemi-genesis-01': buildWorldAssetSet('planet-amlemi-genesis-01', 'amlemi'),
  'planet-felix-test-01': buildWorldAssetSet('planet-felix-test-01', 'felix'),
  'planet-nathan-pioneer-03': buildWorldAssetSet('planet-nathan-pioneer-03', 'ankrau'),
  'planet-florian-pioneer-04': buildWorldAssetSet('planet-florian-pioneer-04', 'florium'),
  'planet-seppe-pioneer-05': buildWorldAssetSet('planet-seppe-pioneer-05', 'sepplon'),
};

export const PIONEER_WORLD_IDS_ORDERED = [
  'planet-amlemi-genesis-01',
  'planet-felix-test-01',
  'planet-nathan-pioneer-03',
  'planet-florian-pioneer-04',
  'planet-seppe-pioneer-05',
] as const;

/**
 * Legacy external URLs & legacy Ämlemi paths mapped cleanly to their local responsive asset sets
 * so returning users with cached localStorage or remote DB rows seamlessly serve local AVIF/WebP.
 */
const LEGACY_URL_TO_SLOT: Array<[string, string, PioneerSlotKey]> = [
  // Ämlemi legacy renders
  [amlemiLegacyOrbital, 'planet-amlemi-genesis-01', 'hero'],
  [amlemiLegacyBotanical, 'planet-amlemi-genesis-01', 'flora'],
  [amlemiLegacyFauna, 'planet-amlemi-genesis-01', 'fauna'],
  [amlemiLegacyCockpit, 'planet-amlemi-genesis-01', 'atmosphere'],
  [amlemiLegacyMonument, 'planet-amlemi-genesis-01', 'landmark'],
  // Felix legacy external PNGs
  ['https://v3b.fal.media/files/b/0aaf67e3/QCNr60F4WXHza0PgpPzkm_FpQcg8tP.png', 'planet-felix-test-01', 'hero'],
  ['https://v3b.fal.media/files/b/0aaf67e5/seICefAuMBvzKL611nP6b_uzsXKplx.png', 'planet-felix-test-01', 'flora'],
  ['https://v3b.fal.media/files/b/0aaf67e7/eZc38kitmkVPAAx-omyyR_m9gbfeX5.png', 'planet-felix-test-01', 'fauna'],
  ['https://v3b.fal.media/files/b/0aaf67e8/iSmEn2NslRpLLvBpxK97H_UFxeKMkO.png', 'planet-felix-test-01', 'atmosphere'],
  ['https://v3b.fal.media/files/b/0aaf67ea/7BY1x9xCPX1WHrnp7i7nT_5vJ41dxC.png', 'planet-felix-test-01', 'landmark'],
  // Ankrau legacy external PNGs
  ['https://v3b.fal.media/files/b/0aaf680b/abVXKSJD21rsIkKAINQUP_DMkQXa60.png', 'planet-nathan-pioneer-03', 'hero'],
  ['https://v3b.fal.media/files/b/0aaf680d/NB87mCoA8EG2dU1qtb2ri_rozLGKjR.png', 'planet-nathan-pioneer-03', 'flora'],
  ['https://v3b.fal.media/files/b/0aaf680f/lF1OMXjKS6OV0w46cRnFI_RQFYB9wW.png', 'planet-nathan-pioneer-03', 'fauna'],
  ['https://v3b.fal.media/files/b/0aaf6811/VbHaEEq81S156sf-2H_g-_D23i1FuO.png', 'planet-nathan-pioneer-03', 'atmosphere'],
  ['https://v3b.fal.media/files/b/0aaf6813/Txn-nAVGcZlb_Y4DuyTS__tHA0X6eE.png', 'planet-nathan-pioneer-03', 'landmark'],
  // Florium legacy external PNGs
  ['https://v3b.fal.media/files/b/0aaf698b/27kxKI6v8phTiLmYnxq3c_au3ooi6U.png', 'planet-florian-pioneer-04', 'hero'],
  ['https://v3b.fal.media/files/b/0aaf698d/m5M5nw2MGGpCiJKgrwDeR_4q0Kj3qa.png', 'planet-florian-pioneer-04', 'flora'],
  ['https://v3b.fal.media/files/b/0aaf698f/pUpRHv_QQrBhGTrRh0po8_F4gtyXNm.png', 'planet-florian-pioneer-04', 'fauna'],
  ['https://v3b.fal.media/files/b/0aaf6991/TfW5CN0GOxdviStakgbNI_YYQ4up7x.png', 'planet-florian-pioneer-04', 'atmosphere'],
  ['https://v3b.fal.media/files/b/0aaf6993/NWFOuBxgb2Hg-tC4w5pB5_KI51BOmF.png', 'planet-florian-pioneer-04', 'landmark'],
  // Sepplon legacy external PNGs
  ['https://v3b.fal.media/files/b/0aaf6863/fTRjYgpPsxLtYE5rkxzCH_imKRu1DN.png', 'planet-seppe-pioneer-05', 'hero'],
  ['https://v3b.fal.media/files/b/0aaf6865/0JTHOCwSvlzSDHzK_oJCS_VO54kUyl.png', 'planet-seppe-pioneer-05', 'flora'],
  ['https://v3b.fal.media/files/b/0aaf6867/WLJOKi6BlgnYV0ZMOaDrx_FDy1JgDw.png', 'planet-seppe-pioneer-05', 'fauna'],
  ['https://v3b.fal.media/files/b/0aaf6869/KZcqGlmdpfYJbh59dM81N_tUw4eCG9.png', 'planet-seppe-pioneer-05', 'atmosphere'],
  ['https://v3b.fal.media/files/b/0aaf686a/F2W0jCmJVs-f0nP_41N59_tjkY7BlY.png', 'planet-seppe-pioneer-05', 'landmark'],
];

const URL_LOOKUP_MAP = new Map<string, ResponsiveWorldImageAsset>();

for (const worldSet of Object.values(PIONEER_WORLD_ASSET_SETS)) {
  const slots: ResponsiveWorldImageAsset[] = [
    worldSet.hero,
    worldSet.flora,
    worldSet.fauna,
    worldSet.atmosphere,
    worldSet.landmark,
  ];
  for (const asset of slots) {
    if (asset.src) URL_LOOKUP_MAP.set(asset.src, asset);
    if (asset.thumbWebp) URL_LOOKUP_MAP.set(asset.thumbWebp, asset);
    if (asset.thumbAvif) URL_LOOKUP_MAP.set(asset.thumbAvif, asset);
    if (asset.mediumWebp) URL_LOOKUP_MAP.set(asset.mediumWebp, asset);
    if (asset.mediumAvif) URL_LOOKUP_MAP.set(asset.mediumAvif, asset);
    if (asset.fullAvif) URL_LOOKUP_MAP.set(asset.fullAvif, asset);
    if (asset.fullWebp) URL_LOOKUP_MAP.set(asset.fullWebp, asset);
  }
}

for (const [legacyUrl, worldId, slot] of LEGACY_URL_TO_SLOT) {
  const worldSet = PIONEER_WORLD_ASSET_SETS[worldId];
  if (legacyUrl && worldSet) {
    URL_LOOKUP_MAP.set(legacyUrl, worldSet[slot]);
  }
}

/**
 * Resolves any canonical Pioneer World identifier from a submission object or raw string.
 */
export function getCanonicalPioneerWorldId(
  planet?: {
    id?: string | null;
    planetName?: string | null;
    planet_name?: string | null;
    authorName?: string | null;
    authorUsername?: string | null;
  } | null
): string | null {
  if (!planet) return null;
  const id = (planet.id || '').toLowerCase().trim();
  const name = (planet.planetName || planet.planet_name || '').toLowerCase().trim();

  if (id === 'planet-amlemi-genesis-01' || name === 'ämlemi' || name === 'amlemi') {
    return 'planet-amlemi-genesis-01';
  }
  if (id === 'planet-felix-test-01' || id === 'planet-felix-vip-02' || name === 'felix') {
    return 'planet-felix-test-01';
  }
  if (
    id === 'planet-nathan-pioneer-03' ||
    name === 'ankrau' ||
    name === 'nathos' ||
    name === 'natharia'
  ) {
    return 'planet-nathan-pioneer-03';
  }
  if (id === 'planet-florian-pioneer-04' || name === 'florium' || name === 'floriana') {
    return 'planet-florian-pioneer-04';
  }
  if (id === 'planet-seppe-pioneer-05' || name === 'sepplon' || name === 'seppion') {
    return 'planet-seppe-pioneer-05';
  }
  return null;
}

export function getCanonicalPioneerAssetSet(
  planet?: {
    id?: string | null;
    planetName?: string | null;
    planet_name?: string | null;
  } | null
): PioneerWorldAssetSet | null {
  const id = getCanonicalPioneerWorldId(planet);
  return id ? PIONEER_WORLD_ASSET_SETS[id] || null : null;
}

/**
 * Returns a clean local bundled `renders` map for any of the 5 Pioneer Worlds,
 * preserving existing video/SFX metadata.
 */
export function buildCanonicalPioneerRenders(
  planet?: {
    id?: string | null;
    planetName?: string | null;
    planet_name?: string | null;
    renders?: Partial<PlanetSubmissionRenders> | Record<string, any> | null;
  } | null,
  extra?: Partial<PlanetSubmissionRenders> & Record<string, any>
): PlanetSubmissionRenders | null {
  const assetSet = getCanonicalPioneerAssetSet(planet);
  if (!assetSet) return null;
  const prev = (planet?.renders || {}) as Partial<PlanetSubmissionRenders>;
  return {
    ...prev,
    hero: assetSet.hero.src,
    flora: assetSet.flora.src,
    fauna: assetSet.fauna.src,
    atmosphere: assetSet.atmosphere.src,
    landmark: assetSet.landmark.src,
    ecosystem: assetSet.flora.src,
    '01_main': assetSet.hero.src,
    '02_flora': assetSet.flora.src,
    '03_fauna': assetSet.fauna.src,
    '04_atmo': assetSet.atmosphere.src,
    '05_lore': assetSet.landmark.src,
    ...(extra || {}),
  } as PlanetSubmissionRenders;
}

/**
 * Resolves any image URL (local bundled asset, legacy Ämlemi path, or legacy fal.media PNG)
 * into its full ResponsiveWorldImageAsset (AVIF + WebP srcsets across 320w / 768w / 1376w).
 */
export function resolveResponsiveWorldAsset(url?: string | null): ResponsiveWorldImageAsset | null {
  if (!url || typeof url !== 'string') return null;
  const direct = URL_LOOKUP_MAP.get(url);
  if (direct) return direct;
  const baseUrl = url.split('?')[0];
  if (baseUrl !== url) {
    const baseMatch = URL_LOOKUP_MAP.get(baseUrl);
    if (baseMatch) return baseMatch;
  }

  // Fallback check for filename matches across Vite hashed asset paths
  if (baseUrl.includes('01-orbital')) return PIONEER_WORLD_ASSET_SETS['planet-amlemi-genesis-01'].hero;
  if (baseUrl.includes('02-botanical')) return PIONEER_WORLD_ASSET_SETS['planet-amlemi-genesis-01'].flora;
  if (baseUrl.includes('03-fauna')) return PIONEER_WORLD_ASSET_SETS['planet-amlemi-genesis-01'].fauna;
  if (baseUrl.includes('04-cockpit')) return PIONEER_WORLD_ASSET_SETS['planet-amlemi-genesis-01'].atmosphere;
  if (baseUrl.includes('05-monument')) return PIONEER_WORLD_ASSET_SETS['planet-amlemi-genesis-01'].landmark;
  return null;
}

// ---------------------------------------------------------------------------
// Non-blocking, Deduplicated, Save-Data-Aware Media Pre-Warming
// ---------------------------------------------------------------------------

const warmedUrls = new Set<string>();
const injectedPreloads = new Set<string>();
let galaxyModulePrefetched = false;
let avifSupportCache: boolean | null = null;

// Minimal valid 1x1 AVIF image (data URI) for instant 0-network browser AVIF support detection
const TINY_AVIF_DATA_URI =
  'data:image/avif;base64,AAAAIGZ0eXBhdmlmAAAAAGF2aWZtaWYxbWlhZk1BMUIAAADybWV0YQAAAAAAAAAoaGRscgAAAAAAAAAAcGljdAAAAAAAAAAAAAAAAGxpYmF2aWYAAAAADnBpdG0AAAAAAAEAAAAeaWxvYwAAAABEAAABAAEAAAABAAABGgAAAB0AAAAoaWluZgAAAAAAAQAAABppbmZlAgAAAAABAABhdjAxQ29sb3IAAAAAamlwcnAAAABLaXBjbwAAABRpc3BlAAAAAAAAAAEAAAABAAAAEHBpeGkAAAAAAwgICAAAAAxhdjFDgQ0MAAAAABNjb2xybmNseAABAA0ABoAAAAAXaXBtYQAAAAAAAAABAAEEAQKDBAAAACVtZGF0EgAKCBgANogQEAwgMg8f8D///8WfhwB8+ErK42A=';

export function notifyAvifSupportObserved(supported: boolean): void {
  avifSupportCache = supported;
}

function getPreferredFormatPromise(): Promise<'avif' | 'webp'> {
  if (avifSupportCache !== null) {
    return Promise.resolve(avifSupportCache ? 'avif' : 'webp');
  }
  if (typeof window === 'undefined' || typeof Image === 'undefined') {
    return Promise.resolve('webp');
  }
  return new Promise((resolve) => {
    const probe = new Image();
    probe.onload = () => {
      avifSupportCache = probe.width > 0;
      resolve(avifSupportCache ? 'avif' : 'webp');
    };
    probe.onerror = () => {
      avifSupportCache = false;
      resolve('webp');
    };
    probe.src = TINY_AVIF_DATA_URI;
  });
}

function isConstrainedNetwork(): boolean {
  if (typeof navigator === 'undefined') return false;
  const conn = (navigator as Navigator & {
    connection?: { saveData?: boolean; effectiveType?: string };
  }).connection;
  if (!conn) return false;
  return Boolean(conn.saveData || conn.effectiveType === 'slow-2g' || conn.effectiveType === '2g');
}

function scheduleIdle(task: () => void, timeout = 900): void {
  if (typeof window === 'undefined') return;
  const w = window as Window & {
    requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
  };
  if (typeof w.requestIdleCallback === 'function') {
    w.requestIdleCallback(task, { timeout });
  } else {
    window.setTimeout(task, 60);
  }
}

function warmImageUrl(url?: string | null): void {
  if (!url || typeof window === 'undefined' || warmedUrls.has(url)) return;
  warmedUrls.add(url);
  const img = new Image();
  img.decoding = 'async';
  img.src = url;
}

/**
 * Injects `<link rel="preload" as="image">` for the 5 compact Pioneer World 320w thumbnails
 * (~69 KB total in AVIF) when the user enters `#my-world`, guaranteeing instant above-the-fold orbs.
 */
export function preloadPioneerHeroThumbnails(): void {
  if (typeof document === 'undefined' || isConstrainedNetwork()) return;

  getPreferredFormatPromise().then((fmt) => {
    for (const id of PIONEER_WORLD_IDS_ORDERED) {
      const hero = PIONEER_WORLD_ASSET_SETS[id]?.hero;
      if (!hero) continue;
      const href = fmt === 'avif' ? hero.thumbAvif : hero.thumbWebp;
      if (!href || injectedPreloads.has(href)) continue;
      injectedPreloads.add(href);
      if (document.querySelector(`link[rel="preload"][href="${href}"]`)) continue;

      const link = document.createElement('link');
      link.rel = 'preload';
      link.as = 'image';
      link.type = fmt === 'avif' ? 'image/avif' : 'image/webp';
      link.href = href;
      link.setAttribute('fetchpriority', 'high');
      document.head.appendChild(link);
    }
  });
}

/**
 * Pre-warms the compact 320w hero thumbnails for all 5 Pioneer Worlds on idle or tab hover/touch.
 * Total transfer across all 5 worlds is ~70 KB in AVIF — zero main-thread blocking.
 */
export function prewarmWorldThumbnails(planetIds?: readonly string[], immediate = false): void {
  if (typeof window === 'undefined' || isConstrainedNetwork()) return;
  const targetIds = planetIds && planetIds.length > 0 ? planetIds : PIONEER_WORLD_IDS_ORDERED;

  const run = () => {
    getPreferredFormatPromise().then((fmt) => {
      for (const id of targetIds) {
        const set = PIONEER_WORLD_ASSET_SETS[id];
        if (!set) continue;
        warmImageUrl(fmt === 'avif' ? set.hero.thumbAvif : set.hero.thumbWebp);
      }
    });
  };

  if (immediate) run();
  else scheduleIdle(run, 600);
}

/**
 * Pre-warms ANY world's 5-photo dossier thumbnails + hero stage render on hover/touch:
 * - Canon Pioneer Worlds (#1-#5): pre-warms compact 320w/768w/1376w AVIF/WebP + adjacent pioneer orbs
 * - Newly registered / API-generated custom worlds (#6+): pre-warms their own 5 render URLs cleanly
 *   with deduplication and constrained-network protection so opening their dossier feels instantaneous.
 */
export function prewarmWorldDossierMedia(
  planet?: {
    id?: string | null;
    planetName?: string | null;
    renders?: Partial<PlanetSubmissionRenders> | Record<string, any> | null;
  } | null,
  options?: { includeStage?: boolean; includeAdjacent?: boolean }
): void {
  if (typeof window === 'undefined' || !planet) return;
  const constrained = isConstrainedNetwork();
  const canonicalId = getCanonicalPioneerWorldId(planet);

  // Non-pioneer (newly registered / API-generated) custom world pre-warming
  if (!canonicalId) {
    if (constrained || !planet.renders) return;
    const r = planet.renders as Record<string, any>;
    const urls = [
      r.hero || r['01_main'],
      r.flora || r['02_flora'] || r.ecosystem,
      r.fauna || r['03_fauna'],
      r.atmosphere || r['04_atmo'] || r['04_atmosphere'],
      r.landmark || r['05_lore'],
    ].filter((u): u is string => typeof u === 'string' && u.trim().length > 4);

    if (urls.length === 0) return;
    scheduleIdle(() => {
      // Always warm hero first, then remaining 4 dossier stills gently without blocking main thread
      warmImageUrl(urls[0]);
      if (options?.includeStage !== false) {
        for (let i = 1; i < urls.length; i++) {
          warmImageUrl(urls[i]);
        }
      }
    }, 450);
    return;
  }

  const assetSet = PIONEER_WORLD_ASSET_SETS[canonicalId];
  if (!assetSet) return;

  const includeStage = options?.includeStage ?? !constrained;
  const includeAdjacent = options?.includeAdjacent ?? true;
  const isDesktop = window.innerWidth >= 1024;

  scheduleIdle(() => {
    getPreferredFormatPromise().then((fmt) => {
      const slots: ResponsiveWorldImageAsset[] = [
        assetSet.hero,
        assetSet.flora,
        assetSet.fauna,
        assetSet.atmosphere,
        assetSet.landmark,
      ];

      // Always warm compact 320w filmstrip thumbs (~12 KB each)
      for (const slot of slots) {
        warmImageUrl(fmt === 'avif' ? slot.thumbAvif : slot.thumbWebp);
      }

      // Warm stage-appropriate hero photo (768w on mobile/tablet, 1376w on desktop)
      if (includeStage) {
        if (isDesktop) {
          warmImageUrl(fmt === 'avif' ? assetSet.hero.fullAvif : assetSet.hero.fullWebp);
        } else {
          warmImageUrl(fmt === 'avif' ? assetSet.hero.mediumAvif : assetSet.hero.mediumWebp);
        }
      }

      // Warm adjacent Pioneer World hero orbs for instant carousel swipe / card switching
      if (includeAdjacent) {
        const idx = PIONEER_WORLD_IDS_ORDERED.indexOf(canonicalId as (typeof PIONEER_WORLD_IDS_ORDERED)[number]);
        if (idx >= 0) {
          const prevId = PIONEER_WORLD_IDS_ORDERED[(idx - 1 + PIONEER_WORLD_IDS_ORDERED.length) % PIONEER_WORLD_IDS_ORDERED.length];
          const nextId = PIONEER_WORLD_IDS_ORDERED[(idx + 1) % PIONEER_WORLD_IDS_ORDERED.length];
          for (const adjId of [prevId, nextId]) {
            const adjHero = PIONEER_WORLD_ASSET_SETS[adjId]?.hero;
            if (adjHero) {
              warmImageUrl(fmt === 'avif' ? adjHero.thumbAvif : adjHero.thumbWebp);
            }
          }
        }
      }
    });
  }, 500);
}

/**
 * Pre-warms a specific modal photo slot (and its immediate neighbors) at stage resolution
 * so tapping Next/Prev inside the 5-Photo Dossier has zero pop-in.
 */
export function prewarmDossierStagePhotos(
  urls: Array<string | undefined | null>,
  activeIndex: number
): void {
  if (typeof window === 'undefined' || isConstrainedNetwork()) return;
  const isDesktop = window.innerWidth >= 1024;
  const indices = [
    activeIndex,
    (activeIndex + 1) % Math.max(1, urls.length),
    (activeIndex - 1 + Math.max(1, urls.length)) % Math.max(1, urls.length),
  ];

  scheduleIdle(() => {
    getPreferredFormatPromise().then((fmt) => {
      for (const idx of indices) {
        const rawUrl = urls[idx];
        if (!rawUrl) continue;
        const asset = resolveResponsiveWorldAsset(rawUrl);
        if (asset) {
          const targetUrl = isDesktop
            ? fmt === 'avif'
              ? asset.fullAvif
              : asset.fullWebp
            : fmt === 'avif'
            ? asset.mediumAvif
            : asset.mediumWebp;
          warmImageUrl(targetUrl);
        } else {
          warmImageUrl(rawUrl);
        }
      }
    });
  }, 400);
}

/**
 * Pre-warms the GalaxyNavigator code-split chunk + all 5 Pioneer orb thumbnails + Äkinoya core WebP
 * on hover/touch of the `Galaxy Navigator` switcher so view switching feels instant.
 */
export function prewarmGalaxyNavigator(): void {
  if (typeof window === 'undefined') return;

  if (!galaxyModulePrefetched) {
    galaxyModulePrefetched = true;
    import('../components/GalaxyNavigator').catch(() => {
      galaxyModulePrefetched = false;
    });
  }

  if (!isConstrainedNetwork()) {
    prewarmWorldThumbnails(PIONEER_WORLD_IDS_ORDERED, true);
    scheduleIdle(() => {
      warmImageUrl(akinoyaHeroWebp);
    }, 500);
  }
}
