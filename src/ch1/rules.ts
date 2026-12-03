/**
 * 第一章试玩段的纯规则（无 React / DOM）：移动、出口、交互、自动触发、剧情效果和回合制潜行。
 */
import { DIR_DELTA, addPos, dirBetween, posEq } from '../domain/types';
import type { Dir, Pos } from '../domain/types';
import type { Ch1EventId, FlagKey, ItemId, JobState, Step } from './script';
import { DEBT } from './script';
import type { Ch1TextId } from './text';
import { BRAWL_ITEMS, type BrawlId, type BrawlItem, type BrawlSetup } from './brawl';
import {
  ALLEY_PATROLS,
  NIGHT_PATROLS,
  YARD_PATROLS,
  STUDY_PATROLS,
  CH1_MAPS,
  CH1_START,
  CH1_WALKABLE,
  NPCS,
  VISION_RANGE,
  type Ch1Map,
  type Ch1Object,
  type Ch1SceneId,
  type CharacterId,
  type NpcPlacement,
  type PatrolDef,
} from './world';

export interface Ch1State {
  readonly scene: Ch1SceneId;
  readonly pos: Pos;
  readonly facing: Dir;
  readonly flags: Readonly<Partial<Record<FlagKey, string>>>;
  readonly acorns: number;
  readonly items: readonly ItemId[];
  /** Turns taken inside the current stealth area (drives patrol positions). */
  readonly tick: number;
  /** Steps of warmth the medicine has left during 「汤要凉了」 (null when not carrying it). */
  readonly heat: number | null;
  readonly ended: boolean;
}

export type Ch1Command =
  | { readonly type: 'step'; readonly dir: Dir }
  | { readonly type: 'wait' }
  | { readonly type: 'interact'; readonly target: string }
  | { readonly type: 'buy'; readonly item: BrawlItem };

export type Ch1Effect =
  | { readonly type: 'moved' }
  | { readonly type: 'bumped' }
  | { readonly type: 'sceneChanged'; readonly to: Ch1SceneId }
  | { readonly type: 'story'; readonly id: Ch1EventId }
  | { readonly type: 'caught' }
  | { readonly type: 'cooled' }
  | { readonly type: 'shop' }
  | { readonly type: 'bought'; readonly item: BrawlItem }
  | { readonly type: 'rejected'; readonly reason: string };

export interface Ch1Result {
  readonly state: Ch1State;
  readonly effects: readonly Ch1Effect[];
}

export const START_ACORNS = 5;

export function newCh1Game(): Ch1State {
  return {
    scene: CH1_START.scene,
    pos: CH1_START.pos,
    facing: CH1_START.facing,
    flags: {},
    acorns: START_ACORNS,
    items: [],
    tick: 0,
    heat: null,
    ended: false,
  };
}

export const job = (s: Ch1State): JobState | undefined => s.flags['job.goods_01'] as JobState | undefined;
export const carryingGoods = (s: Ch1State): boolean => job(s) === 'accepted' && s.items.includes('goods');
export const caseAccepted = (s: Ch1State): boolean => s.flags['ch1.case_accepted'] === 'yes';
export const errand = (s: Ch1State): JobState | undefined => s.flags['job.errand_01'] as JobState | undefined;
export const carryingMedicine = (s: Ch1State): boolean => errand(s) === 'accepted' && s.items.includes('medicine');
/** Which day of chapter 1 it is (sleeping in the duck's bed moves it on). */
export const day = (s: Ch1State): number => Number(s.flags['ch1.day'] ?? '1');
/** 第 2 天晚上：拆穿老三之后天黑，直到睡觉。 */
export const isNight = (s: Ch1State): boolean => day(s) === 2 && s.flags['ch1.d2.night'] === 'yes';
/** 夜里还没在小楼窗下偷听到：北街有獾巡夜，要潜行。 */
export const nightStealth = (s: Ch1State): boolean => isNight(s) && s.flags['ch1.d2.overheard'] !== 'yes';
/** Day 2 can end once the lady has been met, 老三 has been asked about her, and the night visit is done. */
export const day2Done = (s: Ch1State): boolean =>
  s.flags['ch1.d2.met_lady'] === 'yes' && s.flags['ch1.d2.third_confronted'] === 'yes' && s.flags['ch1.d2.overheard'] === 'yes';
/** JOB_KITE_01「风筝挂树上了」. */
export const kiteJob = (s: Ch1State): JobState | undefined => s.flags['job.kite_01'] as JobState | undefined;
/** 第 2 天夜里，偷听完以后（可以去偷首饰、摸进书房）。 */
export const nightFree = (s: Ch1State): boolean => isNight(s) && s.flags['ch1.d2.overheard'] === 'yes';
/** 死因隐藏分支的四条线索：老三送的药、猫小姐的老三秘密、书房的空油纸、兔妈妈的话。 */
export const deathCluesFound = (s: Ch1State): boolean =>
  !!s.flags['ch1.clue.death_mistake'] && !!s.flags['ch1.clue.brothers_deal'] && !!s.flags['ch1.clue.wrappers'] && !!s.flags['ch1.clue.rabbit_carrots'];
/** CH1_SIDE_02「叫老头子回家吃饭」. */
export const dinner = (s: Ch1State): string | undefined => s.flags['side.dinner'];
/** Day 1 can end (go to bed) once both younger brothers have been visited. */
export const day1Done = (s: Ch1State): boolean => s.flags['ch1.met_second'] === 'yes' && s.flags['ch1.met_third'] === 'yes';
/** The medicine went cold before it reached 猪老大. */
export const medicineCold = (s: Ch1State): boolean => carryingMedicine(s) && (s.heat ?? 0) <= 0;
/** A pass-or-retry challenge is running (stealth or the timed errand); 「重来」 returns to its start. */
export const trialActive = (s: Ch1State): boolean => stealthActive(s) || carryingMedicine(s);

/** Spare steps on top of the shortest route; the weasel costs more than this, the detour less. */
export const ERRAND_SLACK = 3;

const npcPos = (id: NpcPlacement['id']): Pos => NPCS.find((n) => n.id === id)!.pos;

/** Shortest walk from here (in the 猪家宅地) to standing next to 猪老大, plus the slack. */
export function errandBudget(s: Ch1State): number {
  const toPig = findCh1Path({ ...s, scene: 'thatched' }, npcPos('pig_eldest'), true)?.length ?? 0;
  return toPig + ERRAND_SLACK;
}

// —— shop & fights ——

