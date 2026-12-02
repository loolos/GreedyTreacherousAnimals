// Pure domain types. No React / DOM imports in src/domain.

export type SceneId = 'field' | 'home';
export type Dir = 'up' | 'down' | 'left' | 'right';
export type Act = 1 | 2 | 3 | 'done';

export interface Pos {
  readonly x: number;
  readonly y: number;
}

/** Terrain kinds. Walkability lives in TILE_WALKABLE so content cannot disagree with rules. */
export type TileKind = 'tree' | 'grass' | 'flowers' | 'path' | 'fence' | 'bush' | 'house' | 'soil';

export const TILE_WALKABLE: Readonly<Record<TileKind, boolean>> = {
  tree: false,
  grass: true,
  flowers: true,
  path: true,
  fence: false,
  bush: false,
  house: false,
  soil: false,
};

/** Interactable objects. Every object blocks its tile. */
export type ObjectKind = 'carrot' | 'crop' | 'scarecrow' | 'door' | 'lantern';

export interface MapObject {
  readonly id: string;
  readonly kind: ObjectKind;
  readonly pos: Pos;
}

/** Walking onto `pos` tries to leave the scene. */
export interface SceneExit {
  readonly id: string;
  readonly pos: Pos;
  readonly to: SceneId;
  readonly arrive: Pos;
  readonly arriveFacing: Dir;
}

export interface SceneMap {
  readonly id: SceneId;
  readonly width: number;
  readonly height: number;
  /** tiles[y][x] */
  readonly tiles: readonly (readonly TileKind[])[];
  readonly objects: readonly MapObject[];
  readonly exits: readonly SceneExit[];
}

export interface World {
  readonly maps: Readonly<Record<SceneId, SceneMap>>;
  readonly start: { readonly scene: SceneId; readonly pos: Pos; readonly facing: Dir };
  /** Where the wolf waits in front of the door (scene `home`). */
  readonly wolf: { readonly scene: SceneId; readonly pos: Pos; readonly facing: Dir };
  readonly carrotTarget: number;
  /** Act 3 fires when the player is within this many tiles (Manhattan) of the wolf. */
  readonly act3Radius: number;
}

export const DIR_DELTA: Readonly<Record<Dir, Pos>> = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};

export const posEq = (a: Pos, b: Pos): boolean => a.x === b.x && a.y === b.y;
export const addPos = (a: Pos, b: Pos): Pos => ({ x: a.x + b.x, y: a.y + b.y });
export const manhattan = (a: Pos, b: Pos): number => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

export function dirBetween(from: Pos, to: Pos): Dir {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  if (Math.abs(dx) >= Math.abs(dy)) return dx >= 0 ? 'right' : 'left';
  return dy >= 0 ? 'down' : 'up';
}
