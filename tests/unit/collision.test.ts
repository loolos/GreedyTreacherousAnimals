import { describe, expect, it } from 'vitest';
import { freshGame, run, walkTo, world } from './helpers';
import type { GameState } from '../../src/domain/state';

describe('collisions', () => {
  it('cannot walk into trees, crops, carrots or the scarecrow', () => {
    const s = freshGame(); // (4,3)
    const atCarrot = { ...s, pos: { x: 4, y: 2 } };
    const r = run(atCarrot, { type: 'step', dir: 'right' }); // carrot_1 at (5,2)
    expect(r.state.pos).toEqual({ x: 4, y: 2 });
    expect(r.effects).toEqual([{ type: 'bumped' }]);
    expect(r.state.facing).toBe('right');

    const atEdge = { ...s, pos: { x: 1, y: 1 } };
    expect(run(atEdge, { type: 'step', dir: 'up' }).state.pos).toEqual({ x: 1, y: 1 });
    expect(run(atEdge, { type: 'step', dir: 'down' }).state.pos).toEqual({ x: 1, y: 1 }); // crop (1,2)
  });

  it('moves onto open ground', () => {
    const r = run(freshGame(), { type: 'step', dir: 'right' });
    expect(r.state.pos).toEqual({ x: 5, y: 3 });
    expect(r.effects[0]).toMatchObject({ type: 'moved' });
  });

  it('the wolf blocks his tile in the home scene', () => {
    const s: GameState = { ...freshGame(), scene: 'home', act: 2, harvested: ['carrot_1', 'carrot_2', 'carrot_3'], pos: { x: 7, y: 4 } };
    // Already within the act-3 radius, so a bump is the only effect.
    const r = run({ ...s, act: 3 }, { type: 'step', dir: 'left' });
    expect(r.state.pos).toEqual({ x: 7, y: 4 });
    expect(r.effects).toEqual([{ type: 'bumped' }]);
  });

  it('walkTo helper never ends on a blocked tile', () => {
    const r = walkTo(freshGame(), { x: 8, y: 5 });
    expect(r.state.pos).toEqual({ x: 8, y: 5 });
    expect(world.maps.field.tiles[5]![8]).toBe('path');
  });
});
