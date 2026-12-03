import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { resolvePortrait, resolveSprite, spriteUrls, type SpriteFrame } from '../assets/resolver';
import type { GameState } from '../domain/state';
import type { MapObject, Pos, SceneMap, TileKind } from '../domain/types';
import { DOOR_POS, HOUSE_RECT } from '../content/maps/world';
import { t } from '../content/text';
import { AssetImage } from './AssetImage';
import { prologueScenery } from '../scenery/prologue';
import { SceneryCanvas, spriteBackground, useAtlas } from '../scenery/SceneryCanvas';
import type { ActorView, View } from './controller';

interface Props {
  readonly map: SceneMap;
  readonly view: View;
  readonly tile: number;
  readonly stage: { width: number; height: number };
  /** Space kept free at the bottom of the stage for the dialogue box. */
  readonly reserveBottom: number;
  readonly carrotTarget: number;
  readonly lantern: Pos | null;
  readonly onTap: (p: Pos) => void;
}

/**
 * Forest that fills the screen around a scene smaller than the viewport (wide or tall screens), so the
 * game reaches every edge. Paths that leave the map (the exits) carry on into it.
 */
function surroundings(map: SceneMap, padX: number, padY: number): SceneMap {
  const width = map.width + padX * 2;
  const height = map.height + padY * 2;
  const tiles: TileKind[][] = Array.from({ length: height }, (_, y) =>
    Array.from({ length: width }, (_, x): TileKind => {
      const mx = x - padX;
      const my = y - padY;
      if (my >= 0 && my < map.height && (mx < 0 || mx >= map.width)) {
        const edge = map.tiles[my]![mx < 0 ? 0 : map.width - 1];
        if (edge === 'path') return 'path';
      }
      return 'tree';
    }),
  );
  return { ...map, width, height, tiles, objects: [], exits: [] };
}

/** Camera offset (px) for one axis: centre on `focus`, clamp to the map, or centre a small map. */
function axisOffset(focus: number, tile: number, tiles: number, viewport: number): number {
  const size = tiles * tile;
  if (size <= viewport) return Math.round((viewport - size) / 2);
  const ideal = viewport / 2 - (focus + 0.5) * tile;
  return Math.round(Math.min(0, Math.max(viewport - size, ideal)));
}

