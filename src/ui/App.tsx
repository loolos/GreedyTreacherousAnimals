import { useMemo, useState } from 'react';
import { WORLD } from '../content/maps/world';
import { newGame, type GameState } from '../domain/state';
import { browserStorage, clearSave, loadGame } from '../persistence/save';
import { GameScreen } from './GameScreen';
import { StartScreen } from './StartScreen';

type Screen = { kind: 'start' } | { kind: 'game'; state: GameState; run: number };

export function App() {
  const storage = useMemo(() => browserStorage(), []);
  const [boot] = useState(() => {
    const r = loadGame(storage, WORLD);
    if (r.status === 'corrupt') clearSave(storage);
    return r;
  });
  const [screen, setScreen] = useState<Screen>({ kind: 'start' });
  const [run, setRun] = useState(0);

  const startNew = () => {
    clearSave(storage);
    setRun((n) => n + 1);
    setScreen({ kind: 'game', state: newGame(WORLD), run: run + 1 });
  };

  if (screen.kind === 'start') {
    return (
      <StartScreen
        canContinue={boot.status === 'ok'}
        notice={boot.status === 'corrupt'}
        onNew={startNew}
        onContinue={() => boot.status === 'ok' && setScreen({ kind: 'game', state: boot.state, run })}
      />
    );
  }
  return <GameScreen key={screen.run} initial={screen.state} storage={storage} onRestart={startNew} />;
}
