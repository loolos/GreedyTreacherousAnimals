import { DIR_DELTA, TILE_WALKABLE, addPos, posEq } from './types';
import type { Dir, MapObject, Pos, SceneExit, SceneMap } from './types';

export const inBounds = (map: SceneMap, p: Pos): boolean =>
  p.x >= 0 && p.y >= 0 && p.x < map.width && p.y < map.height;

export const tileAt = (map: SceneMap, p: Pos) => (inBounds(map, p) ? map.tiles[p.y]?.[p.x] : undefined);

export const objectAt = (map: SceneMap, p: Pos): MapObject | undefined =>
  map.objects.find((o) => posEq(o.pos, p));

export const exitAt = (map: SceneMap, p: Pos): SceneExit | undefined => map.exits.find((e) => posEq(e.pos, p));

/**
 * Terrain + object walkability. `extraBlocked` covers dynamic blockers such as actors.
 */
export function isWalkable(map: SceneMap, p: Pos, extraBlocked: readonly Pos[] = []): boolean {
  const tile = tileAt(map, p);
  if (tile === undefined || !TILE_WALKABLE[tile]) return false;
  if (objectAt(map, p)) return false;
  return !extraBlocked.some((b) => posEq(b, p));
}

export const neighbors = (p: Pos): Pos[] =>
  (Object.keys(DIR_DELTA) as Dir[]).map((d) => addPos(p, DIR_DELTA[d]));

export const isAdjacent = (a: Pos, b: Pos): boolean => Math.abs(a.x - b.x) + Math.abs(a.y - b.y) === 1;
