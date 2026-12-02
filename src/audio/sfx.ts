/**
 * 打斗音效（Kenney CC0 音效包，见 public/assets/sfx/CREDITS.txt）。
 * 跟音乐共用一个开关：音乐关了，音效也不响。每个音效第一次用到时才下载。
 */
import type { BrawlEvent } from '../ch1/brawl';
import { music } from './music';

export type SfxId = 'push' | 'slam' | 'punch' | 'hurt' | 'dodge';

const VOLUME: Readonly<Record<SfxId, number>> = { push: 0.7, slam: 0.8, punch: 0.9, hurt: 0.8, dodge: 0.6 };

/** 一拍里的打斗事件 → 要放的音效（同一种只放一次）。 */
export function brawlSfx(events: readonly BrawlEvent[]): SfxId[] {
  const out = new Set<SfxId>();
  for (const e of events) {
    if (e.type === 'pushed') out.add('push');
    else if (e.type === 'slammed') out.add('slam');
    else if (e.type === 'punched') out.add('punch');
    else if (e.type === 'hit') out.add('hurt');
    else if (e.type === 'dodged') out.add('dodge');
  }
  // 撞墙/揍的那一下已经包含推的动作，不再叠一个推的声音。
  if (out.has('slam') || out.has('punch')) out.delete('push');
  return [...out];
}

const cache = new Map<SfxId, HTMLAudioElement>();

export function playSfx(id: SfxId): void {
  if (typeof Audio === 'undefined' || !music.isEnabled()) return;
  let base = cache.get(id);
  if (!base) {
    base = new Audio(`${import.meta.env.BASE_URL}assets/sfx/${id}.mp3`);
    base.preload = 'auto';
    cache.set(id, base);
  }
  // 连续几拍可能重叠，复制一个来放。
  const a = base.cloneNode(true) as HTMLAudioElement;
  a.volume = VOLUME[id];
  void a.play().catch(() => {});
}
