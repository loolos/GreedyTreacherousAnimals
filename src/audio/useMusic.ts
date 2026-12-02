import { useEffect, useSyncExternalStore } from 'react';
import type { TrackId } from './cues';
import { music } from './music';

/** 当前画面想放的曲子；画面切换时自动交叉淡入淡出。 */
export function useMusicCue(id: TrackId | null): void {
  useEffect(() => {
    music.setCue(id);
  }, [id]);
}

export function useMusicEnabled(): boolean {
  return useSyncExternalStore(music.subscribe, music.isEnabled, music.isEnabled);
}
