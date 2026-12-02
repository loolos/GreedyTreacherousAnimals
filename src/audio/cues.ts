/**
 * 背景音乐：曲目表 + 「此刻该放哪首」的纯函数（无 DOM，可单测）。
 * 曲目编号对应 GTA_music_prompts.md；文件在 public/assets/music/NN.mp3（96kbps，按需加载）。
 */
import type { StoryEventId } from '../domain/state';
import type { Act, SceneId } from '../domain/types';
import type { Ch1EventId } from '../ch1/script';
import type { Ch1SceneId } from '../ch1/world';

export type TrackId = '01' | '02' | '03' | '04' | '05' | '06' | '07' | '08';

export interface TrackDef {
  readonly file: string;
  /** false = 只放一遍（片尾标题）。 */
  readonly loop: boolean;
  /** 相对音量（0–1），用来把几首响度不一的曲子拉平。 */
  readonly volume: number;
}

export const TRACKS: Readonly<Record<TrackId, TrackDef>> = {
  '01': { file: 'assets/music/01.mp3', loop: true, volume: 0.8 }, // 童话绘本：标题、序章田野
  '02': { file: 'assets/music/02.mp3', loop: false, volume: 0.9 }, // GTA 揭幕：序章片尾、第一章「未完待续」
  '03': { file: 'assets/music/03.mp3', loop: true, volume: 0.7 }, // 小镇白天：大地图闲逛
  '04': { file: 'assets/music/04.mp3', loop: true, volume: 0.75 }, // 黑色侦探爵士：调查、和嫌疑人对话
  '05': { file: 'assets/music/05.mp3', loop: true, volume: 0.75 }, // 潜行：小巷送货
  '06': { file: 'assets/music/06.mp3', loop: true, volume: 0.7 }, // 车库摇滚：对峙、威胁/揍狼
  '07': { file: 'assets/music/07.mp3', loop: true, volume: 0.75 }, // 慵懒波萨诺瓦：兔妈妈的店
  '08': { file: 'assets/music/08.mp3', loop: true, volume: 0.75 }, // 抒情：情感揭示、夜晚的家（目前剧情还没用到）
};

/** 短音效式的剧情提示（约 20 秒，只放一遍）。放的时候场景音乐先让开，放完再回来。 */
export type StingId = '09' | '10' | '11' | '12';

export const STINGS: Readonly<Record<StingId, TrackDef>> = {
  '09': { file: 'assets/music/09.mp3', loop: false, volume: 0.85 }, // 任务失败
  '10': { file: 'assets/music/10.mp3', loop: false, volume: 0.85 }, // 任务完成 / 拿到钱
  '11': { file: 'assets/music/11.mp3', loop: false, volume: 0.85 }, // 发现线索
  '12': { file: 'assets/music/12.mp3', loop: false, volume: 0.85 }, // 惊天反转
};

/** 序章：标题/田野 01；狼在门口 04；第三幕对峙 06；片尾 02。 */
export function prologueCue(s: { readonly scene: SceneId; readonly act: Act; readonly story: StoryEventId | null }): TrackId {
  if (s.act === 'done') return '02';
  if (s.story === 'act3') return '06';
  if (s.scene === 'home' && (s.act !== 1 || s.story === 'act2')) return '04';
  return '01';
}

const CH1_CONFRONT: ReadonlySet<Ch1EventId> = new Set(['alley_deliver', 'alley_wolf_threat', 'alley_wolf_beat', 'bridge_fight']);
const CH1_RABBIT: ReadonlySet<Ch1EventId> = new Set([
  'street_debt', 'street_offer', 'street_carrying', 'street_pay', 'street_done',
]);

/** 第一章：家/小街 03；跟兔妈妈说话 07；茅草屋调查 04；小巷潜行 05；跟狼对峙 06；「未完待续」02。 */
export function ch1Cue(s: { readonly scene: Ch1SceneId; readonly ended: boolean; readonly story: Ch1EventId | null }): TrackId {
  if (s.ended) return '02';
  if (s.story && CH1_CONFRONT.has(s.story)) return '06';
  if (s.story && CH1_RABBIT.has(s.story)) return '07';
  switch (s.scene) {
    case 'alley':
    case 'bridge':
      return '05';
    case 'thatched':
    case 'east_road':
      return '04';
    default:
      return '03';
  }
}
