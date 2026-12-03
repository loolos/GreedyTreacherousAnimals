import { describe, expect, it } from 'vitest';
import { findGridPath, gridWalkable, parseGridMap, type LegendEntry } from '../../src/engine/grid';
import { patrolPositions, patrolRoute, visionTiles } from '../../src/engine/patrols';

type Tile = 'floor' | 'wall';
const LEGEND: Record<string, LegendEntry<Tile, 'box'>> = {
  _: { tile: 'floor' },
  W: { tile: 'wall' },
  b: { tile: 'floor', object: 'box' },
  D: { tile: 'floor', exit: true },
};
const WALK: Record<Tile, boolean> = { floor: true, wall: false };
const map = parseGridMap('room', ['WWWWW', 'W_b_W', 'W___D', 'WWWWW'], [
  { id: 'door', pos: { x: 4, y: 2 }, to: null, arrive: { x: 0, y: 0 }, arriveFacing: 'down' },
], LEGEND);

describe('engine: grid maps', () => {
  it('parses tiles, numbers objects and checks exits', () => {
    expect(map.width).toBe(5);
    expect(map.objects).toEqual([{ id: 'box_1', kind: 'box', pos: { x: 2, y: 1 } }]);
    expect(gridWalkable(map, WALK, { x: 1, y: 1 })).toBe(true);
    expect(gridWalkable(map, WALK, { x: 2, y: 1 })).toBe(false);
    expect(() => parseGridMap('bad', ['W_', 'W'], [], LEGEND)).toThrow(/width/);
    expect(() => parseGridMap('bad', ['W?'], [], LEGEND)).toThrow(/unknown tile/);
    expect(() =>
      parseGridMap('bad', ['W_'], [{ id: 'x', pos: { x: 1, y: 0 }, to: null, arrive: { x: 0, y: 0 }, arriveFacing: 'up' }], LEGEND),
    ).toThrow(/exit/);
  });

  it('finds paths around objects, onto an exit only as the goal', () => {
    const open = (p: { x: number; y: number }) => gridWalkable(map, WALK, p);
    const exitAt = (p: { x: number; y: number }) => p.x === 4 && p.y === 2;
    expect(findGridPath({ x: 1, y: 1 }, { x: 3, y: 1 }, open, exitAt)).toHaveLength(4);
    expect(findGridPath({ x: 1, y: 1 }, { x: 4, y: 2 }, open, exitAt)?.at(-1)).toEqual({ x: 4, y: 2 });
    expect(findGridPath({ x: 1, y: 1 }, { x: 2, y: 1 }, open, exitAt, true)).toEqual([]);
    expect(findGridPath({ x: 1, y: 1 }, { x: 0, y: 0 }, open, exitAt)).toBeNull();
  });
});

describe('engine: patrols', () => {
  it('walks back and forth, once, or after a delay; sees straight ahead until blocked', () => {
    const pp = { id: 'p', waypoints: [{ x: 1, y: 2 }, { x: 3, y: 2 }] };
    expect(patrolRoute(pp).map((p) => p.x)).toEqual([1, 2, 3, 2]);
    expect(patrolPositions([pp], 2, 'guard')[0]).toMatchObject({ pos: { x: 3, y: 2 }, facing: 'left', character: 'guard' });
    expect(patrolPositions([{ ...pp, once: true }], 2, 'guard')).toEqual([]);
    expect(patrolPositions([{ ...pp, enterAt: 3 }], 2, 'guard')).toEqual([]);
    const seen = visionTiles({ pos: { x: 1, y: 2 }, facing: 'right' }, 5, (p) => gridWalkable(map, WALK, p));
    expect(seen).toEqual([{ x: 2, y: 2 }, { x: 3, y: 2 }, { x: 4, y: 2 }]);
  });
});
