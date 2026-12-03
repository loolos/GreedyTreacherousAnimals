import { getLang } from '../../i18n/lang';
import { en } from './en';
import { zhCN, type TextId } from './zh-CN';
import { zhTW } from './zh-TW';

export type { TextId };

const tables = { en, zh: zhCN, 'zh-TW': zhTW } as const;

/** Looks a line up in the current language (see src/i18n/lang.ts). */
export function t(id: TextId): string {
  return tables[getLang()][id];
}

/** Every line in every language (for content checks). */
export const allTexts = (): readonly string[] => [...Object.values(zhCN), ...Object.values(zhTW), ...Object.values(en)];
