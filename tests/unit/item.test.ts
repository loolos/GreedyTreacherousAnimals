import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { carrotItemId, type GameState } from '../../src/domain/state';
import { t } from '../../src/content/text';
import { freshGame, run } from './helpers';
import { setLang } from '../../src/i18n/lang';

const act3: GameState = {
  ...freshGame(),
  scene: 'home',
  act: 3,
  pos: { x: 4, y: 4 },
  harvested: ['carrot_1', 'carrot_2', 'carrot_3'],
};

describe('item rename', () => {
  beforeAll(() => setLang('zh'));
  afterAll(() => setLang('en'));
  it('is a carrot until the end of act 3', () => {
    expect(carrotItemId(freshGame())).toBe('carrot');
    expect(carrotItemId(act3)).toBe('carrot');
    expect(t('item.carrot.name')).toBe('胡萝卜');
  });

  it('becomes 致幻胡萝卜, keeping the count', () => {
    const r = run(act3, { type: 'renameCarrot' });
    expect(carrotItemId(r.state)).toBe('hallucinogenic_carrot');
    expect(r.state.harvested).toHaveLength(3);
    expect(t('item.hallucinogenic_carrot.name')).toBe('致幻胡萝卜');
    expect(t('item.hallucinogenic_carrot.desc')).toContain('致幻剂的原料');
    expect(t('ui.toast.renamed')).toBe('胡萝卜 已更名为 致幻胡萝卜');
    setLang('en');
    expect(t('item.hallucinogenic_carrot.name')).toBe('Hallucinogenic Carrot');
    expect(t('ui.toast.renamed')).toBe('Carrot renamed to Hallucinogenic Carrot');
    setLang('zh');
  });

  it('finishing the prologue marks act done and keeps the rename', () => {
    const r = run(act3, { type: 'renameCarrot' }, { type: 'finishPrologue' });
    expect(r.state.act).toBe('done');
    expect(carrotItemId(r.state)).toBe('hallucinogenic_carrot');
  });
});
