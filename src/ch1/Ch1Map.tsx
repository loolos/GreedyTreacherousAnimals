import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { resolvePortrait, resolveSprite, spriteUrls, type SpriteFrame } from '../assets/resolver';
import type { Dir, Pos } from '../domain/types';
import { AssetImage } from '../ui/AssetImage';
import { ch1Scenery } from '../scenery/ch1';
import { SceneryCanvas, useAtlas } from '../scenery/SceneryCanvas';
import { isNight, npcsIn, objectShown, patrolsOf, questMark, stealthActive, visionTiles, type Ch1State, type QuestMark } from './rules';
import { CH1_MAPS, ruinedMap, type Ch1Map as MapData, type Ch1ObjectKind, type CharacterId } from './world';
import type { Ch1Actor } from './controller';
import { t1, type Ch1TextId } from './text';
import type { BrawlEvent, BrawlState } from './brawl';

interface Props {
  readonly game: Ch1State;
  readonly tile: number;
  readonly stage: { width: number; height: number };
  readonly reserveBottom: number;
  readonly camera: Pos;
  readonly stepMs: number;
  readonly tapMarker: Pos | null;
  readonly tapFlash?: { readonly pos: Pos; readonly n: number } | null;
  readonly onTap: (p: Pos) => void;
  readonly brawl?: BrawlState | null;
  readonly brawlBeat?: number;
  readonly brawlEvents?: readonly BrawlEvent[];
  /** Cutscene walkers; an NPC with the same id gives way to his actor. */
  readonly actors?: Readonly<Record<string, Ch1Actor>>;
  readonly actorMs?: number;
}

/** Hit effects: the word that pops up over whoever was hit, and whether he flashes and shakes. */
const FX: Partial<Record<BrawlEvent['type'], { text: Ch1TextId; shake: boolean }>> = {
  pushed: { text: 'ui.fx.pushed', shake: true },
  slammed: { text: 'ui.fx.slammed', shake: true },
  punched: { text: 'ui.fx.punched', shake: true },
  dodged: { text: 'ui.fx.dodged', shake: false },
  hit: { text: 'ui.fx.hit', shake: true },
};

function axisOffset(focus: number, tile: number, tiles: number, viewport: number): number {
  const size = tiles * tile;
  if (size <= viewport) return Math.round((viewport - size) / 2);
  const ideal = viewport / 2 - (focus + 0.5) * tile;
  return Math.round(Math.min(0, Math.max(viewport - size, ideal)));
}

const OBJECT_GLYPH: Record<Ch1ObjectKind, string> = {
  olddoor: '🚪',
  window: '🪟',
  wooddoor: '🚪',
  studywindow: '🪟',
  kite: '🪁',
  bed: '🛏️',
  desk: '🧾',
  fridge: '🧊',
  license: '🪪',
  counter: '🥕',
  cracks: '📰',
  draft: '📜',
  photo: '🖼️',
  basket: '🗑️',
  shelf: '📚',
  plant: '🪴',
  studydoor: '🚪',
  secondbed: '🛏️',
  shoebox: '📦',
  ledger: '🗄️',
  relics: '🪑',
  housedoor: '🚪',
};

const GLYPH: Record<CharacterId, string> = {
  duck_detective: '🦆',
  duck_roommate: '🦆',
  rabbit_mother: '🐰',
  pig_eldest: '🐷',
  pig_second: '🐷',
  pig_third: '🐷',
  wolf: '🐺',
  weasel: '🦦',
  badger_police: '🦡',
  mouse_townsfolk_m: '🐭',
  mouse_townsfolk_f: '🐭',
  boar_worker: '🐗',
  pigeon: '🐦',
  cat_lady: '🐈‍⬛',
  pig_father: '🐷',
};

