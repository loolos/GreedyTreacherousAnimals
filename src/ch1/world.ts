/**
 * 第一章试玩段的地图与场景数据（纯数据，无 React）。
 * 地图字符见 LEGEND；每个字符一格。剧本见 docs/CH1_OPENING_SCRIPT.md。
 */
import type { Dir, Pos } from '../domain/types';

/** `street` is the whole town (the hub); `thatched` is the 猪家宅地 with all three brothers' houses. */
/** `study`: 老三砖头屋的书房（第 2 天夜里潜入，老三会进来）。 */
/** `woodroom`: 老二的木头屋里（第 2 天夜里潜入，没人巡逻，老二睡死了，随便翻）。 */
export type Ch1SceneId = 'duck_home' | 'street' | 'thatched' | 'alley' | 'bridge' | 'study' | 'woodroom';

export type Ch1Tile =
  | 'floor' | 'wall' | 'grass' | 'flowers' | 'path' | 'cobble' | 'tree' | 'bush'
  | 'crate' | 'house' | 'shop' | 'thatch' | 'mill' | 'woodhouse' | 'brickhouse'
  | 'townhouse' | 'oldhouse' | 'lamp'
  /** 章末：被狼吹散的茅草屋、砸烂的木头屋留下的废墟。 */
  | 'ruin_thatch' | 'ruin_wood';

export const CH1_WALKABLE: Readonly<Record<Ch1Tile, boolean>> = {
  floor: true, grass: true, flowers: true, path: true, cobble: true,
  wall: false, tree: false, bush: false, crate: false, house: false, shop: false, thatch: false, mill: false,
  woodhouse: false, brickhouse: false, townhouse: false, oldhouse: false, lamp: false,
  ruin_thatch: false, ruin_wood: false,
};

export type Ch1ObjectKind =
  | 'bed' | 'desk' | 'fridge' | 'license' | 'counter' | 'cracks' | 'olddoor' | 'window'
  /** 老二木头屋的门、老三砖头屋书房的窗（第 2 天夜里潜入），镇上树梢的风筝（JOB_KITE_01）。 */
  | 'wooddoor' | 'studywindow' | 'kite'
  /** 书房里：压着遗嘱草稿的书桌、墙上的全家福、废纸篓（要翻的三处），挡视线的书柜、盆栽，老三进出的门。 */
  | 'draft' | 'photo' | 'basket' | 'shelf' | 'plant' | 'studydoor'
  /** 木头屋里：老二睡的床、床脚的鞋盒（首饰）、记账的抽屉（要挟老三的账）、贴着价签的老爷子遗物。 */
  | 'secondbed' | 'shoebox' | 'ledger' | 'relics'
  /** 剧情里没安排进去的人家的门（镇东头的小楼、猪老大的茅草屋）：白天不请不进，夜里「我可不是小偷」。 */
  | 'housedoor';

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
  | 'wolf' | 'weasel' | 'badger_police'
  | 'mouse_townsfolk_m' | 'mouse_townsfolk_f' | 'boar_worker' | 'pigeon' | 'cat_lady'
  /** 猪老爷子（已故）：只在回忆对白里说话。 */
  | 'pig_father';

export interface NpcPlacement {
  readonly id:
    | 'roommate' | 'rabbit' | 'pig_eldest' | 'pig_second' | 'pig_third' | 'wolf' | 'weasel'
    // 第 2 天：狼在猪家院里闹事、被轰到镇子西头；镇上的路人。
    | 'wolf_yard' | 'wolf_town' | 'mouse_m' | 'mouse_f' | 'boar' | 'pigeon'
    // 「谁的地盘」：桥洞里早就等着的两个。
    | 'weasel_bridge' | 'wolf_bridge'
    // 第 2 天夜里：在木头屋里睡死了的老二。
    | 'pig_second_sleep'
    // 尾声：拿着借据、打算去告状的狼。
    | 'wolf_epi'
    // 叫回家吃饭之后，田鼠大叔站在老伴身边。
    | 'mouse_m_home';
  readonly character: CharacterId;
  readonly scene: Ch1SceneId;
  readonly pos: Pos;
  readonly facing: Dir;
}

