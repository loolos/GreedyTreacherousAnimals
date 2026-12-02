/**
 * 第一章的回合制格子斗殴（纯规则，无 React）。设计见 docs/QUESTS_AND_JOBS.md「斗殴规则」。
 * 鸭子做一件事，对手们再各做一件事。没有随机数：同样的走法每次结果相同。
 */
import { DIR_DELTA, addPos, dirBetween, posEq, type Dir, type Pos } from '../domain/types';
import { CH1_MAPS, CH1_WALKABLE, type Ch1SceneId } from './world';

export type FoeKind = 'wolf' | 'weasel';
export type BrawlId = 'wolf_alley' | 'bridge' | 'weasel_yard';
/** Shop items that do something in a fight. */
export type BrawlItem = 'cake' | 'coffee' | 'chili' | 'slingshot';
export const BRAWL_ITEMS: readonly BrawlItem[] = ['cake', 'coffee', 'chili', 'slingshot'];

export const DUCK_HP = 3;
/** A slam stuns for this many foe phases, so the duck gets one free punch in between. */
export const STUN_TURNS = 2;
export const SLINGSHOT_RANGE = 3;

export interface Foe {
  readonly id: string;
  readonly kind: FoeKind;
  readonly pos: Pos;
  readonly facing: Dir;
  readonly nerve: number;
  /** Nerve at the start of the fight (for the health pips). */
  readonly max: number;
  readonly stun: number;
  /** Knocked off balance by a push: he loses his next action (but can't be punched like a dazed foe). */
  readonly reel: number;
  /** The weasel just slipped a push: he's out of breath and can't dodge the next one. */
  readonly winded: boolean;
  /** Tiles he will hit at his next action (shown red). */
  readonly tele: readonly Pos[] | null;
  readonly fled: boolean;
}

export interface Arena {
  readonly scene: Ch1SceneId;
  readonly x0: number;
  readonly y0: number;
  readonly x1: number;
  readonly y1: number;
}

export interface BrawlState {
  readonly id: BrawlId;
  readonly arena: Arena;
  readonly duck: Pos;
  readonly facing: Dir;
  readonly hp: number;
  readonly foes: readonly Foe[];
  readonly turn: number;
  /** Coffee: the next action is free (the foes don't get a turn after it). */
  readonly haste: boolean;
  /** Chili candy: the next push shoves two tiles. */
  readonly chili: boolean;
  readonly items: readonly BrawlItem[];
}

export type BrawlCommand =
  | { readonly type: 'step'; readonly dir: Dir }
  | { readonly type: 'wait' }
  | { readonly type: 'use'; readonly item: BrawlItem };

export type BrawlEvent =
  | { readonly type: 'moved' }
  | { readonly type: 'bumped' }
  | { readonly type: 'pushed'; readonly foe: string }
  | { readonly type: 'dodged'; readonly foe: string }
  | { readonly type: 'slammed'; readonly foe: string }
  | { readonly type: 'punched'; readonly foe: string }
  | { readonly type: 'fled'; readonly foe: string }
  | { readonly type: 'hit'; readonly foe: string }
  | { readonly type: 'used'; readonly item: BrawlItem }
  | { readonly type: 'won' }
  | { readonly type: 'lost' };

export interface BrawlResult {
  readonly state: BrawlState;
  readonly events: readonly BrawlEvent[];
}

export interface BrawlSetup {
  readonly id: BrawlId;
  readonly duck: Pos;
  readonly facing: Dir;
  readonly foes: readonly { readonly id: string; readonly kind: FoeKind; readonly pos: Pos; readonly facing: Dir; readonly nerve: number }[];
  readonly items: readonly BrawlItem[];
}

export const ARENAS: Readonly<Record<BrawlId, Arena>> = {
  // 小巷尽头、旧磨坊前（第 6–8 行）。巡逻的獾在第 3、5 行，不进这片。
  wolf_alley: { scene: 'alley', x0: 1, y0: 6, x1: 10, y1: 8 },
  bridge: { scene: 'bridge', x0: 1, y0: 1, x1: 8, y1: 5 },
  // 猪家宅地大路上，木头屋和砖头屋之间（三兄弟站的第 3 行不算）。
  weasel_yard: { scene: 'thatched', x0: 6, y0: 4, x1: 17, y1: 7 },
};

export function startBrawl(setup: BrawlSetup): BrawlState {
  return {
    id: setup.id,
    arena: ARENAS[setup.id],
    duck: setup.duck,
    facing: setup.facing,
    hp: DUCK_HP,
    foes: setup.foes.map((f) => ({ ...f, max: f.nerve, stun: 0, reel: 0, winded: false, tele: null, fled: false })),
    turn: 0,
    haste: false,
    chili: false,
    items: setup.items,
  };
}

