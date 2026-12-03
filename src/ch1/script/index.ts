/**
 * 第一章的对白与演出，逐句对应 docs/CH1_OPENING_SCRIPT.md。
 * 改台词请改 src/ch1/text.ts；改顺序、说话人、表情、分支请改这里（按天分文件）：
 * - types.ts     物品、说话人、剧情旗标、步骤、事件 ID 的类型
 * - speakers.ts  台词简写（duck('smug', id) 等）
 * - balance.ts   价钱、报酬、时间余量
 * - day1.ts / day2.ts / night.ts / kite.ts / day3.ts / epilogue.ts  各段剧情
 * 新事件：先在 types.ts 的 Ch1EventId 里加 ID，再写进对应那天的表；漏写、重名都会被类型检查或单元测试拦下。
 */
import type { Ch1EventId, Sequence } from './types';
import { DAY1_SEQUENCES } from './day1';
import { DAY2_SEQUENCES } from './day2';
import { NIGHT_SEQUENCES } from './night';
import { KITE_SEQUENCES } from './kite';
import { DAY3_SEQUENCES } from './day3';
import { EPILOGUE_SEQUENCES } from './epilogue';

export * from './types';
export * from './balance';

/** Every part of the chapter, in story order (a unit test checks no event id appears in two parts). */
export const CH1_SEQUENCE_PARTS: readonly Readonly<Partial<Record<Ch1EventId, Sequence>>>[] = [
  DAY1_SEQUENCES,
  DAY2_SEQUENCES,
  NIGHT_SEQUENCES,
  KITE_SEQUENCES,
  DAY3_SEQUENCES,
  EPILOGUE_SEQUENCES,
];

export const CH1_SEQUENCES: Readonly<Record<Ch1EventId, Sequence>> = {
  ...DAY1_SEQUENCES,
  ...DAY2_SEQUENCES,
  ...NIGHT_SEQUENCES,
  ...KITE_SEQUENCES,
  ...DAY3_SEQUENCES,
  ...EPILOGUE_SEQUENCES,
};