export interface PatrolDef {
  readonly id: string;
  /** Ping-pong route between consecutive waypoints (straight lines). */
  readonly waypoints: readonly Pos[];
  /** Who walks it (default: a badger policeman). */
  readonly character?: CharacterId;
  /** Walked once, start to end; at the end the walker goes indoors and is gone. */
  readonly once?: true;
  /**
   * Nervous walker (老三 on the night of day 2): every attempt draws a new seed, which picks how far west
   * the detour goes and where he stops, hesitates and glances back or to the side (rules.jitteryRoute).
   * The first two waypoints are fixed; the third's x is the farthest point west of the detour.
   */
  readonly jittery?: true;
  /** Turns before the walker shows up (老三 coming into the study after the duck); then the route as usual. */
  readonly enterAt?: number;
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
  Y: { tile: 'townhouse' },
  G: { tile: 'oldhouse' },
  P: { tile: 'oldhouse', object: 'olddoor' },
  V: { tile: 'oldhouse', object: 'window' },
  w: { tile: 'woodhouse', object: 'wooddoor' },
  z: { tile: 'brickhouse', object: 'studywindow' },
  k: { tile: 'tree', object: 'kite' },
  l: { tile: 'lamp' },
  B: { tile: 'floor', object: 'bed' },
  K: { tile: 'floor', object: 'desk' },
  R: { tile: 'floor', object: 'fridge' },
  L: { tile: 'wall', object: 'license' },
  C: { tile: 'cobble', object: 'counter' },
  X: { tile: 'thatch', object: 'cracks' },
  E: { tile: 'path', exit: true },
  A: { tile: 'floor', object: 'draft' },
  F: { tile: 'wall', object: 'photo' },
  U: { tile: 'floor', object: 'basket' },
  '%': { tile: 'floor', object: 'shelf' },
  '&': { tile: 'floor', object: 'plant' },
  N: { tile: 'wall', object: 'studydoor' },
  j: { tile: 'floor', object: 'secondbed' },
  q: { tile: 'floor', object: 'shoebox' },
  g: { tile: 'floor', object: 'ledger' },
  r: { tile: 'floor', object: 'relics' },
  y: { tile: 'townhouse', object: 'housedoor' },
  h: { tile: 'thatch', object: 'housedoor' },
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
 * 镇子（大地图）。H 鸭子家（D 家门），S 兔妈妈的店（C 柜台，中间是兔妈妈），G 北街小楼（猪老爷子租的，P 门，V 东侧的窗），
 * Y 别人家，l 路灯，k 树梢挂着小兔子的风筝。西 E 去桥洞，南 E 去小巷，东边树篱围着的是猪家宅地（E 院门），进去才是三兄弟的小地图。
 *   x 0123456789ABCDEFGHIJKLMNOPQR
 */
const STREET = [
  'TTTTTTTTTTTTTTTTTTTTTTTTTTTT', // 0
  'THHHH..SSSSS....GGGGG.YYYY.T', // 1
  'THHHH..S___S....GGGGV.YYyY.T', // 2
  'THHDH.*.CCC.*.b.GGPGG*.....T', // 3
  'T,,,,,,,,,,,,,,,,,,,,,,,,,,T', // 4
  'E,,,,,,,,,,,,,,,,,,,,,,,,,,T', // 5
  'T...l....,,....l....,...*.bT', // 6
  'T.k..*...,,.........,......T', // 7
  'T..b.....,,..bbbbbbbEbbbbbbT', // 8
  'T*...T...,,..bQQQ*OOOO*ZZZbT', // 9
  'T.T......,,..bQQQ.OOOO.ZZZbT', // 10
  'T..*.b...,,..bQQQ.OOOO.ZZZbT', // 11
  'TT.......,,#.b*.*......*..bT', // 12
  'T.b..*...,,#.bbbbbbbbbbbbbbT', // 13
  'T..T.....,,....*..T...b...TT', // 14
  'TT..*....,,..T.....b...*..TT', // 15
  'T........,,....T....T....TTT', // 16
  'TTTTTTTTTETTTTTTTTTTTTTTTTTT', // 17
];

/*
 * 猪家宅地。西头 Q 猪老大的茅草屋（X 墙缝），中间 O 猪老二的木头屋（w 门），东头 Z 猪老三的砖头屋（z 书房的窗）；南 E 回镇上。
 * 「汤要凉了」时黄鼠狼蹲在 (12,5)，大路上离他一格就会被缠住；从北边绕开多走 2 步。
 *   x 0123456789ABCDEFGHIJ
 */
const THATCHED = [
  'TTTTTTTTTTTTTTTTTTTT', // 0
  'TTQQQQQTTOOOOTTZZZZT', // 1
  'T.QQQQQ.TOOwO..zZZZT', // 2
  'T.QXhQQ...........*T', // 3
  'T==================T', // 4
  'T.*..b.............T', // 5
  'Tb..*....b....b.*..T', // 6
  'T........=.........T', // 7
  'TTTTTTTTTETTTTTTTTTT', // 8
];

/*
 * 桥洞：小河上旧石桥底下。# 破箱子、桥墩。北 E 回小街。「谁的地盘」在这里开打。
 *   x 0123456789
 */
/*
 * 老三的书房（砖头屋）。F 墙上的全家福，A 压着遗嘱草稿的书桌，U 废纸篓，% 书柜，& 盆栽（都挡视线），
 * 西墙 D 是翻进来的窗，南墙 N 是老三进出的门。鸭子进来几步后老三也进来，在屋里来回走（作者 2026-12-02）。
 *   x 0123456789
 */
const STUDY = [
  'WWWWWFWWWW', // 0
  'W%______AW', // 1
  'W________W', // 2
  'D__%__&__W', // 3
  'W________W', // 4
  'W_U___%__W', // 5
  'W________W', // 6
  'WWWWWWWNWW', // 7
];

/*
 * 老二的木头屋。j 老二睡的床（他就躺在上头），q 床脚的鞋盒，g 记账的抽屉柜，r 堆着的老爷子遗物（每件贴着价签）。
 * 南墙 D 是进出的门。没人巡夜，老二睡死了，慢慢翻（作者 2026-12-02）。
 *   x 0123456789
 */
const WOODROOM = [
  'WWWWWWWWWW', // 0
  'Wj_____rrW', // 1
  'Wjq______W', // 2
  'W________W', // 3
  'W_______gW', // 4
  'W______r_W', // 5
  'WWWWDWWWWW', // 6
];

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
    { id: 'home_door', pos: { x: 4, y: 7 }, to: 'street', arrive: { x: 3, y: 4 }, arriveFacing: 'down' },
  ]),
  street: parse('street', STREET, [
    { id: 'street_home', pos: { x: 3, y: 3 }, to: 'duck_home', arrive: { x: 4, y: 6 }, arriveFacing: 'up' },
    { id: 'street_east', pos: { x: 20, y: 8 }, to: 'thatched', arrive: { x: 9, y: 7 }, arriveFacing: 'up' },
    { id: 'street_alley', pos: { x: 9, y: 17 }, to: 'alley', arrive: { x: 5, y: 1 }, arriveFacing: 'down' },
    { id: 'street_bridge', pos: { x: 0, y: 5 }, to: 'bridge', arrive: { x: 4, y: 1 }, arriveFacing: 'down' },
  ]),
  thatched: parse('thatched', THATCHED, [
    { id: 'thatched_gate', pos: { x: 9, y: 8 }, to: 'street', arrive: { x: 20, y: 7 }, arriveFacing: 'up' },
  ]),
  study: parse('study', STUDY, [
    { id: 'study_window', pos: { x: 0, y: 3 }, to: 'thatched', arrive: { x: 15, y: 3 }, arriveFacing: 'down' },
  ]),
  woodroom: parse('woodroom', WOODROOM, [
    { id: 'woodroom_door', pos: { x: 4, y: 6 }, to: 'thatched', arrive: { x: 11, y: 3 }, arriveFacing: 'down' },
  ]),
  bridge: parse('bridge', BRIDGE, [
    { id: 'bridge_north', pos: { x: 4, y: 0 }, to: 'street', arrive: { x: 1, y: 5 }, arriveFacing: 'right' },
  ]),
  alley: parse('alley', ALLEY, [
    { id: 'alley_north', pos: { x: 5, y: 0 }, to: 'street', arrive: { x: 9, y: 16 }, arriveFacing: 'up' },
  ]),
};

