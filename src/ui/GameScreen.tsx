import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { WORLD } from '../content/maps/world';
import { carrotCount, carrotItemId, currentHint, type GameState } from '../domain/state';
import type { Dir } from '../domain/types';
import type { KeyValueStorage } from '../persistence/save';
import { CgOverlay } from './CgOverlay';
import { GameController } from './controller';
import { DialogueBox } from './DialogueBox';
import { Ending } from './Ending';
import { Hud } from './Hud';
import { MapView } from './MapView';
import { Menu } from './Menu';
import { prefersReducedMotion, useElementSize } from './useElementSize';
import { t } from '../content/text';
import { markPrologueDone } from '../persistence/progress';
import { prologueAmbient, prologueCue } from '../audio/cues';
import { useMusicCue } from '../audio/useMusic';

const KEY_DIRS: Record<string, Dir> = {
  ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right',
  w: 'up', s: 'down', a: 'left', d: 'right', W: 'up', S: 'down', A: 'left', D: 'right',
};
const ACTION_KEYS = new Set(['e', 'E', ' ', 'Enter']);

/** Bottom space kept free for the dialogue box so it rarely covers the map. */
/** Smallest tile (px) before the map scrolls; still a comfortable touch target. */
const MIN_TILE = 34;
/** Pixel art gets too chunky above this on very large screens; the forest backdrop fills the rest. */
const MAX_TILE = 96;

const reserveFor = (h: number) => (h < 560 ? 150 : 190);

export function GameScreen({
  initial, storage, onRestart, onChapter1,
}: { initial: GameState; storage: KeyValueStorage; onRestart: () => void; onChapter1?: () => void }) {
  const [ctrl] = useState(() => new GameController(initial, { world: WORLD, storage, reducedMotion: prefersReducedMotion() }));
  const view = useSyncExternalStore(ctrl.subscribe, ctrl.getView);
  const [menuOpen, setMenuOpen] = useState(false);
  const stageRef = useRef<HTMLDivElement>(null);
  const stage = useElementSize(stageRef);

  useEffect(() => {
    ctrl.start();
    return () => ctrl.dispose();
  }, [ctrl]);

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === 'Escape') {
        setMenuOpen((o) => !o);
        return;
      }
      if (menuOpen) return;
      const dir = KEY_DIRS[e.key];
      if (dir) {
        e.preventDefault();
        ctrl.keyDown(dir);
      } else if (ACTION_KEYS.has(e.key)) {
        e.preventDefault();
        if (!e.repeat) ctrl.actionKey();
      }
    };
    const up = (e: KeyboardEvent) => {
      const dir = KEY_DIRS[e.key];
      if (dir) ctrl.keyUp(dir);
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, [ctrl, menuOpen]);

  const game = view.game;
  useEffect(() => {
    if (game.act === 'done') markPrologueDone(storage);
  }, [game.act, storage]);
  useMusicCue(prologueCue({ scene: game.scene, act: game.act, story: view.story }), prologueAmbient(game.scene));
  const map = WORLD.maps[game.scene];
  const reserve = reserveFor(stage.height);
  // Fit the whole scene (10×8) when possible, so the exit and the scarecrow are never off-screen
  // on a portrait phone; below MIN_TILE the camera scrolls instead.
  const tile = Math.max(
    MIN_TILE,
    Math.min(MAX_TILE, Math.floor(Math.min(stage.width / map.width, (stage.height - reserve) / map.height))),
  );
  const lantern = map.objects.find((o) => o.kind === 'lantern')?.pos ?? null;
  const hint = view.busy ? null : currentHint(WORLD, game);

  return (
    <div className={`game scene-${game.scene}`} data-testid="game" data-act={String(game.act)} data-busy={view.busy}>
      <Hud
        hint={hint}
        sceneLabel={game.scene === 'field' ? 'ui.scene.field' : 'ui.scene.home'}
        carrots={carrotCount(game)}
        itemId={carrotItemId(game)}
        onMenu={() => setMenuOpen(true)}
      />
      <div className="stage" ref={stageRef}>
        {stage.width > 0 && (
          <MapView
            key={view.sceneKey}
            map={map}
            view={view}
            tile={tile}
            stage={stage}
            reserveBottom={reserve}
            carrotTarget={WORLD.carrotTarget}
            lantern={lantern}
            onTap={(p) => ctrl.tapTile(p)}
          />
        )}
        {view.busy && <div className="input-lock" data-testid="input-lock" onClick={() => ctrl.advance()} />}
        {view.toast && (
          <div className="toast" role="status" data-testid="toast">
            {t(view.toast)}
          </div>
        )}
        {view.dialogue && !view.cg && (
          <div className="dialogue-dock">
            <DialogueBox d={view.dialogue} onAdvance={() => ctrl.advance()} onSkip={() => ctrl.skip()} />
          </div>
        )}
        <div className={`fade-black${view.fade ? ' on' : ''}`} />
      </div>
      {view.cg && <CgOverlay asset={view.cg} dialogue={view.dialogue} onAdvance={() => ctrl.advance()} onSkip={() => ctrl.skip()} />}
      {menuOpen && <Menu onClose={() => setMenuOpen(false)} onRestart={onRestart} />}
      {game.act === 'done' && <Ending onRestart={onRestart} onChapter1={onChapter1} />}
    </div>
  );
}
