/**
 * 第一章运行时：把纯规则（rules.ts）、剧本数据（script.ts）和 React 连起来。
 * 负责移动节拍、打字机、选项、失败重来与自动存档。React 通过 useSyncExternalStore 订阅 View。
 */
import { dirBetween, posEq, type Dir, type Pos } from '../domain/types';
import type { KeyValueStorage } from '../persistence/save';
import {
  adjacentTargets,
  applyCh1,
  applyStoryStep,
  approachPos,
  checkAutoTrigger,
  findCh1Path,
  medicineCold,
  npcsIn,
  patrolsAt,
  stealthActive,
  trialActive,
  type Ch1Command,
  type Ch1State,
} from './rules';
import { CH1_SEQUENCES, type Ch1EventId, type Sequence, type Speaker, type Step } from './script';
import { saveCh1 } from './save';
import { music } from '../audio/music';
import { t1, type Ch1TextId } from './text';
import { CH1_MAPS } from './world';

export interface Ch1Dialogue {
  readonly who: Speaker;
  readonly expr: string | undefined;
  readonly text: string;
  readonly shown: number;
}

export interface Ch1View {
  readonly game: Ch1State;
  readonly camera: Pos;
  readonly sceneKey: number;
  readonly busy: boolean;
  /** Story sequence currently playing (drives background music). */
  readonly story: Ch1EventId | null;
  readonly dialogue: Ch1Dialogue | null;
  readonly choice: readonly string[] | null;
  readonly toast: Ch1TextId | null;
  readonly fade: boolean;
  readonly failed: boolean;
  /** Why the current attempt failed: seen by the police, or the medicine went cold. */
  readonly failReason: 'caught' | 'cold';
  readonly tapMarker: Pos | null;
  readonly stepMs: number;
}

const STEP_MS = 170;
const TYPE_MS = 28;

export class Ch1Controller {
  private view: Ch1View;
  private listeners = new Set<() => void>();
  private disposed = false;
  private path: Pos[] = [];
  private pendingInteract: string | null = null;
  /** Where a tap-walk is heading, so it can re-route around police that step into the way. */
  private goal: { pos: Pos; adjacent: boolean } | null = null;
  private heldDir: Dir | null = null;
  private ticker: ReturnType<typeof setTimeout> | null = null;
  private typer: ReturnType<typeof setInterval> | null = null;
  private toastTimer: ReturnType<typeof setTimeout> | null = null;
  private advanceResolver: (() => void) | null = null;
  private choiceResolver: ((i: number) => void) | null = null;
  private queue: Ch1EventId[] = [];
  /** State when the current stealth attempt began; 「重来」 returns here. */
  private checkpoint: Ch1State | null = null;

  constructor(
    initial: Ch1State,
    private readonly storage: KeyValueStorage,
    private readonly reduced: boolean,
  ) {
    this.view = {
      game: initial,
      camera: initial.pos,
      sceneKey: 0,
      busy: false,
      story: null,
      dialogue: null,
      choice: null,
      toast: null,
      fade: initial.ended,
      failed: false,
      failReason: 'caught',
      tapMarker: null,
      stepMs: reduced ? 0 : STEP_MS,
    };
    if (trialActive(initial)) this.checkpoint = initial;
  }

  subscribe = (fn: () => void): (() => void) => {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  };
  getView = (): Ch1View => this.view;
  private set(patch: Partial<Ch1View>) {
    if (this.disposed) return;
    this.view = { ...this.view, ...patch };
    this.listeners.forEach((l) => l());
  }

  start(): void {
    this.persist();
    const r = checkAutoTrigger(this.view.game);
    this.setGame(r.state);
    for (const e of r.effects) if (e.type === 'story') this.queueStory(e.id);
  }

  dispose(): void {
    this.disposed = true;
    this.stopTicker();
    if (this.typer) clearInterval(this.typer);
    if (this.toastTimer) clearTimeout(this.toastTimer);
  }

  // —— state ——
  private setGame(game: Ch1State) {
    const prev = this.view.game;
    const patch: { -readonly [K in keyof Ch1View]?: Ch1View[K] } = { game, camera: game.pos };
    if (prev.scene !== game.scene) {
      patch.sceneKey = this.view.sceneKey + 1;
      // A stealth area restarts at its entrance; the errand restarts where the medicine was handed over.
      if (stealthActive(game)) this.checkpoint = game;
    }
    if (!trialActive(game)) this.checkpoint = null;
    else if (!this.checkpoint) this.checkpoint = game;
    this.set(patch);
    if (!this.view.busy) this.persist();
  }

