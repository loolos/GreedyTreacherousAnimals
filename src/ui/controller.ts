/**
 * GameController: runtime glue between the pure domain, the script data and React.
 * Owns timers (movement ticker, typewriter, cutscene waits) and autosave.
 * React subscribes via useSyncExternalStore and only renders `View` snapshots.
 */
import { objectAt } from '../domain/grid';
import { findPath, findPathToAdjacent } from '../domain/pathfinding';
import {
  INTERACTIVE_KINDS,
  actorBlockers,
  adjacentInteractables,
  applyCommand,
  checkAutoTrigger,
  wolfPresent,
  type Command,
  type GameState,
  type StoryEventId,
} from '../domain/state';
import { dirBetween, posEq, type Dir, type Pos, type World } from '../domain/types';
import { DOOR_POS } from '../content/maps/world';
import { music } from '../audio/music';
import { INSIDE_SPEAKERS, PROLOGUE_SEQUENCES } from '../content/script/prologue';
import type { SpeakerId, Step } from '../content/script/types';
import { t, type TextId } from '../content/text';
import { onLangChange } from '../i18n/lang';
import { saveGame, type KeyValueStorage } from '../persistence/save';

export interface ActorView {
  readonly pos: Pos;
  readonly facing: Dir;
  readonly hidden: boolean;
}

export interface DialogueView {
  readonly who: SpeakerId;
  readonly expr: string | undefined;
  readonly text: string;
  /** Text id of the line, so it can be re-translated when the language changes. */
  readonly id: TextId;
  /** Characters revealed so far (typewriter). */
  readonly shown: number;
  readonly inside: boolean;
}

export interface View {
  readonly game: GameState;
  readonly player: ActorView;
  readonly wolf: ActorView;
  /** Camera centre in tile units. */
  readonly camera: Pos;
  /** Bumped on scene change so the map remounts without tweening across scenes. */
  readonly sceneKey: number;
  readonly busy: boolean;
  /** Story sequence currently playing (drives background music). */
  readonly story: StoryEventId | null;
  readonly dialogue: DialogueView | null;
  readonly cg: string | null;
  readonly toast: TextId | null;
  readonly doorOpen: boolean;
  readonly fade: boolean;
  readonly tapMarker: Pos | null;
  /** Visual step duration (ms) for CSS transitions; 0 with reduced motion. */
  readonly stepMs: number;
  readonly panMs: number;
}

export interface ControllerOptions {
  readonly world: World;
  readonly storage: KeyValueStorage;
  readonly reducedMotion: boolean;
}

const STEP_MS = 170;
const WOLF_RUN_MS = 95;
const TYPE_MS = 28;
const PAN_MS = 1100;

export class GameController {
  private readonly world: World;
  private readonly storage: KeyValueStorage;
  private readonly reduced: boolean;
  private view: View;
  private listeners = new Set<() => void>();
  private disposed = false;
  private offLang: (() => void) | null = null;

  private path: Pos[] = [];
  private pendingInteract: string | null = null;
  private heldDir: Dir | null = null;
  private ticker: ReturnType<typeof setTimeout> | null = null;
  private typer: ReturnType<typeof setInterval> | null = null;
  private toastTimer: ReturnType<typeof setTimeout> | null = null;
  private advanceResolver: (() => void) | null = null;
  /** The player pressed 跳过: lines are passed over until the next picture / cutscene. */
  private skipping = false;
  private storyQueue: StoryEventId[] = [];
  private cameraFollows = true;

  constructor(initial: GameState, opts: ControllerOptions) {
    this.world = opts.world;
    this.storage = opts.storage;
    this.reduced = opts.reducedMotion;
    const wolf = this.world.wolf;
    this.view = {
      game: initial,
      player: { pos: initial.pos, facing: initial.facing, hidden: false },
      wolf: { pos: wolf.pos, facing: wolf.facing, hidden: !wolfPresent(initial) },
      camera: initial.pos,
      sceneKey: 0,
      busy: false,
      story: null,
      dialogue: null,
      cg: null,
      toast: null,
      doorOpen: false,
      fade: false,
      tapMarker: null,
      stepMs: this.reduced ? 0 : STEP_MS,
      panMs: this.reduced ? 0 : PAN_MS,
    };
  }

