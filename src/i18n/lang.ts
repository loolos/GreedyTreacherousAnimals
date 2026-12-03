import { useSyncExternalStore } from 'react';

/**
 * Display language: English (default), Simplified Chinese (`zh`) and Traditional Chinese (`zh-TW`).
 * The choice is remembered in localStorage. The Traditional tables are generated from the Simplified
 * ones (`npm run i18n:tw`, checked by tests/unit/zh-tw.test.ts).
 * Text tables live next to the content they belong to (src/content/text, src/ch1/text);
 * every lookup goes through `getLang()`, so switching re-renders everything that subscribes.
 */
export type Lang = 'en' | 'zh' | 'zh-TW';
/** Also the order the language button cycles through. */
export const LANGS: readonly Lang[] = ['en', 'zh', 'zh-TW'];
export const DEFAULT_LANG: Lang = 'en';
export const LANG_KEY = 'gta.lang';

const isLang = (v: unknown): v is Lang => (LANGS as readonly unknown[]).includes(v);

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

const TITLES: Record<Lang, string> = { en: 'Little Bunnies, Open the Door', zh: '小兔子乖乖', 'zh-TW': '小兔子乖乖' };
const HTML_LANG: Record<Lang, string> = { en: 'en', zh: 'zh-CN', 'zh-TW': 'zh-TW' };

function applyToDocument(): void {
  const doc = globalThis.document;
  if (!doc) return;
  doc.documentElement.lang = HTML_LANG[current];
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

/** Moves to the next language in LANGS (the language button). */
export const toggleLang = (): void => setLang(LANGS[(LANGS.indexOf(current) + 1) % LANGS.length] ?? DEFAULT_LANG);

export function onLangChange(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/** Re-renders the calling component whenever the language changes. */
export function useLang(): Lang {
  return useSyncExternalStore(onLangChange, getLang, getLang);
}
