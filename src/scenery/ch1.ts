/** 第一章地图（鸭子家、小街、茅草屋前、东边路、小巷）的布景。 */
import type { Ch1Map } from '../ch1/world';
import type { SpriteName } from './atlas.gen';
import { BUSHES, detail, dirtTile, grass, hash, matcher, pick, sortProps, tree, type DrawOp, type Scenery } from './paint';

const PAVE: readonly SpriteName[] = ['pave0', 'pave0', 'pave1'];
const WOOD: readonly SpriteName[] = ['wood0'];
const DARK_PAVE: readonly SpriteName[] = ['dpave0', 'dpave1', 'dpave2', 'dpave3'];
const DARK_GRASS: readonly SpriteName[] = ['dgrass0', 'dgrass0', 'dgrass1', 'dgrass2'];
const CRATES: readonly SpriteName[] = ['crate0', 'crate0', 'crate1', 'barrel', 'sacks'];

export function ch1Scenery(map: Ch1Map): Scenery {
  const ground: DrawOp[] = [];
  const props: DrawOp[] = [];
  const alley = map.id === 'alley';
  const isPath = matcher(map.tiles, (k) => k === 'path');
  const at = (x: number, y: number) => map.tiles[y]?.[x];

  map.tiles.forEach((row, y) =>
    row.forEach((kind, x) => {
      switch (kind) {
        case 'floor':
          ground.push({ s: map.id === 'street' ? 'tile0' : pick(WOOD, x, y), x, y });
          break;
        case 'wall':
          ground.push({ s: wallTile(map, x, y), x, y });
          break;
        case 'path':
          ground.push({ s: dirtTile(isPath, x, y), x, y });
          break;
        case 'cobble':
          ground.push({ s: pick(alley ? DARK_PAVE : PAVE, x, y), x, y });
          break;
        case 'crate':
          ground.push({ s: pick(DARK_PAVE, x, y), x, y });
          props.push({ s: pick(CRATES, x, y), x, y });
          break;
        case 'mill':
          ground.push({ s: pick(DARK_PAVE, x, y), x, y });
          props.push({ s: at(x + 1, y) === 'mill' ? 'wall_beige' : 'wall_beige_door', x, y });
          break;
        case 'flowers':
          grass(ground, x, y, false);
          ground.push(detail(pick(['flowers_red', 'flowers_pink', 'sunflower'], x, y), x, y, 0.75));
          break;
        case 'bush':
          grass(ground, x, y, false);
          props.push({ s: pick(BUSHES, x, y), x, y });
          break;
        case 'tree':
          if (alley) ground.push({ s: pick(DARK_GRASS, x, y), x, y });
          else grass(ground, x, y, false);
          props.push(tree(alley ? pick(['tree_pine', 'tree_dead', 'tree_pine'], x, y) : pick(['tree_round', 'tree_round', 'tree_pine'], x, y), x, y));
          break;
        case 'grass':
          if (alley) {
            ground.push({ s: pick(DARK_GRASS, x, y), x, y });
            if (hash(x, y) % 6 === 0) ground.push(detail(pick(['pebbles', 'twigs'], x, y, 2), x, y, 0.75));
          } else grass(ground, x, y);
          break;
        default:
          // house / shop / thatch: grass underneath; the building is a prop (below)
          grass(ground, x, y, false);
      }
    }),
  );

  for (const o of map.objects) {
    const { x, y } = o.pos;
    switch (o.kind) {
      case 'bed':
        // A bed spans two B tiles; draw it once, from the top one.
        if (!map.objects.some((p) => p.kind === 'bed' && p.pos.x === x && p.pos.y === y - 1))
          props.push({ s: 'bed', x, y });
        break;
      case 'desk':
        props.push({ s: 'desk', x, y });
        break;
      case 'fridge':
        props.push({ s: 'cabinet', x, y: y - 1 });
        break;
      case 'license':
        props.push({ s: 'frame', x, y: y + 0.1 });
        break;
      case 'counter':
        if (!map.objects.some((p) => p.kind === 'counter' && p.pos.y === y && p.pos.x === x - 1))
          props.push({ s: 'counter', x, y: y + 0.15 });
        break;
      case 'cracks':
        props.push({ s: 'letter', x: x + 0.2, y: y + 0.25, scale: 0.6 });
        break;
    }
  }

  if (map.id === 'duck_home') {
    const door = map.exits[0];
    if (door) ground.push({ s: 'mat', x: door.pos.x, y: door.pos.y });
  }
  if (map.id === 'street') {
    buildings(map, props);
  }
  if (map.id === 'east_road') {
    // 朱老二的木头屋：木屋图块；朱老三的砖头屋：红瓦红墙，结实。
    const w = bounds(map, 'woodhouse');
    if (w) props.push({ s: 'cottage', x: w.x, y: w.y + w.h - 3 });
    const b = bounds(map, 'brickhouse');
    if (b) redHouse(map, 'brickhouse', b, props);
  }
  if (map.id === 'thatched') {
    const q = bounds(map, 'thatch');
    if (q) {
      const hutX = q.x + Math.floor((q.w - 3) / 2);
      props.push({ s: 'hut_thatch', x: hutX, y: q.y + q.h - 3 });
      for (const side of [q.x, q.x + q.w - 1]) {
        if (side >= hutX && side < hutX + 3) continue;
        props.push({ s: 'hay_bale', x: side, y: q.y + q.h - 2 });
        if (q.h > 2) props.push({ s: pick(BUSHES, side, q.y), x: side, y: q.y });
      }
    }
  }

  return { width: map.width, height: map.height, ground, props: sortProps(props) };
}

/** Duck's house front (H) and the rabbit mother's shop (S) on the street map. */
function buildings(map: Ch1Map, props: DrawOp[]) {
  const h = bounds(map, 'house');
  if (h) {
    // The 4×3 cottage; on the street only its lower two rows show (the roof runs off the top edge).
    props.push({ s: 'cottage_b', x: h.x, y: h.y + h.h - 3 });
  }
  const s = bounds(map, 'shop');
  if (s) redHouse(map, 'shop', s, props);
}

/** A red-roofed building: roof along the top row, red walls below (rabbit's shop, 老三's brick house). */
function redHouse(map: Ch1Map, kind: string, r: { x: number; y: number; w: number; h: number }, props: DrawOp[]) {
  for (let x = r.x; x < r.x + r.w; x++) {
    const roof: SpriteName = x === r.x ? 'roof_red_w' : x === r.x + r.w - 1 ? 'roof_red_e' : 'roof_red';
    props.push({ s: roof, x, y: r.y });
    for (let y = r.y + 1; y < r.y + r.h; y++) {
      if (map.tiles[y]?.[x] !== kind) continue;
      props.push({ s: x === r.x ? 'wall_red_w' : 'wall_red_e', x, y });
    }
  }
}

function bounds(map: Ch1Map, kind: string) {
  let x0 = Infinity, y0 = Infinity, x1 = -1, y1 = -1;
  map.tiles.forEach((row, y) =>
    row.forEach((k, x) => {
      if (k !== kind) return;
      x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y);
    }),
  );
  return x1 < 0 ? null : { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
}

/** Interior wall frame: walls run along the map edges. */
function wallTile(map: Ch1Map, x: number, y: number): SpriteName {
  const top = y === 0, bottom = y === map.height - 1, left = x === 0, right = x === map.width - 1;
  if (top) return left ? 'wall_nw' : right ? 'wall_ne' : 'wall_n';
  if (bottom) return left ? 'wall_sw' : right ? 'wall_se' : 'wall_s';
  return left ? 'wall_w' : 'wall_e';
}