/** 兔妈妈杂货店 prices (acorns). Each item is single-use in a fight; one of each can be carried. */
export const SHOP_PRICES: Readonly<Record<BrawlItem, number>> = { cake: 5, coffee: 8, chili: 6, slingshot: 12 };

export type ClearState = 'offered' | 'accepted' | 'cleared' | 'done';
export const clearJob = (s: Ch1State): ClearState | undefined => s.flags['job.clear_01'] as ClearState | undefined;

export function canBuy(s: Ch1State, item: BrawlItem): boolean {
  return !s.items.includes(item) && s.acorns >= SHOP_PRICES[item];
}

const isBrawlItem = (i: ItemId): i is BrawlItem => (BRAWL_ITEMS as readonly string[]).includes(i);

/** Who stands where when a fight starts. The wolf's nerve depends on how he was made to pay. */
export function brawlSetup(s: Ch1State, id: BrawlId): BrawlSetup {
  const items = s.items.filter(isBrawlItem);
  if (id === 'wolf_alley') {
    const wolf = npcPos('wolf');
    return {
      id,
      duck: s.pos,
      facing: dirBetween(s.pos, wolf),
      foes: [{ id: 'wolf', kind: 'wolf', pos: wolf, facing: dirBetween(wolf, s.pos), nerve: 2 }],
      items,
    };
  }
  if (id === 'weasel_yard') {
    const w = npcPos('weasel');
    // 从北边绕过来的话，开打时鸭子被拽回大路上（场地从大路那一行开始）。
    const duck = { x: s.pos.x, y: Math.max(4, s.pos.y) };
    return {
      id,
      duck,
      facing: dirBetween(duck, w),
      foes: [{ id: 'weasel', kind: 'weasel', pos: w, facing: dirBetween(w, s.pos), nerve: 2 }],
      items,
    };
  }
  const collect = s.flags['job.goods_01.collect'];
  const wolfNerve = collect === 'threat' ? 3 : collect === 'beat' ? 1 : 2;
  return {
    id,
    duck: { x: 4, y: 1 },
    facing: 'down',
    foes: [
      { id: 'weasel', kind: 'weasel', pos: { x: 2, y: 3 }, facing: 'up', nerve: 2 },
      { id: 'wolf', kind: 'wolf', pos: { x: 6, y: 4 }, facing: 'up', nerve: wolfNerve },
    ],
    items,
  };
}

// —— NPCs & patrols ——

/** 天黑以后回家的人：镇上的路人、狼，还有猪家三兄弟（老三出门去了小楼）。 */
const NIGHT_AWAY: ReadonlySet<NpcPlacement['id']> = new Set<NpcPlacement['id']>([
  'mouse_m', 'mouse_m_home', 'mouse_f', 'rabbit', 'boar', 'pigeon', 'wolf_town', 'pig_eldest', 'pig_second', 'pig_third',
]);

export function npcVisible(npc: NpcPlacement, s: Ch1State): boolean {
  if (isNight(s) && NIGHT_AWAY.has(npc.id)) return false;
  // 货一送到，狼就揣着货去找黄鼠狼了（之后在桥洞）。
  if (npc.id === 'wolf') return job(s) === 'accepted';
  // After 「谁的地盘」 the weasel has left this part of town.
  // 送汤路上必定拦路，做没做「谁的地盘」都一样（作者 2026-12-02）。
  if (npc.id === 'weasel') return carryingMedicine(s) && !s.flags['ch1.weasel_beaten'];
  // 第 2 天：狼在猪家院里闹完，被轰到镇子西头（他在别处有事时不在）。
  // 尾声：狼揣着借据在院里，等着明天进城告状。
  if (npc.id === 'wolf_epi') return !!s.flags['ch1.epilogue'];
  if (npc.id === 'wolf_yard') return day(s) === 2 && !s.flags['ch1.d2.wolf_scene'];
  if (npc.id === 'wolf_town') {
    return day(s) === 2 && s.flags['ch1.d2.wolf_scene'] === 'yes' && !npcVisible(NPCS.find((n) => n.id === 'wolf')!, s) && clearJob(s) !== 'accepted';
  }
  // 桥洞里的两个一直等在那儿，直到被打跑。
  if (npc.id === 'weasel_bridge' || npc.id === 'wolf_bridge') return clearJob(s) === 'accepted';
  // 镇上的路人第 2 天才出来；田鼠大叔被叫回家吃饭之后就不在了。
  if (npc.id === 'mouse_m') return day(s) >= 2 && dinner(s) !== 'fetched' && dinner(s) !== 'done';
  if (npc.id === 'mouse_m_home') return day(s) >= 2 && (dinner(s) === 'fetched' || dinner(s) === 'done');
  if (npc.id === 'mouse_f' || npc.id === 'boar' || npc.id === 'pigeon') return day(s) >= 2;
  return true;
}

export const npcsIn = (s: Ch1State): NpcPlacement[] =>
  NPCS.filter((n) => n.scene === s.scene && npcVisible(n, s));

/** Expanded ping-pong route: w0 → … → w1 → … back (endpoints not repeated). */
export function patrolRoute(def: PatrolDef): Pos[] {
  const out: Pos[] = [];
  const pts = def.waypoints;
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i]!;
    const b = pts[i + 1]!;
    const n = Math.abs(b.x - a.x) + Math.abs(b.y - a.y);
    const sx = Math.sign(b.x - a.x);
    const sy = Math.sign(b.y - a.y);
    for (let k = 0; k < n; k++) out.push({ x: a.x + sx * k, y: a.y + sy * k });
  }
  out.push(pts[pts.length - 1]!);
  if (def.once) return out;
  const back = out.slice(1, -1).reverse();
  return [...out, ...back];
}

/** The seed of the current night tail (redrawn on every attempt by the controller; 0 when unset). */
export const tailSeed = (s: Ch1State): number => Number(s.flags['ch1.d2.tail_seed'] ?? '0') || 0;

/** Small deterministic PRNG (mulberry32), so a seed always replays the same walk. */
function prng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const TURN_LEFT: Readonly<Record<Dir, Dir>> = { up: 'left', left: 'down', down: 'right', right: 'up' };
const REVERSE: Readonly<Record<Dir, Dir>> = { up: 'down', down: 'up', left: 'right', right: 'left' };

interface PatrolStep {
  readonly pos: Pos;
  readonly facing: Dir;
}

