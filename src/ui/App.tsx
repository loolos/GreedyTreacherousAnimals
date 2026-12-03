import { useMemo, useState, type ReactElement } from 'react';
import { WORLD } from '../content/maps/world';
import { newGame, type GameState } from '../domain/state';
import { browserStorage, clearSave, loadGame } from '../persistence/save';
import { CHAPTERS, chapterByNumber, type Chapter, type ChapterScreenProps, type ChapterStartMode } from '../chapters';
import { GameScreen } from './GameScreen';
import { StartScreen, type ChapterButton } from './StartScreen';
import { useLang } from '../i18n/lang';

type Screen =
  | { kind: 'start' }
  | { kind: 'game'; state: GameState; run: number }
  | { kind: 'chapter'; render: (p: ChapterScreenProps) => ReactElement; chapter: Chapter; run: number };

/** `?chapter=N` jumps straight into chapter N (for development and tests). */
const devChapter = (): Chapter | undefined => {
  try {
    const n = Number(new URLSearchParams(globalThis.location?.search ?? '').get('chapter'));
    return Number.isInteger(n) && n > 0 ? chapterByNumber(n) : undefined;
  } catch {
    return undefined;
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
  const [screen, setScreen] = useState<Screen>(() => {
    const dev = devChapter();
    return dev ? { kind: 'chapter', chapter: dev, render: dev.start(storage, 'dev'), run: 0 } : { kind: 'start' };
  });

  // A save that already reached the ending has nothing left to continue:
  // the start screen then offers only 「开始」.
  const canContinue = boot.status === 'ok' && boot.state.act !== 'done';
  const prologueEnded = boot.status === 'ok' && boot.state.act === 'done';

  const startNew = () => {
    clearSave(storage);
    setRun((n) => n + 1);
    setScreen({ kind: 'game', state: newGame(WORLD), run: run + 1 });
  };

  /** Continue a chapter if there is an unfinished save, otherwise start it fresh (or start over). */
  const enterChapter = (chapter: Chapter, mode: ChapterStartMode = 'continue') => {
    const render = chapter.start(storage, mode);
    setRun((n) => n + 1);
    setScreen({ kind: 'chapter', chapter, render, run: run + 1 });
  };

  if (screen.kind === 'start') {
    const chapters: ChapterButton[] = CHAPTERS.filter((c) => c.unlocked(storage, { prologueEnded })).map((c) => {
      const inProgress = c.inProgress(storage);
      return {
        number: c.number,
        label: inProgress ? c.labels.continue : c.labels.enter,
        onEnter: () => enterChapter(c),
        fresh: inProgress ? { label: c.labels.fresh, onFresh: () => enterChapter(c, 'fresh') } : undefined,
      };
    });
    return (
      <StartScreen
        canContinue={canContinue}
        notice={boot.status === 'corrupt'}
        onNew={startNew}
        onContinue={() => canContinue && boot.status === 'ok' && setScreen({ kind: 'game', state: boot.state, run })}
        chapters={chapters}
      />
    );
  }
  if (screen.kind === 'chapter') {
    const Render = screen.render;
    const chapter = screen.chapter;
    return <Render key={screen.run} onRestart={() => enterChapter(chapter, 'fresh')} onTitle={() => setScreen({ kind: 'start' })} />;
  }
  const first = CHAPTERS[0];
  return (
    <GameScreen
      key={screen.run}
      initial={screen.state}
      storage={storage}
      onRestart={startNew}
      onChapter1={first ? () => enterChapter(first) : undefined}
    />
  );
}
