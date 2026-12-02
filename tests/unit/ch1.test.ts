import { describe, expect, it } from 'vitest';
import { resolveAsset } from '../../src/assets/resolver';
import {
  applyCh1,
  applyStoryStep,
  checkAutoTrigger,
  currentHint,
  findCh1Path,
  isCaught,
  newCh1Game,
  patrolRoute,
  patrolsAt,
  sliceComplete,
  stealthActive,
  type Ch1Effect,
  type Ch1State,
} from '../../src/ch1/rules';
import { CH1_SEQUENCES, ENDING, type Ch1EventId, type Sequence, type Step } from '../../src/ch1/script';
import { deserializeCh1, serializeCh1 } from '../../src/ch1/save';
import { ch1ZhCN, t1 } from '../../src/ch1/text';
import { ALLEY_PATROLS, CH1_MAPS } from '../../src/ch1/world';
import { dirBetween, type Dir, type Pos } from '../../src/domain/types';

/** Plays a sequence the way the controller does, picking `choices` in order. */
function play(s: Ch1State, seq: Sequence, choices: number[]): Ch1State {
  let cur = s;
  const exec = (step: Step) => {
    switch (step.k) {
      case 'choice':
        step.options[choices.shift() ?? 0]!.then.forEach(exec);
        return;
      case 'ifFlag':
        (cur.flags[step.flag] === step.eq ? step.then : (step.else ?? [])).forEach(exec);
        return;
      case 'maybeEnd':
        if (sliceComplete(cur)) ENDING.forEach(exec);
        return;
      default:
        cur = applyStoryStep(cur, step);
    }
  };
  seq.forEach(exec);
  return cur;
}

/** Applies a command, then plays every story event it raises (and any trigger left pending). */
function act(s: Ch1State, cmd: Parameters<typeof applyCh1>[1], choices: number[] = []): { s: Ch1State; fx: Ch1Effect[] } {
  const r = applyCh1(s, cmd);
  let cur = r.state;
  const fx = [...r.effects];
  let pending = r.effects.flatMap((e) => (e.type === 'story' ? [e.id] : []));
  while (pending.length) {
    for (const id of pending) cur = play(cur, CH1_SEQUENCES[id], choices);
    const again = checkAutoTrigger(cur);
    cur = again.state;
    fx.push(...again.effects);
    pending = again.effects.flatMap((e) => (e.type === 'story' ? [e.id] : []));
  }
  return { s: cur, fx };
}

function walk(s: Ch1State, goal: Pos, toAdjacent = false): Ch1State {
  const path = findCh1Path(s, goal, toAdjacent);
  if (!path) throw new Error(`no path to ${goal.x},${goal.y} in ${s.scene}`);
  let cur = s;
  for (const p of path) {
    const r = act(cur, { type: 'step', dir: dirBetween(cur.pos, p) });
    if (r.fx.some((e) => e.type === 'caught')) throw new Error('caught');
    cur = r.s;
  }
  return cur;
}

const start = (): Ch1State => {
  const s = newCh1Game();
  const r = checkAutoTrigger(s);
  return play(r.state, CH1_SEQUENCES[(r.effects[0] as { id: Ch1EventId }).id], []);
};

/** BFS over (position, tick) to cross the alley to the wolf without being seen. */
function solveAlley(s: Ch1State): { prev: Ch1State; cmd: Parameters<typeof applyCh1>[1] } {
  const wolf = { x: 10, y: 8 };
  const key = (x: Ch1State) => `${x.pos.x},${x.pos.y},${x.tick % 60}`;
  const seen = new Set([key(s)]);
  const queue: { st: Ch1State; moves: (Dir | 'wait')[] }[] = [{ st: s, moves: [] }];
  while (queue.length) {
    const { st, moves } = queue.shift()!;
    for (const m of ['wait', 'up', 'down', 'left', 'right'] as const) {
      const cmd = m === 'wait' ? ({ type: 'wait' } as const) : ({ type: 'step', dir: m } as const);
      const r = applyCh1(st, cmd);
      if (r.effects.some((e) => e.type === 'caught' || e.type === 'sceneChanged')) continue;
      if (Math.abs(r.state.pos.x - wolf.x) + Math.abs(r.state.pos.y - wolf.y) === 1) return { prev: st, cmd };
      const k = key(r.state);
      if (seen.has(k)) continue;
      seen.add(k);
      queue.push({ st: r.state, moves: [...moves, m] });
    }
  }
  throw new Error('alley is not solvable');
}

