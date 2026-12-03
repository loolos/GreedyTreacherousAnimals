import type { Chapter } from '../chapters';
import { prologueDone, markPrologueDone } from '../persistence/progress';
import { Ch1Screen } from './Ch1Screen';
import { newCh1Game } from './rules';
import { clearCh1, loadCh1 } from './save';

/** Chapter 1 「谁怕大坏狼」 as the start screen and the app see it. */
export const CHAPTER_1: Chapter = {
  number: 1,
  labels: { enter: 'ui.start.chapter1', continue: 'ui.start.chapter1_continue', fresh: 'ui.start.chapter1_new' },
  // Opened by finishing the prologue (also an old prologue save that reached the end), or by having played it.
  unlocked: (storage, prev) => prologueDone(storage) || prev.prologueEnded || loadCh1(storage) !== null,
  inProgress: (storage) => {
    const saved = loadCh1(storage);
    return !!saved && !saved.ended;
  },
  start(storage, mode) {
    let state;
    if (mode === 'dev') {
      state = loadCh1(storage) ?? newCh1Game();
    } else {
      markPrologueDone(storage);
      const saved = mode === 'fresh' ? null : loadCh1(storage);
      state = saved && !saved.ended ? saved : newCh1Game();
      if (!saved || saved.ended || mode === 'fresh') clearCh1(storage);
    }
    return ({ onRestart, onTitle }) => <Ch1Screen initial={state} storage={storage} onRestart={onRestart} onTitle={onTitle} />;
  },
};
