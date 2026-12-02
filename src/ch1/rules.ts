/**
 * 第一章试玩段的纯规则（无 React / DOM）：移动、出口、交互、自动触发、剧情效果和回合制潜行。
 */
import { DIR_DELTA, addPos, dirBetween, posEq } from '../domain/types';
import type { Dir, Pos } from '../domain/types';
import type { Ch1EventId, FlagKey, ItemId, JobState, Step } from './script';
import { BRAWL_ITEMS, type BrawlId, type BrawlItem, type BrawlSetup } from './brawl';
import {
  ALLEY_PATROLS,
  CH1_MAPS,
  CH1_START,
  CH1_WALKABLE,
  NPCS,
  VISION_RANGE,
  type Ch1Map,
  type Ch1Object,
  type Ch1SceneId,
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
  /** Steps of warmth the medicine has left during 「药要凉了」 (null when not carrying it). */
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
export const DEBT = 30;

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
/** Day 1 can end (go to bed) once both younger brothers have been visited. */
export const day1Done = (s: Ch1State): boolean => s.flags['ch1.met_second'] === 'yes' && s.flags['ch1.met_third'] === 'yes';
/** The medicine went cold before it reached 朱老大. */
export const medicineCold = (s: Ch1State): boolean => carryingMedicine(s) && (s.heat ?? 0) <= 0;
/** A pass-or-retry challenge is running (stealth or the timed errand); 「重来」 returns to its start. */
export const trialActive = (s: Ch1State): boolean => stealthActive(s) || carryingMedicine(s);

/** Spare steps on top of the shortest route; the weasel costs more than this, the detour less. */
export const ERRAND_SLACK = 3;

const npcPos = (id: NpcPlacement['id']): Pos => NPCS.find((n) => n.id === id)!.pos;

/** Shortest walk from here (on the east road) to standing next to 朱老大, plus the slack. */
export function errandBudget(s: Ch1State): number {
  const east = CH1_MAPS.east_road;
  const exit = east.exits.find((e) => e.to === 'thatched')!;
  const toExit = findCh1Path({ ...s, scene: 'east_road' }, exit.pos)?.length ?? 0;
  const there: Ch1State = { ...s, scene: 'thatched', pos: exit.arrive };
  const toPig = findCh1Path(there, npcPos('pig_eldest'), true)?.length ?? 0;
  return toExit + toPig + ERRAND_SLACK;
}

// —— shop & fights ——

/** 兔妈妈杂货店 prices (acorns). Each item is single-use in a fight; one of each can be carried. */
export const SHOP_PRICES: Readonly<Record<BrawlItem, number>> = { cake: 5, coffee: 8, chili: 6, slingshot: 12 };

export type ClearState = 'offered' | 'accepted' | 'cleared' | 'done';
export const clearJob = (s: Ch1State): ClearState | undefined => s.flags['job.clear_01'] as ClearState | undefined;
const bridgeCleared = (s: Ch1State) => clearJob(s) === 'cleared' || clearJob(s) === 'done';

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

export function npcVisible(npc: NpcPlacement, s: Ch1State): boolean {
  if (npc.id === 'wolf') return job(s) === 'accepted' || job(s) === 'delivered';
  // After 「谁的地盘」 the weasel has left this part of town.
  if (npc.id === 'weasel') return carryingMedicine(s) && !bridgeCleared(s);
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
  const back = out.slice(1, -1).reverse();
  return [...out, ...back];
}

const ROUTES = new Map(ALLEY_PATROLS.map((p) => [p.id, patrolRoute(p)]));

export interface PatrolView {
  readonly id: string;
  readonly pos: Pos;
  readonly facing: Dir;
}

export function patrolsAt(scene: Ch1SceneId, tick: number): PatrolView[] {
  if (scene !== 'alley') return [];
  return ALLEY_PATROLS.map((def) => {
    const route = ROUTES.get(def.id)!;
    const i = ((tick % route.length) + route.length) % route.length;
    const pos = route[i]!;
    const next = route[(i + 1) % route.length]!;
    return { id: def.id, pos, facing: dirBetween(pos, next) };
  });
}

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

export const stealthActive = (s: Ch1State): boolean => s.scene === 'alley' && carryingGoods(s);

export function isCaught(s: Ch1State): boolean {
  if (!stealthActive(s)) return false;
  const map = CH1_MAPS[s.scene];
  return patrolsAt(s.scene, s.tick).some(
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
  return [...npcsIn(s).map((n) => n.pos), ...patrolsAt(s.scene, s.tick).map((p) => p.pos)];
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
  const patrol = patrolsAt(s.scene, s.tick).find((p) => p.id === target);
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
    case 'bed': return day1Done(s) ? 'home_sleep' : caseAccepted(s) ? 'home_bed_case' : 'home_bed';
    case 'desk': return 'home_bills';
    case 'fridge': return 'home_fridge';
    case 'license': return 'home_license';
    case 'counter': return rabbitEvent(s);
    case 'cracks': return 'thatched_cracks';
  }
}

function rabbitEvent(s: Ch1State): Ch1EventId {
  switch (job(s)) {
    case 'accepted': return 'street_carrying';
    case 'delivered': return 'street_pay';
    case 'done': return 'street_done';
    default: return 'street_offer';
  }
}

function npcEvent(s: Ch1State, id: NpcPlacement['id']): Ch1EventId | null {
  switch (id) {
    case 'roommate': return 'home_roommate';
    case 'rabbit': return rabbitEvent(s);
    case 'pig_eldest': return carryingMedicine(s) ? 'thatched_medicine' : 'thatched_pig';
    case 'pig_second': return s.flags['ch1.met_second'] ? 'east_second_again' : 'east_second';
    case 'pig_third': return thirdEvent(s);
    case 'weasel': return 'east_weasel_again';
    case 'wolf':
      if (carryingGoods(s)) return 'alley_deliver';
      return s.flags['job.goods_01.collect'] === 'beat' ? 'alley_wolf_beat' : 'alley_wolf_threat';
  }
}

function thirdEvent(s: Ch1State): Ch1EventId {
  if (!s.flags['ch1.met_third']) return 'east_third';
  switch (errand(s)) {
    case 'accepted': return 'east_third_waiting';
    case 'delivered': return 'east_third_pay';
    case 'done': return 'east_third_done';
    default: return 'east_third_again';
  }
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
  if (s.scene === 'thatched' && !caseAccepted(s)) return { id: 'thatched_brief' };
  if (s.scene === 'alley' && carryingGoods(s)) {
    if (!s.flags['ch1.alley_seen']) return { id: 'alley_enter', set: 'ch1.alley_seen' };
    const wolf = NPCS.find((n) => n.id === 'wolf')!;
    if (isAdjacent(s.pos, wolf.pos)) return { id: 'alley_deliver' };
  }
  if (s.scene === 'bridge' && clearJob(s) === 'accepted') return { id: 'bridge_fight' };
  if (carryingMedicine(s)) {
    if (s.scene === 'thatched' && isAdjacent(s.pos, npcPos('pig_eldest'))) return { id: 'thatched_medicine' };
    const weasel = NPCS.find((n) => n.id === 'weasel')!;
    if (s.scene === 'east_road' && !s.flags['ch1.weasel_stopped'] && npcVisible(weasel, s) && isAdjacent(s.pos, weasel.pos)) {
      return { id: 'east_weasel', set: 'ch1.weasel_stopped' };
    }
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
  if (patrolsAt(s.scene, s.tick).length === 0) return withTrigger(s, effects);
  if (!stealthActive(s)) {
    // Nothing to hide any more: the police keep walking their beat, but never walk into the duck.
    const next = { ...s, tick: s.tick + 1 };
    const blocked = patrolsAt(s.scene, next.tick).some((p) => posEq(p.pos, s.pos));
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
        if (exit.id === 'street_alley' && !carryingGoods(s)) {
          return { state: faced, effects: [{ type: 'story', id: 'street_alley_blocked' }] };
        }
        if (exit.id === 'street_bridge' && (clearJob(s) === undefined || clearJob(s) === 'offered')) {
          return { state: faced, effects: [{ type: 'story', id: 'street_bridge_blocked' }] };
        }
        const to = exit.to!;
        const moved: Ch1State = { ...cool(faced), scene: to, pos: exit.arrive, facing: exit.arriveFacing, tick: 0 };
        return checkCold(withTrigger(moved, [{ type: 'sceneChanged', to }]));
      }
      if (stealthActive(s) && patrolsAt(s.scene, s.tick).some((p) => posEq(p.pos, target))) {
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
      if (patrolsAt(s.scene, s.tick).some((p) => p.id === cmd.target)) {
        // Walking up to the police with the goods on you is as good as being seen.
        if (stealthActive(s)) return { state: faced, effects: [{ type: 'caught' }] };
        return { state: faced, effects: [{ type: 'story', id: policeEvent(s) }] };
      }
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
    ...patrolsAt(s.scene, s.tick).map((p) => ({ id: p.id, pos: p.pos })),
    ...map.objects.map((o) => ({ id: o.id, pos: o.pos })),
  ].filter((t) => isAdjacent(t.pos, s.pos));
  return ids.sort((a, b) => Number(posEq(b.pos, ahead)) - Number(posEq(a.pos, ahead))).map((t) => t.id);
}

export type Ch1HintId =
  | 'hint.leave_home' | 'hint.go_thatched' | 'hint.job_deliver' | 'hint.stealth' | 'hint.job_return'
  | 'hint.go_brothers' | 'hint.errand' | 'hint.errand_return' | 'hint.sleep' | 'hint.clear' | 'hint.clear_return';

export function currentHint(s: Ch1State): Ch1HintId | null {
  if (s.ended) return null;
  if (carryingMedicine(s)) return 'hint.errand';
  if (carryingGoods(s)) return s.scene === 'alley' ? 'hint.stealth' : 'hint.job_deliver';
  if (job(s) === 'delivered') return 'hint.job_return';
  if (errand(s) === 'delivered') return 'hint.errand_return';
  if (clearJob(s) === 'accepted') return 'hint.clear';
  if (clearJob(s) === 'cleared') return 'hint.clear_return';
  if (!caseAccepted(s)) return s.scene === 'duck_home' ? 'hint.leave_home' : 'hint.go_thatched';
  if (!day1Done(s)) return 'hint.go_brothers';
  return 'hint.sleep';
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
