import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { CH1_SEQUENCE_PARTS, CH1_SEQUENCES } from '../../src/ch1/script';
import { CH1_TEXT_PARTS_ZH, ch1ZhCN } from '../../src/ch1/text';
import { CHARACTER_IDS, CHARACTERS } from '../../src/characters';

/** Every .ts/.tsx under src/, except the folders given (path fragments). */
function sources(skip: readonly string[]): string {
  const out: string[] = [];
  const walk = (dir: string) => {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      const p = join(dir, e.name);
      if (e.isDirectory()) walk(p);
      else if (/\.tsx?$/.test(e.name) && !skip.some((s) => p.includes(s))) out.push(readFileSync(p, 'utf8'));
    }
  };
  walk('src');
  return out.join('\n');
}

const overlaps = (parts: readonly object[]): string[] => {
  const seen = new Set<string>();
  const dup: string[] = [];
  for (const part of parts) for (const k of Object.keys(part)) (seen.has(k) ? dup : (seen.add(k), [])).push(k);
  return dup;
};

describe('chapter 1 files fit together', () => {
  it('no story event is written in two of the script files', () => {
    expect(overlaps(CH1_SEQUENCE_PARTS)).toEqual([]);
  });

  it('no line id is written in two of the text files', () => {
    expect(overlaps(CH1_TEXT_PARTS_ZH)).toEqual([]);
  });

  it('every story event can be triggered (rules, screen or controller name it)', () => {
    const code = sources([join('ch1', 'script'), join('ch1', 'text')]);
    const never = Object.keys(CH1_SEQUENCES).filter((id) => !code.includes(`'${id}'`));
    expect(never).toEqual([]);
  });

  it('every line of text is used somewhere (ids built at run time are matched by prefix)', () => {
    const code = sources([join('ch1', 'text')]);
    // Looked up as `ui.scene.${scene}`, `speaker.${who}`, `item.${id}.name` / `.desc`.
    const dynamic = /^(ui\.scene|speaker|item)\./;
    const unused = Object.keys(ch1ZhCN).filter((id) => !dynamic.test(id) && !code.includes(`'${id}'`));
    expect(unused).toEqual([]);
  });

  it('every registered character has a name in the text table and its default expression has a file', () => {
    const noName = CHARACTER_IDS.filter((c) => !(`speaker.${c}` in ch1ZhCN));
    expect(noName).toEqual([]);
    for (const c of CHARACTER_IDS) {
      const def: { expressions: readonly string[]; defaultExpression?: string } = CHARACTERS[c];
      expect(def.expressions, c).toContain(def.defaultExpression ?? 'neutral');
    }
  });
});
