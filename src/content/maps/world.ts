import type { World } from '../../domain/types';
import { parseMap } from './parse';

/*
 * 田地 field (dusk). Three harvestable carrot rows (C) in the middle column,
 * unripe crops (u) to the west, a scarecrow (S), and the path east to home (E).
 *   x 0123456789
 */
const FIELD = [
  'TTTTTTTTTT', // 0
  'T*..*..*.T', // 1
  'Tuu..C.S.T', // 2
  'T........T', // 3
  'Tuu..C..=E', // 4
  'T.......=T', // 5
  'Tuu..C*..T', // 6
  'TTTTTTTTTT', // 7
];

/*
 * 兔子家门前 home (night). The cottage (H) with its door (D) and lantern (L);
 * the path in from the field enters at the west edge (E).
 *   x 0123456789
 */
const HOME = [
  'TTTTTTTTTT', // 0
  'T*..HHHHbT', // 1
  'T...HHHH.T', // 2
  'Tb..HHDHLT', // 3
  'E=====...T', // 4
  'T.....*..T', // 5
  'Tb*.....bT', // 6
  'TTTTTTTTTT', // 7
];

export const WORLD: World = {
  maps: {
    field: parseMap('field', FIELD, [
      { id: 'exit_home', pos: { x: 9, y: 4 }, to: 'home', arrive: { x: 1, y: 4 }, arriveFacing: 'right' },
    ]),
    home: parseMap('home', HOME, [
      { id: 'entrance', pos: { x: 0, y: 4 }, to: 'field', arrive: { x: 8, y: 4 }, arriveFacing: 'left' },
    ]),
  },
  start: { scene: 'field', pos: { x: 4, y: 3 }, facing: 'down' },
  wolf: { scene: 'home', pos: { x: 6, y: 4 }, facing: 'up' },
  carrotTarget: 3,
  act3Radius: 2,
};

/** Rectangle covered by the cottage drawing on the home map (tile units). */
export const HOUSE_RECT = { x: 4, y: 1, w: 4, h: 3 } as const;
/** Tile in front of the door the rabbit walks through in the ending. */
export const DOOR_POS = { x: 6, y: 3 } as const;