  private persist() {
    if (this.view.failed) return;
    saveCh1(this.storage, this.checkpoint ?? this.view.game);
  }

  private dispatch(cmd: Ch1Command) {
    const r = applyCh1(this.view.game, cmd);
    if (r.state !== this.view.game) this.setGame(r.state);
    for (const e of r.effects) {
      if (e.type === 'story') this.queueStory(e.id);
      if (e.type === 'caught') this.fail('caught');
      if (e.type === 'cooled') this.fail('cold');
    }
    return r;
  }

  private fail(reason: Ch1View['failReason']) {
    this.path = [];
    this.heldDir = null;
    this.pendingInteract = null;
    this.stopTicker();
    music.playSting('09');
    this.set({ failed: true, failReason: reason, tapMarker: null });
  }

  /** 「重来」: back to where this stealth attempt started. */
  retry(): void {
    const cp = this.checkpoint;
    music.stopSting();
    this.set({ failed: false });
    if (cp) {
      this.set({ sceneKey: this.view.sceneKey + 1 });
      this.setGame(cp);
    }
  }

  // —— input ——
  tapTile(p: Pos): void {
    if (this.view.failed || this.view.game.ended) return;
    if (this.view.busy) return this.advance();
    const g = this.view.game;
    if (posEq(p, g.pos) && stealthActive(g)) return this.waitTurn();
    const npc = npcsIn(g).find((n) => posEq(n.pos, p));
    const cop = patrolsAt(g.scene, g.tick).find((c) => posEq(c.pos, p));
    const obj = CH1_MAPS[g.scene].objects.find((o) => posEq(o.pos, p));
    const target = npc?.id ?? cop?.id ?? obj?.id ?? null;
    let path: Pos[] | null;
    this.pendingInteract = null;
    if (target) {
      const at = approachPos(g, target)!;
      path = findCh1Path(g, at, true);
      if (path) this.pendingInteract = target;
      this.goal = { pos: at, adjacent: true };
    } else {
      path = findCh1Path(g, p);
      this.goal = { pos: p, adjacent: false };
    }
    if (!path) return;
    this.set({ tapMarker: path.length ? p : null });
    this.path = path;
    this.heldDir = null;
    if (path.length === 0) this.flushInteract();
    else this.ensureTicker();
  }

  keyDown(dir: Dir): void {
    if (this.view.busy || this.view.failed || this.view.game.ended) return;
    this.path = [];
    this.pendingInteract = null;
    if (this.heldDir === dir) return;
    this.heldDir = dir;
    this.set({ tapMarker: null });
    this.ensureTicker();
  }

  keyUp(dir: Dir): void {
    if (this.heldDir === dir) this.heldDir = null;
  }

  actionKey(): void {
    if (this.view.failed) return;
    if (this.view.busy) return this.advance();
    const [target] = adjacentTargets(this.view.game);
    if (target) this.dispatch({ type: 'interact', target });
  }

  /** Stand still for one turn (stealth only). */
  waitTurn(): void {
    if (this.view.busy || this.view.failed || !stealthActive(this.view.game)) return;
    this.path = [];
    this.dispatch({ type: 'wait' });
  }

  advance(): void {
    const d = this.view.dialogue;
    if (!d || this.view.choice) return;
    if (d.shown < d.text.length) {
      this.set({ dialogue: { ...d, shown: d.text.length } });
      return;
    }
    const r = this.advanceResolver;
    this.advanceResolver = null;
    r?.();
  }

  choose(i: number): void {
    const r = this.choiceResolver;
    if (!r) return;
    this.choiceResolver = null;
    this.set({ choice: null });
    r(i);
  }

  // —— movement ——
  private ensureTicker() {
    if (!this.ticker) this.tick();
  }

  private stopTicker() {
    if (this.ticker) clearTimeout(this.ticker);
    this.ticker = null;
  }

