import { useEffect, useSyncExternalStore } from 'react';
import type { AmbientId, CueId } from './cues';
import { music } from './music';

/** 当前画面的氛围（曲池）和环境音；画面切换时自动交叉淡入淡出。 */
export function useMusicCue(id: CueId | null, ambient: AmbientId | null = null): void {
  useEffect(() => {
    music.setCue(id, ambient);
  }, [id, ambient]);
}

export function useMusicEnabled(): boolean {
  return useSyncExternalStore(music.subscribe, music.isEnabled, music.isEnabled);
}