export function MapView({ map, view, tile: T, stage, reserveBottom, carrotTarget, lantern, onTap }: Props) {
  const game = view.game;
  const usableH = Math.max(stage.height - reserveBottom, T * 3);
  const ox = axisOffset(view.camera.x, T, map.width, stage.width);
  const oy = axisOffset(view.camera.y, T, map.height, usableH);
  const cameraMs = view.busy ? view.panMs : view.stepMs;
  const atlas = useAtlas();
  const scenery = useMemo(() => prologueScenery(map), [map]);
  // Enough forest to reach every screen edge (the bottom includes the space kept for the dialogue).
  const padX = Math.max(0, Math.ceil(Math.max(ox, stage.width - ox - map.width * T) / T) + 1);
  const padY = Math.max(0, Math.ceil(Math.max(oy, stage.height - oy - map.height * T) / T) + 1);
  const backdrop = useMemo(() => prologueScenery(surroundings(map, padX, padY)), [map, padX, padY]);
  // The tint and the paper grain cover the surrounding forest too, so the scene has no visible seam.
  const around: CSSProperties = {
    inset: 'auto',
    left: -padX * T,
    top: -padY * T,
    width: (map.width + padX * 2) * T,
    height: (map.height + padY * 2) * T,
  };

  const worldStyle: CSSProperties = {
    width: map.width * T,
    height: map.height * T,
    transform: `translate3d(${ox}px, ${oy}px, 0)`,
    transition: cameraMs ? `transform ${cameraMs}ms ${view.busy ? 'ease-in-out' : 'linear'}` : 'none',
    ['--t' as string]: `${T}px`,
  };

  const handleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.floor((e.clientX - rect.left) / T);
    const y = Math.floor((e.clientY - rect.top) / T);
    if (x >= 0 && y >= 0 && x < map.width && y < map.height) onTap({ x, y });
  };

  const exitOpen = map.id === 'field' && game.harvested.length >= carrotTarget;

  return (
    <div className="map-viewport" data-testid="map" data-scene={map.id}>
      <div className={`world${atlas ? ' has-scenery' : ''}`} style={worldStyle} onClick={handleClick}>
        {atlas && (
          <div className="backdrop" style={{ left: -padX * T, top: -padY * T }} aria-hidden="true">
            <SceneryCanvas scenery={backdrop} atlas={atlas} tile={T} />
          </div>
        )}
        {atlas && <SceneryCanvas scenery={scenery} atlas={atlas} tile={T} />}
        {atlas && <div className="paper-grain" style={around} />}
        {map.tiles.map((row, y) =>
          row.map((kind, x) => {
            const obj = map.objects.find((o) => o.pos.x === x && o.pos.y === y);
            return (
              <div
                key={`${x},${y}`}
                className={`tile tile-${kind}${obj ? ` obj-${obj.kind}` : ''}`}
                data-tile={`${x},${y}`}
                data-object={obj?.id}
                style={{ left: x * T, top: y * T, width: T, height: T }}
              >
                {decoration(kind, map.id, x, y)}
                {obj && <ObjectArt obj={obj} game={game} />}
              </div>
            );
          }),
        )}

        {map.id === 'home' && <House open={view.doorOpen} T={T} voices={!!view.dialogue?.inside} scenery={!!atlas} />}

        <Token actor={view.player} character="rabbit_mother" expr="neutral" T={T} ms={view.stepMs} label={t('speaker.rabbit_mother')} />
        {map.id === 'home' && (
          <Token actor={view.wolf} character="wolf" expr="wary" T={T} ms={view.busy ? 95 : view.stepMs} label={t('speaker.wolf')} />
        )}

        <div
          className={`tint tint-${map.id}`}
          style={{
            ...tintStyle(map.id, T, lantern, padX, padY),
            ...around,
          }}
        />

        {exitOpen &&
          map.exits.map((e) => (
            <div
              key={e.id}
              className="exit-marker"
              data-testid="exit-marker"
              style={{ left: e.pos.x * T, top: e.pos.y * T, width: T, height: T }}
            >
              <span className="exit-arrow">➜</span>
              <span className="exit-label">{t('ui.exit_marker')}</span>
            </div>
          ))}

        {view.tapMarker && (
          <div
            className="tap-marker"
            style={{ left: view.tapMarker.x * T, top: view.tapMarker.y * T, width: T, height: T }}
          />
        )}
      </div>
    </div>
  );
}

function tintStyle(scene: SceneMap['id'], T: number, lantern: Pos | null, padX: number, padY: number): CSSProperties {
  if (scene === 'home' && lantern) {
    const lx = (lantern.x + padX + 0.5) * T;
    const ly = (lantern.y + padY + 0.3) * T;
    return {
      background: `radial-gradient(circle at ${lx}px ${ly}px, rgba(255,196,120,0.30) 0, rgba(60,60,120,0.18) ${1.3 * T}px, rgba(30,34,86,0.62) ${3.6 * T}px, rgba(20,22,62,0.78) ${7 * T}px)`,
    };
  }
  return {};
}

/** Deterministic small decorations so the placeholder map does not look like a spreadsheet. */
function decoration(kind: string, scene: string, x: number, y: number) {
  const n = (x * 7 + y * 13) % 5;
  switch (kind) {
    case 'tree':
      return <span className={`deco tree v${n % 3}`}>{scene === 'home' ? '🌲' : n === 1 ? '🌲' : '🌳'}</span>;
    case 'bush':
      return <span className="deco bush">🌿</span>;
    case 'flowers':
      return <span className={`deco flowers v${n % 2}`}>{scene === 'home' ? '🌸' : '🌼'}</span>;
    case 'grass':
      return n === 0 ? <span className="deco tuft">ˬ</span> : null;
    default:
      return null;
  }
}

function ObjectArt({ obj, game }: { obj: MapObject; game: GameState }) {
  switch (obj.kind) {
    case 'carrot':
      return game.harvested.includes(obj.id) ? (
        <span className="plot-empty" data-harvested="true" />
      ) : (
        <span className="carrot-plot" title={t('item.carrot.name')}>
          <span className="carrot-glyph">🥕</span>
        </span>
      );
    case 'crop':
      return <span className="crop-glyph">🌱</span>;
    case 'scarecrow':
      return (
        <span className="scarecrow" aria-label={t('ui.scarecrow')}>
          <span className="sc-pole" />
          <span className="sc-arms" />
          <span className="sc-body" />
          <span className="sc-head" />
          <span className="sc-hat">👒</span>
        </span>
      );
    case 'lantern':
      return <span className="lantern-glyph">🏮</span>;
    default:
      return null;
  }
}

