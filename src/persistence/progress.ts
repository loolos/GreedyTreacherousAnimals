import type { KeyValueStorage } from './save';
import { readKey, writeKey } from '../engine/storage';

/** Set once the prologue ending has been reached; unlocks chapter 1 on the start screen. */
export const PROLOGUE_DONE_KEY = 'gta.progress.prologue_done';

export const prologueDone = (storage: KeyValueStorage): boolean => readKey(storage, PROLOGUE_DONE_KEY) === '1';

export const markPrologueDone = (storage: KeyValueStorage): void => writeKey(storage, PROLOGUE_DONE_KEY, '1');
