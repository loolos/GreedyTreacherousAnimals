import { describe, expect, it } from 'vitest';
import { existsSync } from 'node:fs';
import { brawlSfx, type SfxId } from '../../src/audio/sfx';

describe('打斗音效', () => {
  it('maps each fight beat to its sound, once per kind', () => {
    expect(brawlSfx([{ type: 'pushed', foe: 'wolf' }])).toEqual(['push']);
    expect(brawlSfx([{ type: 'pushed', foe: 'wolf' }, { type: 'slammed', foe: 'wolf' }])).toEqual(['slam']);
    expect(brawlSfx([{ type: 'punched', foe: 'wolf' }, { type: 'hit', foe: 'weasel' }]).sort()).toEqual(['hurt', 'punch']);
    expect(brawlSfx([{ type: 'dodged', foe: 'weasel' }])).toEqual(['dodge']);
    expect(brawlSfx([{ type: 'moved' }])).toEqual([]);
  });

  it('has a file for every sound', () => {
    for (const id of ['push', 'slam', 'punch', 'hurt', 'dodge'] as SfxId[]) expect(existsSync(`public/assets/sfx/${id}.mp3`)).toBe(true);
  });
});
