import { isWalkable, neighbors } from './grid';
import { posEq } from './types';
import type { Pos, SceneMap } from './types';

const key = (p: Pos) => `${p.x},${p.y}`;

/**
 * Breadth-first search on the 4-connected grid.
 * Returns the steps to take (excluding `start`, including `goal`), [] if already there,
 * or null if the goal cannot be reached.
 */
export function findPath(
  map: SceneMap,
  start: Pos,
  goal: Pos,
  extraBlocked: readonly Pos[] = [],
): Pos[] | null {
  if (posEq(start, goal)) return [];
  if (!isWalkable(map, goal, extraBlocked)) return null;
  return bfs(map, start, (p) => posEq(p, goal), extraBlocked);
}

/**
 * Shortest path to any walkable tile orthogonally adjacent to `target`
 * (used to walk up to an interactable). [] if already adjacent.
 */
export function findPathToAdjacent(
  map: SceneMap,
  start: Pos,
  target: Pos,
  extraBlocked: readonly Pos[] = [],
): Pos[] | null {
  const isGoal = (p: Pos) => Math.abs(p.x - target.x) + Math.abs(p.y - target.y) === 1;
  if (isGoal(start)) return [];
  return bfs(map, start, isGoal, extraBlocked);
}

function bfs(map: SceneMap, start: Pos, isGoal: (p: Pos) => boolean, extraBlocked: readonly Pos[]): Pos[] | null {
  const prev = new Map<string, Pos | null>([[key(start), null]]);
  const queue: Pos[] = [start];
  for (let i = 0; i < queue.length; i++) {
    const cur = queue[i]!;
    if (isGoal(cur) && !posEq(cur, start)) {
      const path: Pos[] = [];
      let node: Pos | null = cur;
      while (node && !posEq(node, start)) {
        path.unshift(node);
        node = prev.get(key(node)) ?? null;
      }
      return path;
    }
    for (const n of neighbors(cur)) {
      if (prev.has(key(n)) || !isWalkable(map, n, extraBlocked)) continue;
      prev.set(key(n), cur);
      queue.push(n);
    }
  }
  return null;
}
