import { zhCN, type TextId } from './zh-CN';

export type { TextId };

/** Only zh-CN exists for now; the lookup goes through here so other locales can be added. */
const table: Record<TextId, string> = zhCN;

export function t(id: TextId): string {
  return table[id];
}

export const allTexts = (): readonly string[] => Object.values(table);
