import { describe, expect, it } from 'vitest';
import * as OpenCC from 'opencc-js';
import { zhCN } from '../../src/content/text/zh-CN';
import { zhTW } from '../../src/content/text/zh-TW';
import { ch1ZhCN } from '../../src/ch1/text';
import { ch1ZhTW } from '../../src/ch1/text/zh-TW';
import { ZH_TW_LINES, ZH_TW_PHRASES } from '../../src/i18n/zhTW.overrides';

/**
 * 繁体中文表由简体表生成：OpenCC s2twp（繁体字 + 台湾用语），再套 src/i18n/zhTW.overrides.ts 里的人工修正。
 * 这个测试同时是生成器：`npm run i18n:tw`（= vitest -u）会重写下面两个文件；不加 -u 时，文件和简体表对不上就失败。
 */
const s2twp = OpenCC.Converter({ from: 'cn', to: 'twp' });

export function toZhTW(s: string): string {
  let out = s2twp(s);
  for (const [from, to] of ZH_TW_PHRASES) out = out.split(from).join(to);
  return out;
}

const quote = (s: string): string => `'${s.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\n/g, '\\n')}'`;

function render(table: Readonly<Record<string, string>>, head: string, decl: string): string {
  const lines = Object.entries(table).map(([id, s]) => `  ${quote(id)}: ${quote(ZH_TW_LINES[id] ?? toZhTW(s))},`);
  return [
    '// 自动生成，请勿手改。改简体表后运行 `npm run i18n:tw`；要修正某个词或某句，改 src/i18n/zhTW.overrides.ts。',
    head,
    '',
    `${decl} = {`,
    ...lines,
    '};',
    '',
  ].join('\n');
}

describe('Traditional Chinese tables (generated from Simplified)', () => {
  it('src/content/text/zh-TW.ts is up to date', async () => {
    await expect(
      render(zhCN, "import type { TextId } from './zh-CN';", 'export const zhTW: Record<TextId, string>'),
    ).toMatchFileSnapshot('../../src/content/text/zh-TW.ts');
  });

  it('src/ch1/text/zh-TW.ts is up to date', async () => {
    await expect(
      render(ch1ZhCN, "import type { Ch1TextId } from './index';", 'export const ch1ZhTW: Record<Ch1TextId, string>'),
    ).toMatchFileSnapshot('../../src/ch1/text/zh-TW.ts');
  });

  it('has the same lines as the Simplified tables', () => {
    expect(Object.keys(zhTW)).toEqual(Object.keys(zhCN));
    expect(Object.keys(ch1ZhTW)).toEqual(Object.keys(ch1ZhCN));
  });

  it('every override still points at something', () => {
    for (const id of Object.keys(ZH_TW_LINES)) expect(id in zhCN || id in ch1ZhCN, id).toBe(true);
    const all = [...Object.values(zhCN), ...Object.values(ch1ZhCN)].map((s) => s2twp(s)).join('\n');
    for (const [from] of ZH_TW_PHRASES) expect(all, from).toContain(from);
  });
});