export const brawlWon = (b: BrawlState): boolean => b.foes.every((f) => f.fled);
export const brawlLost = (b: BrawlState): boolean => b.hp <= 0;
export const activeFoes = (b: BrawlState): Foe[] => b.foes.filter((f) => !f.fled);

const inArena = (a: Arena, p: Pos) => p.x >= a.x0 && p.x <= a.x1 && p.y >= a.y0 && p.y <= a.y1;

/** Floor the fighters can stand on (ignores who is standing there). */
export function floor(a: Arena, p: Pos): boolean {
  if (!inArena(a, p)) return false;
  const map = CH1_MAPS[a.scene];
  const t = map.tiles[p.y]?.[p.x];
  return t !== undefined && CH1_WALKABLE[t] && !map.objects.some((o) => posEq(o.pos, p)) && !map.exits.some((e) => posEq(e.pos, p));
}

const foeAt = (b: BrawlState, p: Pos) => activeFoes(b).find((f) => posEq(f.pos, p));
const free = (b: BrawlState, p: Pos) => floor(b.arena, p) && !foeAt(b, p) && !posEq(b.duck, p);

const PERP: Record<Dir, [Dir, Dir]> = { up: ['left', 'right'], down: ['left', 'right'], left: ['up', 'down'], right: ['up', 'down'] };

function withFoe(b: BrawlState, id: string, patch: Partial<Foe>): BrawlState {
  return { ...b, foes: b.foes.map((f) => (f.id === id ? { ...f, ...patch } : f)) };
}

function hurt(b: BrawlState, f: Foe, events: BrawlEvent[], patch: Partial<Foe>): BrawlState {
  const nerve = f.nerve - 1;
  const fled = nerve <= 0;
  if (fled) events.push({ type: 'fled', foe: f.id });
  return withFoe(b, f.id, { ...patch, nerve, fled, tele: null, stun: fled ? 0 : (patch.stun ?? f.stun) });
}

/** The duck walks into a foe: punch him if he's dazed, otherwise shove him. */
function push(b: BrawlState, f: Foe, dir: Dir, events: BrawlEvent[]): BrawlState {
  if (f.stun > 0) {
    events.push({ type: 'punched', foe: f.id });
    return hurt(b, f, events, {});
  }
  if (f.kind === 'weasel' && !f.winded) {
    const side = PERP[dir].map((d) => addPos(f.pos, DIR_DELTA[d])).find((p) => free(b, p));
    if (side) {
      events.push({ type: 'dodged', foe: f.id });
      return withFoe(b, f.id, { pos: side, tele: null, winded: true });
    }
  }
  b = withFoe(b, f.id, { winded: false });
  f = { ...f, winded: false };
  const tiles = b.chili ? 2 : 1;
  let cur = b;
  let pos = f.pos;
  for (let i = 0; i < tiles; i++) {
    const next = addPos(pos, DIR_DELTA[dir]);
    if (!free(cur, next)) {
      events.push({ type: 'slammed', foe: f.id });
      return { ...hurt(cur, { ...f, pos }, events, { pos, stun: STUN_TURNS }), chili: false };
    }
    pos = next;
    cur = withFoe(cur, f.id, { pos, tele: null, reel: 1 });
  }
  events.push({ type: 'pushed', foe: f.id });
  return { ...cur, chili: false };
}

/** Tiles a foe would strike at the duck from where he stands, or null if out of reach. */
function reach(b: BrawlState, f: Foe): { dir: Dir; tiles: Pos[] } | null {
  const dx = b.duck.x - f.pos.x;
  const dy = b.duck.y - f.pos.y;
  const dist = Math.abs(dx) + Math.abs(dy);
  if (dx !== 0 && dy !== 0) return null;
  const dir = dirBetween(f.pos, b.duck);
  if (f.kind === 'weasel') return dist === 1 ? { dir, tiles: [b.duck] } : null;
  // Wolf lunges two tiles in a straight line.
  if (dist > 2) return null;
  const tiles: Pos[] = [];
  let p = f.pos;
  for (let i = 0; i < 2; i++) {
    p = addPos(p, DIR_DELTA[dir]);
    if (!floor(b.arena, p) || (foeAt(b, p) && !posEq(p, b.duck))) break;
    tiles.push(p);
  }
  return tiles.some((t) => posEq(t, b.duck)) ? { dir, tiles } : null;
}