export const CH1_START = { scene: 'duck_home' as Ch1SceneId, pos: { x: 2, y: 2 }, facing: 'down' as Dir };

export const NPCS: readonly NpcPlacement[] = [
  { id: 'roommate', character: 'duck_roommate', scene: 'duck_home', pos: { x: 6, y: 4 }, facing: 'left' },
  { id: 'rabbit', character: 'rabbit_mother', scene: 'street', pos: { x: 9, y: 2 }, facing: 'down' },
  { id: 'pig_eldest', character: 'pig_eldest', scene: 'thatched', pos: { x: 4, y: 5 }, facing: 'up' },
  { id: 'pig_second', character: 'pig_second', scene: 'thatched', pos: { x: 10, y: 3 }, facing: 'down' },
  { id: 'pig_third', character: 'pig_third', scene: 'thatched', pos: { x: 17, y: 3 }, facing: 'down' },
  { id: 'pig_second_sleep', character: 'pig_second', scene: 'woodroom', pos: { x: 1, y: 1 }, facing: 'down' },
  { id: 'weasel', character: 'weasel', scene: 'thatched', pos: { x: 12, y: 5 }, facing: 'up' },
  { id: 'wolf', character: 'wolf', scene: 'alley', pos: { x: 10, y: 8 }, facing: 'up' },
  { id: 'wolf_yard', character: 'wolf', scene: 'thatched', pos: { x: 5, y: 4 }, facing: 'left' },
  { id: 'wolf_epi', character: 'wolf', scene: 'thatched', pos: { x: 13, y: 5 }, facing: 'left' },
  { id: 'wolf_town', character: 'wolf', scene: 'street', pos: { x: 3, y: 7 }, facing: 'right' },
  { id: 'weasel_bridge', character: 'weasel', scene: 'bridge', pos: { x: 2, y: 3 }, facing: 'up' },
  { id: 'wolf_bridge', character: 'wolf', scene: 'bridge', pos: { x: 6, y: 4 }, facing: 'up' },
  { id: 'mouse_f', character: 'mouse_townsfolk_f', scene: 'street', pos: { x: 6, y: 7 }, facing: 'down' },
  { id: 'mouse_m', character: 'mouse_townsfolk_m', scene: 'street', pos: { x: 24, y: 7 }, facing: 'left' },
  { id: 'mouse_m_home', character: 'mouse_townsfolk_m', scene: 'street', pos: { x: 7, y: 7 }, facing: 'left' },
  { id: 'boar', character: 'boar_worker', scene: 'street', pos: { x: 14, y: 6 }, facing: 'down' },
  { id: 'pigeon', character: 'pigeon', scene: 'street', pos: { x: 17, y: 6 }, facing: 'down' },
];

