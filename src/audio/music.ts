/**
 * 背景音乐播放器：
 * - 每个氛围（cue）有一个曲池：第一次进来先放主题曲，之后随机轮换，不连着放同一首；
 * - 一首放完先停 GAP_MS，这段空档里只留环境音（风声、流水），再接下一首；
 * - 每首曲子第一次要放时才创建 <audio> 并下载（按需懒加载）；
 * - 换氛围时（换场景、对话进入对峙等），上一首用 SWITCH_FADE_MS（5 秒）慢慢淡出，完全停了再放下一首；
 *   片尾揭晓游戏标题（02）例外：标题一出来立刻放，上一首同时用 1.5 秒淡出；
 *   淡出途中又回到原来的氛围，就把原来那首淡回来接着放，不换曲（作者 2026-12-03）；
 * - 浏览器不允许未经交互自动播放，所以第一次点击/按键之后才真正开始；
 * - 开关存在 localStorage，下次打开仍然记得；
 * - 切到后台标签页时暂停，回来再接着放；
 * - 剧情提示音（playSting）响起时场景音乐先让开，放完再淡回来；
 * 视图层只需要调用 music.setCue(氛围, 环境音)、music.playSting(提示音) 和 music.setEnabled(开/关)。
 */
import { AMBIENTS, POOLS, SONGS, STINGS, type AmbientId, type CueId, type SongId, type StingId, type TrackDef } from './cues';
import type { KeyValueStorage } from '../persistence/save';

export const MUSIC_KEY = 'gta.settings.music';
export const FADE_MS = 1200;
/** 剧情提示音响起时，场景音乐让开得快一些。 */
export const DUCK_MS = 400;
/** 两首曲子之间的安静空档。 */
export const GAP_MS = 10_000;
/** 换氛围时上一首淡出要多久（淡完才放下一首）。 */
export const SWITCH_FADE_MS = 5_000;
/** 片尾标题曲响起时，上一首用这么久淡出（标题曲本身同时立刻开始）。 */
export const TITLE_CUT_MS = 1_500;
const FADE_STEP_MS = 50;
const MASTER = 0.55;

/** 一首曲子的播放通道。真实实现用 <audio> + Web Audio 增益节点；测试里换成假的。 */
export interface Channel {
  play(): void;
  pause(): void;
  /** 0–1，已包含曲目相对音量之外的淡入淡出系数。 */
  setLevel(v: number): void;
  /** 从头再放。 */
  rewind(): void;
}

export type AmbientChannelId = `ambient:${AmbientId}`;
export type AudioId = SongId | StingId | AmbientChannelId;

export interface AudioBackend {
  /** 在第一次用户交互里调用：解锁/恢复 AudioContext。 */
  unlock(): void;
  /** loop：<audio> 自己原地循环（只有环境音这样）。onEnded：不循环的放完时调用。 */
  create(id: AudioId, def: TrackDef, loop: boolean, onEnded: () => void): Channel;
}

interface Playing {
  readonly id: AudioId;
  readonly ch: Channel;
  level: number;
  target: number;
  /** 这一段淡入/淡出用多久。 */
  fadeMs: number;
}

export class MusicPlayer {
  private enabled: boolean;
  private unlocked = false;
  private hidden = false;
  private cue: CueId | null = null;
  private ambient: AmbientId | null = null;
  private sting: StingId | null = null;
  /** 当前氛围选中的曲子，以及它属于哪个氛围。 */
  private song: SongId | null = null;
  private songCue: CueId | null = null;
  private playsLeft = 0;
  /** 选中后还没从头开始放过（第一次 play 前要 rewind）。 */
  private fresh = false;
  /** 这次 sync 里旧曲子要立刻让开（片尾标题曲）。 */
  private cutNow = false;
  /** 一首放完、下一首还没开始的空档。 */
  private gapTimer: ReturnType<typeof setTimeout> | null = null;
  /** 每个氛围上一次放的曲子（避免连着重复），也记录这个氛围是不是第一次来。 */
  private lastInCue = new Map<CueId, SongId>();
  private channels = new Map<AudioId, Channel>();
  private live: Playing[] = [];
  private timer: ReturnType<typeof setInterval> | null = null;
  private listeners = new Set<() => void>();

