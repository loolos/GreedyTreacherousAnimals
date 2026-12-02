import { exitAt, isAdjacent, isWalkable, objectAt } from './grid';
import { DIR_DELTA, addPos, dirBetween, manhattan } from './types';
import type { Act, Dir, MapObject, Pos, SceneId, World } from './types';

/**
 * Everything the prologue needs to remember. This is also exactly what gets saved
 * (see src/persistence/save.ts).
 */
export interface GameState {
  readonly scene: SceneId;
  readonly pos: Pos;
  readonly facing: Dir;
  /** prologue.act */
  readonly act: Act;
  /** Plot ids already harvested; prologue.carrots_harvested === harvested.length */
  readonly harvested: readonly string[];
  readonly introSeen: boolean;
  /** 胡萝卜 → 致幻胡萝卜 (end of act 3) */
  readonly carrotRenamed: boolean;
}

/** Story beats the domain can raise. Content maps each id to a script sequence. */
export type StoryEventId =
  | 'intro'
  | 'harvest_1'
  | 'harvest_2'
  | 'harvest_3'
  | 'examine_crop'
  | 'examine_scarecrow'
  | 'exit_blocked'
  | 'entrance_blocked'
  | 'act2'
  | 'act3';

export type Command =
  | { readonly type: 'step'; readonly dir: Dir }
  | { readonly type: 'face'; readonly dir: Dir }
  | { readonly type: 'interact'; readonly objectId: string }
  | { readonly type: 'markIntroSeen' }
  | { readonly type: 'completeAct2' }
  | { readonly type: 'renameCarrot' }
  | { readonly type: 'finishPrologue' };

export type Effect =
  | { readonly type: 'moved'; readonly from: Pos; readonly to: Pos }
  | { readonly type: 'bumped' }
  | { readonly type: 'sceneChanged'; readonly to: SceneId }
  | { readonly type: 'story'; readonly id: StoryEventId }
  | { readonly type: 'rejected'; readonly reason: string };

export interface CommandResult {
  readonly state: GameState;
  readonly effects: readonly Effect[];
}

export const carrotCount = (s: GameState): number => s.harvested.length;

export function newGame(world: World): GameState {
  return {
    scene: world.start.scene,
    pos: world.start.pos,
    facing: world.start.facing,
    act: 1,
    harvested: [],
    introSeen: false,
    carrotRenamed: false,
  };
}

/** The wolf stands at the door from the start until he runs off at the end of act 3. */
export const wolfPresent = (s: GameState): boolean => s.act !== 'done';

/** Tiles occupied by actors other than the player in the current scene. */
export function actorBlockers(world: World, s: GameState): Pos[] {
  return wolfPresent(s) && s.scene === world.wolf.scene ? [world.wolf.pos] : [];
}

export const INTERACTIVE_KINDS: ReadonlySet<MapObject['kind']> = new Set(['carrot', 'crop', 'scarecrow']);

/** Automatic story triggers (scene entry, proximity). Pure; fires at most once per act by construction. */
export function checkAutoTrigger(world: World, s: GameState): StoryEventId | null {
  if (s.scene === 'field' && s.act === 1 && !s.introSeen) return 'intro';
  if (s.scene === 'home' && s.act === 1) return 'act2';
  if (s.scene === world.wolf.scene && s.act === 2 && manhattan(s.pos, world.wolf.pos) <= world.act3Radius) {
    return 'act3';
  }
  return null;
}

/** Raises an automatic trigger, applying the act change that must happen atomically with it. */
function withAutoTrigger(world: World, s: GameState, effects: Effect[]): CommandResult {
  const trigger = checkAutoTrigger(world, s);
  if (!trigger) return { state: s, effects };
  // Act 3 starts the moment it fires, so it can never fire twice.
  const next = trigger === 'act3' ? { ...s, act: 3 as const } : s;
  return { state: next, effects: [...effects, { type: 'story', id: trigger }] };
}

