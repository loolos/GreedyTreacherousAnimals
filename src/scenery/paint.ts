/**
 * 地图布景：把格子地图翻译成一组贴图绘制指令（纯函数，无 DOM），由 SceneryCanvas 画到画布上。
 * 贴图来自 Ninja Adventure 素材包（CC0），只打包实际用到的图块，见 tools/art/build_scenery_atlas.py。
 */
import { SPRITES, type SpriteName } from './atlas.gen';

/** One sprite drawn at tile coordinates (x, y = top-left, in tiles). `scale` 1 = native 16 px per tile. */
export interface DrawOp {
  readonly s: SpriteName;
  readonly x: number;
  readonly y: number;
  readonly scale?: number;
}

export interface Scenery {
  readonly width: number;
  readonly height: number;
  /** Flat ground, drawn first in order. */
  readonly ground: readonly DrawOp[];
  /** Standing things (trees, houses, furniture), drawn after the ground, sorted by their bottom edge. */
  readonly props: readonly DrawOp[];
}

/** Deterministic per-tile hash so variants never shuffle between renders. */
export function hash(x: number, y: number): number {
  let h = (x * 374761393 + y * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return (h ^ (h >>> 16)) >>> 0;
}

export function pick<T>(list: readonly T[], x: number, y: number, salt = 0): T {
  return list[hash(x + salt * 31, y - salt * 17) % list.length]!;
}

/** Size of a sprite in tiles. */
export function spriteSize(s: SpriteName): { w: number; h: number } {
  const r = SPRITES[s];
  return { w: r[2] / 16, h: r[3] / 16 };
}

const DIRT: readonly SpriteName[] = [
  'dirt_o', 'dirt_vs', 'dirt_hw', 'dirt_sw', 'dirt_vn', 'dirt_v', 'dirt_nw', 'dirt_w',
  'dirt_he', 'dirt_se', 'dirt_h', 'dirt_s', 'dirt_ne', 'dirt_e', 'dirt_n', 'dirt_c',
];

/**
 * Dirt-on-grass autotile from the four orthogonal neighbours (N=1, E=2, S=4, W=8).
 * Off-map neighbours count as dirt, so paths that lead to an exit run off the edge.
 */
export function dirtTile(same: (x: number, y: number) => boolean, x: number, y: number): SpriteName {
  const n = same(x, y - 1) ? 1 : 0;
  const e = same(x + 1, y) ? 2 : 0;
  const s = same(x, y + 1) ? 4 : 0;
  const w = same(x - 1, y) ? 8 : 0;
  return DIRT[n | e | s | w]!;
}

/** Predicate over a grid where off-map cells count as matching. */
export function matcher<K>(tiles: readonly (readonly K[])[], test: (k: K) => boolean) {
  return (x: number, y: number) => {
    const row = tiles[y];
    if (!row || x < 0 || x >= row.length) return true;
    return test(row[x]!);
  };
}

/** A tree on a tile: the 2×2 sprite drawn at 1.5 tiles, standing on the tile's bottom edge. */
export function tree(s: SpriteName, x: number, y: number): DrawOp {
  return { s, x: x - 0.25, y: y - 0.5, scale: 0.75 };
}

export const GRASS: readonly SpriteName[] = ['grass0', 'grass0', 'grass0', 'grass1', 'grass2', 'grass3', 'grass4', 'grass5', 'grass6'];
export const TUFTS: readonly SpriteName[] = ['tuft0', 'tuft3', 'tuft3'];
export const BUSHES: readonly SpriteName[] = ['bush0', 'bush1', 'bush2'];

/** A small ground detail at half size, nudged to a stable spot inside the tile. */
export function detail(s: SpriteName, x: number, y: number, scale = 0.5): DrawOp {
  const free = 1 - scale;
  const h = hash(x, y + 7);
  return { s, x: x + ((h % 5) / 4) * free, y: y + (((h >>> 4) % 5) / 4) * free, scale };
}

/** Plain grass, sometimes with a small tuft on top (about one tile in eight). */
export function grass(ground: DrawOp[], x: number, y: number, tufts = true): void {
  ground.push({ s: pick(GRASS, x, y), x, y });
  if (tufts && hash(x, y) % 8 === 0) ground.push(detail(pick(TUFTS, x, y, 1), x, y));
}

/** Props sorted bottom edge first (painter's order); ties keep insertion order. */
export function sortProps(props: readonly DrawOp[]): DrawOp[] {
  const bottom = (o: DrawOp) => o.y + spriteSize(o.s).h * (o.scale ?? 1);
  return props
    .map((o, i) => ({ o, i }))
    .sort((a, b) => bottom(a.o) - bottom(b.o) || a.i - b.i)
    .map((e) => e.o);
}
