import type { KeyValueStorage } from '../persistence/save';
import { CH1_MAPS, type Ch1SceneId } from './world';
import { tileWalkable, type Ch1State } from './rules';
import type { Dir } from '../domain/types';
import { BRAWL_ITEMS } from './brawl';

export const CH1_SAVE_KEY = 'gta.ch1.save';
/** Set once the prologue ending has been reached; unlocks 「第一章」 on the start screen. */
export const PROLOGUE_DONE_KEY = 'gta.progress.prologue_done';
/** 2: the town became one big map (2026-12-02); saves from the old small maps start over at home. */
const VERSION = 2;

const SCENES = Object.keys(CH1_MAPS) as Ch1SceneId[];
const DIRS: readonly Dir[] = ['up', 'down', 'left', 'right'];
/** Every item that can be carried (fight items from the shop included, or a save holding one would not load). */
const ITEMS: readonly string[] = ['goods', 'payment', 'medicine', 'jewelry', 'ladder', 'kite', 'carrot', 'earring', ...BRAWL_ITEMS];

export function serializeCh1(s: Ch1State): string {
  return JSON.stringify({ schemaVersion: VERSION, savedAt: new Date().toISOString(), state: s });
}

/** Parses a chapter-1 save; null when missing or invalid (never throws). */
export function deserializeCh1(raw: string | null): Ch1State | null {
  if (!raw) return null;
  try {
    const f = JSON.parse(raw) as { schemaVersion?: number; state?: Partial<Ch1State> };
    const s = f?.state;
    if (f?.schemaVersion !== VERSION || !s) return null;
    if (!SCENES.includes(s.scene as Ch1SceneId) || !DIRS.includes(s.facing as Dir)) return null;
    const scene = s.scene as Ch1SceneId;
    const pos = s.pos;
    if (!pos || !Number.isInteger(pos.x) || !Number.isInteger(pos.y) || !tileWalkable(CH1_MAPS[scene], pos)) return null;
    if (typeof s.acorns !== 'number' || !Array.isArray(s.items) || !s.items.every((i) => ITEMS.includes(i))) return null;
    if (!s.flags || typeof s.flags !== 'object') return null;
    const heat = typeof s.heat === 'number' && Number.isInteger(s.heat) ? s.heat : null;
    if (!Object.values(s.flags).every((v) => typeof v === 'string')) return null;
    return {
      scene,
      pos: { x: pos.x, y: pos.y },
      facing: s.facing as Dir,
      flags: { ...s.flags },
      acorns: s.acorns,
      items: [...s.items],
      tick: 0,
      heat,
      ended: s.ended === true,
    };
  } catch {
    return null;
  }
}

export function loadCh1(storage: KeyValueStorage): Ch1State | null {
  try {
    return deserializeCh1(storage.getItem(CH1_SAVE_KEY));
  } catch {
    return null;
  }
}

export function saveCh1(storage: KeyValueStorage, s: Ch1State): void {
  try {
    storage.setItem(CH1_SAVE_KEY, serializeCh1(s));
  } catch {
    /* storage unavailable */
  }
}

export function clearCh1(storage: KeyValueStorage): void {
  try {
    storage.removeItem(CH1_SAVE_KEY);
  } catch {
    /* ignore */
  }
}

export function prologueDone(storage: KeyValueStorage): boolean {
  try {
    return storage.getItem(PROLOGUE_DONE_KEY) === '1';
  } catch {
    return false;
  }
}

export function markPrologueDone(storage: KeyValueStorage): void {
  try {
    storage.setItem(PROLOGUE_DONE_KEY, '1');
  } catch {
    /* ignore */
  }
}
