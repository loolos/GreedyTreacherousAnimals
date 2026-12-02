import { isWalkable } from '../domain/grid';
import type { GameState } from '../domain/state';
import type { Act, Dir, SceneId, World } from '../domain/types';

export const SAVE_KEY = 'gta.prologue.save';
export const SCHEMA_VERSION = 1;

/** Subset of Web Storage, injectable for tests. */
export interface KeyValueStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

interface SaveFileV1 {
  schemaVersion: 1;
  savedAt: string;
  state: GameState;
}

export type LoadResult =
  | { readonly status: 'none' }
  | { readonly status: 'ok'; readonly state: GameState }
  | { readonly status: 'corrupt'; readonly reason: string };

export function serialize(state: GameState, now: Date = new Date()): string {
  const file: SaveFileV1 = { schemaVersion: SCHEMA_VERSION, savedAt: now.toISOString(), state };
  return JSON.stringify(file);
}

const SCENES: readonly SceneId[] = ['field', 'home'];
const DIRS: readonly Dir[] = ['up', 'down', 'left', 'right'];
const ACTS: readonly Act[] = [1, 2, 3, 'done'];

class CorruptSave extends Error {}
function check(cond: unknown, reason: string): asserts cond {
  if (!cond) throw new CorruptSave(reason);
}

/** Parses and validates a save. Never throws. */
export function deserialize(raw: string | null, world: World): LoadResult {
  if (raw === null) return { status: 'none' };
  try {
    const file = JSON.parse(raw) as Partial<SaveFileV1> | null;
    check(file && typeof file === 'object', 'not an object');
    check(file.schemaVersion === SCHEMA_VERSION, `unsupported schemaVersion ${String(file.schemaVersion)}`);
    const s = file.state as Partial<GameState> | undefined;
    check(s && typeof s === 'object', 'missing state');
    check(SCENES.includes(s.scene as SceneId), 'bad scene');
    const scene = s.scene as SceneId;
    check(DIRS.includes(s.facing as Dir), 'bad facing');
    check(ACTS.includes(s.act as Act), 'bad act');
    check(typeof s.introSeen === 'boolean' && typeof s.carrotRenamed === 'boolean', 'bad flags');
    check(Array.isArray(s.harvested), 'bad harvested');
    const carrotIds = new Set(world.maps.field.objects.filter((o) => o.kind === 'carrot').map((o) => o.id));
    check(s.harvested.every((id) => carrotIds.has(id)), 'unknown carrot id');
    check(new Set(s.harvested).size === s.harvested.length, 'duplicate harvest');
    const pos = s.pos;
    check(pos && Number.isInteger(pos.x) && Number.isInteger(pos.y), 'bad pos');
    check(isWalkable(world.maps[scene], pos), 'position not walkable');
    const act = s.act as Act;
    if (act !== 1 || scene === 'home') check(s.harvested.length === world.carrotTarget, 'story flags inconsistent');
    if (act !== 1) check(scene === 'home', 'story flags inconsistent');

    let state: GameState = {
      scene,
      pos: { x: pos.x, y: pos.y },
      facing: s.facing as Dir,
      act,
      harvested: [...s.harvested],
      introSeen: s.introSeen,
      carrotRenamed: s.carrotRenamed,
    };
    // Act 3 is one uninterrupted cutscene: a save taken in the middle of it resumes
    // just before it, so the trigger fires again (the player is still next to the wolf).
    if (state.act === 3) state = { ...state, act: 2, carrotRenamed: false };
    return { status: 'ok', state };
  } catch (e) {
    return { status: 'corrupt', reason: e instanceof Error ? e.message : 'unreadable' };
  }
}

export function loadGame(storage: KeyValueStorage, world: World): LoadResult {
  let raw: string | null;
  try {
    raw = storage.getItem(SAVE_KEY);
  } catch {
    return { status: 'none' };
  }
  return deserialize(raw, world);
}

export function saveGame(storage: KeyValueStorage, state: GameState): void {
  try {
    storage.setItem(SAVE_KEY, serialize(state));
  } catch {
    // Storage full / disabled (private mode): the game keeps running without saving.
  }
}

export function clearSave(storage: KeyValueStorage): void {
  try {
    storage.removeItem(SAVE_KEY);
  } catch {
    /* ignore */
  }
}

/** localStorage if usable, otherwise an in-memory fallback. */
export function browserStorage(): KeyValueStorage {
  try {
    const ls = globalThis.localStorage;
    if (ls) return ls;
  } catch {
    /* access denied */
  }
  const mem = new Map<string, string>();
  return {
    getItem: (k) => mem.get(k) ?? null,
    setItem: (k, v) => void mem.set(k, v),
    removeItem: (k) => void mem.delete(k),
  };
}
