/**
 * Logical asset id → URL, with fallback (GAME_DESIGN §10A).
 * Formal art and placeholders share the same logical id; swapping files never touches story logic.
 * Anything not listed here is treated as Missing and rendered as a placeholder — never a broken image.
 */

const RABBIT_EXPRESSIONS = [
  'neutral', 'happy', 'smug', 'suspicious', 'surprised', 'thinking', 'worried',
  'dismissive', 'snarl', 'furious', 'intimidating', 'scolding', 'sinister',
] as const;
const WOLF_EXPRESSIONS = ['menacing', 'fearful', 'wary'] as const;

/** Files that exist under public/ (status Draft in docs/ASSET_INDEX.md). Paths are relative to BASE_URL. */
export const ASSET_FILES: Readonly<Record<string, string>> = {
  ...Object.fromEntries(
    RABBIT_EXPRESSIONS.map((e) => [`rabbit_mother.portraits.${e}`, `assets/characters/rabbit_mother/portraits/${e}.webp`]),
  ),
  ...Object.fromEntries(
    WOLF_EXPRESSIONS.map((e) => [`wolf.portraits.${e}`, `assets/characters/wolf/portraits/${e}.webp`]),
  ),
  'prologue.rabbit_wolf_confrontation': 'assets/story/prologue/rabbit_wolf_confrontation.webp',
};

/** Default expression used when a requested one is missing. */
export const DEFAULT_EXPRESSION: Readonly<Record<string, string>> = {
  rabbit_mother: 'neutral',
  wolf: 'wary',
};

/** Placeholder glyphs for characters / items without art. */
export const PLACEHOLDER_GLYPH: Readonly<Record<string, string>> = {
  rabbit_mother: '🐰',
  wolf: '🐺',
  'item.carrot': '🥕',
  'item.hallucinogenic_carrot': '🥕',
};

export function baseUrl(): string {
  // import.meta.env is undefined outside Vite (e.g. plain node); default to root.
  const env = (import.meta as unknown as { env?: { BASE_URL?: string } }).env;
  return env?.BASE_URL ?? '/';
}

/** URL for a logical asset id, or null if the asset is missing. */
export function resolveAsset(id: string): string | null {
  const file = ASSET_FILES[id];
  return file ? `${baseUrl()}${file}` : null;
}

export interface ResolvedPortrait {
  /** Candidate URLs in order of preference (requested expression, then default). May be empty. */
  readonly urls: readonly string[];
  /** Always available: shown if every URL is missing or fails to load. */
  readonly glyph: string;
}

export function resolvePortrait(character: string, expression?: string): ResolvedPortrait {
  const ids = [
    expression ? `${character}.portraits.${expression}` : null,
    `${character}.portraits.${DEFAULT_EXPRESSION[character] ?? 'neutral'}`,
  ];
  const urls = [...new Set(ids.map((id) => (id ? resolveAsset(id) : null)).filter((u): u is string => !!u))];
  return { urls, glyph: PLACEHOLDER_GLYPH[character] ?? '❔' };
}
