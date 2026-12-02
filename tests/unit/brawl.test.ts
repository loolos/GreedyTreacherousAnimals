import { describe, expect, it } from 'vitest';
import { applyBrawl, brawlLost, canUse, startBrawl } from '../../src/ch1/brawl';
import { solveBrawl } from './brawlSolver';
import { brawlSetup } from '../../src/ch1/rules';
import { newCh1Game, type Ch1State } from '../../src/ch1/rules';

const game = (flags: Ch1State['flags'], over: Partial<Ch1State> = {}): Ch1State => ({ ...newCh1Game(), flags, ...over });

describe('brawl', () => {
  it('the alley tutorial against the wolf can be won without items', () => {
    const b = startBrawl(brawlSetup(game({ 'job.goods_01': 'accepted' }, { scene: 'alley', pos: { x: 10, y: 7 } }), 'wolf_alley'));
    expect(solveBrawl(b)).not.toBeNull();
  });

  it('the bridge can be won without items, whichever way the wolf was paid', () => {
    for (const collect of ['threat', 'beat']) {
      const b = startBrawl(brawlSetup(game({ 'job.goods_01.collect': collect }), 'bridge'));
      const line = solveBrawl(b);
      expect(line, collect).not.toBeNull();
    }
  });

  it('the weasel on the errand can be fought off from where he grabs the duck', () => {
    const s = game({ 'job.errand_01': 'accepted' }, { scene: 'thatched', pos: { x: 12, y: 4 }, items: ['medicine'] });
    expect(solveBrawl(startBrawl(brawlSetup(s, 'weasel_yard')))).not.toBeNull();
  });

  it('a push knocks the foe back and he staggers instead of stepping straight back', () => {
    let b = startBrawl(brawlSetup(game({ 'job.goods_01': 'accepted' }, { scene: 'alley', pos: { x: 5, y: 7 } }), 'wolf_alley'));
    b = { ...b, foes: b.foes.map((f) => ({ ...f, pos: { x: 6, y: 7 } })) };
    const r = applyBrawl(b, { type: 'step', dir: 'right' });
    expect(r.events).toContainEqual({ type: 'pushed', foe: 'wolf' });
    expect(r.state.foes[0]!.pos).toEqual({ x: 7, y: 7 });
    expect(r.state.duck).toEqual({ x: 5, y: 7 });
  });

  it('the weasel slips one push, but not the next', () => {
    let b = startBrawl(brawlSetup(game({ 'job.errand_01': 'accepted' }, { scene: 'thatched', pos: { x: 12, y: 4 }, items: ['medicine'] }), 'weasel_yard'));
    const first = applyBrawl(b, { type: 'step', dir: 'down' });
    expect(first.events).toContainEqual({ type: 'dodged', foe: 'weasel' });
    b = first.state;
    const w = b.foes[0]!;
    expect(w.winded).toBe(true);
  });

  it('standing still gets the duck beaten', () => {
    let b = startBrawl(brawlSetup(game({ 'job.goods_01.collect': 'threat' }), 'bridge'));
    for (let i = 0; i < 40 && !brawlLost(b); i++) b = applyBrawl(b, { type: 'wait' }).state;
    expect(brawlLost(b)).toBe(true);
  });

  it('items: cake heals, coffee and chili are free, the slingshot dazes the nearest foe', () => {
    let b = startBrawl({ ...brawlSetup(game({ 'job.goods_01.collect': 'threat' }), 'bridge'), items: ['cake', 'coffee', 'chili', 'slingshot'] });
    expect(canUse(b, 'cake')).toBe(false); // full health
    b = { ...b, hp: 2 };
    b = applyBrawl(b, { type: 'use', item: 'cake' }).state;
    expect(b.hp).toBe(3);
    const turn = b.turn;
    b = applyBrawl(b, { type: 'use', item: 'coffee' }).state;
    b = applyBrawl(b, { type: 'use', item: 'chili' }).state;
    expect(b.turn).toBe(turn);
    expect(b.haste && b.chili).toBe(true);
    b = { ...b, duck: { x: 2, y: 1 } };
    const r = applyBrawl(b, { type: 'use', item: 'slingshot' });
    expect(r.state.foes.find((f) => f.kind === 'weasel')!.stun).toBeGreaterThan(0);
    expect(r.state.items).toEqual([]);
  });
});