/**
 * 老三 sneaking to the rental (作者 2026-12-02: 步伐更随机、不好预测). From the seed: how far west the detour
 * goes (±1 around the drawn waypoint), and at each tile a chance to dawdle, or to stop and then glance back
 * or to one side for 1–2 turns. A glance always follows a one-turn stop, so a watchful player gets a tell.
 * No glances on the first two tiles, where the duck comes through the gate right behind him.
 * One entry per turn; after the last he is indoors.
 */
export function jitteryRoute(def: PatrolDef, seed: number): PatrolStep[] {
  const rnd = prng(seed * 2654435761 + 1);
  const [w0, w1, w2, ...rest] = def.waypoints;
  const shift = Math.floor(rnd() * 4) - 2; // -2..1
  const turnX = w2!.x + shift;
  const waypoints = [w0!, w1!, { x: turnX, y: w2!.y }, ...rest.map((w, i) => (i === 0 ? { x: turnX, y: w.y } : w))];
  const path = patrolRoute({ id: def.id, waypoints, once: true });
  const out: PatrolStep[] = [];
  for (let i = 0; i < path.length - 1; i++) {
    const pos = path[i]!;
    const fwd = dirBetween(pos, path[i + 1]!);
    out.push({ pos, facing: fwd });
    if (i < 2) continue;
    const r = rnd();
    const n = 1 + Math.floor(rnd() * 2);
    if (r < 0.2) {
      for (let k = 0; k < n; k++) out.push({ pos, facing: fwd });
    } else if (r < 0.45) {
      out.push({ pos, facing: fwd });
      const side = rnd();
      const look = side < 0.5 ? REVERSE[fwd] : side < 0.75 ? TURN_LEFT[fwd] : REVERSE[TURN_LEFT[fwd]];
      for (let k = 0; k < n; k++) out.push({ pos, facing: look });
    }
  }
  return out;
}

const jitteryCache = new Map<string, PatrolStep[]>();
function jitteryAt(def: PatrolDef, seed: number): PatrolStep[] {
  const key = `${def.id}:${seed}`;
  let r = jitteryCache.get(key);
  if (!r) {
    r = jitteryRoute(def, seed);
    if (jitteryCache.size > 64) jitteryCache.clear();
    jitteryCache.set(key, r);
  }
  return r;
}

const ROUTES = new Map([...ALLEY_PATROLS, ...NIGHT_PATROLS, ...YARD_PATROLS, ...STUDY_PATROLS].map((p) => [p.id, patrolRoute(p)]));

export interface PatrolView {
  readonly id: string;
  readonly pos: Pos;
  readonly facing: Dir;
  readonly character: CharacterId;
}

/**
 * Patrols in a scene at a turn. The street (老三 tailed to the rental) and the pigs' yard (老三 pacing,
 * after the eavesdrop) only have them on the night of day 2 (`night`).
 */
export function patrolsAt(scene: Ch1SceneId, tick: number, night = false, seed = 0): PatrolView[] {
  const defs =
    scene === 'alley' ? ALLEY_PATROLS : !night ? [] : scene === 'street' ? NIGHT_PATROLS : scene === 'thatched' ? YARD_PATROLS : scene === 'study' ? STUDY_PATROLS : [];
  return defs.flatMap((def) => {
    const route = ROUTES.get(def.id)!;
    const character = def.character ?? 'badger_police';
    if (def.jittery) {
      const step = jitteryAt(def, seed)[tick];
      return step ? [{ id: def.id, pos: step.pos, facing: step.facing, character }] : [];
    }
    if (def.enterAt) {
      if (tick < def.enterAt) return [];
      tick -= def.enterAt;
    }
    if (def.once) {
      // Gone indoors once the end of the route is reached.
      if (tick >= route.length - 1) return [];
      const pos = route[tick]!;
      return [{ id: def.id, pos, facing: dirBetween(pos, route[tick + 1]!), character }];
    }
    const i = ((tick % route.length) + route.length) % route.length;
    const pos = route[i]!;
    const next = route[(i + 1) % route.length]!;
    return [{ id: def.id, pos, facing: dirBetween(pos, next), character }];
  });
}

/** The patrols around the player right now. */
export const patrolsOf = (s: Ch1State): PatrolView[] =>
  patrolsAt(
    s.scene,
    s.tick,
    s.scene === 'study' ? true : s.scene === 'thatched' ? nightFree(s) && !s.flags['ch1.d2.study_entered'] : nightStealth(s),
    tailSeed(s),
  );

/** A fresh draw of 老三's nervous walk, for a new attempt at the night tail; other states pass through. */
export const reseedTail = (s: Ch1State, rand: () => number = Math.random): Ch1State =>
  s.scene === 'street' && nightStealth(s)
    ? { ...s, flags: { ...s.flags, 'ch1.d2.tail_seed': String(1 + Math.floor(rand() * 1e9)) } }
    : s;

/** Tiles a patrol can see: straight ahead, up to VISION_RANGE, stopped by anything not walkable. */
export function visionTiles(map: Ch1Map, p: PatrolView): Pos[] {
  const out: Pos[] = [];
  let cur = p.pos;
  for (let i = 0; i < VISION_RANGE; i++) {
    cur = addPos(cur, DIR_DELTA[p.facing]);
    if (!tileWalkable(map, cur)) break;
    out.push(cur);
  }
  return out;
}

export const stealthActive = (s: Ch1State): boolean =>
  (s.scene === 'alley' && carryingGoods(s)) || (s.scene === 'street' && nightStealth(s)) ||
  (s.scene === 'thatched' && nightFree(s) && !s.flags['ch1.d2.study_entered']) || s.scene === 'study';

export function isCaught(s: Ch1State): boolean {
  if (!stealthActive(s)) return false;
  const map = CH1_MAPS[s.scene];
  return patrolsOf(s).some(
    (p) => posEq(p.pos, s.pos) || visionTiles(map, p).some((v) => posEq(v, s.pos)),
  );
}

// —— grid ——

export const tileWalkable = (map: Ch1Map, p: Pos): boolean => {
  const t = map.tiles[p.y]?.[p.x];
  return t !== undefined && CH1_WALKABLE[t] && !map.objects.some((o) => posEq(o.pos, p));
};

/** Positions occupied by NPCs and patrols in the current scene. */
export function blockers(s: Ch1State): Pos[] {
  return [...npcsIn(s).map((n) => n.pos), ...patrolsOf(s).map((p) => p.pos)];
}

export function walkable(s: Ch1State, p: Pos): boolean {
  const map = CH1_MAPS[s.scene];
  return tileWalkable(map, p) && !blockers(s).some((b) => posEq(b, p));
}

const isAdjacent = (a: Pos, b: Pos) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y) === 1;

