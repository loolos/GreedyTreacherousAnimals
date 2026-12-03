/**
 * 章节通用：巡逻（固定来回、走一趟进屋、延迟出场、随机紧张步伐）和视线。纯函数，同样的回合和种子永远得到同样的位置。
 * 一章自己决定哪个场景、什么时候有哪些巡逻（见 src/ch1/rules.ts 的 patrolsAt）。
 */
import { DIR_DELTA, addPos, dirBetween, type Dir, type Pos } from '../domain/types';

export interface PatrolDef<Character extends string = string> {
  readonly id: string;
  /** Ping-pong route between consecutive waypoints (straight lines). */
  readonly waypoints: readonly Pos[];
  /** Who walks it (the chapter picks a default). */
  readonly character?: Character;
  /** Walked once, start to end; at the end the walker goes indoors and is gone. */
  readonly once?: true;
  /**
   * Nervous walker: every attempt draws a new seed, which picks how far the detour goes and where he stops,
   * hesitates and glances back or to the side (jitteryRoute). The first two waypoints are fixed; the third's
   * x is the far point of the detour.
   */
  readonly jittery?: true;
  /** Turns before the walker shows up; then the route as usual. */
  readonly enterAt?: number;
}

export interface PatrolView<Character extends string = string> {
  readonly id: string;
  readonly pos: Pos;
  readonly facing: Dir;
  readonly character: Character;
}

interface PatrolStep {
  readonly pos: Pos;
  readonly facing: Dir;
}

/** Expanded ping-pong route: w0 → … → w1 → … back (endpoints not repeated). */
export function patrolRoute(def: Pick<PatrolDef, 'waypoints' | 'once'>): Pos[] {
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

/** Small deterministic PRNG (mulberry32), so a seed always replays the same walk. */
export function prng(seed: number): () => number {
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

/**
 * A nervous walk (作者 2026-12-02: 步伐更随机、不好预测). From the seed: how far the detour goes (around the
 * drawn waypoint), and at each tile a chance to dawdle, or to stop and then glance back or to one side for
 * 1–2 turns. A glance always follows a one-turn stop, so a watchful player gets a tell. No glances on the
 * first two tiles. One entry per turn; after the last he is indoors.
 */
export function jitteryRoute(def: PatrolDef, seed: number): PatrolStep[] {
  const rnd = prng(seed * 2654435761 + 1);
  const [w0, w1, w2, ...rest] = def.waypoints;
  const shift = Math.floor(rnd() * 4) - 2; // -2..1
  const turnX = w2!.x + shift;
  const waypoints = [w0!, w1!, { x: turnX, y: w2!.y }, ...rest.map((w, i) => (i === 0 ? { x: turnX, y: w.y } : w))];
  const path = patrolRoute({ waypoints, once: true });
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

const routeCache = new WeakMap<PatrolDef, Pos[]>();
function routeOf(def: PatrolDef): Pos[] {
  let r = routeCache.get(def);
  if (!r) {
    r = patrolRoute(def);
    routeCache.set(def, r);
  }
  return r;
}

/** Where each patrol stands and faces at a turn (`seed` drives the jittery ones). */
export function patrolPositions<C extends string>(
  defs: readonly PatrolDef<C>[],
  tick: number,
  defaultCharacter: C,
  seed = 0,
): PatrolView<C>[] {
  return defs.flatMap((def) => {
    const route = routeOf(def);
    const character = def.character ?? defaultCharacter;
    let t = tick;
    if (def.jittery) {
      const step = jitteryAt(def, seed)[t];
      return step ? [{ id: def.id, pos: step.pos, facing: step.facing, character }] : [];
    }
    if (def.enterAt) {
      if (t < def.enterAt) return [];
      t -= def.enterAt;
    }
    if (def.once) {
      // Gone indoors once the end of the route is reached.
      if (t >= route.length - 1) return [];
      const pos = route[t]!;
      return [{ id: def.id, pos, facing: dirBetween(pos, route[t + 1]!), character }];
    }
    const i = ((t % route.length) + route.length) % route.length;
    const pos = route[i]!;
    const next = route[(i + 1) % route.length]!;
    return [{ id: def.id, pos, facing: dirBetween(pos, next), character }];
  });
}

/** Tiles a patrol can see: straight ahead, up to `range`, stopped by anything `clear` rejects. */
export function visionTiles(p: Pick<PatrolView, 'pos' | 'facing'>, range: number, clear: (p: Pos) => boolean): Pos[] {
  const out: Pos[] = [];
  let cur = p.pos;
  for (let i = 0; i < range; i++) {
    cur = addPos(cur, DIR_DELTA[p.facing]);
    if (!clear(cur)) break;
    out.push(cur);
  }
  return out;
}