export function Ch1MapView({ game, tile: T, stage, reserveBottom, camera, stepMs, tapMarker, tapFlash, onTap, brawl, brawlBeat = 0, brawlEvents = [], actors = {}, actorMs = 0 }: Props) {
  // Alternate between two identical animations so every new hit restarts it.
  const hitPhase = brawlBeat % 2 ? 'a' : 'b';
  const fxFor = (who: string) => {
    const e = brawlEvents.find((ev) => FX[ev.type] && (who === 'duck' ? ev.type === 'hit' : 'foe' in ev && ev.foe === who && ev.type !== 'hit'));
    return e ? { type: e.type, ...FX[e.type]! } : null;
  };
  const duckFx = brawl ? fxFor('duck') : null;
  // 章末：茅草屋、木头屋被毁之后，院子跟着变成废墟。
  const map: MapData = ruinedMap(CH1_MAPS[game.scene], !!game.flags['ch1.end.thatch_down'], !!game.flags['ch1.end.wood_down']);
  const usableH = Math.max(stage.height - reserveBottom, T * 3);
  const ox = axisOffset(camera.x, T, map.width, stage.width);
  const oy = axisOffset(camera.y, T, map.height, usableH);
  const patrols = patrolsOf(game);
  const showVision = stealthActive(game);
  const atlas = useAtlas();
  const scenery = useMemo(() => ch1Scenery(map), [map]);

  const style: CSSProperties = {
    width: map.width * T,
    height: map.height * T,
    transform: `translate3d(${ox}px, ${oy}px, 0)`,
    transition: stepMs ? `transform ${stepMs}ms linear` : 'none',
    ['--t' as string]: `${T}px`,
  };

  const click = (e: React.MouseEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const x = Math.floor((e.clientX - r.left) / T);
    const y = Math.floor((e.clientY - r.top) / T);
    if (x >= 0 && y >= 0 && x < map.width && y < map.height) onTap({ x, y });
  };

  return (
    <div className="map-viewport" data-testid="map" data-scene={map.id} data-tick={game.tick} data-beat={brawlBeat ?? 0}>
      <div className={`world${atlas ? ' has-scenery' : ''}${isNight(game) ? ' c1-is-night' : ''}`} style={style} onClick={click}>
        {atlas && <SceneryCanvas scenery={scenery} atlas={atlas} tile={T} />}
        {atlas && <div className="paper-grain" />}
        {map.tiles.map((row, y) =>
          row.map((kind, x) => {
            const obj = map.objects.find((o) => o.pos.x === x && o.pos.y === y);
            const exit = map.exits.find((e) => e.pos.x === x && e.pos.y === y);
            return (
              <div
                key={`${x},${y}`}
                className={`tile c1-${kind}${exit ? ' c1-exit' : ''}`}
                data-tile={`${x},${y}`}
                data-object={obj?.id}
                style={{ left: x * T, top: y * T, width: T, height: T }}
              >
                {decoration(kind, x, y)}
                {obj && objectShown(game, obj) && <span className={`c1-obj c1-obj-${obj.kind}`}>{OBJECT_GLYPH[obj.kind]}</span>}
              </div>
            );
          }),
        )}

        {showVision &&
          patrols.flatMap((p) =>
            visionTiles(map, p).map((v) => (
              <div
                key={`${p.id}-${v.x},${v.y}`}
                className="c1-vision"
                data-testid="vision"
                data-tile={`${v.x},${v.y}`}
                style={{ left: v.x * T, top: v.y * T, width: T, height: T }}
              />
            )),
          )}

        {brawl &&
          brawl.foes.flatMap((f) =>
            f.fled || !f.tele
              ? []
              : f.tele.map((v) => (
                  <div
                    key={`tele-${f.id}-${v.x},${v.y}`}
                    className="c1-tele"
                    data-testid="tele"
                    data-tile={`${v.x},${v.y}`}
                    style={{ left: v.x * T, top: v.y * T, width: T, height: T }}
                  />
                )),
          )}
        {brawl &&
          brawl.foes.map((f) =>
            f.fled ? null : (
              <div
                key={`foe-${f.id}`}
                className={f.stun > 0 ? 'c1-foe stunned' : 'c1-foe'}
                data-testid={`foe-${f.id}`}
                data-nerve={f.nerve}
                data-stun={f.stun}
                data-fx={fxFor(f.id)?.type}
                data-hit={fxFor(f.id)?.shake ? hitPhase : undefined}
              >
                <Token id={`foe-${f.id}`} character={f.kind} pos={f.pos} facing={f.facing} T={T} ms={stepMs} />
                <span className="c1-nerve" data-testid={`nerve-${f.id}`} style={{ left: f.pos.x * T, top: f.pos.y * T - T * (f.kind === 'wolf' ? 0.62 : 0.42), width: T }} aria-label={`${t1('ui.brawl.nerve')} ${f.nerve}`}>
                  {Array.from({ length: f.max }, (_, i) => (
                    <i key={i} className={i < f.nerve ? 'on' : 'off'} />
                  ))}
                </span>
                {f.stun > 0 && (
                  <span className="c1-stars" style={{ left: f.pos.x * T, top: f.pos.y * T - T * 0.35, width: T }}>
                    💫
                  </span>
                )}
              </div>
            ),
          )}
        {Object.entries(actors).map(([id, a]) =>
          a.hidden ? null : <Token key={`actor-${id}`} id={`actor-${id}`} character={a.character} pos={a.pos} facing={a.facing} T={T} ms={actorMs} />,
        )}
        {npcsIn(game).filter((n) => !(n.id in actors) && !brawl?.foes.some((f) => f.id === n.id || f.kind === n.character)).map((n) => (
          <Token key={n.id} id={n.id} character={n.character} pos={n.pos} facing={n.facing} T={T} ms={0} mark={brawl ? null : questMark(game, n.id)} />
        ))}
        {patrols.map((p) => (
          <Token key={p.id} id={p.id} character={p.character} pos={p.pos} facing={p.facing} T={T} ms={stepMs} mark={questMark(game, p.id)} />
        ))}
        {brawl &&
          brawl.foes.map((f) => {
            const fx = fxFor(f.id);
            return fx ? (
              <span key={`fx-${f.id}-${brawlBeat}`} className={`c1-fx c1-fx-${fx.type}`} data-testid="hit-fx" style={{ left: f.pos.x * T, top: f.pos.y * T - T * 1.0, width: T }}>
                {t1(fx.text)}
              </span>
            ) : null;
          })}
        {brawl && duckFx && (
          <span key={`fx-duck-${brawlBeat}`} className="c1-fx c1-fx-hit" style={{ left: brawl.duck.x * T, top: brawl.duck.y * T - T * 0.9, width: T }}>
            {t1(duckFx.text)}
          </span>
        )}
        <div className={brawl ? `c1-duck-wrap hp-${brawl.hp}` : 'c1-duck-wrap'} data-hit={duckFx ? hitPhase : undefined}>
          <Token
            id="player"
            character="duck_detective"
            pos={brawl ? brawl.duck : game.pos}
            facing={brawl ? brawl.facing : game.facing}
            T={T}
            ms={stepMs}
          />
        </div>

        <div className={`tint c1-tint-${map.id}${isNight(game) ? ' c1-night' : ''}`} data-testid="tint" data-night={isNight(game) ? 'yes' : undefined} />

        {tapFlash && (
          <div
            key={`flash-${tapFlash.n}`}
            className="c1-tap-flash"
            data-testid="tap-flash"
            data-goal={tapMarker ? `${tapMarker.x},${tapMarker.y}` : undefined}
            style={{ left: tapFlash.pos.x * T, top: tapFlash.pos.y * T, width: T, height: T }}
          />
        )}
      </div>
    </div>
  );
}