describe('chapter 1 content', () => {
  it('never uses the word 毒品', () => {
    for (const s of Object.values(ch1ZhCN)) expect(s).not.toContain('毒品');
  });

  it('every line has a portrait expression that exists', () => {
    const check = (seq: Sequence) => {
      for (const step of seq) {
        if (step.k === 'say') {
          expect(t1(step.text)).toBeTruthy();
          if (step.expr) expect(resolveAsset(`${step.who}.portraits.${step.expr}`), `${step.who}.${step.expr}`).not.toBeNull();
        }
        if (step.k === 'choice') step.options.forEach((o) => check(o.then));
        if (step.k === 'ifFlag') [step.then, step.else ?? []].forEach(check);
      }
    };
    Object.values(CH1_SEQUENCES).forEach(check);
  });

  it('patrol routes stay on walkable alley tiles', () => {
    for (const p of ALLEY_PATROLS) {
      expect(patrolRoute(p).every((q) => CH1_MAPS.alley.tiles[q.y]![q.x] === 'cobble')).toBe(true);
    }
  });
});

describe('chapter 1 opening', () => {
  it('starts at home with the intro and only lets the duck out into the street', () => {
    const s = start();
    expect(s.flags['ch1.intro_seen']).toBe('yes');
    expect(currentHint(s)).toBe('hint.leave_home');
    const out = walk(s, { x: 4, y: 7 });
    expect(out.scene).toBe('street');
    expect(out.flags['ch1.debt_seen']).toBe('yes');
  });

  it('blocks the alley without goods and the road past the thatched house', () => {
    let s = walk(start(), { x: 4, y: 7 });
    s = walk(s, { x: 1, y: 6 });
    const r = applyCh1(s, { type: 'step', dir: 'down' });
    expect(r.effects).toEqual([{ type: 'story', id: 'street_alley_blocked' }]);
    s = walk(s, { x: 11, y: 3 });
    expect(s.scene).toBe('thatched');
    expect(s.flags['ch1.case_accepted']).toBe('yes');
    s = walk(s, { x: 8, y: 4 });
    expect(applyCh1(s, { type: 'step', dir: 'right' }).effects).toEqual([{ type: 'story', id: 'thatched_east' }]);
  });
});

describe('老主顾的货', () => {
  const acceptJob = (): Ch1State => {
    let s = walk(start(), { x: 4, y: 7 });
    s = walk(s, { x: 6, y: 3 });
    s = act(s, { type: 'interact', target: 'counter_2' }, [0]).s;
    return s;
  };

  it('declining keeps the job open; accepting gives the goods', () => {
    let s = walk(walk(start(), { x: 4, y: 7 }), { x: 6, y: 3 });
    s = act(s, { type: 'interact', target: 'rabbit' }, [1]).s;
    expect(s.flags['job.goods_01']).toBe('offered');
    expect(s.items).toEqual([]);
    s = act(s, { type: 'interact', target: 'rabbit' }, [0]).s;
    expect(s.flags['job.goods_01']).toBe('accepted');
    expect(s.items).toEqual(['goods']);
    expect(currentHint(s)).toBe('hint.job_deliver');
  });

  it('being seen by a badger fails; standing in the open at the right moment is caught', () => {
    let s = walk(acceptJob(), { x: 1, y: 6 });
    s = act(s, { type: 'step', dir: 'down' }).s;
    expect(s.scene).toBe('alley');
    expect(stealthActive(s)).toBe(true);
    // Find a moment where a badger looks at (5,3) and step into it.
    const patrol0 = patrolsAt('alley', 0);
    expect(patrol0).toHaveLength(2);
    const seenState = { ...s, pos: { x: 3, y: 3 }, tick: 0 }; // badger_1 at (1,3) facing right sees (2..4,3)
    expect(isCaught(seenState)).toBe(true);
  });

  it('the alley can be crossed unseen, and both ways of collecting pay out', () => {
    for (const [choice, flag] of [[0, 'threat'], [1, 'beat']] as const) {
      let s = walk(acceptJob(), { x: 1, y: 6 });
      s = act(s, { type: 'step', dir: 'down' }).s;
      const { prev, cmd } = solveAlley(s);
      const r = act(prev, cmd, [choice]);
      expect(r.fx).toContainEqual({ type: 'story', id: 'alley_deliver' });
      const delivered = r.s;
      expect(delivered.flags['job.goods_01']).toBe('delivered');
      expect(delivered.flags['job.goods_01.collect']).toBe(flag);
      expect(delivered.items).toEqual(['payment']);
      expect(stealthActive(delivered)).toBe(false);
      // Back to the rabbit.
      let b = walk(delivered, { x: 5, y: 0 });
      expect(b.scene).toBe('street');
      b = walk(b, { x: 6, y: 3 });
      b = act(b, { type: 'interact', target: 'counter_2' }).s;
      expect(b.flags['job.goods_01']).toBe('done');
      expect(b.acorns).toBe(25);
      expect(b.items).toEqual([]);
      expect(b.ended).toBe(false); // case not taken yet
      b = walk(b, { x: 11, y: 3 });
      expect(b.ended).toBe(true);
    }
  });
});

