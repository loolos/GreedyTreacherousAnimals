import { getLang } from '../../i18n/lang';
import { ZH_UI } from './zh/ui';
import { ZH_DAY1 } from './zh/day1';
import { ZH_DAY2 } from './zh/day2';
import { ZH_DAY3 } from './zh/day3';
import { ZH_GREY } from './zh/grey';
import { ZH_LATER } from './zh/later';
import { EN_UI } from './en/ui';
import { EN_DAY1 } from './en/day1';
import { EN_DAY2 } from './en/day2';
import { EN_DAY3 } from './en/day3';
import { EN_GREY } from './en/grey';
import { EN_LATER } from './en/later';
import { ch1ZhTW } from './zh-TW';

/**
 * 第一章文本表，逐句对应 docs/CH1_OPENING_SCRIPT.md。按段分文件：zh/ 是中文，en/ 是英文（默认语言），
 * 同名文件一一对应；中文加了一句而英文没加，类型检查会报错。
 * 繁体中文 zh-TW.ts 由 zh/ 自动生成：改了 zh/ 要运行 `npm run i18n:tw`（单元测试会检查是否同步）。
 * 游戏文本不得出现「毒品」一词；对话只说「货」，只有物品说明写「致幻胡萝卜」（英文只说 "the goods"，从不说 "drugs"）。
 *
 * English names: 鸭子 = Drake (the duck detective), 兔妈妈 = Judy, 狼 = Lupo, 黄鼠狼 = Wesley,
 * 獾警察 = Officer Brock, 室友 = Ollie, 田鼠 = Walter & Martha Vole, 野猪 = Bruno, 鸽子 = Pidge, the 猪 family = the Hoggs:
 * 猪老大 = Hector, 猪老二 = Barnaby, 猪老三 = Percy, 猪老爷子 = old Mr. Hogg.
 */
export const CH1_TEXT_PARTS_ZH = [ZH_UI, ZH_DAY1, ZH_DAY2, ZH_DAY3, ZH_GREY, ZH_LATER] as const;

export const ch1ZhCN = { ...ZH_UI, ...ZH_DAY1, ...ZH_DAY2, ...ZH_DAY3, ...ZH_GREY, ...ZH_LATER } as const;

export type Ch1TextId = keyof typeof ch1ZhCN;

export const ch1En: Record<Ch1TextId, string> = { ...EN_UI, ...EN_DAY1, ...EN_DAY2, ...EN_DAY3, ...EN_GREY, ...EN_LATER };

/** Looks a chapter-1 line up in the current language (see src/i18n/lang.ts). */
export function t1(id: Ch1TextId): string {
  const lang = getLang();
  return lang === 'zh' ? ch1ZhCN[id] : lang === 'zh-TW' ? ch1ZhTW[id] : ch1En[id];
}