function decoration(kind: string, x: number, y: number) {
  const n = (x * 7 + y * 13) % 5;
  switch (kind) {
    case 'tree':
      return <span className={`deco tree v${n % 3}`}>{n === 1 ? '🌲' : '🌳'}</span>;
    case 'bush':
      return <span className="deco bush">🌿</span>;
    case 'flowers':
      return <span className={`deco flowers v${n % 2}`}>🌼</span>;
    case 'crate':
      return <span className="deco c1-crate">📦</span>;
    case 'mill':
      return n % 2 ? <span className="deco c1-mill">🏚️</span> : null;
    case 'lamp':
      return <span className="deco">🏮</span>;
    default:
      return null;
  }
}

function useWalkFrame(pos: Pos, ms: number): SpriteFrame {
  const [frame, setFrame] = useState<SpriteFrame>('idle');
  const steps = useRef(0);
  const last = useRef(pos);
  useEffect(() => {
    const prev = last.current;
    last.current = pos;
    if (prev.x === pos.x && prev.y === pos.y) return;
    if (!ms || Math.abs(prev.x - pos.x) + Math.abs(prev.y - pos.y) !== 1) {
      setFrame('idle');
      return;
    }
    steps.current += 1;
    setFrame(steps.current % 2 ? 'step_left' : 'step_right');
    const timer = setTimeout(() => setFrame('idle'), Math.max(60, ms * 0.6));
    return () => clearTimeout(timer);
  }, [pos, ms]);
  return frame;
}

function Token({
  id, character, pos, facing, T, ms, mark = null,
}: { id: string; character: CharacterId; pos: Pos; facing: Dir; T: number; ms: number; mark?: QuestMark | null }) {
  const frame = useWalkFrame(pos, ms);
  const sprite = resolveSprite(character, facing, frame);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    for (const url of spriteUrls(character)) new Image().src = url;
  }, [character]);
  const label = character === 'badger_police' ? t1('speaker.badger_police') : t1(`speaker.${character}`);
  const style: CSSProperties = {
    width: T,
    height: T,
    transform: `translate3d(${pos.x * T}px, ${pos.y * T}px, 0)`,
    transition: ms ? `transform ${ms}ms linear` : 'none',
  };
  const common = { style, 'data-testid': `token-${id}`, 'data-x': pos.x, 'data-y': pos.y, 'data-facing': facing };
  // 有活可接：黄色「！」；活干完回来交：黄色「？」。
  const badge = mark && (
    <span className={`c1-quest c1-quest-${mark === '!' ? 'new' : 'done'}`} data-testid={`quest-${id}`} data-mark={mark} aria-hidden="true">
      {mark === '!' ? '!' : '?'}
    </span>
  );
  if (sprite && !failed) {
    return (
      <div className={`token token-sprite c1-token-${character} facing-${facing}`} data-frame={frame} {...common}>
        <div className="token-shadow" />
        <img className="token-sprite-img" src={sprite} alt={label} draggable={false} onError={() => setFailed(true)} />
        {badge}
      </div>
    );
  }
  const p = resolvePortrait(character, 'neutral');
  return (
    <div className={`token c1-token-${character} facing-${facing}`} {...common}>
      <div className="token-shadow" />
      <div className="token-dir" />
      <div className="token-face">
        <AssetImage urls={p.urls} alt={label} fallback={<span className="glyph-fallback">{GLYPH[character]}</span>} />
      </div>
      {badge}
    </div>
  );
}
