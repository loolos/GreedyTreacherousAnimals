/**
 * 背景音乐：曲目表 + 「此刻该放哪首」的纯函数（无 DOM，可单测）。
 * 曲目编号对应 GTA_music_prompts.md；文件在 public/assets/music/NN.mp3（96kbps，按需加载）。
 */
import type { StoryEventId } from '../domain/state';
import type { Act, SceneId } from '../domain/types';
import type { Ch1EventId } from '../ch1/script';
import type { Ch1SceneId } from '../ch1/world';

/** 「此刻是什么氛围」：每个氛围对应一个曲池（见 POOLS）。编号沿用主题曲的编号。 */
export type CueId = '01' | '02' | '03' | '04' | '05' | '06' | '07' | '08';

export interface TrackDef {
  readonly file: string;
  /** false = 只放一遍（片尾标题）；true = 场景音乐，放完会接着轮换下一首（环境音则是原地循环）。 */
  readonly loop: boolean;
  /** 相对音量（0–1），用来把几首响度不一的曲子拉平。 */
  readonly volume: number;
}

export interface SongDef extends TrackDef {
  /** 轮到这首时连放几遍再换下一首（Ninja Adventure 的曲子都很短）。默认 1。 */
  readonly plays?: number;
}

/**
 * 所有背景曲。01–08 是我们自己的主题曲；na-* 来自 Ninja Adventure 素材包（CC0，见 music/CREDITS.txt），
 * 转码时已经把响度拉到 -16 LUFS。
 */
export const SONGS = {
  // 童话绘本：标题、序章田野。从片头一直循环到兔妈妈回家碰见狼，中间不停、不换曲（作者 2026-12-03）。
  '01': { file: 'assets/music/01.mp3', loop: true, volume: 0.8, plays: Infinity },
  '02': { file: 'assets/music/02.mp3', loop: false, volume: 0.9 }, // GTA 揭幕：序章片尾、第一章「第一章完」
  '03': { file: 'assets/music/03.mp3', loop: true, volume: 0.7 }, // 小镇白天：大地图闲逛
  '04': { file: 'assets/music/04.mp3', loop: true, volume: 0.75 }, // 黑色侦探爵士：调查、和嫌疑人对话
  '05': { file: 'assets/music/05.mp3', loop: true, volume: 0.75, plays: 2 }, // 潜行：小巷送货
  '06': { file: 'assets/music/06.mp3', loop: true, volume: 0.7, plays: 2 }, // 车库摇滚：对峙、威胁/揍狼
  '07': { file: 'assets/music/07.mp3', loop: true, volume: 0.75 }, // 慵懒波萨诺瓦：兔妈妈的店
  '08': { file: 'assets/music/08.mp3', loop: true, volume: 0.75 }, // 抒情：情感揭示、夜晚的家（目前剧情还没用到）
  // na-peaceful / na-sunny 原本在 01 曲池里轮换，现在序章田野只放 01，暂时没用到。
  'na-peaceful': { file: 'assets/music/na-peaceful.mp3', loop: true, volume: 0.7, plays: 2 },
  'na-sunny': { file: 'assets/music/na-sunny.mp3', loop: true, volume: 0.7 },
  'na-calm-village': { file: 'assets/music/na-calm-village.mp3', loop: true, volume: 0.7 },
  'na-village': { file: 'assets/music/na-village.mp3', loop: true, volume: 0.7, plays: 2 },
  'na-mystical': { file: 'assets/music/na-mystical.mp3', loop: true, volume: 0.7, plays: 2 },
  'na-lost-village': { file: 'assets/music/na-lost-village.mp3', loop: true, volume: 0.7, plays: 2 },
  'na-tension': { file: 'assets/music/na-tension.mp3', loop: true, volume: 0.7, plays: 3 },
  'na-cave': { file: 'assets/music/na-cave.mp3', loop: true, volume: 0.7, plays: 2 },
  'na-fight': { file: 'assets/music/na-fight.mp3', loop: true, volume: 0.7, plays: 3 },
  'na-chill': { file: 'assets/music/na-chill.mp3', loop: true, volume: 0.7, plays: 2 },
  'na-good-time': { file: 'assets/music/na-good-time.mp3', loop: true, volume: 0.7, plays: 2 },
} as const satisfies Record<string, SongDef>;

