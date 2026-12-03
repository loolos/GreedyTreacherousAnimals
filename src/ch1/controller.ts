/**
 * 第一章运行时：把纯规则（rules.ts）、剧本数据（script.ts）和 React 连起来。
 * 负责移动节拍、打字机、选项、失败重来与自动存档。React 通过 useSyncExternalStore 订阅 View。
 */
import { brawlSfx, playSfx } from '../audio/sfx';
import { dirBetween, posEq, type Dir, type Pos } from '../domain/types';
import type { KeyValueStorage } from '../persistence/save';
import {
  adjacentTargets,
  applyCh1,
  brawlSetup,
  applyStoryStep,
  approachPos,
  checkAutoTrigger,
  findCh1Path,
  medicineCold,
  npcsIn,
  patrolsAt,
  patrolsOf,
  reseedTail,
  stealthActive,
  trialActive,
  type Ch1Command,
  type Ch1State,
} from './rules';
import { BRAWL_ITEMS, applyBrawl, startBrawl, type BrawlCommand, type BrawlEvent, type BrawlItem, type BrawlState } from './brawl';
import { CH1_SEQUENCES, type Ch1EventId, type Sequence, type Speaker, type Step } from './script';
import { saveCh1 } from './save';
import type { CharacterId } from './world';
import { music } from '../audio/music';
import { t1, type Ch1TextId } from './text';
import { onLangChange } from '../i18n/lang';
import { CH1_MAPS } from './world';

export interface Ch1Dialogue {
  readonly who: Speaker;
  readonly expr: string | undefined;
  readonly text: string;
  /** Text id of the line, so it can be re-translated when the language changes. */
  readonly id: Ch1TextId;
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
  /** Story illustration shown full screen (resolver asset id). */
  readonly cg: string | null;
  readonly titleCard: boolean;
  /** The how-to popup before the save's first fight. */
  readonly brawlTutorial: boolean;
  readonly choice: readonly string[] | null;
  readonly toast: Ch1TextId | null;
  readonly fade: boolean;
  readonly failed: boolean;
  /** Why the current attempt failed: seen by the police, or the medicine went cold. */
  readonly failReason: 'caught' | 'cold' | 'beaten';
  /** A grid fight in progress (the story waits until it is won). */
  readonly brawl: BrawlState | null;
  /** Bumped on every fight action so hits and slams can flash. */
  readonly brawlBeat: number;
  /** What the last fight action did (who got pushed, slammed, punched or hit), for the hit effects. */
  readonly brawlEvents: readonly BrawlEvent[];
  readonly shopOpen: boolean;
  readonly tapMarker: Pos | null;
  /** The tile just tapped flashes white once; `n` restarts the flash on every tap. */
  readonly tapFlash: { readonly pos: Pos; readonly n: number } | null;
  readonly stepMs: number;
  /** Cutscene walkers on the map (the wolf coming in, the brothers running for the brick house). */
  readonly actors: Readonly<Record<string, Ch1Actor>>;
}

export interface Ch1Actor {
  readonly character: CharacterId;
  readonly pos: Pos;
  readonly facing: Dir;
  /** Gone indoors: neither he nor the NPC he stands in for is drawn. */
  readonly hidden: boolean;
}

