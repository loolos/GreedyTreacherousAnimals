import { describe, expect, it } from 'vitest';
import { PROLOGUE_SEQUENCES } from '../../src/content/script/prologue';
import { allTexts, t } from '../../src/content/text';
import { en } from '../../src/content/text/en';
import { zhCN } from '../../src/content/text/zh-CN';
import { ASSET_FILES, resolveAsset, resolvePortrait } from '../../src/assets/resolver';
import { isWalkable } from '../../src/domain/grid';
import { findPath, findPathToAdjacent } from '../../src/domain/pathfinding';
import { world } from './helpers';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

describe('content integrity', () => {
  it('the word 毒品 never appears in game text', () => {
    for (const s of allTexts()) expect(s).not.toContain('毒品');
  });

  it('every script line references an existing text id and portrait', () => {
    for (const seq of Object.values(PROLOGUE_SEQUENCES)) {
      for (const step of seq) {
        if (step.k === 'say' || step.k === 'toast') expect(t(step.text)).toBeTruthy();
        if (step.k === 'say' && step.expr) {
          expect(resolveAsset(`${step.who}.portraits.${step.expr}`), `${step.who}.${step.expr}`).not.toBeNull();
        }
        if (step.k === 'cg' && step.asset) expect(resolveAsset(step.asset)).not.toBeNull();
      }
    }
  });

  it('the key line is verbatim', () => {
    expect(zhCN['act3.cg.1']).toBe('听好了。这批胡萝卜我还要加工很久，才能给你们这些垃圾用上。');
    expect(en['act3.cg.1']).toBe('Listen carefully. This batch of carrots needs a long time to process before trash like you can use it.');
  });

  it('every listed asset file exists in public/', () => {
    for (const file of Object.values(ASSET_FILES)) {
      expect(existsSync(resolve(__dirname, '../../public', file)), file).toBe(true);
    }
  });

  it('portrait resolver falls back to the default expression, then a glyph', () => {
    expect(resolvePortrait('wolf', 'happy').urls).toEqual([resolveAsset('wolf.portraits.wary')]);
    expect(resolvePortrait('rabbit_mother', 'smug').urls[0]).toContain('rabbit_mother/portraits/smug.webp');
    const missing = resolvePortrait('fox', 'neutral');
    expect(missing.urls).toEqual([]);
    expect(missing.glyph).toBeTruthy();
    expect(resolveAsset('prologue.tiles.field')).toBeNull();
  });

  it('maps: start, spawns and every interactable are reachable', () => {
    const field = world.maps.field;
    expect(isWalkable(field, world.start.pos)).toBe(true);
    for (const o of field.objects) {
      if (o.kind === 'carrot' || o.kind === 'scarecrow' || o.kind === 'crop') {
        expect(findPathToAdjacent(field, world.start.pos, o.pos), o.id).not.toBeNull();
      }
    }
    expect(field.objects.filter((o) => o.kind === 'carrot')).toHaveLength(3);
    const home = world.maps.home;
    const arrive = field.exits[0]!.arrive;
    expect(isWalkable(home, arrive)).toBe(true);
    // The wolf can always reach the entrance to run off, and the door tile is behind him.
    expect(findPath(home, world.wolf.pos, home.exits[0]!.pos, [{ x: 4, y: 4 }])).not.toBeNull();
    expect(home.objects.find((o) => o.kind === 'door')?.pos).toEqual({ x: 6, y: 3 });
  });
});