export type SongId = keyof typeof SONGS;

/**
 * 每个氛围的曲池。第一次进入这个氛围先放第一首（主题曲），之后随机轮换，不会连着放同一首；
 * 两首之间停 GAP_MS，只留环境音。只有一首且 loop=false 的（片尾）就只放一遍。
 */
export const POOLS: Readonly<Record<CueId, readonly SongId[]>> = {
  '01': ['01'],
  '02': ['02'],
  '03': ['03', 'na-calm-village', 'na-village'],
  '04': ['04', 'na-mystical', 'na-lost-village'],
  '05': ['05', 'na-tension', 'na-cave'],
  '06': ['06', 'na-fight'],
  '07': ['07', 'na-chill', 'na-good-time'],
  '08': ['08'],
};

/** 环境音（两首曲子之间的空档里才放）。 */
export type AmbientId = 'wind' | 'river';

export const AMBIENTS: Readonly<Record<AmbientId, TrackDef>> = {
  wind: { file: 'assets/ambient/wind.mp3', loop: true, volume: 0.6 },
  river: { file: 'assets/ambient/river.mp3', loop: true, volume: 0.6 },
};

/** 短音效式的剧情提示（约 20 秒，只放一遍）。放的时候场景音乐先让开，放完再回来。 */
export type StingId = '09' | '10' | '11' | '12';

export const STINGS: Readonly<Record<StingId, TrackDef>> = {
  '09': { file: 'assets/music/09.mp3', loop: false, volume: 0.85 }, // 任务失败
  '10': { file: 'assets/music/10.mp3', loop: false, volume: 0.85 }, // 任务完成 / 拿到钱
  '11': { file: 'assets/music/11.mp3', loop: false, volume: 0.85 }, // 发现线索
  '12': { file: 'assets/music/12.mp3', loop: false, volume: 0.85 }, // 惊天反转
};

/** 序章：标题/田野 01（片头和采胡萝卜同一段、不间断）；狼在门口 04；第三幕对峙 06；片尾 02。 */
export function prologueCue(s: { readonly scene: SceneId; readonly act: Act; readonly story: StoryEventId | null }): CueId {
  if (s.act === 'done') return '02';
  if (s.story === 'act3') return '06';
  if (s.scene === 'home' && (s.act !== 1 || s.story === 'act2')) return '04';
  return '01';
}

const CH1_CONFRONT: ReadonlySet<Ch1EventId> = new Set(['alley_deliver', 'alley_wolf_threat', 'alley_wolf_beat', 'bridge_fight', 'd2_wolf_scene']);
const CH1_RABBIT: ReadonlySet<Ch1EventId> = new Set([
  'street_debt', 'street_offer', 'street_carrying', 'street_pay', 'street_done',
]);

/** 第一章：家/小街 03；跟兔妈妈说话 07；茅草屋调查 04；小巷潜行 05；跟狼对峙 06；「第一章完」02。 */
export function ch1Cue(s: { readonly scene: Ch1SceneId; readonly ended: boolean; readonly story: Ch1EventId | null }): CueId {
  if (s.ended) return '02';
  if (s.story && CH1_CONFRONT.has(s.story)) return '06';
  if (s.story && CH1_RABBIT.has(s.story)) return '07';
  switch (s.scene) {
    case 'alley':
    case 'bridge':
    case 'study':
      return '05';
    case 'woodroom':
      return '04';
    case 'thatched':
      return '04';
    default:
      return '03';
  }
}

/** 序章环境音：户外都是风声。 */
export function prologueAmbient(_scene: SceneId): AmbientId | null {
  return 'wind';
}

/** 第一章环境音：室内安静；街上、小巷有风；桥洞下是流水。 */
export function ch1Ambient(scene: Ch1SceneId): AmbientId | null {
  switch (scene) {
    case 'bridge':
      return 'river';
    case 'street':
    case 'alley':
      return 'wind';
    default:
      return null;
  }
}