export const ALLEY_PATROLS: readonly PatrolDef[] = [
  { id: 'badger_1', waypoints: [{ x: 1, y: 3 }, { x: 10, y: 3 }] },
  { id: 'badger_2', waypoints: [{ x: 10, y: 5 }, { x: 1, y: 5 }] },
];

/**
 * 第 2 天晚上：鸭子跟踪老三去北街小楼（作者 2026-12-02 选「跟踪老三」，换掉巡夜的獾）。
 * 老三从院门口出来，疑神疑鬼地绕一大圈，最后在小楼门口进屋。被他看见就重来。
 */
export const NIGHT_PATROLS: readonly PatrolDef[] = [
  {
    id: 'pig_third_tail',
    character: 'pig_third',
    once: true,
    jittery: true,
    waypoints: [{ x: 20, y: 6 }, { x: 20, y: 5 }, { x: 12, y: 5 }, { x: 12, y: 4 }, { x: 18, y: 4 }],
  },
];

/**
 * 第 2 天夜里偷听完回到猪家院子：老三结完账回家，睡不着，在院子里来回踱步（作者 2026-12-02）。
 * 木头屋门口 (11,3) 正好在他的路上，要趁他走远或背对着时摸过去。
 */
/** 书房：鸭子翻进来几步后，老三推门进来，在屋里来回走（作者 2026-12-02：一边躲一边找东西）。 */
export const STUDY_PATROLS: readonly PatrolDef[] = [
  {
    id: 'pig_third_study',
    character: 'pig_third',
    enterAt: 3,
    waypoints: [{ x: 7, y: 6 }, { x: 7, y: 4 }, { x: 2, y: 4 }, { x: 2, y: 2 }, { x: 6, y: 2 }],
  },
];

export const YARD_PATROLS: readonly PatrolDef[] = [
  {
    id: 'pig_third_yard',
    character: 'pig_third',
    waypoints: [{ x: 16, y: 5 }, { x: 16, y: 3 }, { x: 8, y: 3 }, { x: 8, y: 5 }],
  },
];

/** How many tiles ahead a patrol sees (blocked by anything not walkable). */
export const VISION_RANGE = 3;

const ruinCache = new Map<string, Ch1Map>();
/**
 * The 猪家 yard as it stands during the chapter end: the thatched cottage blown away, then the wood
 * house smashed (作者 2026-12-02: 房子毁了之后场景要跟着变). Only the picture changes; nobody walks there any more.
 */
export function ruinedMap(map: Ch1Map, thatch: boolean, wood: boolean): Ch1Map {
  if (map.id !== 'thatched' || (!thatch && !wood)) return map;
  const key = `${thatch}${wood}`;
  let r = ruinCache.get(key);
  if (!r) {
    const tiles = map.tiles.map((row) =>
      row.map((t) => (thatch && t === 'thatch' ? 'ruin_thatch' : wood && t === 'woodhouse' ? 'ruin_wood' : t)),
    );
    const objects = map.objects.filter((o) => !(thatch && o.kind === 'cracks') && !(wood && o.kind === 'wooddoor'));
    r = { ...map, tiles, objects };
    ruinCache.set(key, r);
  }
  return r;
}