  // —— store plumbing ——
  subscribe = (fn: () => void): (() => void) => {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  };
  getView = (): View => this.view;
  private set(patch: Partial<View>): void {
    if (this.disposed) return;
    this.view = { ...this.view, ...patch };
    this.listeners.forEach((l) => l());
  }

  /** Called once after mount: saves and raises whatever trigger the state is in (new game, resume). */
  start(): void {
    this.offLang?.();
    this.offLang = onLangChange(() => {
      // Re-translate the line on screen; it is shown in full so the typewriter needn't restart.
      const d = this.view.dialogue;
      if (d) {
        const text = t(d.id);
        this.set({ dialogue: { ...d, text, shown: text.length } });
      }
    });
    saveGame(this.storage, this.view.game);
    const trigger = checkAutoTrigger(this.world, this.view.game);
    if (!trigger) return;
    // Resuming next to the wolf (a save from inside act 3): act 3 starts again, atomically.
    if (trigger === 'act3') this.setGame({ ...this.view.game, act: 3 });
    this.queueStory(trigger);
  }

  dispose(): void {
    this.disposed = true;
    this.offLang?.();
    this.stopTicker();
    if (this.typer) clearInterval(this.typer);
    if (this.toastTimer) clearTimeout(this.toastTimer);
    this.advanceResolver = null;
  }

  // —— domain ——
  private setGame(game: GameState): void {
    const prev = this.view.game;
    const patch: { -readonly [K in keyof View]?: View[K] } = { game };
    if (!posEq(prev.pos, game.pos) || prev.facing !== game.facing || prev.scene !== game.scene) {
      patch.player = { pos: game.pos, facing: game.facing, hidden: false };
      if (this.cameraFollows) patch.camera = game.pos;
    }
    if (prev.scene !== game.scene) patch.sceneKey = this.view.sceneKey + 1;
    this.set(patch);
    saveGame(this.storage, game);
  }

  private dispatch(cmd: Command) {
    const r = applyCommand(this.world, this.view.game, cmd);
    if (r.state !== this.view.game) this.setGame(r.state);
    for (const e of r.effects) if (e.type === 'story') this.queueStory(e.id);
    return r;
  }

  // —— input ——
  /** Tap / click on a map tile. */
  tapTile(p: Pos): void {
    if (this.view.busy) return this.advance();
    const g = this.view.game;
    const map = this.world.maps[g.scene];
    const blockers = actorBlockers(this.world, g);
    const obj = objectAt(map, p);
    let path: Pos[] | null = null;
    this.pendingInteract = null;
    if (obj && INTERACTIVE_KINDS.has(obj.kind)) {
      path = findPathToAdjacent(map, g.pos, p, blockers);
      if (path) this.pendingInteract = obj.id;
    } else if (blockers.some((b) => posEq(b, p)) || (g.scene === 'home' && obj)) {
      // Tapping the wolf, the door or the lantern: walk up to the wolf.
      path = findPathToAdjacent(map, g.pos, this.world.wolf.pos, blockers);
    } else {
      path = findPath(map, g.pos, p, blockers);
    }
    if (!path) return;
    this.set({ tapMarker: path.length ? p : null });
    this.path = path;
    this.heldDir = null;
    if (path.length === 0) this.flushInteract();
    else this.ensureTicker(true);
  }

  /** Keyboard direction pressed (held until keyUp). */
  keyDown(dir: Dir): void {
    if (this.view.busy) return;
    this.path = [];
    this.pendingInteract = null;
    if (this.heldDir === dir) return;
    this.heldDir = dir;
    this.set({ tapMarker: null });
    this.ensureTicker(true);
  }

