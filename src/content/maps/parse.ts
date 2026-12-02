import type { MapObject, ObjectKind, SceneExit, SceneId, SceneMap, TileKind } from '../../domain/types';

/** One character per tile. Objects sit on a walkable-looking base tile but always block. */
const LEGEND: Record<string, { tile: TileKind; object?: ObjectKind }> = {
  T: { tile: 'tree' },
  '.': { tile: 'grass' },
  '*': { tile: 'flowers' },
  '=': { tile: 'path' },
  F: { tile: 'fence' },
  b: { tile: 'bush' },
  H: { tile: 'house' },
  C: { tile: 'soil', object: 'carrot' },
  u: { tile: 'soil', object: 'crop' },
  S: { tile: 'grass', object: 'scarecrow' },
  D: { tile: 'house', object: 'door' },
  L: { tile: 'grass', object: 'lantern' },
  E: { tile: 'path' }, // exit tile; declared separately in `exits`
};

export function parseMap(id: SceneId, rows: readonly string[], exits: readonly SceneExit[]): SceneMap {
  const grid = rows.map((r) => r.replace(/\s+/g, ''));
  const height = grid.length;
  const width = grid[0]?.length ?? 0;
  const tiles: TileKind[][] = [];
  const objects: MapObject[] = [];
  const counters: Partial<Record<ObjectKind, number>> = {};
  grid.forEach((row, y) => {
    if (row.length !== width) throw new Error(`map ${id}: row ${y} has width ${row.length}, expected ${width}`);
    const line: TileKind[] = [];
    [...row].forEach((ch, x) => {
      const def = LEGEND[ch];
      if (!def) throw new Error(`map ${id}: unknown tile '${ch}' at ${x},${y}`);
      line.push(def.tile);
      if (def.object) {
        const n = (counters[def.object] ?? 0) + 1;
        counters[def.object] = n;
        objects.push({ id: `${def.object}_${n}`, kind: def.object, pos: { x, y } });
      }
    });
    tiles.push(line);
  });
  for (const e of exits) {
    if (grid[e.pos.y]?.[e.pos.x] !== 'E') throw new Error(`map ${id}: exit ${e.id} is not on an 'E' tile`);
  }
  return { id, width, height, tiles, objects, exits };
}
