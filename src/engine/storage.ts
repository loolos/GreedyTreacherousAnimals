/**
 * Small never-throwing wrappers around a KeyValueStorage (localStorage may be full, disabled or blocked:
 * the game keeps running without saving).
 */
import type { KeyValueStorage } from '../persistence/save';

export function readKey(storage: KeyValueStorage, key: string): string | null {
  try {
    return storage.getItem(key);
  } catch {
    return null;
  }
}

export function writeKey(storage: KeyValueStorage, key: string, value: string): void {
  try {
    storage.setItem(key, value);
  } catch {
    /* storage unavailable */
  }
}

export function removeKey(storage: KeyValueStorage, key: string): void {
  try {
    storage.removeItem(key);
  } catch {
    /* ignore */
  }
}