  keyUp(dir: Dir): void {
    if (this.heldDir === dir) this.heldDir = null;
  }

  /** E / Space / Enter: advance dialogue or interact with what she faces. */
  actionKey(): void {
    if (this.view.busy) return this.advance();
    const [obj] = adjacentInteractables(this.world, this.view.game);
    if (obj) this.dispatch({ type: 'interact', objectId: obj.id });
  }

  /** Advance dialogue: finish the typewriter first, then continue. */
  advance(): void {
    const d = this.view.dialogue;
    if (!d) return;
    if (d.shown < d.text.length) {
      this.set({ dialogue: { ...d, shown: d.text.length } });
      return;
    }
    const r = this.advanceResolver;
    this.advanceResolver = null;
    r?.();
  }

  /**
   * 「跳过」: run through the rest of the talk without stopping, until the story reaches something worth
   * watching (a choice, a picture, a cutscene, a fight) or ends.
   */
  skip(): void {
    if (!this.view.busy || !this.view.dialogue) return;
    this.skipping = true;
    if (this.typer) clearInterval(this.typer);
    this.typer = null;
    this.set({ dialogue: null });
    this.advanceResolver?.();
    this.advanceResolver = null;
  }

  // —— movement ticker ——
  private ensureTicker(immediate: boolean) {
    if (this.ticker) return;
    if (immediate) this.tick();
    else this.ticker = setTimeout(() => this.tick(), STEP_MS);
  }

  private stopTicker() {
    if (this.ticker) clearTimeout(this.ticker);
    this.ticker = null;
  }

  private tick = (): void => {
    this.ticker = null;
    if (this.disposed || this.view.busy) {
      this.path = [];
      return;
    }
    const g = this.view.game;
    let dir: Dir | null = null;
    const next = this.path.shift();
    if (next) dir = dirBetween(g.pos, next);
    else if (this.heldDir) dir = this.heldDir;
    if (!dir) return this.flushInteract();

    const r = this.dispatch({ type: 'step', dir });
    const interrupted = r.effects.some((e) => e.type !== 'moved');
    if (interrupted) {
      this.path = [];
      this.pendingInteract = null;
    }
    if (r.effects.some((e) => e.type === 'sceneChanged')) this.heldDir = null;
    if (this.path.length === 0 && !this.heldDir) {
      this.set({ tapMarker: null });
      // Interact once she has arrived (after the step transition).
      if (this.pendingInteract) this.ticker = setTimeout(() => this.tick(), this.view.stepMs);
      return;
    }
    this.ticker = setTimeout(this.tick, STEP_MS);
  };

  private flushInteract() {
    const id = this.pendingInteract;
    this.pendingInteract = null;
    if (id && !this.view.busy) this.dispatch({ type: 'interact', objectId: id });
  }

  // —— story sequences ——
  private queueStory(id: StoryEventId) {
    this.storyQueue.push(id);
    if (!this.view.busy) void this.runQueue();
  }

  private async runQueue() {
    this.path = [];
    this.heldDir = null;
    this.pendingInteract = null;
    this.stopTicker();
    this.set({ busy: true, tapMarker: null });
    let id: StoryEventId | undefined;
    while ((id = this.storyQueue.shift()) && !this.disposed) {
      this.set({ story: id });
      for (const step of PROLOGUE_SEQUENCES[id]) {
        if (this.disposed) return;
        await this.exec(step);
      }
    }
    this.skipping = false;
    this.set({ busy: false, story: null, dialogue: null });
  }

  private wait(ms: number): Promise<void> {
    return new Promise((res) => setTimeout(res, ms));
  }

