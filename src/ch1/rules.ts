/**
 * 第一章试玩段的纯规则（无 React / DOM）：移动、出口、交互、自动触发、剧情效果和回合制潜行。
 */
import { DIR_DELTA, addPos, dirBetween, posEq } from '../domain/types';
import type { Dir, Pos } from '../domain/types';
import type { Ch1EventId, FlagKey, ItemId, JobState, Step } from './script';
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
  readonly ended: boolean;
}

export type Ch1Command =
  | { readonly type: 'step'; readonly dir: Dir }
  | { readonly type: 'wait' }
  | { readonly type: 'interact'; readonly target: string };

export type Ch1Effect =
  | { readonly type: 'moved' }
  | { readonly type: 'bumped' }
  | { readonly type: 'sceneChanged'; readonly to: Ch1SceneId }
  | { readonly type: 'story'; readonly id: Ch1EventId }
  | { readonly type: 'caught' }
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
    ended: false,
  };
}

export const job = (s: Ch1State): JobState | undefined => s.flags['job.goods_01'] as JobState | undefined;
export const carryingGoods = (s: Ch1State): boolean => job(s) === 'accepted' && s.items.includes('goods');
export const caseAccepted = (s: Ch1State): boolean => s.flags['ch1.case_accepted'] === 'yes';
export const sliceComplete = (s: Ch1State): boolean => caseAccepted(s) && job(s) === 'done';

// —— NPCs & patrols ——

export function npcVisible(npc: NpcPlacement, s: Ch1State): boolean {
  if (npc.id === 'wolf') return job(s) === 'accepted' || job(s) === 'delivered';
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
    case 'bed': return 'home_bed';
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
    case 'pig_eldest': return 'thatched_pig';
    case 'wolf':
      if (carryingGoods(s)) return 'alley_deliver';
      return s.flags['job.goods_01.collect'] === 'beat' ? 'alley_wolf_beat' : 'alley_wolf_threat';
  }
}

function policeEvent(s: Ch1State): Ch1EventId {
  if (s.flags['ch1.police_talked']) return 'alley_police_again';
  return s.flags['job.goods_01.collect'] === 'beat' ? 'alley_police_beat' : 'alley_police';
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
        if (exit.id === 'thatched_east') return { state: faced, effects: [{ type: 'story', id: 'thatched_east' }] };
        if (exit.id === 'street_alley' && !carryingGoods(s)) {
          return { state: faced, effects: [{ type: 'story', id: 'street_alley_blocked' }] };
        }
        const to = exit.to!;
        const moved: Ch1State = { ...faced, scene: to, pos: exit.arrive, facing: exit.arriveFacing, tick: 0 };
        return withTrigger(moved, [{ type: 'sceneChanged', to }]);
      }
      if (stealthActive(s) && patrolsAt(s.scene, s.tick).some((p) => posEq(p.pos, target))) {
        return { state: faced, effects: [{ type: 'caught' }] };
      }
      if (!walkable(s, target)) return { state: faced, effects: [{ type: 'bumped' }] };
      return passTurn({ ...faced, pos: target }, [{ type: 'moved' }]);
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
    case 'give':
      return s.items.includes(step.item) ? s : { ...s, items: [...s.items, step.item] };
    case 'take':
      return { ...s, items: s.items.filter((i) => i !== step.item) };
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
  | 'hint.leave_home' | 'hint.go_thatched' | 'hint.job_deliver' | 'hint.stealth' | 'hint.job_return' | 'hint.try_job';

export function currentHint(s: Ch1State): Ch1HintId | null {
  if (s.ended) return null;
  if (carryingGoods(s)) return s.scene === 'alley' ? 'hint.stealth' : 'hint.job_deliver';
  if (job(s) === 'delivered') return 'hint.job_return';
  if (!caseAccepted(s)) return s.scene === 'duck_home' ? 'hint.leave_home' : 'hint.go_thatched';
  if (job(s) !== 'done') return 'hint.try_job';
  return null;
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