function House({ open, T, voices, scenery }: { open: boolean; T: number; voices: boolean; scenery: boolean }) {
  const doorLeft = (DOOR_POS.x - HOUSE_RECT.x) * T;
  // With the scenery atlas the cottage itself is painted on the map canvas; only the door (which opens) stays here.
  const doorStyle: CSSProperties = scenery
    ? { left: doorLeft, width: T, height: T }
    : { left: doorLeft + T * 0.14, width: T * 0.72 };
  return (
    <div
      className={`house${scenery ? ' house-scenery' : ''}`}
      style={{
        left: HOUSE_RECT.x * T,
        top: (HOUSE_RECT.y - 0.75) * T,
        width: HOUSE_RECT.w * T,
        height: (HOUSE_RECT.h + 0.75) * T,
      }}
    >
      <div className="chimney" />
      <div className="roof" />
      <div className="wall" />
      <div className="window" />
      <div className={`door${open ? ' open' : ''}`} data-testid="door" data-open={open} style={doorStyle}>
        <div className="door-panel" style={scenery ? spriteBackground('door_wood', T, T) : undefined} />
      </div>
      {voices && (
        <div className="voice-bubble" style={{ left: doorLeft + T * 0.5 }} aria-label={t('ui.sound_from_inside')}>
          💬
        </div>
      )}
    </div>
  );
}

/**
 * Walk frame for an actor: each tile step shows one step pose, then returns to idle,
 * so consecutive steps play idle, step_left, idle, step_right (CHARACTER_ASSET_SPEC).
 */
function useWalkFrame(actor: ActorView, ms: number): SpriteFrame {
  const [frame, setFrame] = useState<SpriteFrame>('idle');
  const steps = useRef(0);
  const last = useRef(actor.pos);
  useEffect(() => {
    const prev = last.current;
    last.current = actor.pos;
    if (prev.x === actor.pos.x && prev.y === actor.pos.y) return;
    // Teleports (scene change, cutscene jumps) and reduced motion don't animate.
    if (!ms || Math.abs(prev.x - actor.pos.x) + Math.abs(prev.y - actor.pos.y) !== 1) {
      setFrame('idle');
      return;
    }
    steps.current += 1;
    setFrame(steps.current % 2 ? 'step_left' : 'step_right');
    const timer = setTimeout(() => setFrame('idle'), Math.max(60, ms * 0.6));
    return () => clearTimeout(timer);
  }, [actor.pos, ms]);
  return frame;
}

function Token({
  actor, character, expr, T, ms, label,
}: { actor: ActorView; character: string; expr: string; T: number; ms: number; label: string }) {
  const frame = useWalkFrame(actor, ms);
  const sprite = resolveSprite(character, actor.facing, frame);
  const [spriteFailed, setSpriteFailed] = useState(false);
  useEffect(() => {
    for (const url of spriteUrls(character)) new Image().src = url;
  }, [character]);

  const style: CSSProperties = {
    width: T,
    height: T,
    transform: `translate3d(${actor.pos.x * T}px, ${actor.pos.y * T}px, 0)`,
    transition: ms ? `transform ${ms}ms linear, opacity 400ms ease` : 'none',
    opacity: actor.hidden ? 0 : 1,
  };
  const common = {
    style,
    'data-testid': `token-${character}`,
    'data-x': actor.pos.x,
    'data-y': actor.pos.y,
    'data-hidden': actor.hidden,
  };

  if (sprite && !spriteFailed) {
    return (
      <div className={`token token-sprite token-${character} facing-${actor.facing}`} data-frame={frame} {...common}>
        <div className="token-shadow" />
        <img className="token-sprite-img" src={sprite} alt={label} draggable={false} onError={() => setSpriteFailed(true)} />
      </div>
    );
  }

  // No map sprite yet (e.g. wolf): round portrait token with a facing arrow (GAME_DESIGN §10A).
  const p = resolvePortrait(character, expr);
  return (
    <div className={`token token-${character} facing-${actor.facing}`} {...common}>
      <div className="token-shadow" />
      <div className="token-dir" />
      <div className="token-face">
        <AssetImage urls={p.urls} alt={label} fallback={<span className="glyph-fallback">{p.glyph}</span>} />
      </div>
    </div>
  );
}