/** One tile of a cutscene walk. */
export const ACTOR_MS = 230;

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
  /** The player pressed 跳过: lines are passed over until the next choice / picture / cutscene. */
  private skipping = false;
  private choiceResolver: ((i: number) => void) | null = null;
  private queue: Ch1EventId[] = [];
  /** State when the current stealth attempt began; 「重来」 returns here. */
  private checkpoint: Ch1State | null = null;
  /** The fight as it started; 「重来」 during a fight goes back here. */
  private brawlStart: BrawlState | null = null;
  private brawlResolver: (() => void) | null = null;
  /** The soup went cold mid-fight: 「重来」 abandons the scene and goes back to the errand checkpoint. */
  private abortStory = false;
  private choiceIds: readonly Ch1TextId[] = [];
  private offLang: (() => void) | null = null;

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
      cg: null,
      titleCard: false,
      brawlTutorial: false,
      choice: null,
      toast: null,
      fade: initial.ended,
      failed: false,
      failReason: 'caught',
      brawl: null,
      brawlBeat: 0,
      brawlEvents: [],
      shopOpen: false,
      tapMarker: null,
      tapFlash: null,
      stepMs: reduced ? 0 : STEP_MS,
      actors: {},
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
    this.offLang?.();
    this.offLang = onLangChange(() => {
      // Re-translate whatever text is on screen right now.
      const d = this.view.dialogue;
      const text = d ? t1(d.id) : '';
      this.set({
        dialogue: d ? { ...d, text, shown: text.length } : null,
        choice: this.view.choice ? this.choiceIds.map((c) => t1(c)) : null,
      });
    });
    this.persist();
    const r = checkAutoTrigger(this.view.game);
    this.setGame(r.state, r.effects.length === 0);
    for (const e of r.effects) if (e.type === 'story') this.queueStory(e.id);
  }

  dispose(): void {
    this.disposed = true;
    this.offLang?.();
    this.stopTicker();
    if (this.typer) clearInterval(this.typer);
    if (this.toastTimer) clearTimeout(this.toastTimer);
  }

  // —— state ——
  /**
   * `save: false` when the new state starts a story: its trigger flag (e.g. the opening intro) must
   * not reach the save until the story has played, or leaving mid-scene would skip it for good.
   */
  private setGame(game: Ch1State, save = true) {
    const prev = this.view.game;
    const patch: { -readonly [K in keyof Ch1View]?: Ch1View[K] } = { game, camera: game.pos };
    if (prev.scene !== game.scene) {
      // A new attempt at the night tail: 老三 walks a fresh, unpredictable route.
      game = reseedTail(game);
      patch.game = game;
      patch.sceneKey = this.view.sceneKey + 1;
      // A stealth area restarts at its entrance; the errand restarts where the medicine was handed over.
      if (stealthActive(game)) this.checkpoint = game;
    } else if (stealthActive(game) && prev.flags !== game.flags && !this.view.failed) {
      // Something was done mid-stealth (the night break-ins): a retry must not undo it.
      this.checkpoint = game;
    }
    if (!trialActive(game)) this.checkpoint = null;
    else if (!this.checkpoint) this.checkpoint = game;
    this.set(patch);
    if (save && !this.view.busy) this.persist();
  }

  private persist() {
    if (this.view.failed) return;
    saveCh1(this.storage, this.checkpoint ?? this.view.game);
  }

  private dispatch(cmd: Ch1Command) {
    const r = applyCh1(this.view.game, cmd);
    if (r.state !== this.view.game) this.setGame(r.state, !r.effects.some((e) => e.type === 'story'));
    for (const e of r.effects) {
      if (e.type === 'story') this.queueStory(e.id);
      if (e.type === 'caught') this.fail('caught');
      if (e.type === 'cooled') this.fail('cold');
      if (e.type === 'shop') this.set({ shopOpen: true, tapMarker: null });
      if (e.type === 'bought') this.showToast('ui.toast.bought');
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
    if (this.abortStory) {
      // Leave the fight and the scene; runQueue then puts the errand back to its checkpoint.
      this.set({ failed: false });
      this.queue = [];
      const done = this.brawlResolver;
      this.brawlResolver = null;
      done?.();
      return;
    }
    if (this.view.brawl && this.brawlStart) {
      this.set({ failed: false, brawl: this.brawlStart, brawlBeat: this.view.brawlBeat + 1, brawlEvents: [] });
      return;
    }
    this.set({ failed: false });
    if (cp) {
      this.set({ sceneKey: this.view.sceneKey + 1 });
      this.setGame(reseedTail(cp));
    }
  }

  // —— shop ——
  buy(item: BrawlItem): void {
    if (this.view.shopOpen) this.dispatch({ type: 'buy', item });
  }

  closeShop(): void {
    this.set({ shopOpen: false });
  }

  // —— fights ——
  private brawlCmd(cmd: BrawlCommand) {
    const b = this.view.brawl;
    if (!b || this.view.failed || this.view.brawlTutorial) return;
    const r = applyBrawl(b, cmd);
    if (r.state === b) return;
    this.set({ brawl: r.state, brawlBeat: this.view.brawlBeat + 1, brawlEvents: r.events, camera: r.state.duck });
    for (const id of brawlSfx(r.events)) playSfx(id);
    if (r.events.some((e) => e.type === 'lost')) {
      this.fail('beaten');
      return;
    }
    // Carrying the soup: every turn of the fight cools it a little.
    const g0 = this.view.game;
    if (g0.heat !== null && !r.events.some((e) => e.type === 'won')) {
      this.setGame({ ...g0, heat: g0.heat - 1 }, false);
      if (medicineCold(this.view.game)) {
        this.abortStory = true;
        this.fail('cold');
        return;
      }
    }
    if (r.events.some((e) => e.type === 'won')) {
      // Items spent in the fight are gone from the pocket.
      const left = r.state.items;
      const g = this.view.game;
      const items = g.items.filter((i) => !(BRAWL_ITEMS as readonly string[]).includes(i) || left.includes(i as BrawlItem));
      // The errand fight with the weasel ends where it ended: the duck carries the soup on from there.
      const at = r.state.id === 'weasel_yard' ? { pos: r.state.duck, facing: r.state.facing } : {};
      this.setGame({ ...g, items, ...at });
      const done = this.brawlResolver;
      this.brawlResolver = null;
      setTimeout(() => done?.(), this.reduced ? 0 : 450);
    }
  }

  closeBrawlTutorial(): void {
    this.set({ brawlTutorial: false });
  }

  useItem(item: BrawlItem): void {
    this.brawlCmd({ type: 'use', item });
  }

  // —— input ——
  tapTile(p: Pos): void {
    if (this.view.failed || this.view.game.ended) return;
    const b = this.view.brawl;
    if (b || !this.view.busy) this.set({ tapFlash: { pos: p, n: (this.view.tapFlash?.n ?? 0) + 1 } });
    if (b) {
      const dx = p.x - b.duck.x;
      const dy = p.y - b.duck.y;
      if (dx === 0 && dy === 0) return this.brawlCmd({ type: 'wait' });
      if (Math.abs(dx) + Math.abs(dy) === 1) return this.brawlCmd({ type: 'step', dir: dirBetween(b.duck, p) });
      // Farther taps: one step along the longer axis.
      const dir: Dir = Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
      return this.brawlCmd({ type: 'step', dir });
    }
    if (this.view.shopOpen) return;
    if (this.view.busy) return this.advance();
    const g = this.view.game;
    if (posEq(p, g.pos) && stealthActive(g)) return this.waitTurn();
    const npc = npcsIn(g).find((n) => posEq(n.pos, p));
    const cop = patrolsOf(g).find((c) => posEq(c.pos, p));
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
    if (this.view.brawl) return this.brawlCmd({ type: 'step', dir });
    if (this.view.busy || this.view.failed || this.view.game.ended || this.view.shopOpen) return;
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
    if (this.view.failed || this.view.brawl || this.view.shopOpen) return;
    if (this.view.busy) return this.advance();
    const [target] = adjacentTargets(this.view.game);
    if (target) this.dispatch({ type: 'interact', target });
  }

  /** Stand still for one turn (stealth only). */
  waitTurn(): void {
    if (this.view.brawl) return this.brawlCmd({ type: 'wait' });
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

  /**
   * 「跳过」: run through the rest of the talk without stopping, until the story reaches something worth
   * watching (a choice, a picture, a cutscene, a fight) or ends.
   */
  skip(): void {
    if (!this.view.busy || !this.view.dialogue) return;
    this.skipping = true;
    if (this.typer) clearInterval(this.typer);
    this.typer = null;
    this.advanceResolver?.();
    this.advanceResolver = null;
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
    if (bumped && next && this.goal && patrolsOf(this.view.game).some((c) => posEq(c.pos, next))) {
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
    this.skipping = false;
    if (this.disposed) return;
    this.set({ busy: false, story: null, dialogue: null, cg: null, actors: {}, camera: this.view.game.pos });
    if (this.abortStory) {
      this.abortStory = false;
      const cp = this.checkpoint;
      if (cp) {
        this.set({ sceneKey: this.view.sceneKey + 1, camera: cp.pos });
        this.setGame(cp);
      }
      return;
    }
    // A trigger may be pending where the sequence left the player (e.g. still next to the wolf).
    const r = checkAutoTrigger(this.view.game);
    this.setGame(r.state, false);
    if (r.effects.length === 0) this.persist();
    if (medicineCold(this.view.game)) return this.fail('cold');
    for (const e of r.effects) if (e.type === 'story') this.queueStory(e.id);
  }

  private async run(seq: Sequence): Promise<void> {
    for (const step of seq) {
      if (this.disposed || this.abortStory) return;
      await this.exec(step);
    }
  }

  private wait(ms: number) {
    return new Promise<void>((res) => setTimeout(res, this.reduced ? Math.min(ms, 100) : ms));
  }

  private say(who: Speaker, expr: string | undefined, id: Ch1TextId): Promise<void> {
    const text = t1(id);
    // Skipping: the line flashes by fully shown (so a choice right after it still has its question).
    if (this.skipping) {
      this.set({ dialogue: { who, expr, text, id, shown: text.length } });
      return Promise.resolve();
    }
    this.set({ dialogue: { who, expr, text, id, shown: this.reduced ? text.length : 0 } });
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
    // Skipping stops where there is something to see or decide.
    if (this.skipping && (step.k === 'choice' || step.k === 'brawl' || step.k === 'actor' || step.k === 'title' || step.k === 'end' || (step.k === 'cg' && step.asset)))
      this.skipping = false;
    switch (step.k) {
      case 'say':
        return this.say(step.who, step.expr, step.text);
      case 'choice': {
        const d = this.view.dialogue;
        if (d) this.set({ dialogue: { ...d, shown: d.text.length } });
        this.choiceIds = step.options.map((o) => o.text);
        this.set({ choice: this.choiceIds.map((c) => t1(c)) });
        const i = await new Promise<number>((res) => {
          this.choiceResolver = res;
        });
        this.set({ dialogue: null });
        return this.run(step.options[i]!.then);
      }
      case 'chance':
        return this.run(Math.random() < step.p ? step.then : step.else);
      case 'ifAcorns':
        return this.run(this.view.game.acorns >= step.min ? step.then : (step.else ?? []));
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
      case 'brawl': {
        const start = startBrawl(brawlSetup(this.view.game, step.id));
        this.brawlStart = start;
        // The save's first fight opens with a how-to popup.
        const firstFight = !this.view.game.flags['ch1.brawl_tutorial'];
        if (firstFight) this.setGame({ ...this.view.game, flags: { ...this.view.game.flags, 'ch1.brawl_tutorial': 'yes' } }, false);
        this.set({ dialogue: null, brawl: start, brawlEvents: [], camera: start.duck, brawlTutorial: firstFight });
        await new Promise<void>((res) => {
          this.brawlResolver = res;
        });
        this.brawlStart = null;
        this.set({ brawl: null, camera: this.view.game.pos });
        return;
      }
      case 'sting':
        music.playSting(step.id);
        return;
      case 'title':
        this.set({ titleCard: true, dialogue: null });
        await this.wait(2800);
        this.set({ titleCard: false });
        return this.wait(400);
      case 'actor': {
        this.set({ dialogue: null });
        const walk = this.walkActor(step);
        if (!step.together) await walk;
        return;
      }
      case 'cg':
        this.set({ cg: step.asset, dialogue: null });
        return this.wait(step.asset && !this.reduced ? 450 : 0);
      case 'end':
        this.setGame(applyStoryStep(this.view.game, step));
        saveCh1(this.storage, this.view.game);
        return;
      default:
        this.setGame(applyStoryStep(this.view.game, step));
        return;
    }
  }

  /** Walks a cutscene actor along his path; the camera follows whoever is walking. */
  private async walkActor(step: Extract<Step, { k: 'actor' }>) {
    const put = (pos: Pos, facing: Dir, hidden = false) =>
      this.set({ actors: { ...this.view.actors, [step.id]: { character: step.character, pos, facing, hidden } }, camera: pos });
    let prev = step.path[0]!;
    const before = this.view.actors[step.id];
    const firstNext = step.path[1];
    put(prev, firstNext ? dirBetween(prev, firstNext) : (step.facing ?? before?.facing ?? 'down'));
    const ms = this.reduced ? 0 : ACTOR_MS;
    for (const p of step.path.slice(1)) {
      await this.wait(ms);
      put(p, dirBetween(prev, p));
      prev = p;
    }
    if (step.facing) put(prev, step.facing);
    if (step.hide) {
      await this.wait(ms);
      put(prev, step.facing ?? this.view.actors[step.id]!.facing, true);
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
