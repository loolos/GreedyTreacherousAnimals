import { useMemo, useState } from 'react';
import { WORLD } from '../content/maps/world';
import { newGame, type GameState } from '../domain/state';
import { browserStorage, clearSave, loadGame } from '../persistence/save';
import { Ch1Screen } from '../ch1/Ch1Screen';
import { newCh1Game, type Ch1State } from '../ch1/rules';
import { clearCh1, loadCh1, markPrologueDone, prologueDone } from '../ch1/save';
import { GameScreen } from './GameScreen';
import { StartScreen } from './StartScreen';
import { useLang } from '../i18n/lang';

type Screen =
  | { kind: 'start' }
  | { kind: 'game'; state: GameState; run: number }
  | { kind: 'ch1'; state: Ch1State; run: number };

/** `?chapter=1` jumps straight into chapter 1 (for development and tests). */
const wantsChapter1 = (): boolean => {
  try {
    return new URLSearchParams(globalThis.location?.search ?? '').get('chapter') === '1';
  } catch {
    return false;
  }
};

export function App() {
  // Every screen reads text through t()/t1(); re-rendering from the top picks up a language switch.
  useLang();
  const storage = useMemo(() => browserStorage(), []);
  const [boot] = useState(() => {
    const r = loadGame(storage, WORLD);
    if (r.status === 'corrupt') clearSave(storage);
    return r;
  });
  const [run, setRun] = useState(0);
  const [screen, setScreen] = useState<Screen>(() =>
    wantsChapter1() ? { kind: 'ch1', state: loadCh1(storage) ?? newCh1Game(), run: 0 } : { kind: 'start' },
  );

  // A save that already reached the ending has nothing left to continue:
  // the start screen then offers only 「开始」.
  const canContinue = boot.status === 'ok' && boot.state.act !== 'done';
  const ch1Unlocked = prologueDone(storage) || (boot.status === 'ok' && boot.state.act === 'done') || loadCh1(storage) !== null;
  const ch1Saved = loadCh1(storage);
  const ch1InProgress = !!ch1Saved && !ch1Saved.ended;

  const startNew = () => {
    clearSave(storage);
    setRun((n) => n + 1);
    setScreen({ kind: 'game', state: newGame(WORLD), run: run + 1 });
  };

  /** Continue chapter 1 if there is an unfinished save, otherwise start it fresh. */
  const enterChapter1 = (fresh = false) => {
    markPrologueDone(storage);
    const saved = fresh ? null : loadCh1(storage);
    const state = saved && !saved.ended ? saved : newCh1Game();
    if (!saved || saved.ended || fresh) clearCh1(storage);
    setRun((n) => n + 1);
    setScreen({ kind: 'ch1', state, run: run + 1 });
  };

  if (screen.kind === 'start') {
    return (
      <StartScreen
        canContinue={canContinue}
        notice={boot.status === 'corrupt'}
        onNew={startNew}
        onContinue={() => canContinue && boot.status === 'ok' && setScreen({ kind: 'game', state: boot.state, run })}
        onChapter1={ch1Unlocked ? () => enterChapter1() : undefined}
        ch1InProgress={ch1InProgress}
        onChapter1Fresh={ch1Unlocked && ch1InProgress ? () => enterChapter1(true) : undefined}
      />
    );
  }
  if (screen.kind === 'ch1') {
    return (
      <Ch1Screen
        key={screen.run}
        initial={screen.state}
        storage={storage}
        onRestart={() => enterChapter1(true)}
        onTitle={() => setScreen({ kind: 'start' })}
      />
    );
  }
  return (
    <GameScreen
      key={screen.run}
      initial={screen.state}
      storage={storage}
      onRestart={startNew}
      onChapter1={() => enterChapter1()}
    />
  );
}