describe('chapter 1 save', () => {
  it('round-trips and rejects garbage', () => {
    const s = walk(start(), { x: 4, y: 7 });
    expect(deserializeCh1(serializeCh1(s))).toEqual({ ...s, tick: 0 });
    expect(deserializeCh1('{"schemaVersion":1}')).toBeNull();
    expect(deserializeCh1('not json')).toBeNull();
    expect(deserializeCh1(JSON.stringify({ schemaVersion: 1, state: { ...s, pos: { x: 0, y: 0 } } }))).toBeNull();
  });
});

describe('badger police after the delivery', () => {
  const afterDelivery = (collect: 'threat' | 'beat'): Ch1State => ({
    ...newCh1Game(),
    scene: 'alley',
    pos: { x: 10, y: 7 },
    facing: 'down',
    flags: { 'ch1.intro_seen': 'yes', 'ch1.debt_seen': 'yes', 'ch1.alley_seen': 'yes', 'job.goods_01': 'delivered', 'job.goods_01.collect': collect },
    items: ['payment'],
  });

  it('keep walking their beat, never onto the duck, and never fail the job', () => {
    let s = afterDelivery('threat');
    for (let i = 0; i < 40; i++) {
      const r = applyCh1(s, { type: 'step', dir: i % 2 ? 'left' : 'right' });
      expect(r.effects.some((e) => e.type === 'caught')).toBe(false);
      for (const p of patrolsAt('alley', r.state.tick)) expect(p.pos).not.toEqual(r.state.pos);
      s = r.state;
    }
    expect(s.tick).toBeGreaterThan(20);
  });

  it('can be talked to; the lines depend on how the wolf was handled', () => {
    for (const [collect, id] of [['threat', 'alley_police'], ['beat', 'alley_police_beat']] as const) {
      const base = afterDelivery(collect);
      const cop = patrolsAt('alley', 0)[0]!; // badger_1 at (1,3)
      const s = { ...base, pos: { x: 2, y: 3 } };
      expect(cop.pos).toEqual({ x: 1, y: 3 });
      const r = act(s, { type: 'interact', target: cop.id });
      expect(r.fx).toContainEqual({ type: 'story', id });
      expect(applyCh1(r.s, { type: 'interact', target: cop.id }).effects).toContainEqual({ type: 'story', id: 'alley_police_again' });
    }
  });

  it('walking up to them with the goods still on you fails the job', () => {
    const s: Ch1State = { ...afterDelivery('threat'), flags: { 'ch1.alley_seen': 'yes', 'job.goods_01': 'accepted' }, items: ['goods'], pos: { x: 1, y: 4 } };
    expect(applyCh1(s, { type: 'interact', target: 'badger_1' }).effects).toEqual([{ type: 'caught' }]);
  });
});