/** Where an interaction target stands (NPC id or object id). */
export function targetPos(s: Ch1State, target: string): Pos | null {
  const npc = npcsIn(s).find((n) => n.id === target);
  if (npc) return npc.pos;
  const patrol = patrolsOf(s).find((p) => p.id === target);
  if (patrol) return patrol.pos;
  const obj = CH1_MAPS[s.scene].objects.find((o) => o.id === target);
  return obj?.pos ?? null;
}

/** The talking point for a target: the rabbit is reached across her counter. */
export function approachPos(s: Ch1State, target: string): Pos | null {
  if (target === 'rabbit') return CH1_MAPS.street.objects.find((o) => o.id === 'counter_2')!.pos;
  return targetPos(s, target);
}

// —— events ——

function objectEvent(s: Ch1State, o: Ch1Object): Ch1EventId | null {
  switch (o.kind) {
    case 'bed':
      if (day(s) === 3) return s.flags['ch1.epilogue'] ? 'epi_bed' : 'd3_bed';
      if (day(s) === 2) return day2Done(s) ? 'd2_sleep' : 'd2_bed';
      return day1Done(s) ? 'home_sleep' : caseAccepted(s) ? 'home_bed_case' : 'home_bed';
    case 'desk': return 'home_bills';
    case 'fridge': return 'home_fridge';
    case 'license': return 'home_license';
    case 'counter': return epilogue(s, 'rabbit', rabbitEvent(s));
    case 'cracks': return 'thatched_cracks';
    case 'olddoor':
      if (day(s) === 3) {
        if (s.flags['ch1.d3.lady_gone']) return 'd3_olddoor_gone';
        return s.items.includes('jewelry') ? 'd3_lady_give' : 'd3_lady_wait';
      }
      if (nightStealth(s)) return 'd2_olddoor_night';
      if (s.flags['ch1.d2.met_lady']) return 'd2_olddoor_after';
      return day(s) === 2 && s.flags['ch1.d2.lady_house'] ? 'd2_lady' : 'd2_olddoor_locked';
    case 'window':
      if (!nightStealth(s)) return 'd2_window';
      // 老三还在外头转悠时，窗里没什么可听的。
      return patrolsOf(s).length > 0 ? 'd2_window_wait' : 'd2_night_window';
    case 'wooddoor':
      if (!nightFree(s)) return 'wooddoor_day';
      if (woodDone(s)) return 'd2_wooddoor_done';
      return s.flags['ch1.d2.wood_entered'] ? 'd2_wood_again' : 'd2_steal';
    case 'studywindow':
      if (!nightFree(s)) return 'studywindow_day';
      return s.flags['ch1.d2.study'] ? 'd2_study_again' : 'd2_study_enter';
    // 书房里要翻的三处（老三在屋里走动时）。
    case 'draft': return s.flags['ch1.clue.will_draft'] ? 'study_draft_again' : 'study_draft';
    case 'photo': return s.flags['ch1.clue.eldest_origin'] ? 'study_photo_again' : 'study_photo';
    case 'basket': return s.flags['ch1.clue.wrappers'] ? 'study_basket_again' : 'study_basket';
    case 'shelf': return s.flags['ch1.loot.purse'] ? 'study_shelf_again' : 'study_shelf';
    case 'plant': return null;
    case 'studydoor': return 'study_door';
    // 木头屋里随便翻（老二睡死了，没人巡逻）。
    case 'secondbed': return s.flags['ch1.d2.wood_sleeptalk'] ? 'wood_bed_again' : 'wood_bed';
    case 'shoebox': return s.flags['ch1.d3.jewelry'] ? 'wood_box_again' : 'wood_box';
    case 'ledger': return s.flags['ch1.clue.blackmail'] ? 'wood_ledger_again' : 'wood_ledger';
    case 'relics': return s.flags['ch1.loot.teapot'] ? 'wood_relics_again' : 'wood_relics';
    // 别人家的门：夜里鸭子不干破门而入的事（作者 2026-12-02）。
    case 'housedoor': return isNight(s) ? 'house_night' : 'house_day';
    case 'kite':
      if (kiteJob(s) !== 'accepted') return 'kite_look';
      return s.items.includes('ladder') ? 'kite_get' : 'kite_no_ladder';
  }
}

/** 风筝取下来之前一直挂在树梢上。 */
export const objectShown = (s: Ch1State, o: Ch1Object): boolean =>
  o.kind !== 'kite' || (kiteJob(s) !== 'delivered' && kiteJob(s) !== 'done');

function rabbitEvent(s: Ch1State): Ch1EventId {
  if (job(s) === 'accepted') return 'street_carrying';
  if (job(s) === 'delivered') return 'street_pay';
  if (kiteJob(s) === 'delivered') return 'kite_return';
  // 私扣的那只珍珠耳坠：她一眼就看见了，问一回（作者 2026-12-03）。
  if (s.items.includes('earring') && s.flags['ch1.earring'] === 'kept') return 'rabbit_earring';
  // 欠兔妈妈的三十个橡果（作者 2026-12-02）：货送完以后哪天还都行；不还清，她不派风筝的活，也不搭理别的事。
  if (job(s) === 'done' && !s.flags['ch1.debt_paid']) return s.acorns >= DEBT ? 'rabbit_debt_pay' : 'rabbit_debt_short';
  // 拿书房的空油纸来问：先取风筝才说，做过的话直接说（作者 2026-12-02）。
  // 风筝差事（借梯子）只在第 3 天白天有（作者 2026-12-02）：她得先欠鸭子这个人情，才肯说老三买货的事。
  if (day(s) >= 3 && s.flags['ch1.clue.wrappers'] && !s.flags['ch1.clue.rabbit_carrots']) {
    if (kiteJob(s) === 'done') return 'rabbit_wrappers_tell';
    return s.flags['ch1.d3.rabbit_asked'] ? 'rabbit_wrappers_wait' : 'rabbit_wrappers_ask';
  }
  if (job(s) !== 'done') return 'street_offer';
  if (day(s) >= 3 && (kiteJob(s) === undefined || kiteJob(s) === 'offered')) return 'kite_offer';
  return 'street_done';
}

