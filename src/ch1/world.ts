/**
 * 第一章试玩段的地图与场景数据（纯数据，无 React）。
 * 地图字符见 LEGEND；每个字符一格。剧本见 docs/CH1_OPENING_SCRIPT.md。
 */
import type { Dir, Pos } from '../domain/types';

export type Ch1SceneId = 'duck_home' | 'street' | 'thatched' | 'alley' | 'east_road' | 'bridge';

export type Ch1Tile =
  | 'floor' | 'wall' | 'grass' | 'flowers' | 'path' | 'cobble' | 'tree' | 'bush'
  | 'crate' | 'house' | 'shop' | 'thatch' | 'mill' | 'woodhouse' | 'brickhouse';

export const CH1_WALKABLE: Readonly<Record<Ch1Tile, boolean>> = {
  floor: true, grass: true, flowers: true, path: true, cobble: true,
  wall: false, tree: false, bush: false, crate: false, house: false, shop: false, thatch: false, mill: false,
  woodhouse: false, brickhouse: false,
};

export type Ch1ObjectKind = 'bed' | 'desk' | 'fridge' | 'license' | 'counter' | 'cracks';

export interface Ch1Object {
  readonly id: string;
  readonly kind: Ch1ObjectKind;
  readonly pos: Pos;
}

export interface Ch1Exit {
  readonly id: string;
  readonly pos: Pos;
  readonly to: Ch1SceneId | null;
  readonly arrive: Pos;
  readonly arriveFacing: Dir;
}

export interface Ch1Map {
  readonly id: Ch1SceneId;
  readonly width: number;
  readonly height: number;
  readonly tiles: readonly (readonly Ch1Tile[])[];
  readonly objects: readonly Ch1Object[];
  readonly exits: readonly Ch1Exit[];
}

export type CharacterId =
  | 'duck_detective' | 'duck_roommate' | 'rabbit_mother' | 'pig_eldest' | 'pig_second' | 'pig_third'
  | 'wolf' | 'weasel' | 'badger_police';

export interface NpcPlacement {
  readonly id: 'roommate' | 'rabbit' | 'pig_eldest' | 'pig_second' | 'pig_third' | 'wolf' | 'weasel';
  readonly character: CharacterId;
  readonly scene: Ch1SceneId;
  readonly pos: Pos;
  readonly facing: Dir;
}

export interface PatrolDef {
  readonly id: string;
  /** Ping-pong route between consecutive waypoints (straight lines). */
  readonly waypoints: readonly Pos[];
}

const LEGEND: Record<string, { tile: Ch1Tile; object?: Ch1ObjectKind; exit?: true }> = {
  '.': { tile: 'grass' },
  '*': { tile: 'flowers' },
  '=': { tile: 'path' },
  ',': { tile: 'cobble' },
  _: { tile: 'floor' },
  W: { tile: 'wall' },
  T: { tile: 'tree' },
  b: { tile: 'bush' },
  '#': { tile: 'crate' },
  H: { tile: 'house' },
  S: { tile: 'shop' },
  Q: { tile: 'thatch' },
  M: { tile: 'mill' },
  O: { tile: 'woodhouse' },
  Z: { tile: 'brickhouse' },
  B: { tile: 'floor', object: 'bed' },
  K: { tile: 'floor', object: 'desk' },
  R: { tile: 'floor', object: 'fridge' },
  L: { tile: 'wall', object: 'license' },
  C: { tile: 'cobble', object: 'counter' },
  X: { tile: 'thatch', object: 'cracks' },
  E: { tile: 'path', exit: true },
  D: { tile: 'floor', exit: true },
};