  constructor(
    private readonly backend: AudioBackend,
    private readonly storage: KeyValueStorage | null,
    private readonly random: () => number = Math.random,
  ) {
    let saved: string | null = null;
    try {
      saved = storage?.getItem(MUSIC_KEY) ?? null;
    } catch {
      saved = null;
    }
    this.enabled = saved !== 'off';
  }

  // —— React 订阅 ——
  subscribe = (fn: () => void): (() => void) => {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  };
  isEnabled = (): boolean => this.enabled;

  /** 当前应该在放、或者淡入中的曲子（测试/调试用）。 */
  get current(): SongId | null {
    const top = this.live.find((p) => p.target > 0 && p.id in SONGS);
    return top ? (top.id as SongId) : null;
  }

  /** 正在放（或淡入中）的环境音。 */
  get currentAmbient(): AmbientId | null {
    const top = this.live.find((p) => p.target > 0 && p.id.startsWith('ambient:'));
    return top ? (top.id.slice('ambient:'.length) as AmbientId) : null;
  }

  /** 是否在两首之间的安静空档里。 */
  get inGap(): boolean {
    return this.gapTimer !== null;
  }

  /** 第一次用户交互。 */
  unlock(): void {
    if (this.unlocked) return;
    this.unlocked = true;
    try {
      this.backend.unlock();
    } catch {
      /* 没有声音也不影响游戏 */
    }
    this.sync();
  }

  /** 正在放的剧情提示音。 */
  get currentSting(): StingId | null {
    return this.sting;
  }

  setCue(id: CueId | null, ambient: AmbientId | null = null): void {
    if (this.cue === id && this.ambient === ambient) return;
    const cueChanged = this.cue !== id;
    this.cue = id;
    this.ambient = ambient;
    // 片尾标题曲优先：正在放的提示音直接让位。
    if (cueChanged && id && !SONGS[POOLS[id][0]!].loop) this.stopSting(false);
    this.sync();
  }

  /** 放一段剧情提示音（只放一遍）：场景音乐先让开，放完自动回来。关着音乐或还没交互时不放。 */
  playSting(id: StingId): void {
    if (!this.enabled || !this.unlocked) return;
    this.stopSting(false);
    const ch = this.channel(id);
    ch.rewind();
    ch.setLevel(1);
    this.sting = id;
    if (!this.hidden) ch.play();
    this.sync();
  }

  /** 提前收掉提示音（比如「重来」），场景音乐淡回来。 */
  stopSting(resync = true): void {
    if (!this.sting) return;
    this.channels.get(this.sting)?.pause();
    this.sting = null;
    if (resync) this.sync();
  }

  private stingEnded(id: StingId): void {
    if (this.sting !== id) return;
    this.sting = null;
    this.sync();
  }

  setEnabled(on: boolean): void {
    if (this.enabled === on) return;
    this.enabled = on;
    try {
      this.storage?.setItem(MUSIC_KEY, on ? 'on' : 'off');
    } catch {
      /* 隐私模式下存不了，只影响本次 */
    }
    // 点开关本身就是一次用户交互
    if (on) this.unlock();
    else this.stopSting(false);
    this.sync();
    this.listeners.forEach((l) => l());
  }

  toggle(): void {
    this.setEnabled(!this.enabled);
  }

  setHidden(hidden: boolean): void {
    if (this.hidden === hidden) return;
    this.hidden = hidden;
    const sting = this.sting ? this.channels.get(this.sting) : undefined;
    if (hidden) {
      for (const p of this.live) p.ch.pause();
      sting?.pause();
    } else {
      for (const p of this.live) if (p.target > 0) p.ch.play();
      sting?.play();
    }
  }

  /** 从曲池里挑下一首：第一次来放主题曲；之后随机，不和上一首重复。 */
  private pick(cue: CueId): SongId {
    const pool = POOLS[cue];
    const last = this.lastInCue.get(cue);
    let next: SongId;
    if (last === undefined) next = pool[0]!;
    else {
      const others = pool.length > 1 ? pool.filter((s) => s !== last) : pool;
      next = others[Math.min(others.length - 1, Math.floor(this.random() * others.length))]!;
    }
    this.lastInCue.set(cue, next);
    return next;
  }

