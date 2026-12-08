/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Strict profanity, hate speech, racial slurs, explicit violence, and vulgarity filter
 * for world and sector naming in the Sillow Mill — Äkinoya universe.
 */

// Normalized blocked patterns (lowercase, stripped of spaces and common leetspeak substitutions)
const BLOCKED_TERMS: string[] = [
  // Racial slurs & hate speech
  'nigger',
  'nigga',
  'nigg',
  'nig',
  'kike',
  'spic',
  'chink',
  'gook',
  'wetback',
  'faggot',
  'fag',
  'dyke',
  'tranny',
  'shemale',
  'retard',
  'tard',
  'coon',
  'darkie',
  'paki',
  'raghead',
  'towelhead',
  'mongoloid',
  'kaffir',
  'jap',
  'zipperhead',
  'whitepower',
  'whitesupremacy',
  'aryan',
  'antisemit',
  'antisemitic',
  'holocaust',
  'gaschamber',
  'zyklon',
  'swastika',
  'neo-nazi',
  'neonazi',
  'nazi',
  'hitler',
  'goebbels',
  'himmler',
  'gestapo',
  'ss-totenkopf',
  'ku-klux-klan',
  'kukluxklan',
  'kkk',

  // Explicit violence, terrorism, abuse
  'killall',
  'genocide',
  'murder',
  'rapist',
  'rape',
  'suicide',
  'jihadist',
  'terrorist',
  'terrorism',
  'behead',
  'massacre',
  'schoolshooter',
  'pedophile',
  'paedophile',
  'pedo',
  'childporn',
  'cp',
  'molest',
  'infanticide',

  // Vulgarity & explicit sexual terms
  'fuck',
  'fucker',
  'motherfucker',
  'fucking',
  'cunt',
  'bitch',
  'whore',
  'slut',
  'dick',
  'dickhead',
  'cock',
  'cocksucker',
  'pussy',
  'tits',
  'boobs',
  'boobies',
  'asshole',
  'bastard',
  'twat',
  'wanker',
  'porn',
  'porno',
  'pornhub',
  'blowjob',
  'handjob',
  'cumshot',
  'cum',
  'semen',
  'masturbat',
  'ejaculat',
  'dildo',
  'vagina',
  'penis',
  'anal',
  'anus',
  'shit',
  'bullshit',
  'shitty',
  'dipshit',
];

/**
 * Normalizes input string to defeat common leetspeak and obfuscation tricks:
 * e.g., 'n1gg3r' -> 'nigger', 'f u c k' -> 'fuck', 'h!tl3r' -> 'hitler'
 */
function normalizeText(text: string): string {
  let cleaned = text.toLowerCase().trim();

  // Common leetspeak substitutions
  cleaned = cleaned
    .replace(/@/g, 'a')
    .replace(/4/g, 'a')
    .replace(/8/g, 'b')
    .replace(/3/g, 'e')
    .replace(/1/g, 'i')
    .replace(/!/g, 'i')
    .replace(/\|/g, 'i')
    .replace(/0/g, 'o')
    .replace(/5/g, 's')
    .replace(/\$/g, 's')
    .replace(/7/g, 't')
    .replace(/\+/g, 't');

  return cleaned;
}

export interface NameValidationResult {
  isValid: boolean;
  error?: string;
}

// Longer unambiguous offensive terms that should also match when obfuscated/concatenated
const SUBSTRING_BLOCKED_TERMS = BLOCKED_TERMS.filter(
  (t) =>
    t.length >= 5 &&
    !['aryan', 'molest', 'shitty', 'dipshit', 'boobies'].includes(t)
);

/**
 * Checks any free-text input (planet name, custom biome, or Mill Q1-Q5 answers)
 * against profanity, slurs, hate speech, and explicit/abusive language without
 * false positives on normal English words (e.g. "night", "canal", "concept").
 */
