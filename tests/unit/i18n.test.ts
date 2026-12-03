import { afterEach, describe, expect, it, vi } from 'vitest';
import { en } from '../../src/content/text/en';
import { zhCN } from '../../src/content/text/zh-CN';
import { t } from '../../src/content/text';
import { ch1En, ch1ZhCN, t1 } from '../../src/ch1/text';
import { DEFAULT_LANG, getLang, LANG_KEY, onLangChange, setLang, toggleLang } from '../../src/i18n/lang';

const HAN = /[一-鿿]/;

describe('language switch', () => {
  afterEach(() => setLang('en'));

  it('defaults to English', () => {
    expect(DEFAULT_LANG).toBe('en');
    expect(getLang()).toBe('en');
    expect(t('ui.start.new')).toBe('Start');
    expect(t1('speaker.duck_detective')).toBe('Drake');
  });

  it('switches every table and notifies listeners', () => {
    const fn = vi.fn();
    const off = onLangChange(fn);
    toggleLang();
    expect(getLang()).toBe('zh');
    expect(t('ui.start.new')).toBe('开始');
    expect(t1('speaker.duck_detective')).toBe('鸭子');
    expect(fn).toHaveBeenCalledTimes(1);
    setLang('zh'); // no change, no notification
    expect(fn).toHaveBeenCalledTimes(1);
    toggleLang();
    expect(getLang()).toBe('zh-TW');
    expect(t('ui.start.new')).toBe('開始');
    expect(t1('speaker.duck_detective')).toBe('鴨子');
    toggleLang();
    expect(getLang()).toBe('en');
    expect(fn).toHaveBeenCalledTimes(3);
    off();
  });

  it('the language button names the language it switches to', () => {
    expect(t('ui.lang.switch')).toBe('简体中文');
    setLang('zh');
    expect(t('ui.lang.switch')).toBe('繁體中文');
    setLang('zh-TW');
    expect(t('ui.lang.switch')).toBe('English');
  });

  it('remembers the choice in localStorage', async () => {
    const store = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
    });
    setLang('zh');
    expect(store.get(LANG_KEY)).toBe('zh');
    vi.resetModules();
    const fresh = await import('../../src/i18n/lang');
    expect(fresh.getLang()).toBe('zh');
    setLang('zh-TW');
    vi.resetModules();
    expect((await import('../../src/i18n/lang')).getLang()).toBe('zh-TW');
    store.set(LANG_KEY, 'klingon');
    vi.resetModules();
    expect((await import('../../src/i18n/lang')).getLang()).toBe('en');
    vi.unstubAllGlobals();
  });
});

describe('English text', () => {
  it('has a line for every Chinese line, and no Chinese left in it', () => {
    expect(Object.keys(en).sort()).toEqual(Object.keys(zhCN).sort());
    expect(Object.keys(ch1En).sort()).toEqual(Object.keys(ch1ZhCN).sort());
    for (const [id, s] of [...Object.entries(en), ...Object.entries(ch1En)]) {
      expect(s, id).not.toBe('');
      // The ending keeps its Chinese subtitle on purpose; the language button names the other language.
      if (id !== 'ui.ending.title_zh' && id !== 'ui.lang.switch' && id !== 'ui.lang.switch_label') expect(s, id).not.toMatch(HAN);
    }
  });

  it('never says "drugs" (dialogue only says "the goods")', () => {
    for (const s of [...Object.values(en), ...Object.values(ch1En)]) expect(s.toLowerCase()).not.toMatch(/\bdrugs?\b/);
  });
});
