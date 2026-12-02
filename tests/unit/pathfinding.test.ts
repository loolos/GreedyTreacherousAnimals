import { describe, expect, it } from 'vitest';
import { findPath, findPathToAdjacent } from '../../src/domain/pathfinding';
import { isWalkable } from '../../src/domain/grid';
import { parseMap } from '../../src/content/maps/parse';
import { world } from './helpers';

const maze = parseMap('field', ['TTTTT', 'T...T', 'TTT.T', 'T...T', 'TTTTT'], []);

describe('findPath (BFS)', () => {
  it('returns [] when already at the goal', () => {
    expect(findPath(maze, { x: 1, y: 1 }, { x: 1, y: 1 })).toEqual([]);
  });

  it('finds the shortest path around walls', () => {
    const path = findPath(maze, { x: 1, y: 1 }, { x: 1, y: 3 });
    expect(path).toEqual([
      { x: 2, y: 1 }, { x: 3, y: 1 }, { x: 3, y: 2 }, { x: 3, y: 3 }, { x: 2, y: 3 }, { x: 1, y: 3 },
    ]);
  });

  it('every step is orthogonal and walkable', () => {
    const map = world.maps.field;
    const path = findPath(map, world.start.pos, { x: 8, y: 5 })!;
    let prev = world.start.pos;
    for (const p of path) {
      expect(Math.abs(p.x - prev.x) + Math.abs(p.y - prev.y)).toBe(1);
      expect(isWalkable(map, p)).toBe(true);
      prev = p;
    }
  });

  it('returns null for blocked or unreachable goals', () => {
    expect(findPath(maze, { x: 1, y: 1 }, { x: 0, y: 0 })).toBeNull(); // tree
    expect(findPath(maze, { x: 1, y: 1 }, { x: 3, y: 2 }, [{ x: 3, y: 2 }])).toBeNull(); // actor on goal
    expect(findPath(maze, { x: 1, y: 1 }, { x: 1, y: 3 }, [{ x: 3, y: 2 }])).toBeNull(); // corridor blocked
  });

  it('cannot path onto an object tile (carrot plot)', () => {
    expect(findPath(world.maps.field, world.start.pos, { x: 5, y: 2 })).toBeNull();
  });
});

describe('findPathToAdjacent', () => {
  it('walks next to an interactable', () => {
    const path = findPathToAdjacent(world.maps.field, world.start.pos, { x: 7, y: 2 })!; // scarecrow
    const end = path[path.length - 1]!;
    expect(Math.abs(end.x - 7) + Math.abs(end.y - 2)).toBe(1);
  });

  it('returns [] when already adjacent', () => {
    expect(findPathToAdjacent(world.maps.field, { x: 4, y: 2 }, { x: 5, y: 2 })).toEqual([]);
  });

  it('returns null when every neighbour is blocked', () => {
    // The door's only open neighbour is where the wolf stands.
    expect(findPathToAdjacent(world.maps.home, { x: 1, y: 4 }, { x: 6, y: 3 }, [world.wolf.pos])).toBeNull();
  });
});
