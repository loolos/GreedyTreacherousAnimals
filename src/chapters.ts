/**
 * 章节表：开始画面列哪些章、哪章解锁了、有没有进行到一半的存档、怎么进入。
 * 加一章：在 src/chN/chapter.tsx 里写一个 Chapter，再加进下面的 CHAPTERS。序章不在表里（它是开始画面的主线）。
 */
import type { ReactElement } from 'react';
import type { KeyValueStorage } from './persistence/save';
import type { TextId } from './content/text';
import { CHAPTER_1 } from './ch1/chapter';

export interface ChapterScreenProps {
  /** 「重来」: start this chapter over. */
  readonly onRestart: () => void;
  readonly onTitle: () => void;
}

/**
 * How a run begins: continue the save (or start fresh if it is finished), start over, or — for `?chapter=N`
 * in development and tests — load whatever save there is without touching anything else.
 */
export type ChapterStartMode = 'continue' | 'fresh' | 'dev';

export interface Chapter {
  readonly number: number;
  /** Start-screen buttons (text ids in the shared text table). */
  readonly labels: { readonly enter: TextId; readonly continue: TextId; readonly fresh: TextId };
  /** Shown on the start screen. `prev` says how far the save before it got. */
  unlocked(storage: KeyValueStorage, prev: { readonly prologueEnded: boolean }): boolean;
  /** A save exists that has not reached the chapter's end. */
  inProgress(storage: KeyValueStorage): boolean;
  /** Prepares a run (loading or clearing the save as the mode says) and returns its screen. */
  start(storage: KeyValueStorage, mode: ChapterStartMode): (props: ChapterScreenProps) => ReactElement;
}

export const CHAPTERS: readonly Chapter[] = [CHAPTER_1];

export const chapterByNumber = (n: number): Chapter | undefined => CHAPTERS.find((c) => c.number === n);