/** 尾声里各人说后来的事；还没交的活（交任务、正在跑的腿）照旧（作者 2026-12-03）。 */
const EPILOGUE_EVENTS: Partial<Record<NpcPlacement['id'], Ch1EventId>> = {
  roommate: 'epi_roommate', rabbit: 'epi_rabbit', pig_eldest: 'epi_eldest', pig_second: 'epi_second', pig_third: 'epi_third',
  wolf_epi: 'epi_wolf', mouse_f: 'epi_mouse_f', mouse_m: 'epi_mouse_m', mouse_m_home: 'epi_mouse_m', boar: 'epi_boar', pigeon: 'epi_pigeon',
};
const EPILOGUE_KEEP: ReadonlySet<Ch1EventId> = new Set<Ch1EventId>(['boar_ladder', 'd2_mouse_m_fetch', 'side_dinner_waiting', 'rabbit_earring']);

function epilogue(s: Ch1State, id: NpcPlacement['id'], ev: Ch1EventId | null): Ch1EventId | null {
  if (!s.flags['ch1.epilogue']) return ev;
  if (ev && (TURN_IN_EVENTS.has(ev) || EPILOGUE_KEEP.has(ev))) return ev;
  return EPILOGUE_EVENTS[id] ?? ev;
}

function npcEvent(s: Ch1State, id: NpcPlacement['id']): Ch1EventId | null {
  return epilogue(s, id, baseNpcEvent(s, id));
}

function baseNpcEvent(s: Ch1State, id: NpcPlacement['id']): Ch1EventId | null {
  switch (id) {
    case 'roommate': return day(s) === 3 ? 'd3_roommate' : day(s) === 2 ? 'd2_roommate' : 'home_roommate';
    case 'rabbit': return rabbitEvent(s);
    case 'pig_eldest':
      // 委托要跟猪老大说话才开始，进院子不会自动开聊。
      if (!caseAccepted(s)) return 'thatched_brief';
      if (carryingMedicine(s)) return 'thatched_medicine';
      if (day(s) === 3) return s.flags['ch1.clue.brothers_deal'] ? 'd3_report' : 'd3_eldest_wait';
      return day(s) === 2 ? 'd2_eldest' : 'thatched_pig';
    case 'pig_second':
      if (!caseAccepted(s)) return 'east_second_before';
      if (!s.flags['ch1.met_second']) return 'east_second';
      if (day(s) === 3) {
        // 猫小姐一走，老二就来塞「咨询费」（作者 2026-12-03）。
        if (s.flags['ch1.clue.brothers_deal'] && !s.flags['ch1.d3.second_bribe']) return 'd3_second_bribe';
        const got = s.flags['ch1.d3.jewelry'];
        if (got === 'stolen') return 'd3_second_stolen';
        if (got === 'bought' || got === 'favor') return 'd3_second_after';
        return s.flags['ch1.d3.price'] ? 'd3_second_pay' : 'd3_second_buy';
      }
      return day(s) === 2 ? 'd2_second' : 'east_second_again';
    case 'pig_third': return thirdEvent(s);
    case 'wolf_yard': return 'd2_wolf_scene';
    case 'wolf_epi': return 'epi_wolf';
    case 'pig_second_sleep': return s.flags['ch1.d2.wood_sleeptalk'] ? 'wood_bed_again' : 'wood_bed';
    case 'wolf_town': return s.flags['ch1.d2.wolf_talked'] ? 'd2_wolf_again' : 'd2_wolf_talk';
    case 'pigeon': return s.flags['ch1.d2.rumor'] ? 'd2_pigeon_again' : 'd2_pigeon';
    case 'boar':
      if (kiteJob(s) === 'accepted' && !s.items.includes('ladder')) return 'boar_ladder';
      // 调查还没开始（第 2 天早上院里那场闹剧之前），他只顾干活，不聊猪老爷子（作者 2026-12-02）。
      if (!s.flags['ch1.d2.wolf_scene']) return 'd2_boar_idle';
      // 小姐去北街小楼的事已经说过了：再问就不一样的话（作者 2026-12-02）。
      if (s.flags['ch1.d2.lady_house']) return 'd2_boar_after';
      return (s.flags['ch1.d2.rumor'] || s.flags['ch1.clue.lady_detail']) && !s.flags['ch1.d2.lady_house'] ? 'd2_boar_lady' : 'd2_boar';
    case 'mouse_m': return dinner(s) === 'accepted' ? 'd2_mouse_m_fetch' : 'd2_mouse_m';
    case 'mouse_m_home': return 'd2_mouse_m_home';
    case 'mouse_f':
      switch (dinner(s)) {
        case 'accepted': return 'side_dinner_waiting';
        case 'fetched': return 'side_dinner_done';
        case 'done': return 'side_dinner_again';
        default: return 'side_dinner_offer';
      }
    case 'weasel_bridge':
    case 'wolf_bridge': return 'bridge_fight';
    case 'weasel': return 'east_weasel_again';
    case 'wolf':
      if (carryingGoods(s)) return 'alley_deliver';
      return s.flags['job.goods_01.collect'] === 'beat' ? 'alley_wolf_beat' : 'alley_wolf_threat';
  }
}

function thirdEvent(s: Ch1State): Ch1EventId {
  if (!caseAccepted(s)) return 'east_third_before';
  if (!s.flags['ch1.met_third']) return 'east_third';
  if (day(s) === 3 && !carryingMedicine(s) && errand(s) !== 'delivered') {
    if (deathCluesFound(s) && !s.flags['ch1.d3.confronted']) return 'd3_third_confront';
    if (errand(s) === 'done') return 'd3_third';
  }
  if (day(s) === 2 && !carryingMedicine(s) && errand(s) !== 'delivered') {
    if (s.flags['ch1.d2.third_confronted']) return 'd2_third_again';
    if (s.flags['ch1.d2.met_lady']) return 'd2_third';
    if (errand(s) === 'done' || errand(s) === 'accepted') return 'd2_third_early';
  }
  switch (errand(s)) {
    case 'accepted': return 'east_third_waiting';
    case 'delivered': return 'east_third_pay';
    case 'done': return 'east_third_done';
    default: return 'east_third_again';
  }
}

/** 头顶的任务标记：「!」有活可接，「?」活干完了回来交（作者 2026-12-02：全游戏统一用这个）。 */
export type QuestMark = '!' | '?';
const OFFER_EVENTS: ReadonlySet<Ch1EventId> = new Set<Ch1EventId>([
  'street_offer', 'kite_offer', 'thatched_brief', 'east_third', 'east_third_again', 'alley_police', 'alley_police_beat', 'alley_police_offer', 'side_dinner_offer',
]);
const TURN_IN_EVENTS: ReadonlySet<Ch1EventId> = new Set<Ch1EventId>(['street_pay', 'rabbit_debt_pay', 'kite_return', 'east_third_pay', 'alley_police_pay', 'side_dinner_done']);

