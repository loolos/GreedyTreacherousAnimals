/**
 * 背景音乐播放器：
 * - 每首曲子第一次要放时才创建 <audio> 并下载（按场景懒加载）；
 * - 场景切换时交叉淡入淡出；
 * - 浏览器不允许未经交互自动播放，所以第一次点击/按键之后才真正开始；
 * - 开关存在 localStorage，下次打开仍然记得；
 * - 切到后台标签页时暂停，回来再接着放；
 * - 剧情提示音（playSting）响起时场景音乐先让开，放完再淡回来。
 * 视图层只需要调用 music.setCue(曲目)、music.playSting(提示音) 和 music.setEnabled(开/关)。
 */
import { STINGS, TRACKS, type StingId, type TrackDef, type TrackId } from './cues';
import type { KeyValueStorage } from '../persistence/save';

export const MUSIC_KEY = 'gta.settings.music';
export const FADE_MS = 1200;
/** 剧情提示音响起时，场景音乐让开得快一些。 */
export const DUCK_MS = 400;
const FADE_STEP_MS = 50;
const MASTER = 0.55;

/** 一首曲子的播放通道。真实实现用 <audio> + Web Audio 增益节点；测试里换成假的。 */
export interface Channel {
  play(): void;
  pause(): void;
  /** 0–1，已包含曲目相对音量之外的淡入淡出系数。 */
  setLevel(v: number): void;
  /** 从头再放（只放一遍的曲目重新进入时用）。 */
  rewind(): void;
}

export type AudioId = TrackId | StingId;

export interface AudioBackend {
  /** 在第一次用户交互里调用：解锁/恢复 AudioContext。 */
  unlock(): void;
  /** onEnded：不循环的曲子放完时调用。 */
  create(id: AudioId, def: TrackDef, onEnded: () => void): Channel;
}

interface Playing {
  readonly id: TrackId;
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
  private cue: TrackId | null = null;
  private sting: StingId | null = null;
  private channels = new Map<AudioId, Channel>();
  private live: Playing[] = [];
  private timer: ReturnType<typeof setInterval> | null = null;
  private listeners = new Set<() => void>();

  constructor(
    private readonly backend: AudioBackend,
    private readonly storage: KeyValueStorage | null,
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

  /** 当前应该在放、或者淡入中的曲目（测试/调试用）。 */
  get current(): TrackId | null {
    const top = this.live.find((p) => p.target > 0);
    return top ? top.id : null;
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

  setCue(id: TrackId | null): void {
    if (this.cue === id) return;
    this.cue = id;
    // 片尾标题曲优先：正在放的提示音直接让位。
    if (id && !TRACKS[id].loop) this.stopSting(false);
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

  /** 让实际播放的东西和 (cue, enabled, unlocked) 一致。 */
  private sync(): void {
    const want = this.enabled && this.unlocked && !this.sting ? this.cue : null;
    for (const p of this.live) {
      if (p.id !== want && p.target !== 0) {
        p.target = 0;
        p.fadeMs = this.sting ? DUCK_MS : FADE_MS;
      }
    }
    if (want && !this.live.some((p) => p.id === want && p.target > 0)) {
      let p = this.live.find((q) => q.id === want);
      if (!p) {
        const ch = this.channel(want);
        if (!TRACKS[want].loop) ch.rewind();
        p = { id: want, ch, level: 0, target: 1, fadeMs: FADE_MS };
        ch.setLevel(0);
        this.live.push(p);
      } else {
        p.target = 1;
        p.fadeMs = FADE_MS;
      }
      if (!this.hidden) p.ch.play();
    }
    this.startFading();
  }

  private channel(id: AudioId): Channel {
    let ch = this.channels.get(id);
    if (!ch) {
      const sting = id in STINGS ? (id as StingId) : null;
      ch = this.backend.create(id, sting ? STINGS[sting] : TRACKS[id as TrackId], () => {
        if (sting) this.stingEnded(sting);
      });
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

  create(_id: AudioId, def: TrackDef, onEnded: () => void): Channel {
    const el = new Audio(`${import.meta.env.BASE_URL}${def.file}`);
    el.loop = def.loop;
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
