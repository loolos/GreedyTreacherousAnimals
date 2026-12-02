import { getLang } from '../../i18n/lang';
import { en } from './en';
import { zhCN, type TextId } from './zh-CN';

export type { TextId };

const tables = { en, zh: zhCN } as const;

/** Looks a line up in the current language (see src/i18n/lang.ts). */
export function t(id: TextId): string {
  return tables[getLang()][id];
}

/** Every line in every language (for content checks). */
export const allTexts = (): readonly string[] => [...Object.values(zhCN), ...Object.values(en)];
