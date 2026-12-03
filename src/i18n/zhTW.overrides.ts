/**
 * 繁体中文（台湾用语）的人工修正。繁体文本表由简体表自动转换生成（OpenCC s2twp，见 tests/unit/zh-tw.test.ts），
 * 这里只放自动转换不对、或者不合角色口吻的地方。改完运行 `npm run i18n:tw` 重新生成。
 */

/** 转换后再整体替换的词（左边是 OpenCC 转换后的繁体，右边是想要的写法）。 */
export const ZH_TW_PHRASES: readonly (readonly [from: string, to: string])[] = [
  ['老三隻好', '老三只好'], // 「只好」不是量词
  ['理由不準', '理由不准'], // 不准 = 不允许
  ['開啟一看', '打開一看'], // 叙述里「打開」更自然，界面上的「開啟」保留
  ['點選', '點擊'], // 「點擊繼續」比「點選繼續」顺口
];

/** 个别句子整句覆盖（按文本 ID）。 */
export const ZH_TW_LINES: Readonly<Record<string, string>> = {
  // 语言按钮写的是「下一个」语言：繁体之后回到英文。
  'ui.lang.switch': 'English',
  'ui.lang.switch_label': 'Switch to English',
};
