/** 第一章地图（鸭子家、镇子、猪家宅地、小巷、桥洞）的布景。 */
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
        case 'lamp':
          grass(ground, x, y, false);
          props.push({ s: 'lamp_post', x, y });
          break;
        case 'ruin_thatch':
          // Blown away: straw and scrap paper all over the bare ground.
          ground.push({ s: dirtTile(() => true, x, y), x, y });
          props.push(detail(pick(['hay_bale', 'twigs', 'twigs'], x, y), x, y, 0.8));
          break;
        case 'ruin_wood':
          // Smashed: broken planks and logs.
          ground.push({ s: dirtTile(() => true, x, y), x, y });
          props.push(detail(pick(['logs', 'crate1', 'twigs', 'logs'], x, y), x, y, 0.85));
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
      case 'olddoor':
        // Drawn with the old house's walls (beigeHouse puts the door in the middle).
        break;
      // 老三的书房（第 2 天夜里）。
      case 'draft':
        props.push({ s: 'desk', x, y });
        break;
      case 'photo':
        props.push({ s: 'frame', x, y: y + 0.1 });
        break;
      case 'basket':
        props.push({ s: 'barrel', x: x + 0.2, y: y + 0.3, scale: 0.6 });
        break;
      case 'shelf':
        // Against the back wall a tall cabinet; out in the room, sacks of Percy's seed and grain.
        props.push(y === 1 ? { s: 'cabinet', x, y: y - 1 } : { s: 'sacks', x, y });
        break;
      case 'plant':
        props.push({ s: 'plant', x, y });
        break;
      case 'studydoor':
        props.push({ s: 'door_wood', x, y });
        break;
      // 老二的木头屋（第 2 天夜里）。
      case 'secondbed':
        if (!map.objects.some((p) => p.kind === 'secondbed' && p.pos.x === x && p.pos.y === y - 1))
          props.push({ s: 'bed', x, y });
        break;
      case 'shoebox':
        props.push({ s: 'crate0', x: x + 0.2, y: y + 0.35, scale: 0.5 });
        break;
      case 'ledger':
        props.push({ s: 'cabinet', x, y: y - 1 });
        break;
      case 'relics':
        props.push(y === 1 ? { s: 'sacks', x, y } : { s: 'barrel', x, y });
        break;
      case 'housedoor':
      case 'window':
      case 'wooddoor':
      case 'studywindow':
      case 'kite':
        break;
    }
  }

  if (map.id === 'duck_home') {
    const door = map.exits[0];
    if (door) ground.push({ s: 'mat', x: door.pos.x, y: door.pos.y });
  }
  buildings(map, props);

  return { width: map.width, height: map.height, ground, props: sortProps(props) };
}

/** Every building block on the map, whichever map it is (the town shows the 猪家 houses too). */
function buildings(map: Ch1Map, props: DrawOp[]) {
  // 鸭子家：4×3 小屋；若只有两行（屋顶出了地图上沿）就只画下半截。
  for (const h of blocks(map, 'house')) props.push({ s: h.h >= 3 ? 'cottage' : 'cottage_b', x: h.x, y: h.y + h.h - 3 });
  for (const r of blocks(map, 'shop')) redHouse(map, 'shop', r, props);
  // 猪老二的木头屋：木屋图块；猪老三的砖头屋：红瓦红墙，结实。
  for (const w of blocks(map, 'woodhouse')) props.push({ s: 'cottage', x: w.x, y: w.y + w.h - 3 });
  for (const r of blocks(map, 'brickhouse')) redHouse(map, 'brickhouse', r, props);
  // 老三书房的窗：砖墙上嵌一扇格子窗（素材图块，作者 2026-12-02 嫌手画的窗好笑）。
  for (const o of map.objects) if (o.kind === 'studywindow') props.push({ s: 'window_lattice', x: o.pos.x, y: o.pos.y });
  // 镇东头的小楼：有扇关着的门（夜里去敲，鸭子不干破门而入的事）。
  for (const r of blocks(map, 'townhouse')) beigeHouse(r, props, map.objects.some((o) => o.kind === 'housedoor' && o.pos.x >= r.x && o.pos.x < r.x + r.w && o.pos.y >= r.y && o.pos.y < r.y + r.h));
  // 北街小楼（猪老爷子为那位小姐租的）：大一些的米色房子，门关着。
  for (const r of blocks(map, 'oldhouse')) beigeHouse(r, props, true);
  for (const q of blocks(map, 'thatch')) {
    const hutX = q.x + Math.floor((q.w - 3) / 2);
    props.push({ s: 'hut_thatch', x: hutX, y: q.y + q.h - 3 });
    for (const side of [q.x, q.x + q.w - 1]) {
      if (side >= hutX && side < hutX + 3) continue;
      props.push({ s: 'hay_bale', x: side, y: q.y + q.h - 2 });
      if (q.h > 2) props.push({ s: pick(BUSHES, side, q.y), x: side, y: q.y });
    }
  }
}