  private say(who: SpeakerId, expr: string | undefined, textId: TextId): Promise<void> {
    if (this.skipping) return Promise.resolve();
    const text = t(textId);
    this.set({
      dialogue: { who, expr, text, id: textId, shown: this.reduced ? text.length : 0, inside: INSIDE_SPEAKERS.has(who) },
    });
    if (this.typer) clearInterval(this.typer);
    if (!this.reduced) {
      this.typer = setInterval(() => {
        const d = this.view.dialogue;
        if (!d || d.shown >= d.text.length) {
          if (this.typer) clearInterval(this.typer);
          this.typer = null;
          return;
        }
        this.set({ dialogue: { ...d, shown: d.shown + 1 } });
      }, TYPE_MS);
    }
    return new Promise((res) => {
      this.advanceResolver = res;
    });
  }

  private async exec(step: Step): Promise<void> {
    // Skipping stops where there is something to see.
    if (this.skipping && (step.k === 'camera' || step.k === 'wolfRunsOff' || step.k === 'openDoor' || step.k === 'playerEntersHouse' || step.k === 'fadeToBlack' || (step.k === 'cg' && step.asset)))
      this.skipping = false;
    switch (step.k) {
      case 'say':
        return this.say(step.who, step.expr, step.text);
      case 'camera': {
        const target = step.to === 'wolf' ? this.view.wolf.pos : this.view.player.pos;
        this.cameraFollows = step.to === 'player';
        this.set({ dialogue: null, camera: target });
        return this.wait(this.view.panMs + 150);
      }
      case 'cg':
        this.set({ cg: step.asset, dialogue: null });
        return this.wait(this.reduced ? 0 : 450);
      case 'command':
        this.dispatch(step.cmd);
        return;
      case 'wait':
        this.set({ dialogue: null });
        return this.wait(this.reduced ? Math.min(step.ms, 150) : step.ms);
      case 'toast':
        this.showToast(step.text);
        return;
      case 'faceOff': {
        const p = this.view.player.pos;
        const w = this.view.wolf.pos;
        this.dispatch({ type: 'face', dir: dirBetween(p, w) });
        this.set({ wolf: { ...this.view.wolf, facing: dirBetween(w, p) } });
        return this.wait(this.reduced ? 0 : 250);
      }
      case 'wolfRunsOff':
        return this.wolfRunsOff();
      case 'openDoor':
        this.set({ doorOpen: true, dialogue: null });
        return this.wait(this.reduced ? 100 : 600);
      case 'playerEntersHouse':
        return this.playerEntersHouse();
      case 'fadeToBlack':
        this.set({ fade: true, dialogue: null });
        return this.wait(this.reduced ? 100 : 1400);
      case 'sting':
        music.playSting(step.id);
        return;
    }
  }

  private async wolfRunsOff() {
    this.set({ dialogue: null });
    const map = this.world.maps.home;
    const entrance = map.exits[0]!.pos;
    const route = findPath(map, this.view.wolf.pos, entrance, [this.view.player.pos]) ?? [];
    const offMap = { x: entrance.x - 1, y: entrance.y };
    for (const p of [...route, offMap]) {
      if (this.disposed) return;
      this.set({ wolf: { pos: p, facing: dirBetween(this.view.wolf.pos, p), hidden: false } });
      await this.wait(WOLF_RUN_MS);
    }
    this.set({ wolf: { ...this.view.wolf, hidden: true } });
  }

  private async playerEntersHouse() {
    const map = this.world.maps.home;
    const front = { x: DOOR_POS.x, y: DOOR_POS.y + 1 };
    const route = findPath(map, this.view.player.pos, front) ?? [];
    for (const p of [...route, DOOR_POS]) {
      if (this.disposed) return;
      this.set({ player: { pos: p, facing: dirBetween(this.view.player.pos, p), hidden: false } });
      await this.wait(STEP_MS + 40);
    }
    this.set({ player: { ...this.view.player, hidden: true } });
    await this.wait(this.reduced ? 50 : 500);
  }

  private showToast(text: TextId) {
    if (this.toastTimer) clearTimeout(this.toastTimer);
    this.set({ toast: text });
    this.toastTimer = setTimeout(() => this.set({ toast: null }), 3200);
  }
}
