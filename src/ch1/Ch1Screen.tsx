import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { PLACEHOLDER_GLYPH, resolveAsset } from '../assets/resolver';
import { CgImage } from '../ui/CgImage';
import type { Dir } from '../domain/types';
import type { KeyValueStorage } from '../persistence/save';
import { Portrait } from '../ui/Portrait';
import { prefersReducedMotion, useElementSize } from '../ui/useElementSize';
import { ACTOR_MS, Ch1Controller, type Ch1Dialogue } from './controller';
import { Ch1MapView } from './Ch1Map';
import { canUse, type BrawlItem } from './brawl';
import { canBuy, caseNotes, currentHint, isNight, SHOP_PRICES, stealthActive, type Ch1State } from './rules';
import { t1, type Ch1TextId } from './text';
import { t } from '../content/text';
import { LangToggle } from '../ui/LangToggle';
import { OfflineButton } from '../offline/OfflineButton';
import { CH1_MAPS } from './world';
import { ch1Ambient, ch1Cue } from '../audio/cues';
import { useMusicCue } from '../audio/useMusic';
import { MusicToggle } from '../ui/MusicToggle';
import './ch1.css';

const KEY_DIRS: Record<string, Dir> = {
  ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right',
  w: 'up', s: 'down', a: 'left', d: 'right', W: 'up', S: 'down', A: 'left', D: 'right',
};
const ACTION_KEYS = new Set(['e', 'E', ' ', 'Enter']);
const MIN_TILE = 30;
const MAX_TILE = 96;
/** 镇子大地图的缩放档位（作者 2026-12-02：要加减号缩放）。 */
const ZOOMS = [0.5, 0.7, 1, 1.4, 1.8] as const;
const ZOOM_KEY = 'gta.ch1.zoom';
function loadZoom(): number {
  try {
    const v = Number(localStorage.getItem(ZOOM_KEY));
    return Number.isInteger(v) && v >= 0 && v < ZOOMS.length && localStorage.getItem(ZOOM_KEY) !== null ? v : 2;
  } catch {
    return 2;
  }
}
const SHOP_ITEMS: readonly BrawlItem[] = ['cake', 'coffee', 'chili', 'slingshot'];
const ITEM_GLYPH: Partial<Record<string, string>> = { cake: '🥮', coffee: '☕', chili: '🌶️', slingshot: '🪃', medicine: '🍲', earring: '💎' };

interface Props {
  readonly initial: Ch1State;
  readonly storage: KeyValueStorage;
  readonly onRestart: () => void;
  readonly onTitle: () => void;
}