export function questMark(s: Ch1State, id: string): QuestMark | null {
  let ev: Ch1EventId | null;
  if (id.startsWith('badger_')) {
    // 送货的时候獾是在巡逻抓人，不是来派活的。
    if (stealthActive(s)) return null;
    ev = policeEvent(s);
  } else {
    const npc = NPCS.find((n) => n.id === id);
    if (!npc) return null;
    ev = npcEvent(s, npc.id);
  }
  if (!ev) return null;
  if (TURN_IN_EVENTS.has(ev)) return '?';
  if (OFFER_EVENTS.has(ev)) return '!';
  return null;
}

function policeEvent(s: Ch1State): Ch1EventId {
  if (!s.flags['ch1.police_talked']) return s.flags['job.goods_01.collect'] === 'beat' ? 'alley_police_beat' : 'alley_police';
  switch (clearJob(s)) {
    case 'accepted': return 'alley_police_go';
    case 'cleared': return 'alley_police_pay';
    case 'done': return 'alley_police_again';
    default: return 'alley_police_offer';
  }
}

/** Automatic story triggers; the flag that prevents a re-fire is set in the same transition. */
function autoTrigger(s: Ch1State): { id: Ch1EventId; set?: FlagKey } | null {
  if (s.scene === 'duck_home' && !s.flags['ch1.intro_seen']) return { id: 'home_intro', set: 'ch1.intro_seen' };
  if (s.scene === 'street' && !s.flags['ch1.debt_seen']) return { id: 'street_debt', set: 'ch1.debt_seen' };
  // 第 2 天一进猪家院子，就撞上狼在闹事（旗标在演出里、狼被轰走时才设）。
  if (s.scene === 'thatched' && day(s) === 2 && !s.flags['ch1.d2.wolf_scene']) return { id: 'd2_wolf_scene' };
  if (s.scene === 'street' && nightStealth(s) && !s.flags['ch1.d2.night_seen']) return { id: 'd2_night_street', set: 'ch1.d2.night_seen' };
  if (s.scene === 'thatched' && nightFree(s) && !s.flags['ch1.d2.yard_seen']) return { id: 'd2_night_yard', set: 'ch1.d2.yard_seen' };
  // 书房：老三推门进来那一刻，一段自言自语（作者 2026-12-02）。
  if (s.scene === 'study' && s.tick >= (STUDY_PATROLS[0]!.enterAt ?? 0) && !s.flags['ch1.d2.study_third_in']) return { id: 'study_third_in', set: 'ch1.d2.study_third_in' };
  if (s.scene === 'alley' && carryingGoods(s)) {
    if (!s.flags['ch1.alley_seen']) return { id: 'alley_enter', set: 'ch1.alley_seen' };
    const wolf = NPCS.find((n) => n.id === 'wolf')!;
    if (isAdjacent(s.pos, wolf.pos)) return { id: 'alley_deliver' };
  }
  if (s.scene === 'bridge' && clearJob(s) === 'accepted') return { id: 'bridge_fight' };
  if (carryingMedicine(s)) {
    if (s.scene === 'thatched' && isAdjacent(s.pos, npcPos('pig_eldest'))) return { id: 'thatched_medicine' };
    const weasel = NPCS.find((n) => n.id === 'weasel')!;
    if (s.scene === 'thatched' && !s.flags['ch1.weasel_stopped'] && npcVisible(weasel, s) && s.pos.x <= weasel.pos.x) {
      // 绕不开：不管走大路还是北边木头屋门前，一过他那一列他就窜出来缠住。
      return { id: 'east_weasel', set: 'ch1.weasel_stopped' };
    }
    // A failed dodge: he still has hold of the duck, so the choice comes back.
    if (s.flags['ch1.weasel_cling'] === 'yes' && npcVisible(weasel, s) && (s.heat ?? 0) > 0) return { id: 'east_weasel_cling' };
  }
  return null;
}

export function checkAutoTrigger(s: Ch1State): Ch1Result {
  const trig = autoTrigger(s);
  if (!trig) return { state: s, effects: [] };
  const state = trig.set ? { ...s, flags: { ...s.flags, [trig.set]: 'yes' } } : s;
  return { state, effects: [{ type: 'story', id: trig.id }] };
}

function withTrigger(s: Ch1State, effects: Ch1Effect[]): Ch1Result {
  const r = checkAutoTrigger(s);
  return { state: r.state, effects: [...effects, ...r.effects] };
}

/** One turn passes inside a stealth area: check, patrols move, check again. */
function passTurn(s: Ch1State, effects: Ch1Effect[]): Ch1Result {
  // The study keeps counting turns before 老三 comes in (his entrance is timed from the duck's arrival).
  if (patrolsOf(s).length === 0 && s.scene !== 'study') return withTrigger(s, effects);
  if (!stealthActive(s)) {
    // Nothing to hide any more: the police keep walking their beat, but never walk into the duck.
    const next = { ...s, tick: s.tick + 1 };
    const blocked = patrolsOf(next).some((p) => posEq(p.pos, s.pos));
    return withTrigger(blocked ? s : next, effects);
  }
  if (isCaught(s)) return { state: s, effects: [...effects, { type: 'caught' }] };
  const next = { ...s, tick: s.tick + 1 };
  if (isCaught(next)) return { state: next, effects: [...effects, { type: 'caught' }] };
  return withTrigger(next, effects);
}

/** Each step while carrying the medicine costs one step of warmth. */
const cool = (s: Ch1State): Ch1State => (carryingMedicine(s) ? { ...s, heat: (s.heat ?? 0) - 1 } : s);

/** Out of warmth and not handing the medicine over right now: the errand fails. */
function checkCold(r: Ch1Result): Ch1Result {
  if (!medicineCold(r.state) || r.effects.some((e) => e.type === 'story')) return r;
  return { state: r.state, effects: [...r.effects, { type: 'cooled' }] };
}

