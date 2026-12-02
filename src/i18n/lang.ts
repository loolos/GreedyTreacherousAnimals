import { useSyncExternalStore } from 'react';

/**
 * Display language. English is the default; the choice is remembered in localStorage.
 * Text tables live next to the content they belong to (src/content/text, src/ch1/text.ts);
 * every lookup goes through `getLang()`, so switching re-renders everything that subscribes.
 */
export type Lang = 'en' | 'zh';
export const LANGS: readonly Lang[] = ['en', 'zh'];
export const DEFAULT_LANG: Lang = 'en';
export const LANG_KEY = 'gta.lang';

const isLang = (v: unknown): v is Lang => v === 'en' || v === 'zh';

function readStored(): Lang {
  try {
    const v = globalThis.localStorage?.getItem(LANG_KEY);
    return isLang(v) ? v : DEFAULT_LANG;
  } catch {
    return DEFAULT_LANG;
  }
}

let current: Lang = readStored();
const listeners = new Set<() => void>();

const TITLES: Record<Lang, string> = { en: 'Little Bunnies, Open the Door', zh: '小兔子乖乖' };

function applyToDocument(): void {
  const doc = globalThis.document;
  if (!doc) return;
  doc.documentElement.lang = current === 'zh' ? 'zh-CN' : 'en';
  doc.title = TITLES[current];
}
applyToDocument();

export const getLang = (): Lang => current;

export function setLang(lang: Lang): void {
  if (lang === current) return;
  current = lang;
  try {
    globalThis.localStorage?.setItem(LANG_KEY, lang);
  } catch {
    /* private mode: the choice just isn't remembered */
  }
  applyToDocument();
  for (const fn of listeners) fn();
}

export const toggleLang = (): void => setLang(current === 'en' ? 'zh' : 'en');

export function onLangChange(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/** Re-renders the calling component whenever the language changes. */
export function useLang(): Lang {
  return useSyncExternalStore(onLangChange, getLang, getLang);
}