export function Ch1Screen({ initial, storage, onRestart, onTitle }: Props) {
  const [ctrl] = useState(() => new Ch1Controller(initial, storage, prefersReducedMotion()));
  const view = useSyncExternalStore(ctrl.subscribe, ctrl.getView);
  const [menuOpen, setMenuOpen] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [pocketOpen, setPocketOpen] = useState(false);
  const [notesOpen, setNotesOpen] = useState(false);
  const [zoom, setZoomState] = useState(loadZoom);
  const setZoom = (z: number) => {
    const next = Math.max(0, Math.min(ZOOMS.length - 1, z));
    setZoomState(next);
    try {
      localStorage.setItem(ZOOM_KEY, String(next));
    } catch {
      /* private mode: zoom just isn't remembered */
    }
  };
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
        setNotesOpen(false);
        return setMenuOpen((o) => !o);
      }
      if (menuOpen) return;
      const v = ctrl.getView();
      if (v.choice && /^[1-9]$/.test(e.key)) return ctrl.choose(Number(e.key) - 1);
      if (v.failed && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        return ctrl.retry();
      }
      const dir = KEY_DIRS[e.key];
      if (dir) {
        e.preventDefault();
        ctrl.keyDown(dir);
      } else if (ACTION_KEYS.has(e.key)) {
        e.preventDefault();
        if (!e.repeat) ctrl.actionKey();
      } else if (e.key === 'q' || e.key === 'Q') {
        ctrl.waitTurn();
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
  useMusicCue(ch1Cue({ scene: game.scene, ended: game.ended, story: view.story }), ch1Ambient(game.scene));
  const map = CH1_MAPS[game.scene];
  const reserve = stage.height < 560 ? 150 : 190;
  const brawl = view.brawl;
  // 镇子和猪家宅地是大地图：默认铺满屏幕（镜头跟着鸭子走），可以用加减号缩放；打架时整片场地都要看得见。
  const zoomable = (game.scene === 'street' || game.scene === 'thatched') && !brawl;
  const fit = Math.min(stage.width / map.width, (stage.height - reserve) / map.height);
  const fill = Math.max(stage.width / map.width, (stage.height - reserve) / map.height);
  // Rooms grow on large screens, but not past MAX_TILE: the pixel art gets too chunky.
  const baseTile = Math.max(MIN_TILE, Math.min(zoomable ? 72 : MAX_TILE, Math.floor(zoomable ? fill : fit)));
  const tile = zoomable ? Math.max(14, Math.min(120, Math.round(baseTile * ZOOMS[zoom]!))) : baseTile;
  const hint = brawl ? 'ui.brawl.hint' : view.busy ? null : currentHint(game);
  const stealth = (stealthActive(game) && !view.busy) || !!brawl;

  return (
    <div className={`game c1 c1-scene-${game.scene}`} data-testid="game" data-chapter="1" data-busy={view.busy}>
      <header className="hud">
        <div className={`hint${hint ? '' : ' muted'}`} data-testid="hint" aria-live="polite">
          {t1(hint ?? (`ui.scene.${game.scene}` as Ch1TextId))}
        </div>
        {brawl && (
          <div className="c1-hp" data-testid="hp" data-hp={brawl.hp} aria-label={`${t1('ui.brawl.hp')} ${brawl.hp}`}>
            {Array.from({ length: 3 }, (_, i) => (
              <span key={i} className={i < brawl.hp ? 'on' : 'off'} aria-hidden="true">🪶</span>
            ))}
          </div>
        )}
        {game.heat !== null && (
          <div className={`c1-heat${game.heat <= 3 ? ' low' : ''}`} data-testid="heat" aria-label={`${t1('ui.heat')} ${game.heat}`}>
            <span aria-hidden="true">🍵</span>
            <span>{Math.max(0, game.heat)}</span>
          </div>
        )}
        <div className="c1-acorns" data-testid="acorns" aria-label={`${t1('ui.acorns')} ${game.acorns}`}>
          <span aria-hidden="true">🌰</span>
          <span>{game.acorns}</span>
        </div>
        <button className="basket" data-testid="pocket" aria-expanded={pocketOpen} onClick={() => setPocketOpen((o) => !o)}>
          <span className="basket-icon">👝</span>
          <span className="basket-count">{game.items.length}</span>
        </button>
        <MusicToggle />
        <button className="menu-btn" data-testid="menu-button" aria-label={t('ui.menu.open')} onClick={() => setMenuOpen(true)}>
          <span aria-hidden="true">☰</span>
        </button>
        {pocketOpen && (
          <div className="basket-pop" data-testid="pocket-pop" onClick={() => setPocketOpen(false)}>
            {game.items.length === 0 && <p className="basket-empty">{t1('ui.pocket.empty')}</p>}
            {game.items.map((id) => (
              <div className="item-row" key={id} data-testid={`item-${id}`}>
                <span className="item-icon">{ITEM_GLYPH[id] ?? (id === 'goods' || id === 'carrot' ? PLACEHOLDER_GLYPH['item.hallucinogenic_carrot'] : '💰')}</span>
                <div>
                  <div className="item-name">{t1(`item.${id}.name`)}</div>
                  <p className="item-desc">{t1(`item.${id}.desc`)}</p>
                </div>
              </div>
            ))}
            <p className="c1-debt">{t1('ui.pocket.debt')}</p>
          </div>
        )}
      </header>
      <div className="stage" ref={stageRef}>
        {stage.width > 0 && (
          <Ch1MapView
            key={view.sceneKey}
            game={game}
            tile={tile}
            stage={stage}
            reserveBottom={reserve}
            camera={view.camera}
            stepMs={view.stepMs}
            tapMarker={view.tapMarker}
            tapFlash={view.tapFlash}
            onTap={(p) => ctrl.tapTile(p)}
            brawl={brawl}
            brawlBeat={view.brawlBeat}
            brawlEvents={view.brawlEvents}
            actors={view.actors}
            actorMs={view.stepMs ? ACTOR_MS : 0}
          />
        )}
        {zoomable && (
          <div className="c1-zoom" data-testid="zoom" data-zoom={zoom}>
            <button className="menu-btn c1-zoom-btn" data-testid="zoom-in" aria-label={t1('ui.zoom.in')} disabled={zoom >= ZOOMS.length - 1} onClick={() => setZoom(zoom + 1)}>
              +
            </button>
            <button className="menu-btn c1-zoom-btn" data-testid="zoom-out" aria-label={t1('ui.zoom.out')} disabled={zoom <= 0} onClick={() => setZoom(zoom - 1)}>
              −
            </button>
          </div>
        )}
        {brawl && !view.failed && brawl.items.length > 0 && (
          <div className="c1-brawl-items" data-testid="brawl-items">
            {brawl.items.map((id) => (
              <button
                key={id}
                className="c1-brawl-item"
                data-testid={`use-${id}`}
                disabled={!canUse(brawl, id)}
                title={t1(`item.${id}.desc`)}
                onClick={() => ctrl.useItem(id)}
              >
                <span aria-hidden="true">{ITEM_GLYPH[id]}</span> {t1(`item.${id}.name`)}
              </button>
            ))}
          </div>
        )}
        {view.shopOpen && (
          <div className="c1-shop-panel" data-testid="shop" role="dialog" aria-label={t1('ui.shop.title')}>
            <h2>{t1('ui.shop.title')}</h2>
            <p className="c1-shop-note">{t1('ui.shop.note')}</p>
            {SHOP_ITEMS.map((id) => {
              const owned = game.items.includes(id);
              return (
                <div className="c1-shop-row" key={id} data-testid={`shop-${id}`}>
                  <span className="item-icon" aria-hidden="true">{ITEM_GLYPH[id]}</span>
                  <div className="c1-shop-text">
                    <div className="item-name">{t1(`item.${id}.name`)}</div>
                    <p className="item-desc">{t1(`item.${id}.desc`)}</p>
                  </div>
                  <button className="btn" data-testid={`buy-${id}`} disabled={!canBuy(game, id)} onClick={() => ctrl.buy(id)}>
                    {owned ? t1('ui.shop.owned') : `${t1('ui.shop.buy')} 🌰${SHOP_PRICES[id]}`}
                  </button>
                </div>
              );
            })}
            <button className="btn btn-ghost" data-testid="shop-close" onClick={() => ctrl.closeShop()}>
              {t1('ui.shop.close')}
            </button>
          </div>
        )}
        {stealth && !view.failed && (
          <button className="c1-wait" data-testid="wait" onClick={() => ctrl.waitTurn()}>
            ⏳ {t1('ui.wait')}
          </button>
        )}
 {view.busy && !brawl && <div className="input-lock" data-testid="input-lock" onClick={() => ctrl.advance()} />}
        {view.toast && (
          <div className="toast" role="status" data-testid="toast">
            {t1(view.toast)}
          </div>
        )}
        <div className={`fade-black${view.fade ? ' on' : ''}`} />
        {view.titleCard && (
          <div className="c1-title-card" data-testid="ch1-title-card">
            <p className="c1-title-chapter">{t1('ui.chapter.label')}</p>
            <h1 className="c1-title-name">{t1('ui.chapter.title')}</h1>
          </div>
        )}
        {view.cg && (
          <div className="cg" data-testid="cg" data-asset={view.cg} onClick={() => ctrl.advance()}>
            {resolveAsset(view.cg) && <div className="cg-backdrop" style={{ backgroundImage: `url("${resolveAsset(view.cg)}")` }} />}
            <CgImage url={resolveAsset(view.cg)} onTap={() => ctrl.advance()} />
            {view.dialogue && (
              <div className="cg-dialogue">
                <Dialogue d={view.dialogue} onAdvance={() => ctrl.advance()} onSkip={() => ctrl.skip()} />
              </div>
            )}
          </div>
        )}
        {view.dialogue && !view.cg && (
          <div className="dialogue-dock c1-dock">
            {view.choice && (
              <div className="c1-choices" data-testid="choices">
                {view.choice.map((label, i) => (
                  <button key={label} className="btn c1-choice" data-testid={`choice-${i}`} onClick={() => ctrl.choose(i)}>
                    {label}
                  </button>
                ))}
              </div>
            )}
            <Dialogue d={view.dialogue} onAdvance={() => ctrl.advance()} onSkip={view.choice ? undefined : () => ctrl.skip()} />
          </div>
        )}
        {view.failed && (
          <div className="c1-fail" data-testid="fail" role="alertdialog">
            <h2>{t1('ui.fail.title')}</h2>
            <p>{t1(view.failReason === 'cold' ? 'ui.fail.cold' : view.failReason === 'beaten' ? 'ui.fail.beaten' : isNight(view.game) ? 'ui.fail.caught_third' : 'ui.fail.caught')}</p>
            <button className="btn" data-testid="retry" onClick={() => ctrl.retry()}>
              {t1('ui.fail.retry')}
            </button>
          </div>
        )}
      </div>
      {game.ended && !view.busy && (
        <div className="c1-end" data-testid="ch1-end">
          <MusicToggle floating />
          <h1 className="fade-step s1">{t1('ui.end.title')}</h1>
          <p className="fade-step s2" data-testid="ch1-tbc">
            {t1('ui.end.tbc')}
          </p>
          <div className="c1-end-buttons fade-step s3">
            <button className="btn" data-testid="ch1-restart" onClick={onRestart}>
              {t1('ui.end.restart')}
            </button>
            <button className="btn btn-ghost" data-testid="ch1-title" onClick={onTitle}>
              {t1('ui.end.title_screen')}
            </button>
          </div>
        </div>
      )}
      {view.brawlTutorial && (
        <div className="modal-backdrop" data-testid="brawl-tutorial-backdrop">
          <div className="modal c1-tutorial" role="dialog" aria-modal="true" data-testid="brawl-tutorial">
            <h2 className="modal-title">{t1('ui.tutorial.title')}</h2>
            <ul className="c1-tutorial-list">
              {(['ui.tutorial.push', 'ui.tutorial.wall', 'ui.tutorial.nerve', 'ui.tutorial.red', 'ui.tutorial.hp', 'ui.tutorial.items'] as const).map((id) => (
                <li key={id}>{t1(id)}</li>
              ))}
              {game.heat !== null && <li className="c1-tutorial-warn">{t1('ui.tutorial.soup')}</li>}
            </ul>
            <button className="btn" data-testid="brawl-tutorial-ok" onClick={() => ctrl.closeBrawlTutorial()}>
              {t1('ui.tutorial.ok')}
            </button>
          </div>
        </div>
      )}
      {menuOpen && (
        <div className="modal-backdrop" onClick={() => { setMenuOpen(false); setNotesOpen(false); }}>
          <div className={notesOpen ? 'modal c1-notes' : 'modal'} role="dialog" aria-modal="true" data-testid="menu" onClick={(e) => e.stopPropagation()}>
            <h2 className="modal-title">{notesOpen ? t1('ui.notes.title') : t('ui.menu.title')}</h2>
            {notesOpen ? (
              <>
                <ol className="c1-notes-list" data-testid="notes">
                  {caseNotes(game).length === 0 && <li className="c1-notes-empty">{t1('ui.notes.empty')}</li>}
                  {caseNotes(game).map((id) => (
                    <li key={id}>{t1(id)}</li>
                  ))}
                </ol>
                <button className="btn" onClick={() => setNotesOpen(false)} data-testid="notes-back">
                  {t1('ui.notes.back')}
                </button>
              </>
            ) : !confirming ? (
              <>
                <button className="btn" onClick={() => setMenuOpen(false)} data-testid="menu-resume">
                  {t('ui.menu.resume')}
                </button>
                <button className="btn btn-ghost" onClick={() => setNotesOpen(true)} data-testid="menu-notes">
                  {t1('ui.notes.open')}
                </button>
                <button className="btn btn-ghost" onClick={() => setConfirming(true)} data-testid="menu-restart">
                  {t('ui.menu.restart_ch1')}
                </button>
                <button className="btn btn-ghost" onClick={onTitle} data-testid="menu-title">
                  {t1('ui.end.title_screen')}
                </button>
                <LangToggle />
                <OfflineButton />
              </>
            ) : (
              <>
                <p className="modal-text">{t('ui.menu.restart_ch1_confirm')}</p>
                <button className="btn btn-danger" onClick={onRestart} data-testid="menu-restart-confirm">
                  {t('ui.menu.restart_yes')}
                </button>
                <button className="btn btn-ghost" onClick={() => setConfirming(false)}>
                  {t('ui.menu.cancel')}
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/** The duck (protagonist) speaks from the left; everyone else from the right; narration has no portrait. */
function Dialogue({ d, onAdvance, onSkip }: { d: Ch1Dialogue; onAdvance: () => void; onSkip?: () => void }) {
  const plain = d.who === 'narration' || d.who === 'sfx';
  const side = plain ? 'none' : d.who === 'duck_detective' ? 'left' : 'right';
  const name = plain ? null : t1(`speaker.${d.who}`);
  const done = d.shown >= d.text.length;
  return (
    <div
      className={`dialogue side-${side} speaker-${d.who}${plain ? ' plain' : ''}`}
      data-testid="dialogue"
      data-speaker={d.who}
      data-portrait={side}
      data-done={done}
      onClick={(e) => {
        e.stopPropagation();
        onAdvance();
      }}
      role="dialog"
      aria-live="polite"
    >
      {onSkip && (
        <button
          className="dialogue-skip"
          data-testid="dialogue-skip"
          onClick={(e) => {
            e.stopPropagation();
            onSkip();
          }}
        >
          {t1('ui.dialogue.skip')} ⏭
        </button>
      )}
      {!plain && (
        <div className="portrait" data-testid="portrait" data-expr={d.expr}>
          <Portrait character={d.who} expr={d.expr} alt={name ?? ''} />
        </div>
      )}
      <div className="dialogue-body">
        {name && (
          <div className="speaker-name" data-testid="speaker-name">
            {name}
          </div>
        )}
        <p className="dialogue-text" data-testid="dialogue-text">
          <span>{d.text.slice(0, d.shown)}</span>
          <span className="ghost" aria-hidden="true">
            {d.text.slice(d.shown)}
          </span>
        </p>
        <span className={`advance-mark${done ? ' on' : ''}`}>▼</span>
      </div>
    </div>
  );
}