  private choose(cue: CueId | null): void {
    this.clearGap();
    this.songCue = cue;
    this.song = cue ? this.pick(cue) : null;
    this.playsLeft = this.song ? (SONGS[this.song] as { plays?: number }).plays ?? 1 : 0;
    this.fresh = true;
  }

  private clearGap(): void {
    if (this.gapTimer) clearTimeout(this.gapTimer);
    this.gapTimer = null;
  }

  private songEnded(id: SongId): void {
    if (id !== this.song) return;
    if (--this.playsLeft > 0) {
      const ch = this.channels.get(id)!;
      ch.rewind();
      if (!this.hidden) ch.play();
      return;
    }
    if (!SONGS[id].loop) return; // 片尾：放一遍就完了
    const cue = this.songCue;
    this.gapTimer = setTimeout(() => {
      this.gapTimer = null;
      if (this.songCue !== cue) return;
      this.choose(cue);
      this.sync();
    }, GAP_MS);
    this.sync();
  }

  /** 让实际播放的东西和 (cue, ambient, enabled, unlocked, sting, gap) 一致。 */
  private sync(): void {
    const on = this.enabled && this.unlocked;
    const cue = on ? this.cue : null;
    // 提示音只是让开，不换曲子；换了氛围或者关掉音乐才重新挑。
    if (cue !== this.songCue) {
      // 换氛围：上一首还响着就先用 5 秒淡出，淡完（step 里）再回来挑下一首。关音乐不等。
      // 片尾揭晓游戏标题（只放一遍的 02）不等：标题一出来立刻放（作者 2026-12-03）。
      const instant = cue !== null && !SONGS[POOLS[cue][0]!].loop;
      const out = cue !== null && !this.sting && !instant ? this.live.find((p) => p.id === this.song && p.level > 0) : undefined;
      if (out) {
        if (out.target !== 0 || out.fadeMs !== SWITCH_FADE_MS) {
          out.target = 0;
          out.fadeMs = SWITCH_FADE_MS;
        }
        this.startFading();
        return;
      }
      this.choose(cue);
      this.cutNow = instant;
    }
    const audible = on && !this.sting;
    const wantSong: AudioId | null = audible && !this.inGap ? this.song : null;
    const wantAmbient: AudioId | null = audible && this.inGap && this.ambient ? `ambient:${this.ambient}` : null;
    const want: AudioId[] = [];
    if (wantSong) want.push(wantSong);
    if (wantAmbient) want.push(wantAmbient);

    for (const p of this.live) {
      if (!want.includes(p.id) && p.target !== 0) {
        p.target = 0;
        p.fadeMs = this.sting ? DUCK_MS : this.cutNow ? TITLE_CUT_MS : FADE_MS;
      }
    }
    for (const id of want) {
      let p = this.live.find((q) => q.id === id);
      const restart = id === wantSong && this.fresh;
      if (restart) this.fresh = false;
      if (p && p.target > 0 && !restart) continue;
      if (!p) {
        const ch = this.channel(id);
        p = { id, ch, level: 0, target: 1, fadeMs: FADE_MS };
        ch.setLevel(0);
        this.live.push(p);
      } else {
        p.target = 1;
        p.fadeMs = FADE_MS;
      }
      if (restart) p.ch.rewind();
      if (this.cutNow && id === wantSong) {
        // 标题曲不淡入，直接全音量开始。
        p.level = 1;
        p.ch.setLevel(1);
      }
      if (!this.hidden) p.ch.play();
    }
    this.cutNow = false;
    this.startFading();
  }

  private channel(id: AudioId): Channel {
    let ch = this.channels.get(id);
    if (!ch) {
      if (id.startsWith('ambient:')) {
        ch = this.backend.create(id, AMBIENTS[id.slice('ambient:'.length) as AmbientId], true, () => {});
      } else if (id in STINGS) {
        const sting = id as StingId;
        ch = this.backend.create(id, STINGS[sting], false, () => this.stingEnded(sting));
      } else {
        const song = id as SongId;
        ch = this.backend.create(id, SONGS[song], false, () => this.songEnded(song));
      }
      this.channels.set(id, ch);
    }
    return ch;
  }