export function applyCh1(s: Ch1State, cmd: Ch1Command): Ch1Result {
  if (s.ended) return { state: s, effects: [{ type: 'rejected', reason: 'ended' }] };
  const map = CH1_MAPS[s.scene];
  switch (cmd.type) {
    case 'wait':
      return passTurn(s, []);

    case 'step': {
      const faced: Ch1State = { ...s, facing: cmd.dir };
      const target = addPos(s.pos, DIR_DELTA[cmd.dir]);
      const exit = map.exits.find((e) => posEq(e.pos, target));
      if (exit) {
        // 送货之前没理由去小巷；送完货以后随时可以回去找獾警察（接活、交活）。
        if (exit.id === 'street_alley' && !carryingGoods(s) && job(s) !== 'delivered' && job(s) !== 'done') {
          return { state: faced, effects: [{ type: 'story', id: 'street_alley_blocked' }] };
        }
        if (exit.id === 'street_bridge' && (clearJob(s) === undefined || clearJob(s) === 'offered')) {
          return { state: faced, effects: [{ type: 'story', id: 'street_bridge_blocked' }] };
        }
        const to = exit.to!;
        const moved: Ch1State = { ...cool(faced), scene: to, pos: exit.arrive, facing: exit.arriveFacing, tick: 0 };
        return checkCold(withTrigger(moved, [{ type: 'sceneChanged', to }]));
      }
      if (stealthActive(s) && patrolsOf(s).some((p) => posEq(p.pos, target))) {
        return { state: faced, effects: [{ type: 'caught' }] };
      }
      if (!walkable(s, target)) return { state: faced, effects: [{ type: 'bumped' }] };
      return checkCold(passTurn(cool({ ...faced, pos: target }), [{ type: 'moved' }]));
    }

    case 'buy': {
      if (!canBuy(s, cmd.item)) return { state: s, effects: [{ type: 'rejected', reason: 'cannot-buy' }] };
      const bought = { ...s, acorns: s.acorns - SHOP_PRICES[cmd.item], items: [...s.items, cmd.item] };
      return { state: bought, effects: [{ type: 'bought', item: cmd.item }] };
    }

    case 'interact': {
      const pos = approachPos(s, cmd.target);
      if (!pos) return { state: s, effects: [{ type: 'rejected', reason: 'no-such-target' }] };
      if (!isAdjacent(s.pos, pos)) return { state: s, effects: [{ type: 'rejected', reason: 'not-adjacent' }] };
      const faced: Ch1State = { ...s, facing: dirBetween(s.pos, pos) };
      const npc = npcsIn(s).find((n) => n.id === cmd.target);
      const obj = map.objects.find((o) => o.id === cmd.target);
      if (patrolsOf(s).some((p) => p.id === cmd.target)) {
        // Walking up to the police with the goods on you is as good as being seen.
        if (stealthActive(s)) return { state: faced, effects: [{ type: 'caught' }] };
        return { state: faced, effects: [{ type: 'story', id: policeEvent(s) }] };
      }
      // 晚上店关门了：柜台空着，兔妈妈回家了（作者 2026-12-02）。
      if (obj?.kind === 'counter' && isNight(s)) return { state: faced, effects: [{ type: 'story', id: 'shop_closed' }] };
      // The counters either side of the rabbit are her shelves: browse the shop.
      if (obj?.kind === 'counter' && obj.id !== 'counter_2') return { state: faced, effects: [{ type: 'shop' }] };
      const id = npc ? npcEvent(s, npc.id) : obj ? objectEvent(s, obj) : null;
      if (!id) return { state: faced, effects: [{ type: 'rejected', reason: 'not-interactive' }] };
      return { state: faced, effects: [{ type: 'story', id }] };
    }
  }
}

/** Applies a state-changing script step. Pure; other steps leave the state unchanged. */
export function applyStoryStep(s: Ch1State, step: Step): Ch1State {
  switch (step.k) {
    case 'set':
      return { ...s, flags: { ...s.flags, [step.flag]: step.value } };
    case 'acorns':
      return { ...s, acorns: s.acorns + step.delta };
    case 'give': {
      if (s.items.includes(step.item)) return s;
      const given = { ...s, items: [...s.items, step.item] };
      return step.item === 'medicine' ? { ...given, heat: errandBudget(given) } : given;
    }
    case 'take':
      return { ...s, items: s.items.filter((i) => i !== step.item), heat: step.item === 'medicine' ? null : s.heat };
    case 'heat':
      return s.heat === null ? s : { ...s, heat: s.heat + step.delta };
    case 'end':
      return { ...s, ended: true };
    case 'warp':
      return { ...s, scene: step.scene, pos: step.pos, facing: step.facing, tick: 0 };
    default:
      return s;
  }
}

/** Every interactable target next to the player, the faced one first. */
export function adjacentTargets(s: Ch1State): string[] {
  const ahead = addPos(s.pos, DIR_DELTA[s.facing]);
  const map = CH1_MAPS[s.scene];
  const ids = [
    ...npcsIn(s).filter((n) => n.id !== 'rabbit').map((n) => ({ id: n.id, pos: n.pos })),
    ...patrolsOf(s).map((p) => ({ id: p.id, pos: p.pos })),
    ...map.objects.map((o) => ({ id: o.id, pos: o.pos })),
  ].filter((t) => isAdjacent(t.pos, s.pos));
  return ids.sort((a, b) => Number(posEq(b.pos, ahead)) - Number(posEq(a.pos, ahead))).map((t) => t.id);
}

export type Ch1HintId =
  | 'hint.leave_home' | 'hint.go_thatched' | 'hint.job_deliver' | 'hint.stealth' | 'hint.job_return'
  | 'hint.go_brothers' | 'hint.errand' | 'hint.errand_return' | 'hint.sleep' | 'hint.clear' | 'hint.clear_return'
  | 'hint.d2.start' | 'hint.d2.ask' | 'hint.d2.boar' | 'hint.d2.oldhouse' | 'hint.d2.third' | 'hint.d2.night' | 'hint.d2.tail' | 'hint.d2.yard' | 'hint.d2.steal' | 'hint.d2.sleep' | 'hint.d2.study' | 'hint.d2.study_out' | 'hint.d2.wood' | 'hint.d2.wood_out' | 'hint.d2.sleep_more' | 'hint.sleep_more' | 'hint.d3.report_more'
  | 'hint.kite.ladder' | 'hint.kite.tree' | 'hint.kite.return'
  | 'hint.d3.buy' | 'hint.d3.give' | 'hint.d3.report' | 'hint.epilogue';

/** 木头屋翻完了：首饰到手，账本也看过了。 */
export const woodDone = (s: Ch1State): boolean => !!s.flags['ch1.d3.jewelry'] && !!s.flags['ch1.clue.blackmail'];

/**
 * Optional things still open today (作者 2026-12-02): while any is left, the bed and report hints say
 * 「或者再调查调查」 instead of 「今天够累的了」, so the player knows there is more to do.
 */

