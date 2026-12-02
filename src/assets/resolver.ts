/**
 * Logical asset id → URL, with fallback (GAME_DESIGN §10A).
 * Formal art and placeholders share the same logical id; swapping files never touches story logic.
 * Anything not listed here is treated as Missing and rendered as a placeholder — never a broken image.
 */

const RABBIT_EXPRESSIONS = [
  'neutral', 'happy', 'smug', 'suspicious', 'surprised', 'thinking', 'worried',
  'dismissive', 'snarl', 'furious', 'intimidating', 'scolding', 'sinister',
] as const;
const WOLF_EXPRESSIONS = ['menacing', 'fearful', 'wary', 'gleeful', 'stunned', 'nervous', 'furious'] as const;
const DUCK_EXPRESSIONS = [
  'neutral', 'smug', 'thinking', 'suspicious', 'surprised', 'annoyed', 'worried', 'happy',
] as const;
const PIG_ELDEST_EXPRESSIONS = ['neutral', 'angry', 'sad', 'suspicious', 'shocked'] as const;
const PIG_SECOND_EXPRESSIONS = ['neutral', 'sly', 'nervous', 'shocked', 'suspicious'] as const;
const PIG_THIRD_EXPRESSIONS = ['neutral', 'smug', 'angry', 'panicked', 'shocked'] as const;
/** 猪老爷子（已故）：只在回忆对白里出现。 */
const PIG_FATHER_EXPRESSIONS = ['neutral', 'smitten', 'uneasy'] as const;
const BADGER_POLICE_EXPRESSIONS = ['neutral', 'suspicious', 'alert'] as const;
const WEASEL_EXPRESSIONS = ['neutral', 'angry', 'fearful'] as const;
const MOUSE_TOWNSFOLK_M_EXPRESSIONS = ['neutral', 'happy', 'surprised', 'nervous', 'suspicious', 'scared'] as const;
const MOUSE_TOWNSFOLK_F_EXPRESSIONS = ['neutral', 'laughing', 'surprised', 'nervous', 'angry', 'scared'] as const;
const BOAR_WORKER_EXPRESSIONS = ['neutral', 'laughing', 'surprised', 'nervous', 'angry', 'thinking'] as const;
const PIGEON_EXPRESSIONS = ['neutral', 'laughing', 'surprised', 'nervous', 'angry', 'thinking'] as const;
const DUCK_ROOMMATE_EXPRESSIONS = [
  'neutral', 'happy', 'confused', 'surprised', 'suspicious', 'crying', 'nervous', 'laughing',
] as const;
/** 猫小姐：第 3 天交出首饰、开门露面后才显示头像（作者 2026-12-02）；之前对话里只显示剪影 `woman`。 */
const CAT_LADY_EXPRESSIONS = ['neutral', 'sad', 'smug', 'wary', 'cold'] as const;
const SPRITE_DIRECTIONS = ['north', 'south', 'west', 'east'] as const;
export const SPRITE_FRAMES = ['idle', 'step_left', 'step_right'] as const;
export type SpriteFrame = (typeof SPRITE_FRAMES)[number];
/** Characters with 4-direction map sprites (docs/CHARACTER_ASSET_SPEC.md). Others fall back to a portrait token. */
const SPRITE_CHARACTERS = [
  'rabbit_mother', 'wolf', 'duck_detective', 'duck_roommate', 'pig_eldest', 'pig_second', 'pig_third', 'badger_police', 'weasel',
  'mouse_townsfolk_m', 'mouse_townsfolk_f', 'boar_worker', 'pigeon',
] as const;

