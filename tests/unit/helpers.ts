import { applyCommand, newGame, type Command, type Effect, type GameState } from '../../src/domain/state';
import { WORLD } from '../../src/content/maps/world';
import type { Pos } from '../../src/domain/types';
import { findPath } from '../../src/domain/pathfinding';
import { actorBlockers } from '../../src/domain/state';
import { dirBetween } from '../../src/domain/types';

export const world = WORLD;

export function run(s: GameState, ...cmds: Command[]): { state: GameState; effects: Effect[] } {
  let state = s;
  const effects: Effect[] = [];
  for (const c of cmds) {
    const r = applyCommand(world, state, c);
    state = r.state;
    effects.push(...r.effects);
  }
  return { state, effects };
}

/** Walks along a BFS path to `goal`, one `step` command at a time. */
export function walkTo(s: GameState, goal: Pos): { state: GameState; effects: Effect[] } {
  const path = findPath(world.maps[s.scene], s.pos, goal, actorBlockers(world, s));
  if (!path) throw new Error(`no path to ${goal.x},${goal.y}`);
  let cur = s;
  const effects: Effect[] = [];
  for (const p of path) {
    const r = applyCommand(world, cur, { type: 'step', dir: dirBetween(cur.pos, p) });
    cur = r.state;
    effects.push(...r.effects);
  }
  return { state: cur, effects };
}

export const stories = (effects: readonly Effect[]) =>
  effects.flatMap((e) => (e.type === 'story' ? [e.id] : []));

/** A fresh game with the intro already seen. */
export const freshGame = (): GameState => ({ ...newGame(world), introSeen: true });

/** Harvest all three carrots, standing west of each. */
export function harvestAll(s: GameState): GameState {
  let cur = s;
  for (const id of ['carrot_1', 'carrot_2', 'carrot_3']) {
    const obj = world.maps.field.objects.find((o) => o.id === id)!;
    cur = walkTo(cur, { x: obj.pos.x - 1, y: obj.pos.y }).state;
    cur = run(cur, { type: 'interact', objectId: id }).state;
  }
  return cur;
}