  private tick = (): void => {
    this.ticker = null;
    if (this.disposed || this.view.busy || this.view.failed) {
      this.path = [];
      return;
    }
    const g = this.view.game;
    const next = this.path.shift();
    const dir = next ? dirBetween(g.pos, next) : this.heldDir;
    if (!dir) return this.flushInteract();
    const r = this.dispatch({ type: 'step', dir });
    const bumped = r.effects.length === 1 && r.effects[0]!.type === 'bumped';
    if (bumped && next && this.goal && patrolsAt(this.view.game.scene, this.view.game.tick).some((c) => posEq(c.pos, next))) {
      // A policeman stepped into the way: wait a turn and re-route.
      this.dispatch({ type: 'wait' });
      const again = this.view.failed || this.view.busy ? null : findCh1Path(this.view.game, this.goal.pos, this.goal.adjacent);
      if (again) {
        this.path = again;
        this.ticker = setTimeout(this.tick, STEP_MS);
        return;
      }
    }
    if (r.effects.some((e) => e.type !== 'moved')) {
      this.path = [];
      this.pendingInteract = null;
    }
    if (r.effects.some((e) => e.type === 'sceneChanged')) this.heldDir = null;
    if (this.view.failed) return;
    if (this.path.length === 0 && !this.heldDir) {
      this.set({ tapMarker: null });
      if (this.pendingInteract) this.ticker = setTimeout(this.tick, this.view.stepMs);
      return;
    }
    this.ticker = setTimeout(this.tick, STEP_MS);
  };

  private flushInteract() {
    const id = this.pendingInteract;
    this.pendingInteract = null;
    if (id && !this.view.busy) this.dispatch({ type: 'interact', target: id });
  }

  // —— story ——
  private queueStory(id: Ch1EventId) {
    this.queue.push(id);
    if (!this.view.busy) void this.runQueue();
  }

  private async runQueue() {
    this.path = [];
    this.heldDir = null;
    this.pendingInteract = null;
    this.stopTicker();
    this.set({ busy: true, tapMarker: null });
    let id: Ch1EventId | undefined;
    while ((id = this.queue.shift()) && !this.disposed) {
      this.set({ story: id });
      await this.run(CH1_SEQUENCES[id]);
    }
    if (this.disposed) return;
    this.set({ busy: false, story: null, dialogue: null });
    // A trigger may be pending where the sequence left the player (e.g. still next to the wolf).
    const r = checkAutoTrigger(this.view.game);
    this.setGame(r.state);
    this.persist();
    if (medicineCold(this.view.game)) return this.fail('cold');
    for (const e of r.effects) if (e.type === 'story') this.queueStory(e.id);
  }

  private async run(seq: Sequence): Promise<void> {
    for (const step of seq) {
      if (this.disposed) return;
      await this.exec(step);
    }
  }

  private wait(ms: number) {
    return new Promise<void>((res) => setTimeout(res, this.reduced ? Math.min(ms, 100) : ms));
  }

  private say(who: Speaker, expr: string | undefined, id: Ch1TextId): Promise<void> {
    const text = t1(id);
    this.set({ dialogue: { who, expr, text, shown: this.reduced ? text.length : 0 } });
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
    switch (step.k) {
      case 'say':
        return this.say(step.who, step.expr, step.text);
      case 'choice': {
        const d = this.view.dialogue;
        if (d) this.set({ dialogue: { ...d, shown: d.text.length } });
        this.set({ choice: step.options.map((o) => t1(o.text)) });
        const i = await new Promise<number>((res) => {
          this.choiceResolver = res;
        });
        this.set({ dialogue: null });
        return this.run(step.options[i]!.then);
      }
      case 'ifFlag':
        return this.run(this.view.game.flags[step.flag] === step.eq ? step.then : (step.else ?? []));
      case 'toast':
        this.showToast(step.text);
        return;
      case 'fade':
        this.set({ fade: step.on, dialogue: null });
        return this.wait(step.on ? 900 : 500);
      case 'wait':
        this.set({ dialogue: null });
        return this.wait(step.ms);
      case 'sting':
        music.playSting(step.id);
        return;
      case 'end':
        this.setGame(applyStoryStep(this.view.game, step));
        saveCh1(this.storage, this.view.game);
        return;
      default:
        this.setGame(applyStoryStep(this.view.game, step));
        return;
    }
  }

  private showToast(text: Ch1TextId) {
    if (this.toastTimer) clearTimeout(this.toastTimer);
    this.set({ toast: text });
    this.toastTimer = setTimeout(() => this.set({ toast: null }), 2600);
  }
}

/** Patrol positions for rendering (re-exported for the view). */
export { patrolsAt };