export function containsProfanity(input: string): boolean {
  const trimmed = String(input || '').trim();
  if (!trimmed) return false;

  const normalized = normalizeText(trimmed);
  const words = normalized.split(/[^a-z]+/).filter(Boolean);
  const condensed = normalized.replace(/[^a-z]/g, '');

  for (const term of BLOCKED_TERMS) {
    const cleanTerm = term.replace(/[^a-z]/g, '');
    if (!cleanTerm) continue;

    // Exact word-boundary match (catches standalone words and leetspeak words)
    if (words.includes(cleanTerm)) {
      return true;
    }
    const boundaryRegex = new RegExp(`\\b${term.replace(/[-/\\^$*+?.()|[\]{}]/g, '\\$&')}\\b`, 'i');
    if (boundaryRegex.test(normalized)) {
      return true;
    }
  }

  // Defeat spacing obfuscation (e.g. "f u c k", "n 1 g g e r") on short words & unambiguous longer terms
  const spacedSingleLetters = normalized.replace(/\b([a-z])\s+(?=[a-z]\b)/g, '$1');
  if (spacedSingleLetters !== normalized) {
    const collapsedWords = spacedSingleLetters.split(/[^a-z]+/).filter(Boolean);
    for (const term of BLOCKED_TERMS) {
      const cleanTerm = term.replace(/[^a-z]/g, '');
      if (cleanTerm.length >= 4 && collapsedWords.includes(cleanTerm)) {
        return true;
      }
    }
  }

  for (const term of SUBSTRING_BLOCKED_TERMS) {
    const cleanTerm = term.replace(/[^a-z]/g, '');
    if (cleanTerm.length >= 5 && condensed.includes(cleanTerm)) {
      return true;
    }
  }

  return false;
}

/**
 * Validates any free-text user input (custom biome, Mill Q1-Q5 answers, notes).
 */
export function validateUserText(
  text: string,
  fieldLabel = 'your response',
  options?: { required?: boolean; minLength?: number; maxLength?: number }
): NameValidationResult {
  const trimmed = String(text || '').trim();
  const required = options?.required ?? true;
  const minLength = options?.minLength ?? (required ? 2 : 0);
  const maxLength = options?.maxLength ?? 1000;

  if (required && !trimmed) {
    return {
      isValid: false,
      error: `Please enter ${fieldLabel} to continue.`,
    };
  }

  if (trimmed && trimmed.length < minLength) {
    return {
      isValid: false,
      error: `Please provide a slightly longer description for ${fieldLabel} (at least ${minLength} characters).`,
    };
  }

  if (trimmed && trimmed.length > maxLength) {
    return {
      isValid: false,
      error: `${fieldLabel} must not exceed ${maxLength} characters.`,
    };
  }

  if (trimmed && containsProfanity(trimmed)) {
    return {
      isValid: false,
      error:
        'Please keep your planetary descriptions respectful and creative. Inappropriate language, offensive terms, and hate speech are not permitted.',
    };
  }

  return { isValid: true };
}

/**
 * Validates a world name for strict adherence to community standards,
 * politeness, creativity, and elegance.
 */
export function validatePlanetName(name: string): NameValidationResult {
  const trimmed = String(name || '').trim();

  if (!trimmed) {
    return {
      isValid: false,
      error: 'Please enter a name for your planet to begin worldbuilding.',
    };
  }

  if (trimmed.length < 2) {
    return {
      isValid: false,
      error: 'Planet designation must be at least 2 characters long.',
    };
  }

  if (trimmed.length > 36) {
    return {
      isValid: false,
      error: 'Planet designation must not exceed 36 characters.',
    };
  }

  if (containsProfanity(trimmed)) {
    return {
      isValid: false,
      error:
        'Please choose a respectful, creative, and elegant name for your world. Inappropriate language, offensive terms, and hate speech are strictly prohibited.',
    };
  }

  return { isValid: true };
}