/** First step on a shortest path towards any tile next to the duck. */
function approach(b: BrawlState, f: Foe): Pos | null {
  const key = (p: Pos) => `${p.x},${p.y}`;
  const goal = (p: Pos) => Math.abs(p.x - b.duck.x) + Math.abs(p.y - b.duck.y) === 1;
  const first = new Map<string, Pos | null>([[key(f.pos), null]]);
  const queue: Pos[] = [f.pos];
  while (queue.length) {
    const cur = queue.shift()!;
    for (const d of ['up', 'down', 'left', 'right'] as const) {
      const n = addPos(cur, DIR_DELTA[d]);
      if (first.has(key(n)) || !free(b, n)) continue;
      const head = first.get(key(cur)) ?? n;
      first.set(key(n), head);
      if (goal(n)) return head;
      queue.push(n);
    }
  }
  return null;
}

function foePhase(b: BrawlState, events: BrawlEvent[]): BrawlState {
  let cur = b;
  for (const id of b.foes.map((f) => f.id)) {
    const f = cur.foes.find((x) => x.id === id)!;
    if (f.fled) continue;
    if (f.stun > 0) {
      cur = withFoe(cur, id, { stun: f.stun - 1, tele: null });
      continue;
    }
    if (f.reel > 0) {
      cur = withFoe(cur, id, { reel: f.reel - 1, tele: null });
      continue;
    }
    if (f.tele) {
      if (f.tele.some((t) => posEq(t, cur.duck))) {
        events.push({ type: 'hit', foe: id });
        cur = { ...cur, hp: cur.hp - 1 };
      }
      cur = withFoe(cur, id, { tele: null });
      continue;
    }
    // The wolf is slow: he only acts on even turns.
    if (f.kind === 'wolf' && cur.turn % 2 === 1) continue;
    const r = reach(cur, f);
    if (r) {
      cur = withFoe(cur, id, { facing: r.dir, tele: r.tiles });
      continue;
    }
    const step = approach(cur, f);
    if (step) cur = withFoe(cur, id, { pos: step, facing: dirBetween(f.pos, step) });
  }
  return cur;
}

function finish(b: BrawlState, events: BrawlEvent[], spendsTurn: boolean): BrawlResult {
  let cur = b;
  if (spendsTurn && !brawlWon(cur)) {
    if (cur.haste) cur = { ...cur, haste: false };
    else cur = foePhase(cur, events);
    cur = { ...cur, turn: cur.turn + 1 };
  }
  if (brawlWon(cur)) events.push({ type: 'won' });
  else if (brawlLost(cur)) events.push({ type: 'lost' });
  return { state: cur, events };
}

function nearestFoe(b: BrawlState): Foe | null {
  const dist = (f: Foe) => Math.abs(f.pos.x - b.duck.x) + Math.abs(f.pos.y - b.duck.y);
  const inRange = activeFoes(b).filter((f) => dist(f) <= SLINGSHOT_RANGE);
  return inRange.sort((a, c) => dist(a) - dist(c))[0] ?? null;
}

export const canUse = (b: BrawlState, item: BrawlItem): boolean => {
  if (!b.items.includes(item)) return false;
  if (item === 'cake') return b.hp < DUCK_HP;
  if (item === 'slingshot') return nearestFoe(b) !== null;
  if (item === 'coffee') return !b.haste;
  return !b.chili;
};

export function applyBrawl(b: BrawlState, cmd: BrawlCommand): BrawlResult {
  if (brawlWon(b) || brawlLost(b)) return { state: b, events: [] };
  const events: BrawlEvent[] = [];
  switch (cmd.type) {
    case 'wait':
      return finish(b, events, true);
    case 'step': {
      const faced = { ...b, facing: cmd.dir };
      const target = addPos(b.duck, DIR_DELTA[cmd.dir]);
      const f = foeAt(b, target);
      if (f) return finish(push(faced, f, cmd.dir, events), events, true);
      if (!free(b, target)) return { state: faced, events: [{ type: 'bumped' }] };
      events.push({ type: 'moved' });
      return finish({ ...faced, duck: target }, events, true);
    }
    case 'use': {
      if (!canUse(b, cmd.item)) return { state: b, events: [] };
      const used = { ...b, items: b.items.filter((i) => i !== cmd.item) };
      events.push({ type: 'used', item: cmd.item });
      switch (cmd.item) {
        case 'cake':
          return finish({ ...used, hp: Math.min(DUCK_HP, used.hp + 1) }, events, true);
        case 'coffee':
          // Drinking is free; the next action is too.
          return finish({ ...used, haste: true }, events, false);
        case 'chili':
          return finish({ ...used, chili: true }, events, false);
        case 'slingshot': {
          const f = nearestFoe(used)!;
          return finish(withFoe(used, f.id, { stun: STUN_TURNS, tele: null }), events, true);
        }
      }
    }
  }
}