export function extrasLeft(s: Ch1State): boolean {
  const jobs = job(s) !== 'done' || (job(s) === 'done' && clearJob(s) !== 'done') || (!!errand(s) && errand(s) !== 'done');
  if (day(s) === 1) return jobs;
  const d2 = dinner(s) !== 'done' || !s.flags['ch1.d2.wolf_talked'];
  if (day(s) === 2) return jobs || d2;
  return (
    jobs || d2 || kiteJob(s) !== 'done' || !s.flags['ch1.debt_paid'] ||
    (!!s.flags['ch1.clue.wrappers'] && !s.flags['ch1.clue.rabbit_carrots']) ||
    (deathCluesFound(s) && !s.flags['ch1.d3.confronted'])
  );
}

export function currentHint(s: Ch1State): Ch1HintId | null {
  if (s.ended) return null;
  if (carryingMedicine(s)) return 'hint.errand';
  if (carryingGoods(s)) return s.scene === 'alley' ? 'hint.stealth' : 'hint.job_deliver';
  if (job(s) === 'delivered') return 'hint.job_return';
  if (errand(s) === 'delivered') return 'hint.errand_return';
  if (clearJob(s) === 'accepted') return 'hint.clear';
  if (clearJob(s) === 'cleared') return 'hint.clear_return';
  if (kiteJob(s) === 'accepted') return s.items.includes('ladder') ? 'hint.kite.tree' : 'hint.kite.ladder';
  if (kiteJob(s) === 'delivered') return 'hint.kite.return';
  if (s.flags['ch1.epilogue']) return 'hint.epilogue';
  if (!caseAccepted(s)) return s.scene === 'duck_home' ? 'hint.leave_home' : 'hint.go_thatched';
  if (day(s) === 2) {
    if (!s.flags['ch1.d2.wolf_scene']) return 'hint.d2.start';
    if (!s.flags['ch1.d2.met_lady']) {
      if (s.flags['ch1.d2.lady_house']) return 'hint.d2.oldhouse';
      return s.flags['ch1.d2.rumor'] || s.flags['ch1.clue.lady_detail'] ? 'hint.d2.boar' : 'hint.d2.ask';
    }
    if (!s.flags['ch1.d2.third_confronted']) return 'hint.d2.third';
    if (nightStealth(s)) return s.scene === 'street' ? 'hint.d2.tail' : 'hint.d2.night';
    // 偷听完：首饰还没拿到、书房还没翻过，就提示可以去猪家院子；能做的都做完了，就提示累了、回家睡觉（作者 2026-12-02）。
    if (s.scene === 'study') return s.flags['ch1.d2.study'] ? 'hint.d2.study_out' : 'hint.d2.study';
    if (s.scene === 'woodroom') return woodDone(s) ? 'hint.d2.wood_out' : 'hint.d2.wood';
    if (!woodDone(s) || !s.flags['ch1.d2.study'])
      return s.scene === 'thatched' && !s.flags['ch1.d2.study_entered'] ? 'hint.d2.yard' : 'hint.d2.steal';
    return extrasLeft(s) ? 'hint.d2.sleep_more' : 'hint.d2.sleep';
  }
  if (day(s) === 3) {
    if (!s.flags['ch1.d3.lady_gone']) return s.items.includes('jewelry') ? 'hint.d3.give' : 'hint.d3.buy';
    return extrasLeft(s) ? 'hint.d3.report_more' : 'hint.d3.report';
  }
  if (!day1Done(s)) return 'hint.go_brothers';
  return extrasLeft(s) ? 'hint.sleep_more' : 'hint.sleep';
}

/** BFS path (excluding start, including goal) over walkable tiles; null if unreachable. */
export function findCh1Path(s: Ch1State, goal: Pos, toAdjacent = false): Pos[] | null {
  const map = CH1_MAPS[s.scene];
  const isGoal = (p: Pos) => (toAdjacent ? isAdjacent(p, goal) : posEq(p, goal));
  if (isGoal(s.pos)) return [];
  const exitAt = (p: Pos) => map.exits.some((e) => posEq(e.pos, p));
  const open = (p: Pos) => walkable(s, p) || exitAt(p);
  if (!toAdjacent && !open(goal)) return null;
  const key = (p: Pos) => `${p.x},${p.y}`;
  const prev = new Map<string, Pos | null>([[key(s.pos), null]]);
  const queue: Pos[] = [s.pos];
  while (queue.length) {
    const cur = queue.shift()!;
    for (const d of Object.values(DIR_DELTA)) {
      const n = addPos(cur, d);
      if (prev.has(key(n)) || !open(n)) continue;
      // Only the goal may be an exit tile (never path through one).
      if (exitAt(n) && !(isGoal(n) && !toAdjacent)) continue;
      prev.set(key(n), cur);
      if (isGoal(n)) {
        const path: Pos[] = [];
        let p: Pos | null = n;
        while (p && !posEq(p, s.pos)) {
          path.unshift(p);
          p = prev.get(key(p)) ?? null;
        }
        return path;
      }
      queue.push(n);
    }
  }
  return null;
}

/** 侦探笔记：按拿到线索的先后顺序，把已收集的线索汇总起来。 */
const NOTES: readonly (readonly [FlagKey, Ch1TextId])[] = [
  ['ch1.case_accepted', 'note.case'],
  ['ch1.met_second', 'note.second'],
  ['ch1.met_third', 'note.third'],
  ['ch1.d2.wolf_scene', 'note.wolf_scene'],
  ['ch1.d2.wolf_talked', 'note.wolf_talk'],
  ['ch1.d2.rumor', 'note.rumor'],
  ['ch1.clue.lady_detail', 'note.lady_detail'],
  ['ch1.d2.lady_house', 'note.lady_house'],
  ['ch1.d2.met_lady', 'note.lady'],
  ['ch1.d2.third_confronted', 'note.third_confronted'],
  ['ch1.d2.overheard', 'note.night'],
  ['ch1.clue.will_draft', 'note.will_draft'],
  ['ch1.clue.eldest_origin', 'note.origin'],
  ['ch1.clue.wrappers', 'note.wrappers'],
  ['ch1.clue.blackmail', 'note.blackmail'],
  ['ch1.d3.jewelry', 'note.jewelry'],
  ['ch1.clue.brothers_deal', 'note.brothers'],
  ['ch1.clue.rabbit_carrots', 'note.rabbit'],
  ['ch1.d3.confronted', 'note.confront'],
];

export const caseNotes = (s: Ch1State): Ch1TextId[] => NOTES.filter(([f]) => !!s.flags[f]).map(([, id]) => id);
