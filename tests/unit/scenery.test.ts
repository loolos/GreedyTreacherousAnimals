import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { WORLD } from '../../src/content/maps/world';
import { CH1_MAPS } from '../../src/ch1/world';
import { SPRITES } from '../../src/scenery/atlas.gen';
import { ch1Scenery } from '../../src/scenery/ch1';
import { dirtTile } from '../../src/scenery/paint';
import { prologueScenery } from '../../src/scenery/prologue';

const all = [
  ...Object.values(WORLD.maps).map((m) => ({ id: m.id, s: prologueScenery(m), w: m.width, h: m.height })),
  ...Object.values(CH1_MAPS).map((m) => ({ id: m.id, s: ch1Scenery(m), w: m.width, h: m.height })),
];

describe('scenery', () => {
  it('ships the atlas the generated table points at', () => {
    const png = readFileSync('public/assets/scenery/ninja_tiles.png');
    expect(png.subarray(1, 4).toString()).toBe('PNG');
  });

  it.each(all)('$id: every tile gets ground, every sprite exists, nothing is placed far off the map', ({ s, w, h }) => {
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) expect(s.ground.some((o) => o.x === x && o.y === y)).toBe(true);
    for (const o of [...s.ground, ...s.props]) {
      expect(SPRITES[o.s]).toBeDefined();
      expect(o.x).toBeGreaterThanOrEqual(-1);
      expect(o.y).toBeGreaterThanOrEqual(-1);
      expect(o.x).toBeLessThan(w);
      expect(o.y).toBeLessThan(h);
    }
  });

  it('is deterministic', () => {
    expect(ch1Scenery(CH1_MAPS.street)).toEqual(ch1Scenery(CH1_MAPS.street));
    expect(prologueScenery(WORLD.maps.field)).toEqual(prologueScenery(WORLD.maps.field));
  });

  it('autotiles dirt from its neighbours', () => {
    const grid = ['.=.', '===', '.=.'];
    const same = (x: number, y: number) => grid[y]?.[x] === '=';
    expect(dirtTile(same, 1, 1)).toBe('dirt_c');
    expect(dirtTile(same, 1, 0)).toBe('dirt_vn');
    expect(dirtTile(same, 0, 1)).toBe('dirt_hw');
    expect(dirtTile(() => false, 0, 0)).toBe('dirt_o');
  });

  it('paints the prologue cottage and the chapter-1 buildings', () => {
    expect(prologueScenery(WORLD.maps.home).props.some((o) => o.s === 'cottage')).toBe(true);
    const street = ch1Scenery(CH1_MAPS.street).props.map((o) => o.s);
    expect(street).toContain('cottage');
    expect(street).toContain('counter');
    expect(ch1Scenery(CH1_MAPS.street).props.map((o) => o.s)).toContain('hut_thatch');
    expect(ch1Scenery(CH1_MAPS.street).props.map((o) => o.s)).toContain('wall_beige_door');
  });
});
