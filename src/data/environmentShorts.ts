import {
  ENVIRONMENT_SHORT_FILES,
  type RawEnvironmentShortFile,
} from 'virtual:environment-shorts';

export type EnvironmentShortCategory = 'ENV' | 'EMO';
export type EnvironmentShortFilter = 'ALL' | EnvironmentShortCategory;

export interface EnvironmentShortItem {
  id: string;
  filename: string;
  videoUrl: string;
  posterUrl?: string;
  category: EnvironmentShortCategory;
  number: number;
  paddedNumber: string;
  badge: string;
  label: string;
  dateCode?: string;
  version?: string;
}

/**
 * Parse filenames in `public/Environment/` into clean, readable metadata.
 * Example:
 * - `261201_SILLOWMILL_ENV-01_9x16_v01.mp4` -> badge: `ENV #01`, category: `ENV`, label: `WORLD LOG · 9:16`
 * - `261201_SILLOWMILL_EMO-01_9x16_v02.mp4` -> badge: `EMO #01`, category: `EMO`, label: `MOOD LOG · 9:16`
 */
export function parseEnvironmentShort(
  entry: RawEnvironmentShortFile,
  fallbackIndex: number
): EnvironmentShortItem {
  const { filename, posterFilename, webFilename } = entry;
  const match = filename.match(
    /^(?:(\d{6})_)?(?:[A-Z0-9]+_)?(ENV|EMO)[-_]?(\d+)(?:_[^_.]*)*?(?:_(v\d+))?\.mp4$/i
  );

  const category: EnvironmentShortCategory =
    match?.[2]?.toUpperCase() === 'EMO' ? 'EMO' : 'ENV';
  const num = match?.[3] ? parseInt(match[3], 10) : fallbackIndex + 1;
  const paddedNumber = String(num).padStart(2, '0');
  const dateCode = match?.[1];
  const version = match?.[4]?.toLowerCase();

  const badge = `${category} #${paddedNumber}`;
  const label = category === 'ENV' ? 'WORLD LOG · 9:16' : 'MOOD LOG · 9:16';

  return {
    id: `${category.toLowerCase()}-${paddedNumber}-${filename.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
    filename,
    videoUrl: webFilename
      ? `/Environment/web/${encodeURIComponent(webFilename)}`
      : `/Environment/${encodeURIComponent(filename)}`,
    posterUrl: posterFilename
      ? `/Environment/posters/${encodeURIComponent(posterFilename)}`
      : undefined,
    category,
    number: num,
    paddedNumber,
    badge,
    label,
    dateCode,
    version,
  };
}

const CATEGORY_ORDER: Record<EnvironmentShortCategory, number> = {
  ENV: 0,
  EMO: 1,
};

export const ENVIRONMENT_SHORTS: EnvironmentShortItem[] = ENVIRONMENT_SHORT_FILES.map(
  (entry, idx) => parseEnvironmentShort(entry, idx)
).sort((a, b) => {
  const catDiff = CATEGORY_ORDER[a.category] - CATEGORY_ORDER[b.category];
  if (catDiff !== 0) return catDiff;
  if (a.number !== b.number) return a.number - b.number;
  return a.filename.localeCompare(b.filename);
});

export const ENVIRONMENT_SHORTS_COUNTS = {
  ALL: ENVIRONMENT_SHORTS.length,
  ENV: ENVIRONMENT_SHORTS.filter((item) => item.category === 'ENV').length,
  EMO: ENVIRONMENT_SHORTS.filter((item) => item.category === 'EMO').length,
};

export function filterEnvironmentShorts(
  filter: EnvironmentShortFilter
): EnvironmentShortItem[] {
  if (filter === 'ALL') return ENVIRONMENT_SHORTS;
  return ENVIRONMENT_SHORTS.filter((item) => item.category === filter);
}