type Rect = { x: number; y: number; w: number; h: number };

/** Beige walls under a beige roof; `door` puts a closed door in the middle of the bottom row. */
function beigeHouse(r: Rect, props: DrawOp[], door: boolean) {
  const doorX = r.x + Math.floor(r.w / 2);
  for (let x = r.x; x < r.x + r.w; x++) {
    // Three rows or more: a two-row roof, so it reads as a house and not a wall.
    const roofRows = r.h >= 3 ? 2 : 1;
    for (let y = r.y; y < r.y + roofRows; y++) props.push({ s: 'roof_beige', x, y });
    for (let y = r.y + roofRows; y < r.y + r.h; y++) {
      props.push({ s: door && x === doorX && y === r.y + r.h - 1 ? 'wall_beige_door' : 'wall_beige', x, y });
    }
  }
}

/** A red-roofed building: roof along the top row, red walls below (rabbit's shop, 老三's brick house). */
function redHouse(map: Ch1Map, kind: string, r: Rect, props: DrawOp[]) {
  for (let x = r.x; x < r.x + r.w; x++) {
    const roof: SpriteName = x === r.x ? 'roof_red_w' : x === r.x + r.w - 1 ? 'roof_red_e' : 'roof_red';
    props.push({ s: roof, x, y: r.y });
    for (let y = r.y + 1; y < r.y + r.h; y++) {
      if (map.tiles[y]?.[x] !== kind) continue;
      props.push({ s: x === r.x ? 'wall_red_w' : 'wall_red_e', x, y });
    }
  }
}

/** Bounding boxes of the 4-connected blocks of one tile kind. */
function blocks(map: Ch1Map, kind: string): Rect[] {
  const seen = new Set<string>();
  const out: Rect[] = [];
  map.tiles.forEach((row, y0) =>
    row.forEach((k, x0) => {
      if (k !== kind || seen.has(`${x0},${y0}`)) return;
      let x1 = x0, y1 = y0, xa = x0, ya = y0;
      const stack = [[x0, y0] as const];
      seen.add(`${x0},${y0}`);
      while (stack.length) {
        const [x, y] = stack.pop()!;
        xa = Math.min(xa, x); ya = Math.min(ya, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y);
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
          const nx = x + dx, ny = y + dy;
          if (map.tiles[ny]?.[nx] !== kind || seen.has(`${nx},${ny}`)) continue;
          seen.add(`${nx},${ny}`);
          stack.push([nx, ny]);
        }
      }
      out.push({ x: xa, y: ya, w: x1 - xa + 1, h: y1 - ya + 1 });
    }),
  );
  return out;
}

/** Interior wall frame: walls run along the map edges. */
function wallTile(map: Ch1Map, x: number, y: number): SpriteName {
  const top = y === 0, bottom = y === map.height - 1, left = x === 0, right = x === map.width - 1;
  if (top) return left ? 'wall_nw' : right ? 'wall_ne' : 'wall_n';
  if (bottom) return left ? 'wall_sw' : right ? 'wall_se' : 'wall_s';
  return left ? 'wall_w' : 'wall_e';
}
