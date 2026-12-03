/**
 * 角色登记表：一个角色在这里登记一次（占位 emoji、头像表情、默认表情、有没有地图行走图）。
 * 头像文件在 public/assets/characters/<id>/portraits/<表情>.webp，
 * 行走图在 public/assets/characters/<id>/sprites/<north|south|west|east>_<idle|step_left|step_right>.png。
 * 资源解析（src/assets/resolver.ts）和地图占位都从这里读。新角色还要在台词表里加 `speaker.<id>`（中英文）。
 */
export interface CharacterDef {
  /** Shown when the character has no art (or it fails to load). */
  readonly glyph: string;
  /** Portrait expressions that have files. */
  readonly expressions: readonly string[];
  /** Expression used when a requested one is missing (default 'neutral'). */
  readonly defaultExpression?: string;
  /** Has 4-direction map sprites (docs/CHARACTER_ASSET_SPEC.md); otherwise the map shows a portrait token. */
  readonly sprites?: true;
}

export const CHARACTERS = {
  rabbit_mother: {
    glyph: '🐰',
    expressions: [
      'neutral', 'happy', 'smug', 'suspicious', 'surprised', 'thinking', 'worried',
      'dismissive', 'snarl', 'furious', 'intimidating', 'scolding', 'sinister',
    ],
    sprites: true,
  },
  wolf: {
    glyph: '🐺',
    expressions: ['menacing', 'fearful', 'wary', 'gleeful', 'stunned', 'nervous', 'furious'],
    defaultExpression: 'wary',
    sprites: true,
  },
  duck_detective: {
    glyph: '🦆',
    expressions: ['neutral', 'smug', 'thinking', 'suspicious', 'surprised', 'annoyed', 'worried', 'happy'],
    sprites: true,
  },
  duck_roommate: {
    glyph: '🦆',
    expressions: ['neutral', 'happy', 'confused', 'surprised', 'suspicious', 'crying', 'nervous', 'laughing'],
    sprites: true,
  },
  pig_eldest: { glyph: '🐷', expressions: ['neutral', 'angry', 'sad', 'suspicious', 'shocked'], sprites: true },
  pig_second: { glyph: '🐷', expressions: ['neutral', 'sly', 'nervous', 'shocked', 'suspicious'], sprites: true },
  pig_third: { glyph: '🐷', expressions: ['neutral', 'smug', 'angry', 'panicked', 'shocked'], sprites: true },
  /** 猪老爷子（已故）：只在回忆对白里出现。 */
  pig_father: { glyph: '🐷', expressions: ['neutral', 'smitten', 'uneasy'] },
  badger_police: { glyph: '🦡', expressions: ['neutral', 'suspicious', 'alert'], sprites: true },
  weasel: { glyph: '🦦', expressions: ['neutral', 'angry', 'fearful'], sprites: true },
  mouse_townsfolk_m: {
    glyph: '🐭',
    expressions: ['neutral', 'happy', 'surprised', 'nervous', 'suspicious', 'scared'],
    sprites: true,
  },
  mouse_townsfolk_f: {
    glyph: '🐭',
    expressions: ['neutral', 'laughing', 'surprised', 'nervous', 'angry', 'scared'],
    sprites: true,
  },
  boar_worker: {
    glyph: '🐗',
    expressions: ['neutral', 'laughing', 'surprised', 'nervous', 'angry', 'thinking'],
    sprites: true,
  },
  pigeon: { glyph: '🐦', expressions: ['neutral', 'laughing', 'surprised', 'nervous', 'angry', 'thinking'], sprites: true },
  /** 猫小姐：第 3 天交出首饰、开门露面后才显示头像（作者 2026-12-02）；之前对话里只显示剪影 `woman`。 */
  cat_lady: { glyph: '🐈‍⬛', expressions: ['neutral', 'sad', 'smug', 'wary', 'cold'] },
} as const satisfies Readonly<Record<string, CharacterDef>>;

export type CharacterId = keyof typeof CHARACTERS;

export const CHARACTER_IDS = Object.keys(CHARACTERS) as CharacterId[];

/** The registry entry, widened (handy when the id is only known as a string). */
export const characterDef = (id: string): CharacterDef | undefined => (CHARACTERS as Record<string, CharacterDef>)[id];