export function applyCommand(world: World, s: GameState, cmd: Command): CommandResult {
  const map = world.maps[s.scene];
  switch (cmd.type) {
    case 'face':
      return { state: { ...s, facing: cmd.dir }, effects: [] };

    case 'step': {
      const faced: GameState = { ...s, facing: cmd.dir };
      const target = addPos(s.pos, DIR_DELTA[cmd.dir]);
      const exit = exitAt(map, target);
      if (exit) {
        if (s.scene === 'field' && carrotCount(s) < world.carrotTarget) {
          return { state: faced, effects: [{ type: 'story', id: 'exit_blocked' }] };
        }
        if (s.scene === 'home') {
          // The prologue never lets her walk away from the children again.
          return { state: faced, effects: [{ type: 'story', id: 'entrance_blocked' }] };
        }
        const moved: GameState = { ...faced, scene: exit.to, pos: exit.arrive, facing: exit.arriveFacing };
        return withAutoTrigger(world, moved, [{ type: 'sceneChanged', to: exit.to }]);
      }
      if (!isWalkable(map, target, actorBlockers(world, s))) {
        return { state: faced, effects: [{ type: 'bumped' }] };
      }
      const moved: GameState = { ...faced, pos: target };
      return withAutoTrigger(world, moved, [{ type: 'moved', from: s.pos, to: target }]);
    }

    case 'interact': {
      const obj = map.objects.find((o) => o.id === cmd.objectId);
      if (!obj) return reject(s, 'no-such-object');
      if (!isAdjacent(s.pos, obj.pos)) return reject(s, 'not-adjacent');
      const faced: GameState = { ...s, facing: dirBetween(s.pos, obj.pos) };
      switch (obj.kind) {
        case 'carrot': {
          if (s.act !== 1) return reject(faced, 'wrong-act');
          if (s.harvested.includes(obj.id)) return reject(faced, 'already-harvested');
          const harvested = [...s.harvested, obj.id];
          const id = `harvest_${Math.min(harvested.length, 3)}` as StoryEventId;
          return { state: { ...faced, harvested }, effects: [{ type: 'story', id }] };
        }
        case 'crop':
          return { state: faced, effects: [{ type: 'story', id: 'examine_crop' }] };
        case 'scarecrow':
          return { state: faced, effects: [{ type: 'story', id: 'examine_scarecrow' }] };
        default:
          return reject(faced, 'not-interactive');
      }
    }

    case 'markIntroSeen':
      return { state: { ...s, introSeen: true }, effects: [] };

    case 'completeAct2':
      if (s.act !== 1 || s.scene !== 'home') return reject(s, 'wrong-act');
      return withAutoTrigger(world, { ...s, act: 2 }, []);

    case 'renameCarrot':
      if (s.act !== 3) return reject(s, 'wrong-act');
      return { state: { ...s, carrotRenamed: true }, effects: [] };

    case 'finishPrologue':
      if (s.act !== 3) return reject(s, 'wrong-act');
      return { state: { ...s, act: 'done', carrotRenamed: true }, effects: [] };
  }
}

function reject(s: GameState, reason: string): CommandResult {
  return { state: s, effects: [{ type: 'rejected', reason }] };
}

/** Objects next to the player that can be interacted with, faced one first. */
export function adjacentInteractables(world: World, s: GameState): MapObject[] {
  const map = world.maps[s.scene];
  const ahead = addPos(s.pos, DIR_DELTA[s.facing]);
  const found = map.objects.filter((o) => INTERACTIVE_KINDS.has(o.kind) && isAdjacent(o.pos, s.pos));
  return found.sort((a, b) => Number(objectAt(map, ahead) === b) - Number(objectAt(map, ahead) === a));
}

export type HintId = 'hint.move' | 'hint.harvest' | 'hint.go_home' | 'hint.go_door';

/** The single HUD hint line. */
export function currentHint(world: World, s: GameState): HintId | null {
  if (s.act === 1 && s.scene === 'field') {
    if (carrotCount(s) >= world.carrotTarget) return 'hint.go_home';
    const nearCarrot = world.maps.field.objects.some(
      (o) => o.kind === 'carrot' && !s.harvested.includes(o.id) && manhattan(o.pos, s.pos) <= 1,
    );
    return carrotCount(s) > 0 || nearCarrot ? 'hint.harvest' : 'hint.move';
  }
  if (s.act === 2) return 'hint.go_door';
  return null;
}

export type ItemId = 'carrot' | 'hallucinogenic_carrot';
export const carrotItemId = (s: GameState): ItemId => (s.carrotRenamed ? 'hallucinogenic_carrot' : 'carrot');
