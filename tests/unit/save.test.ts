import { describe, expect, it } from 'vitest';
import {
  SAVE_KEY, SCHEMA_VERSION, clearSave, deserialize, loadGame, saveGame, serialize, type KeyValueStorage,
} from '../../src/persistence/save';
import type { GameState } from '../../src/domain/state';
import { freshGame, harvestAll, world } from './helpers';

function memStorage(): KeyValueStorage & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return {
    data,
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => void data.set(k, v),
    removeItem: (k) => void data.delete(k),
  };
}

const homeAct2: GameState = {
  ...freshGame(),
  scene: 'home',
  act: 2,
  pos: { x: 3, y: 5 },
  facing: 'left',
  harvested: ['carrot_2', 'carrot_1', 'carrot_3'],
};

describe('save round-trip', () => {
  it('restores scene, position, act and carrots', () => {
    const st = memStorage();
    const s = { ...harvestAll(freshGame()), pos: { x: 6, y: 5 } };
    saveGame(st, s);
    const r = loadGame(st, world);
    expect(r).toEqual({ status: 'ok', state: s });
    expect(JSON.parse(st.data.get(SAVE_KEY)!).schemaVersion).toBe(SCHEMA_VERSION);
  });

  it('round-trips act 2 in the home scene', () => {
    expect(deserialize(serialize(homeAct2), world)).toEqual({ status: 'ok', state: homeAct2 });
  });

  it('a save taken mid act 3 resumes just before it', () => {
    const mid: GameState = { ...homeAct2, act: 3, pos: { x: 4, y: 4 }, carrotRenamed: true };
    const r = deserialize(serialize(mid), world);
    expect(r).toEqual({ status: 'ok', state: { ...mid, act: 2, carrotRenamed: false } });
  });

  it('no save → none; clearSave removes it', () => {
    const st = memStorage();
    expect(loadGame(st, world)).toEqual({ status: 'none' });
    saveGame(st, freshGame());
    clearSave(st);
    expect(loadGame(st, world)).toEqual({ status: 'none' });
  });
});

describe('corrupt saves', () => {
  const corrupt = (raw: string) => deserialize(raw, world).status;
  const withState = (patch: Record<string, unknown>) =>
    JSON.stringify({ schemaVersion: SCHEMA_VERSION, savedAt: '', state: { ...homeAct2, ...patch } });

  it('rejects garbage, wrong versions and bad fields', () => {
    expect(corrupt('{not json')).toBe('corrupt');
    expect(corrupt('null')).toBe('corrupt');
    expect(corrupt('42')).toBe('corrupt');
    expect(corrupt(JSON.stringify({ schemaVersion: 99, state: homeAct2 }))).toBe('corrupt');
    expect(corrupt(withState({ scene: 'moon' }))).toBe('corrupt');
    expect(corrupt(withState({ act: 7 }))).toBe('corrupt');
    expect(corrupt(withState({ facing: 'north' }))).toBe('corrupt');
    expect(corrupt(withState({ pos: { x: 0, y: 0 } }))).toBe('corrupt'); // tree
    expect(corrupt(withState({ pos: { x: 99, y: 2 } }))).toBe('corrupt');
    expect(corrupt(withState({ harvested: ['carrot_1', 'carrot_1', 'carrot_2'] }))).toBe('corrupt');
    expect(corrupt(withState({ harvested: ['carrot_9'] }))).toBe('corrupt');
    expect(corrupt(withState({ harvested: ['carrot_1'] }))).toBe('corrupt'); // home needs 3
    expect(corrupt(withState({ introSeen: 'yes' }))).toBe('corrupt');
  });

  it('a throwing storage is treated as no save', () => {
    const broken: KeyValueStorage = {
      getItem: () => { throw new Error('denied'); },
      setItem: () => { throw new Error('full'); },
      removeItem: () => { throw new Error('denied'); },
    };
    expect(loadGame(broken, world)).toEqual({ status: 'none' });
    expect(() => saveGame(broken, freshGame())).not.toThrow();
    expect(() => clearSave(broken)).not.toThrow();
  });
});