  private startFading(): void {
    if (this.timer || this.live.length === 0) return;
    this.timer = setInterval(this.step, FADE_STEP_MS);
  }

  private step = (): void => {
    for (const p of this.live) {
      const delta = FADE_STEP_MS / p.fadeMs;
      if (p.level < p.target) p.level = Math.min(p.target, p.level + delta);
      else if (p.level > p.target) p.level = Math.max(p.target, p.level - delta);
      p.ch.setLevel(p.level);
    }
    const gone = this.live.filter((p) => p.target === 0 && p.level === 0);
    for (const p of gone) p.ch.pause();
    this.live = this.live.filter((p) => !gone.includes(p));
    // 换氛围时上一首淡完了：现在放下一首。
    if (this.songCue !== (this.enabled && this.unlocked ? this.cue : null) && gone.some((p) => p.id === this.song)) this.sync();
    if (this.live.every((p) => p.level === p.target) && this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  };
}

// —— 浏览器实现 ——

type AudioCtx = AudioContext;

class BrowserBackend implements AudioBackend {
  private ctx: AudioCtx | null = null;

  unlock(): void {
    const Ctor: typeof AudioContext | undefined =
      globalThis.AudioContext ?? (globalThis as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!this.ctx && Ctor) this.ctx = new Ctor();
    if (this.ctx?.state === 'suspended') void this.ctx.resume().catch(() => {});
  }

  create(_id: AudioId, def: TrackDef, loop: boolean, onEnded: () => void): Channel {
    const el = new Audio(`${import.meta.env.BASE_URL}${def.file}`);
    el.loop = loop;
    el.addEventListener('ended', onEnded);
    el.preload = 'auto';
    const base = def.volume * MASTER;
    let setLevel = (v: number) => {
      el.volume = Math.max(0, Math.min(1, v * base));
    };
    // iOS 上 <audio>.volume 是只读的，所以有 AudioContext 时走增益节点来做淡入淡出。
    const ctx = this.ctx;
    if (ctx) {
      try {
        const gain = ctx.createGain();
        gain.gain.value = 0;
        ctx.createMediaElementSource(el).connect(gain).connect(ctx.destination);
        setLevel = (v: number) => {
          gain.gain.value = v * base;
        };
      } catch {
        /* 退回到 el.volume */
      }
    }
    return {
      play: () => {
        if (ctx?.state === 'suspended') void ctx.resume().catch(() => {});
        void el.play()?.catch(() => {});
      },
      pause: () => el.pause(),
      setLevel: (v) => setLevel(v),
      rewind: () => {
        try {
          el.currentTime = 0;
        } catch {
          /* 还没加载元数据 */
        }
      },
    };
  }
}

const NOOP_BACKEND: AudioBackend = {
  unlock() {},
  create: () => ({ play() {}, pause() {}, setLevel() {}, rewind() {} }),
};

function browserStorageOrNull(): KeyValueStorage | null {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

function createMusic(): MusicPlayer {
  const hasDom = typeof window !== 'undefined' && typeof Audio !== 'undefined';
  const player = new MusicPlayer(hasDom ? new BrowserBackend() : NOOP_BACKEND, browserStorageOrNull());
  if (hasDom) {
    const first = (e: Event) => {
      // 第一次就点了「关音乐」的话，不要先响一下再淡出。
      if (e.target instanceof Element && e.target.closest('[data-music-toggle]')) return;
      player.unlock();
      for (const ev of UNLOCK_EVENTS) window.removeEventListener(ev, first, true);
    };
    for (const ev of UNLOCK_EVENTS) window.addEventListener(ev, first, true);
    document.addEventListener('visibilitychange', () => player.setHidden(document.visibilityState === 'hidden'));
  }
  return player;
}

const UNLOCK_EVENTS = ['pointerdown', 'keydown', 'touchend'] as const;

export const music: MusicPlayer = createMusic();
