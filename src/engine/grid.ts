/**
 * 章节通用：格子地图（字符画解析、可走判断、寻路）。不依赖 React / DOM，也不认识任何具体章节。
 * 一章自己定义地块种类、物件种类、场景 ID 和字符图例（LEGEND），交给这里解析。
 */
import { DIR_DELTA, addPos, posEq, type Dir, type Pos } from '../domain/types';

export interface GridObject<Kind extends string = string> {
  readonly id: string;
  readonly kind: Kind;
  readonly pos: Pos;
}

export interface GridExit<Scene extends string = string> {
  readonly id: string;
  readonly pos: Pos;
  readonly to: Scene | null;
  readonly arrive: Pos;
  readonly arriveFacing: Dir;
}

export interface GridMap<Tile extends string = string, Kind extends string = string, Scene extends string = string> {
  readonly id: Scene;
  readonly width: number;
  readonly height: number;
  readonly tiles: readonly (readonly Tile[])[];
  readonly objects: readonly GridObject<Kind>[];
  readonly exits: readonly GridExit<Scene>[];
}

/** What one map character stands for: a tile, optionally an object on it, or an exit. */
export interface LegendEntry<Tile extends string, Kind extends string> {
  readonly tile: Tile;
  readonly object?: Kind;
  readonly exit?: true;
}

/**
 * Parses a map drawn as text, one character per tile. Objects get ids `<kind>_<n>` numbered in reading
 * order. Every exit must sit on a character whose legend entry is an exit. Throws on a malformed map.
 */
export function parseGridMap<Tile extends string, Kind extends string, Scene extends string>(
  id: Scene,
  rows: readonly string[],
  exits: readonly GridExit<Scene>[],
  legend: Readonly<Record<string, LegendEntry<Tile, Kind>>>,
): GridMap<Tile, Kind, Scene> {
  const width = rows[0]!.length;
  const tiles: Tile[][] = [];
  const objects: GridObject<Kind>[] = [];
  const counters: Partial<Record<Kind, number>> = {};
  rows.forEach((row, y) => {
    if (row.length !== width) throw new Error(`map ${id}: row ${y} has width ${row.length}, expected ${width}`);
    tiles.push(
      [...row].map((ch, x) => {
        const def = legend[ch];
        if (!def) throw new Error(`map ${id}: unknown tile '${ch}' at ${x},${y}`);
        if (def.object) {
          const n = (counters[def.object] ?? 0) + 1;
          counters[def.object] = n;
          objects.push({ id: `${def.object}_${n}`, kind: def.object, pos: { x, y } });
        }
        return def.tile;
      }),
    );
  });
  for (const e of exits) {
    const ch = rows[e.pos.y]?.[e.pos.x];
    if (ch === undefined || !legend[ch]?.exit) throw new Error(`map ${id}: exit ${e.id} is not on an exit tile`);
  }
  return { id, width, height: rows.length, tiles, objects, exits };
}

/** The tile is on the map, its terrain is walkable, and no object stands on it. */
export function gridWalkable<Tile extends string>(
  map: GridMap<Tile>,
  walkableTiles: Readonly<Record<Tile, boolean>>,
  p: Pos,
): boolean {
  const t = map.tiles[p.y]?.[p.x];
  return t !== undefined && walkableTiles[t] && !map.objects.some((o) => posEq(o.pos, p));
}

export const isAdjacent = (a: Pos, b: Pos): boolean => Math.abs(a.x - b.x) + Math.abs(a.y - b.y) === 1;

/**
 * BFS path (excluding start, including goal); [] when already there, null if unreachable.
 * `open` says which tiles can be walked on; exit tiles are never walked through, only aimed at.
 * With `toAdjacent`, any tile next to `goal` will do.
 */
export function findGridPath(
  start: Pos,
  goal: Pos,
  open: (p: Pos) => boolean,
  exitAt: (p: Pos) => boolean,
  toAdjacent = false,
): Pos[] | null {
  const isGoal = (p: Pos) => (toAdjacent ? isAdjacent(p, goal) : posEq(p, goal));
  if (isGoal(start)) return [];
  const passable = (p: Pos) => open(p) || exitAt(p);
  if (!toAdjacent && !passable(goal)) return null;
  const key = (p: Pos) => `${p.x},${p.y}`;
  const prev = new Map<string, Pos | null>([[key(start), null]]);
  const queue: Pos[] = [start];
  while (queue.length) {
    const cur = queue.shift()!;
    for (const d of Object.values(DIR_DELTA)) {
      const n = addPos(cur, d);
      if (prev.has(key(n)) || !passable(n)) continue;
      // Only the goal may be an exit tile (never path through one).
      if (exitAt(n) && !(isGoal(n) && !toAdjacent)) continue;
      prev.set(key(n), cur);
      if (isGoal(n)) {
        const path: Pos[] = [];
        let p: Pos | null = n;
        while (p && !posEq(p, start)) {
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