/** Files that exist under public/ (status Draft in docs/ASSET_INDEX.md). Paths are relative to BASE_URL. */
export const ASSET_FILES: Readonly<Record<string, string>> = {
  ...Object.fromEntries(
    RABBIT_EXPRESSIONS.map((e) => [`rabbit_mother.portraits.${e}`, `assets/characters/rabbit_mother/portraits/${e}.webp`]),
  ),
  ...Object.fromEntries(
    WOLF_EXPRESSIONS.map((e) => [`wolf.portraits.${e}`, `assets/characters/wolf/portraits/${e}.webp`]),
  ),
  ...Object.fromEntries(
    DUCK_EXPRESSIONS.map((e) => [
      `duck_detective.portraits.${e}`,
      `assets/characters/duck_detective/portraits/${e}.webp`,
    ]),
  ),
  ...Object.fromEntries(
    BADGER_POLICE_EXPRESSIONS.map((e) => [
      `badger_police.portraits.${e}`,
      `assets/characters/badger_police/portraits/${e}.webp`,
    ]),
  ),
  ...Object.fromEntries(
    MOUSE_TOWNSFOLK_M_EXPRESSIONS.map((e) => [`mouse_townsfolk_m.portraits.${e}`, `assets/characters/mouse_townsfolk_m/portraits/${e}.webp`]),
  ),
  ...Object.fromEntries(
    MOUSE_TOWNSFOLK_F_EXPRESSIONS.map((e) => [`mouse_townsfolk_f.portraits.${e}`, `assets/characters/mouse_townsfolk_f/portraits/${e}.webp`]),
  ),
  ...Object.fromEntries(
    BOAR_WORKER_EXPRESSIONS.map((e) => [`boar_worker.portraits.${e}`, `assets/characters/boar_worker/portraits/${e}.webp`]),
  ),
  ...Object.fromEntries(
    PIGEON_EXPRESSIONS.map((e) => [`pigeon.portraits.${e}`, `assets/characters/pigeon/portraits/${e}.webp`]),
  ),
  ...Object.fromEntries(
    CAT_LADY_EXPRESSIONS.map((e) => [`cat_lady.portraits.${e}`, `assets/characters/cat_lady/portraits/${e}.webp`]),
  ),
  ...Object.fromEntries(
    WEASEL_EXPRESSIONS.map((e) => [`weasel.portraits.${e}`, `assets/characters/weasel/portraits/${e}.webp`]),
  ),
  ...Object.fromEntries(
    PIG_THIRD_EXPRESSIONS.map((e) => [`pig_third.portraits.${e}`, `assets/characters/pig_third/portraits/${e}.webp`]),
  ),
  ...Object.fromEntries(
    PIG_SECOND_EXPRESSIONS.map((e) => [`pig_second.portraits.${e}`, `assets/characters/pig_second/portraits/${e}.webp`]),
  ),
  ...Object.fromEntries(
    PIG_FATHER_EXPRESSIONS.map((e) => [`pig_father.portraits.${e}`, `assets/characters/pig_father/portraits/${e}.webp`]),
  ),
  ...Object.fromEntries(
    PIG_ELDEST_EXPRESSIONS.map((e) => [`pig_eldest.portraits.${e}`, `assets/characters/pig_eldest/portraits/${e}.webp`]),
  ),
  ...Object.fromEntries(
    DUCK_ROOMMATE_EXPRESSIONS.map((e) => [
      `duck_roommate.portraits.${e}`,
      `assets/characters/duck_roommate/portraits/${e}.webp`,
    ]),
  ),
  ...Object.fromEntries(
    SPRITE_CHARACTERS.flatMap((c) =>
      SPRITE_DIRECTIONS.flatMap((d) =>
        SPRITE_FRAMES.map((f) => [`${c}.sprites.${d}_${f}`, `assets/characters/${c}/sprites/${d}_${f}.png`]),
      ),
    ),
  ),
  'prologue.rabbit_wolf_confrontation': 'assets/story/prologue/rabbit_wolf_confrontation.webp',
  /** 第一章「谁的地盘」：桥洞里鸭子把狼和黄鼠狼揍趴（16:9）。 */
  'ch1.bridge_beatdown': 'assets/story/ch1/bridge_beatdown.webp',
  /** 第一章：砖头屋书房里的旧全家福（3:4），老大站在一边，长得不像父亲。 */
  'ch1.pig_family_photo': 'assets/story/ch1/pig_family_photo.webp',
  /** 第一章回忆：拿「药」换遗嘱（16:9）。留给对质老三或章末揭晓时用，不能提前给玩家看。 */
  'ch1.flashback_will': 'assets/story/ch1/flashback_will.webp',
  /** 第一章回忆：大半夜在出租屋门前，老爷子把猪妈妈的首饰盒送给猫小姐（16:9）。第 3 天交首饰时猫小姐回忆起来。 */
  'ch1.flashback_jewelry': 'assets/story/ch1/flashback_jewelry.webp',
  /** 第一章章末：狼一口气吹散茅草屋，灌木上挂着带红印的借条（16:9，伏笔）。 */
  'ch1.ending_blow': 'assets/story/ch1/ending_blow.webp',
  /** 第一章章末：狼暴怒砸烂木头屋，老大老二逃向砖屋，老三在门口招手（16:9）。 */
  'ch1.ending_smash': 'assets/story/ch1/ending_smash.webp',
  /** 第一章章末：狼瘫坐在砖屋前，老爷子那份借据糊在他脸上，三兄弟在窗后大笑（16:9）。 */
  'ch1.ending_brick': 'assets/story/ch1/ending_brick.webp',
  /** Start screen art (16:9 storybook watercolor). */
  'cover.fairytale': 'assets/story/covers/cover_fairytale.webp',
  /** Prologue ending reveal (3:4 noir poster grid of the cast). */
  'cover.gta_grid': 'assets/story/covers/cover_gta_grid.webp',
};

/** Default expression used when a requested one is missing. */
export const DEFAULT_EXPRESSION: Readonly<Record<string, string>> = {
  rabbit_mother: 'neutral',
  wolf: 'wary',
  duck_detective: 'neutral',
};

/** Placeholder glyphs for characters / items without art. */
export const PLACEHOLDER_GLYPH: Readonly<Record<string, string>> = {
  rabbit_mother: '🐰',
  wolf: '🐺',
  duck_detective: '🦆',
  /** 第一章的神秘小姐：本章不做头像，对话里只显示剪影。 */
  woman: '👤',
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

/** Map facing (up/down/left/right) → sprite direction name (north/south/west/east). */
const FACING_TO_DIRECTION: Readonly<Record<string, string>> = {
  up: 'north',
  down: 'south',
  left: 'west',
  right: 'east',
};

/**
 * URL for a map sprite frame, or null if the character has no sprite for that facing.
 * A missing walk frame falls back to the idle frame of the same direction.
 */
export function resolveSprite(character: string, facing: string, frame: SpriteFrame = 'idle'): string | null {
  const dir = FACING_TO_DIRECTION[facing];
  if (!dir) return null;
  return resolveAsset(`${character}.sprites.${dir}_${frame}`) ?? resolveAsset(`${character}.sprites.${dir}_idle`);
}

/** Every sprite URL of a character, for preloading so frame swaps never flash. */
export function spriteUrls(character: string): string[] {
  return Object.keys(FACING_TO_DIRECTION).flatMap((f) =>
    SPRITE_FRAMES.map((fr) => resolveSprite(character, f, fr)).filter((u): u is string => !!u),
  );
}
