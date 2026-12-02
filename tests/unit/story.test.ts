import { describe, expect, it } from 'vitest';
import { checkAutoTrigger, currentHint, newGame, carrotCount, type GameState } from '../../src/domain/state';
import { freshGame, harvestAll, run, stories, walkTo, world } from './helpers';

const exitApproach = { x: 8, y: 4 };

describe('act 1', () => {
  it('a new game starts in the field, act 1, raising the intro once', () => {
    const s = newGame(world);
    expect(s).toMatchObject({ scene: 'field', act: 1, harvested: [] });
    expect(checkAutoTrigger(world, s)).toBe('intro');
    const seen = run(s, { type: 'markIntroSeen' }).state;
    expect(checkAutoTrigger(world, seen)).toBeNull();
  });

  it('harvest lines play in order and each carrot counts once', () => {
    let s = freshGame();
    s = walkTo(s, { x: 4, y: 2 }).state;
    const first = run(s, { type: 'interact', objectId: 'carrot_1' });
    expect(stories(first.effects)).toEqual(['harvest_1']);
    expect(carrotCount(first.state)).toBe(1);

    const again = run(first.state, { type: 'interact', objectId: 'carrot_1' });
    expect(carrotCount(again.state)).toBe(1);
    expect(again.effects).toEqual([{ type: 'rejected', reason: 'already-harvested' }]);

    s = walkTo(first.state, { x: 4, y: 4 }).state;
    expect(stories(run(s, { type: 'interact', objectId: 'carrot_2' }).effects)).toEqual(['harvest_2']);
  });

  it('cannot harvest from a distance', () => {
    const r = run(freshGame(), { type: 'interact', objectId: 'carrot_3' });
    expect(r.effects).toEqual([{ type: 'rejected', reason: 'not-adjacent' }]);
    expect(carrotCount(r.state)).toBe(0);
  });

  it('cannot leave the field before harvesting three carrots', () => {
    let s = freshGame();
    s = walkTo(s, exitApproach).state;
    const r = run(s, { type: 'step', dir: 'right' });
    expect(stories(r.effects)).toEqual(['exit_blocked']);
    expect(r.state.scene).toBe('field');
    expect(r.state.pos).toEqual(exitApproach);

    // Two carrots is still not enough.
    let two = harvestAll(freshGame());
    two = { ...two, harvested: two.harvested.slice(0, 2) };
    two = walkTo(two, exitApproach).state;
    expect(stories(run(two, { type: 'step', dir: 'right' }).effects)).toEqual(['exit_blocked']);
  });

  it('optional objects play their lines', () => {
    const s: GameState = { ...freshGame(), pos: { x: 3, y: 2 } };
    expect(stories(run(s, { type: 'interact', objectId: 'crop_2' }).effects)).toEqual(['examine_crop']);
    const near: GameState = { ...freshGame(), pos: { x: 7, y: 3 } };
    expect(stories(run(near, { type: 'interact', objectId: 'scarecrow_1' }).effects)).toEqual(['examine_scarecrow']);
  });

  it('hint line follows progress', () => {
    const s = freshGame();
    expect(currentHint(world, s)).toBe('hint.move');
    expect(currentHint(world, { ...s, pos: { x: 4, y: 2 } })).toBe('hint.harvest');
    expect(currentHint(world, harvestAll(s))).toBe('hint.go_home');
  });
});

describe('act transitions', () => {
  const toHome = () => {
    const s = walkTo(harvestAll(freshGame()), exitApproach).state;
    return run(s, { type: 'step', dir: 'right' });
  };

  it('with three carrots the exit leads home and raises act 2', () => {
    const r = toHome();
    expect(r.state.scene).toBe('home');
    expect(r.state.pos).toEqual({ x: 1, y: 4 });
    expect(r.effects).toContainEqual({ type: 'sceneChanged', to: 'home' });
    expect(stories(r.effects)).toEqual(['act2']);
    expect(r.state.act).toBe(1); // act 2 is committed when its cutscene ends
  });

  it('act 2 fires once: completing it stops the trigger', () => {
    const s = run(toHome().state, { type: 'completeAct2' }).state;
    expect(s.act).toBe(2);
    expect(checkAutoTrigger(world, s)).toBeNull();
    expect(currentHint(world, s)).toBe('hint.go_door');
    // completeAct2 again is rejected
    expect(run(s, { type: 'completeAct2' }).effects).toEqual([{ type: 'rejected', reason: 'wrong-act' }]);
  });

  it('the entrance is sealed during act 2', () => {
    const s = run(toHome().state, { type: 'completeAct2' }).state;
    const r = run(s, { type: 'step', dir: 'left' });
    expect(stories(r.effects)).toEqual(['entrance_blocked']);
    expect(r.state.scene).toBe('home');
  });

  it('act 3 fires once, within 2 tiles of the wolf', () => {
    let s = run(toHome().state, { type: 'completeAct2' }).state; // (1,4); wolf (6,4)
    s = run(s, { type: 'step', dir: 'right' }, { type: 'step', dir: 'right' }).state; // (3,4): distance 3
    expect(s.act).toBe(2);
    const r = run(s, { type: 'step', dir: 'right' }); // (4,4): distance 2
    expect(stories(r.effects)).toEqual(['act3']);
    expect(r.state.act).toBe(3);
    // Further moves never raise it again.
    const back = run(r.state, { type: 'step', dir: 'left' }, { type: 'step', dir: 'right' });
    expect(stories(back.effects)).toEqual([]);
  });

  it('item rename and finish only happen in act 3', () => {
    const s2 = run(toHome().state, { type: 'completeAct2' }).state;
    expect(run(s2, { type: 'renameCarrot' }).state.carrotRenamed).toBe(false);
    expect(run(s2, { type: 'finishPrologue' }).state.act).toBe(2);
  });
});