function parse(id: Ch1SceneId, rows: readonly string[], exits: readonly Ch1Exit[]): Ch1Map {
  const width = rows[0]!.length;
  const tiles: Ch1Tile[][] = [];
  const objects: Ch1Object[] = [];
  const counters: Partial<Record<Ch1ObjectKind, number>> = {};
  rows.forEach((row, y) => {
    if (row.length !== width) throw new Error(`map ${id}: row ${y} has width ${row.length}, expected ${width}`);
    tiles.push(
      [...row].map((ch, x) => {
        const def = LEGEND[ch];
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
    if (ch !== 'E' && ch !== 'D') throw new Error(`map ${id}: exit ${e.id} is not on an exit tile`);
  }
  return { id, width, height: rows.length, tiles, objects, exits };
}

/*
 * 鸭子家（兼事务所）。B 床，K 书桌（账单），R 冰箱，L 墙上的执照，D 门。
 *   x 0123456789
 */
const DUCK_HOME = [
  'WWWWWLWWWW', // 0
  'WB______RW', // 1
  'WB___K___W', // 2
  'W________W', // 3
  'W________W', // 4
  'W________W', // 5
  'W________W', // 6
  'WWWWDWWWWW', // 7
];

/*
 * 镇上小街。H 鸭子家外墙（D 家门），S 兔妈妈的店，C 柜台（中间是兔妈妈，两边是货架），东 E 去茅草屋，南 E 去小巷，西 E 去桥洞。
 *   x 0123456789AB
 */
const STREET = [
  'HHHHSSSSSTTT', // 0
  'HHDHS___SbTT', // 1
  'b,,,,CCC,,.T', // 2
  'E,,,,,,,,,,E', // 3
  '.,.........T', // 4
  'b=.*..b..*.T', // 5
  'T=TTTTTTTTTT', // 6
  'TETTTTTTTTTT', // 7
];

/*
 * 茅草屋前。Q 茅草屋，X 墙缝（塞满废纸），西 E 回小街，东 E 去木头屋、砖头屋。
 *   x 0123456789
 */
const THATCHED = [
  'TTTTTTTTTT', // 0
  'TTQQQQQTTT', // 1
  'T.QQQQQ.bT', // 2
  'T.QXQQQ..T', // 3
  'E========E', // 4
  'T.*..b..*T', // 5
  'Tb..*...bT', // 6
  'TTTTTTTTTT', // 7
];

/*
 * 东边路：O 朱老二的木头屋，Z 朱老三的砖头屋，西 E 回茅草屋。
 * 「药要凉了」时黄鼠狼蹲在 (6,3)，大路上离他一格就会被缠住；从南边绕开多走 2 步。
 *   x 0123456789ABCD
 */
const EAST_ROAD = [
  'TTTTTTTTTTTTTT', // 0
  'TOOOOTTTZZZZTT', // 1
  'TOOOO...ZZZZbT', // 2
  'T.......*....T', // 3
  'E============T', // 4
  'T.b..........T', // 5
  'Tb..*.bb.*..bT', // 6
  'TTTTTTTTTTTTTT', // 7
];

/*
 * 桥洞：小河上旧石桥底下。# 破箱子、桥墩。北 E 回小街。「谁的地盘」在这里开打。
 *   x 0123456789
 */
const BRIDGE = [
  'TTTTETTTTT', // 0
  'T..,,,,..T', // 1
  'T.#,##,#.T', // 2
  'T..,,,,..T', // 3
  'T#.,#,,.#T', // 4
  'T..,,,,..T', // 5
  'TTTTTTTTTT', // 6
];

/*
 * 南边小巷 → 旧磨坊后头（老地方）。# 破箱子，M 旧磨坊。两只獾分别在第 3、5 行来回巡逻。
 *   x 0123456789AB
 */
const ALLEY = [
  'TTTTTETTTTTT', // 0
  'T#...,....#T', // 1
  'T#.##,.##..T', // 2
  'T,,,,,,,,,,T', // 3
  'T.##.#.###.T', // 4
  'T,,,,,,,,,,T', // 5
  'T.#.##.##.#T', // 6
  'T..........T', // 7
  'T.##...#MM.T', // 8
  'TTTTTTTTTTTT', // 9
];

export const CH1_MAPS: Readonly<Record<Ch1SceneId, Ch1Map>> = {
  duck_home: parse('duck_home', DUCK_HOME, [
    { id: 'home_door', pos: { x: 4, y: 7 }, to: 'street', arrive: { x: 2, y: 2 }, arriveFacing: 'down' },
  ]),
  street: parse('street', STREET, [
    { id: 'street_home', pos: { x: 2, y: 1 }, to: 'duck_home', arrive: { x: 4, y: 6 }, arriveFacing: 'up' },
    { id: 'street_east', pos: { x: 11, y: 3 }, to: 'thatched', arrive: { x: 1, y: 4 }, arriveFacing: 'right' },
    { id: 'street_alley', pos: { x: 1, y: 7 }, to: 'alley', arrive: { x: 5, y: 1 }, arriveFacing: 'down' },
    { id: 'street_bridge', pos: { x: 0, y: 3 }, to: 'bridge', arrive: { x: 4, y: 1 }, arriveFacing: 'down' },
  ]),
  thatched: parse('thatched', THATCHED, [
    { id: 'thatched_west', pos: { x: 0, y: 4 }, to: 'street', arrive: { x: 10, y: 3 }, arriveFacing: 'left' },
    { id: 'thatched_east', pos: { x: 9, y: 4 }, to: 'east_road', arrive: { x: 1, y: 4 }, arriveFacing: 'right' },
  ]),
  east_road: parse('east_road', EAST_ROAD, [
    { id: 'east_west', pos: { x: 0, y: 4 }, to: 'thatched', arrive: { x: 8, y: 4 }, arriveFacing: 'left' },
  ]),
  bridge: parse('bridge', BRIDGE, [
    { id: 'bridge_north', pos: { x: 4, y: 0 }, to: 'street', arrive: { x: 1, y: 3 }, arriveFacing: 'right' },
  ]),
  alley: parse('alley', ALLEY, [
    { id: 'alley_north', pos: { x: 5, y: 0 }, to: 'street', arrive: { x: 1, y: 6 }, arriveFacing: 'up' },
  ]),
};

export const CH1_START = { scene: 'duck_home' as Ch1SceneId, pos: { x: 2, y: 2 }, facing: 'down' as Dir };

export const NPCS: readonly NpcPlacement[] = [
  { id: 'roommate', character: 'duck_roommate', scene: 'duck_home', pos: { x: 6, y: 4 }, facing: 'left' },
  { id: 'rabbit', character: 'rabbit_mother', scene: 'street', pos: { x: 6, y: 1 }, facing: 'down' },
  { id: 'pig_eldest', character: 'pig_eldest', scene: 'thatched', pos: { x: 4, y: 5 }, facing: 'up' },
  { id: 'pig_second', character: 'pig_second', scene: 'east_road', pos: { x: 3, y: 3 }, facing: 'down' },
  { id: 'pig_third', character: 'pig_third', scene: 'east_road', pos: { x: 10, y: 3 }, facing: 'down' },
  { id: 'weasel', character: 'weasel', scene: 'east_road', pos: { x: 6, y: 3 }, facing: 'down' },
  { id: 'wolf', character: 'wolf', scene: 'alley', pos: { x: 10, y: 8 }, facing: 'up' },
];

export const ALLEY_PATROLS: readonly PatrolDef[] = [
  { id: 'badger_1', waypoints: [{ x: 1, y: 3 }, { x: 10, y: 3 }] },
  { id: 'badger_2', waypoints: [{ x: 10, y: 5 }, { x: 1, y: 5 }] },
];

/** How many tiles ahead a patrol sees (blocked by anything not walkable). */
export const VISION_RANGE = 3;
