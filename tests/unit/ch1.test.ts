import { describe, expect, it } from 'vitest';
import { resolveAsset } from '../../src/assets/resolver';
import {
  applyCh1,
  caseNotes,
  applyStoryStep,
  checkAutoTrigger,
  currentHint,
  findCh1Path,
  isCaught,
  newCh1Game,
  patrolRoute,
  patrolsAt,
  patrolsOf,
  reseedTail,
  medicineCold,
  npcsIn,
  greyDeeds,
  questMark,
  ERRAND_SLACK,
  stealthActive,
  targetPos,
  tileWalkable,
  type Ch1Effect,
  type Ch1State,
} from '../../src/ch1/rules';
import { CH1_SEQUENCES, WEASEL_DELAY, type Ch1EventId, type Sequence, type Step } from '../../src/ch1/script';
import { deserializeCh1, serializeCh1 } from '../../src/ch1/save';
import { ch1ZhCN, t1 } from '../../src/ch1/text';
import { ALLEY_PATROLS, CH1_MAPS, YARD_PATROLS } from '../../src/ch1/world';
import { dirBetween, type Dir, type Pos } from '../../src/domain/types';

/** Plays a sequence the way the controller does, picking `choices` in order. */
function play(s: Ch1State, seq: Sequence, choices: number[]): Ch1State {
  let cur = s;
  const exec = (step: Step) => {
    switch (step.k) {
      case 'choice':
        step.options[choices.shift() ?? 0]!.then.forEach(exec);
        return;
      case 'chance': // tests pick the outcome like a choice: 0 = it works, 1 = it doesn't
        ((choices.shift() ?? 0) === 0 ? step.then : step.else).forEach(exec);
        return;
      case 'ifFlag':
        (cur.flags[step.flag] === step.eq ? step.then : (step.else ?? [])).forEach(exec);
        return;
      case 'ifAcorns':
        (cur.acorns >= step.min ? step.then : (step.else ?? [])).forEach(exec);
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
  return solveStealth(s, { x: 10, y: 8 });
}

/** BFS over position × time to a tile next to `wolf` (the goal) without being seen. */
function solveStealth(s: Ch1State, wolf: Pos): { prev: Ch1State; cmd: Parameters<typeof applyCh1>[1] } {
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
  throw new Error('stealth area is not solvable');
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

  it('老三 paces the yard on walkable tiles, past the wood house door and the study window', () => {
    const route = patrolRoute(YARD_PATROLS[0]!);
    expect(route.every((q) => tileWalkable(CH1_MAPS.thatched, q))).toBe(true);
    expect(route).toContainEqual({ x: 11, y: 3 });
    expect(route).toContainEqual({ x: 15, y: 3 });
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

  it('blocks the alley without goods; the 猪家 gate leads into their own small map', () => {
    let s = walk(start(), { x: 4, y: 7 });
    s = walk(s, { x: 9, y: 16 });
    const r = applyCh1(s, { type: 'step', dir: 'down' });
    expect(r.effects).toEqual([{ type: 'story', id: 'street_alley_blocked' }]);
    s = walk(s, { x: 20, y: 8 });
    expect(s.scene).toBe('thatched');
    expect(s.flags['ch1.case_accepted']).toBeUndefined(); // 猪老大 has to be talked to
    expect(applyCh1(walk(s, { x: 10, y: 3 }, true), { type: 'interact', target: 'pig_second' }).effects).toEqual([{ type: 'story', id: 'east_second_before' }]);
    s = brief(s);
    expect(s.flags['ch1.case_accepted']).toBe('yes');
    expect(currentHint(s)).toBe('hint.go_brothers');
  });
});

describe('老主顾的货', () => {
  const acceptJob = (): Ch1State => {
    let s = walk(start(), { x: 4, y: 7 });
    s = walk(s, { x: 9, y: 4 });
    s = act(s, { type: 'interact', target: 'counter_2' }, [0]).s;
    return s;
  };

  it('declining keeps the job open; accepting gives the goods', () => {
    let s = walk(walk(start(), { x: 4, y: 7 }), { x: 9, y: 4 });
    s = act(s, { type: 'interact', target: 'rabbit' }, [1]).s;
    expect(s.flags['job.goods_01']).toBe('offered');
    expect(s.items).toEqual([]);
    s = act(s, { type: 'interact', target: 'rabbit' }, [0]).s;
    expect(s.flags['job.goods_01']).toBe('accepted');
    expect(s.items).toEqual(['goods']);
    expect(currentHint(s)).toBe('hint.job_deliver');
  });

  it('being seen by a badger fails; standing in the open at the right moment is caught', () => {
    let s = walk(acceptJob(), { x: 9, y: 16 });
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
      let s = walk(acceptJob(), { x: 9, y: 16 });
      s = act(s, { type: 'step', dir: 'down' }).s;
      const { prev, cmd } = solveAlley(s);
      const r = act(prev, cmd, [0, choice]); // leave the package sealed, then collect
      expect(r.fx).toContainEqual({ type: 'story', id: 'alley_deliver' });
      const delivered = r.s;
      expect(delivered.flags['job.goods_01']).toBe('delivered');
      expect(delivered.flags['job.goods_01.collect']).toBe(flag);
      expect(delivered.items).toEqual(['payment']);
      expect(npcsIn(delivered).map((n) => n.id)).not.toContain('wolf'); // off to smoke it with the weasel
      expect(stealthActive(delivered)).toBe(false);
      // Back to the rabbit.
      let b = walk(delivered, { x: 5, y: 0 });
      expect(b.scene).toBe('street');
      b = walk(b, { x: 9, y: 4 });
      b = act(b, { type: 'interact', target: 'counter_2' }).s;
      expect(b.flags['job.goods_01']).toBe('done');
      expect(b.acorns).toBe(25);
      expect(b.items).toEqual([]);
      b = brief(walk(b, { x: 20, y: 8 }));
      expect(b.flags['ch1.case_accepted']).toBe('yes');
      expect(b.ended).toBe(false); // the day only ends in bed
    }
  });
});

describe('chapter 1 save', () => {
  it('round-trips and rejects garbage', () => {
    const s = walk(start(), { x: 4, y: 7 });
    expect(deserializeCh1(serializeCh1(s))).toEqual({ ...s, tick: 0 });
    expect(deserializeCh1('{"schemaVersion":1}')).toBeNull();
    // Saves from before the town became one big map start over at home.
    expect(deserializeCh1(JSON.stringify({ schemaVersion: 1, state: s }))).toBeNull();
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
      expect(r.s.flags['job.clear_01']).toBe('accepted');
      expect(applyCh1(r.s, { type: 'interact', target: cop.id }).effects).toContainEqual({ type: 'story', id: 'alley_police_go' });
    }
  });

  it('walking up to them with the goods still on you fails the job', () => {
    const s: Ch1State = { ...afterDelivery('threat'), flags: { 'ch1.alley_seen': 'yes', 'job.goods_01': 'accepted' }, items: ['goods'], pos: { x: 1, y: 4 } };
    expect(applyCh1(s, { type: 'interact', target: 'badger_1' }).effects).toEqual([{ type: 'caught' }]);
  });
});

/** Walk up to 猪老大 and take the case (it no longer starts by itself). */
function brief(s: Ch1State): Ch1State {
  return act(walk(s, { x: 4, y: 5 }, true), { type: 'interact', target: 'pig_eldest' }).s;
}

/** From the start into the 猪家宅地 with the case taken. */
const toEastRoad = (): Ch1State => {
  const s = walk(start(), { x: 4, y: 7 });
  return brief(walk(s, { x: 20, y: 8 }));
};

describe('day 1: the brothers and going to bed', () => {
  it('bed refuses until both brothers are met, then sleeping ends the day', () => {
    let s = toEastRoad();
    s = walk(s, { x: 10, y: 3 }, true);
    s = act(s, { type: 'interact', target: 'pig_second' }).s;
    expect(s.flags['ch1.met_second']).toBe('yes');
    expect(applyCh1(s, { type: 'interact', target: 'pig_second' }).effects).toEqual([{ type: 'story', id: 'east_second_again' }]);
    // Home before meeting 老三: bed says not yet.
    let h = walk(walk(s, { x: 9, y: 8 }), { x: 3, y: 3 });
    expect(h.scene).toBe('duck_home');
    h = walk(h, { x: 1, y: 1 }, true);
    expect(applyCh1(h, { type: 'interact', target: 'bed_1' }).effects).toEqual([{ type: 'story', id: 'home_bed_case' }]);
    // Meet 老三 (decline the errand), then sleep.
    s = walk(s, { x: 17, y: 3 }, true);
    s = act(s, { type: 'interact', target: 'pig_third' }, [1]).s;
    expect(s.flags['ch1.met_third']).toBe('yes');
    expect(s.flags['job.errand_01']).toBe('offered');
    // The rabbit's job and 老三's errand are still open: bed, or look around some more.
    expect(currentHint(s)).toBe('hint.sleep_more');
    expect(currentHint({ ...s, flags: { ...s.flags, 'job.goods_01': 'done', 'job.clear_01': 'done', 'job.errand_01': 'done' } })).toBe('hint.sleep');
    h = walk(walk(s, { x: 9, y: 8 }), { x: 3, y: 3 });
    h = walk(h, { x: 1, y: 1 }, true);
    const stay = act(h, { type: 'interact', target: 'bed_1' }, [1]).s;
    expect(stay.ended).toBe(false);
    const slept = act(h, { type: 'interact', target: 'bed_1' }, [0]).s;
    expect(slept.ended).toBe(false);
    expect(slept.flags['ch1.day']).toBe('2');
    expect(slept.scene).toBe('duck_home');
    expect(currentHint(slept)).toBe('hint.d2.start');
  });
});

/** The morning of day 2, at home, after meeting both brothers on day 1. */
const day2 = (extra: Ch1State['flags'] = {}): Ch1State => ({
  ...newCh1Game(),
  scene: 'duck_home',
  pos: { x: 2, y: 2 },
  flags: {
    'ch1.intro_seen': 'yes', 'ch1.debt_seen': 'yes', 'ch1.case_accepted': 'yes',
    'ch1.met_second': 'yes', 'ch1.met_third': 'yes', 'job.errand_01': 'offered', 'ch1.day': '2',
    ...extra,
  },
});

describe('day 2', () => {
  const out = (s: Ch1State) => walk(s, { x: 4, y: 7 });

  it('the wolf makes a scene in the 猪家 yard, then sulks at the west end of town', () => {
    let s = out(day2({ 'job.goods_01': 'done', 'job.goods_01.collect': 'beat' }));
    expect(npcsIn(s).map((n) => n.id)).toEqual(expect.arrayContaining(['mouse_f', 'mouse_m', 'boar', 'pigeon']));
    // Before the yard row, the investigation hasn't started: the boar is busy and says nothing about the old man.
    expect(act(walk(s, { x: 14, y: 6 }, true), { type: 'interact', target: 'boar' }).fx).toContainEqual({ type: 'story', id: 'd2_boar_idle' });
    expect(npcsIn(s).map((n) => n.id)).not.toContain('wolf_town');
    const r = act(s, { type: 'interact', target: 'pigeon' }); // not adjacent yet
    expect(r.fx[0]!.type).toBe('rejected');
    const into = act(walk(s, { x: 20, y: 7 }), { type: 'step', dir: 'down' });
    expect(into.fx).toContainEqual({ type: 'story', id: 'd2_wolf_scene' });
    s = into.s;
    expect(s.flags['ch1.clue.wolf_claim']).toBe('yes');
    expect(npcsIn(s).map((n) => n.id)).not.toContain('wolf_yard');
    expect(currentHint(s)).toBe('hint.d2.ask');
    s = walk(walk(s, { x: 9, y: 8 }), { x: 3, y: 7 }, true);
    const talk = act(s, { type: 'interact', target: 'wolf_town' });
    expect(talk.fx).toContainEqual({ type: 'story', id: 'd2_wolf_talk' });
    expect(talk.s.flags['ch1.d2.wolf_talked']).toBe('yes');
  });

  it('the North Street house stays shut until the boar says the lady goes there; the pigeon only knows the brick house', () => {
    let s = walk(out(day2({ 'ch1.d2.wolf_scene': 'yes' })), { x: 18, y: 4 });
    expect(act(s, { type: 'interact', target: 'olddoor_1' }).fx).toContainEqual({ type: 'story', id: 'd2_olddoor_locked' });
    s = walk(s, { x: 17, y: 6 }, true);
    s = act(s, { type: 'interact', target: 'pigeon' }).s;
    expect(s.flags['ch1.d2.rumor']).toBe('yes');
    expect(currentHint(s)).toBe('hint.d2.boar');
    // The pigeon only saw the old man slip out with roses; the door stays shut until the boar names the North Street house.
    s = walk(s, { x: 18, y: 4 });
    expect(act(s, { type: 'interact', target: 'olddoor_1' }).fx).toContainEqual({ type: 'story', id: 'd2_olddoor_locked' });
    s = walk(s, { x: 14, y: 6 }, true);
    const boar = act(s, { type: 'interact', target: 'boar' });
    expect(boar.fx).toContainEqual({ type: 'story', id: 'd2_boar_lady' });
    s = boar.s;
    expect(s.flags['ch1.d2.lady_house']).toBe('yes');
    expect(currentHint(s)).toBe('hint.d2.oldhouse');
    expect(act(s, { type: 'interact', target: 'boar' }).fx).toContainEqual({ type: 'story', id: 'd2_boar_after' });
    s = walk(s, { x: 18, y: 4 });
    s = act(s, { type: 'interact', target: 'olddoor_1' }).s;
    expect(s.flags['ch1.d2.met_lady']).toBe('yes');
    expect(currentHint(s)).toBe('hint.d2.third');
  });

  it('叫老头子回家吃饭: fetch the husband, the wife tells more about the lady', () => {
    let s = walk(out(day2({ 'ch1.d2.wolf_scene': 'yes' })), { x: 6, y: 7 }, true);
    s = act(s, { type: 'interact', target: 'mouse_f' }, [0]).s;
    expect(s.flags['side.dinner']).toBe('accepted');
    s = walk(s, { x: 24, y: 7 }, true);
    s = act(s, { type: 'interact', target: 'mouse_m' }).s;
    expect(s.flags['side.dinner']).toBe('fetched');
    expect(npcsIn(s).map((n) => n.id)).not.toContain('mouse_m');
    // He trots home (a short cutscene) and stands next to his wife.
    expect(npcsIn(s).find((n) => n.id === 'mouse_m_home')?.pos).toEqual({ x: 7, y: 7 });
    s = walk(s, { x: 6, y: 7 }, true);
    s = act(s, { type: 'interact', target: 'mouse_f' }).s;
    expect(s.flags['side.dinner']).toBe('done');
    expect(s.flags['ch1.clue.lady_detail']).toBe('yes');
    // She only knows the old man rented the North Street house; the boar is the one who saw the lady go there.
    expect(s.flags['ch1.d2.lady_house']).toBeUndefined();
    expect(currentHint(s)).toBe('hint.d2.boar');
    s = walk(s, { x: 14, y: 6 }, true);
    const boar = act(s, { type: 'interact', target: 'boar' });
    expect(boar.fx).toContainEqual({ type: 'story', id: 'd2_boar_lady' });
    expect(boar.s.flags['ch1.d2.lady_house']).toBe('yes');
  });

  it('老三 panics when asked about the lady; then the day can end', () => {
    let s = day2({ 'ch1.d2.wolf_scene': 'yes', 'ch1.d2.rumor': 'yes', 'ch1.d2.met_lady': 'yes' });
    let h = walk(s, { x: 1, y: 1 }, true);
    expect(applyCh1(h, { type: 'interact', target: 'bed_1' }).effects).toEqual([{ type: 'story', id: 'd2_bed' }]);
    s = walk(walk(out(s), { x: 20, y: 8 }), { x: 17, y: 3 }, true);
    s = act(s, { type: 'interact', target: 'pig_third' }).s;
    expect(s.flags['ch1.clue.will_forced']).toBe('yes');
    expect(s.flags['ch1.clue.death_mistake']).toBe('yes');
    // The duck hides behind a bush in the yard until dark and watches 老三 slip out (a cutscene).
    expect(s.pos).toEqual({ x: 13, y: 6 });
    expect(s.flags['ch1.d2.night']).toBe('yes');
    // Before the lady's deal, neither house is broken into.
    expect(act(walk(s, { x: 15, y: 3 }), { type: 'interact', target: 'studywindow_1' }).fx).toContainEqual({ type: 'story', id: 'studywindow_day' });
    expect(currentHint(s)).toBe('hint.d2.night');
    expect(npcsIn(s).map((n) => n.id)).not.toContain('pig_third');
    s = walk(s, { x: 9, y: 7 });
    const out2 = act(s, { type: 'step', dir: 'down' });
    expect(out2.fx).toContainEqual({ type: 'story', id: 'd2_night_street' });
    s = out2.s;
    expect(stealthActive(s)).toBe(true);
    expect(currentHint(s)).toBe('hint.d2.tail');
    expect(patrolsAt('street', 0)).toHaveLength(0); // only at night
    expect(npcsIn(s).map((n) => n.id)).not.toContain('boar');
    // Too early for bed.
    expect(applyCh1({ ...s, scene: 'duck_home', pos: { x: 2, y: 1 } }, { type: 'interact', target: 'bed_1' }).effects).toEqual([{ type: 'story', id: 'd2_bed' }]);
    // Sneak to the east window unseen and overhear 老三 paying the lady.
    const { prev, cmd } = solveStealth(s, { x: 20, y: 2 });
    s = act(prev, cmd).s;
    expect(s.pos).toEqual({ x: 21, y: 2 });
    // Wait under the window until 老三 has gone in.
    while (patrolsAt('street', s.tick, true).length > 0) {
      const w = act(s, { type: 'wait' });
      expect(w.fx).not.toContainEqual({ type: 'caught' });
      s = w.s;
    }
    const heard = act(s, { type: 'interact', target: 'window_1' });
    expect(heard.fx).toContainEqual({ type: 'story', id: 'd2_night_window' });
    s = heard.s;
    expect(s.flags['ch1.d2.overheard']).toBe('yes');
    expect(s.flags['ch1.d2.lady_deal']).toBe('offered');
    expect(stealthActive(s)).toBe(false);
    // The jewelry can be taken back tonight; otherwise bed, and it has to be bought tomorrow.
    expect(currentHint(s)).toBe('hint.d2.steal');
    h = walk(walk(s, { x: 3, y: 3 }), { x: 1, y: 1 }, true);
    const slept = act(h, { type: 'interact', target: 'bed_1' }, [0]).s;
    expect(slept.ended).toBe(false);
    expect(slept.flags['ch1.day']).toBe('3');
    expect(slept.scene).toBe('duck_home');
    expect(currentHint(slept)).toBe('hint.d3.buy');
  });

  it('at night the duck tails 老三: being seen by him fails; once he is indoors, the window can be heard', () => {
    const night = { ...day2({ 'ch1.d2.wolf_scene': 'yes', 'ch1.d2.met_lady': 'yes', 'ch1.d2.third_confronted': 'yes', 'ch1.d2.night': 'yes', 'ch1.d2.night_seen': 'yes' }), scene: 'street' as const, pos: { x: 20, y: 4 }, tick: 0 };
    // 老三 starts at (20,6) walking north: he sees (20,5) and (20,4).
    expect(patrolsAt('street', 0, true)[0]).toMatchObject({ id: 'pig_third_tail', character: 'pig_third', pos: { x: 20, y: 6 }, facing: 'up' });
    expect(isCaught(night)).toBe(true);
    // Right behind him is safe.
    expect(isCaught({ ...night, pos: { x: 20, y: 7 } })).toBe(false);
    // He walks the route once and goes in; before that the window has nothing to hear.
    expect(applyCh1({ ...night, pos: { x: 21, y: 2 } }, { type: 'interact', target: 'window_1' }).effects).toContainEqual({ type: 'story', id: 'd2_window_wait' });
    expect(patrolsAt('street', 100, true)).toHaveLength(0);
    expect(applyCh1({ ...night, pos: { x: 21, y: 2 }, tick: 100 }, { type: 'interact', target: 'window_1' }).effects).toContainEqual({ type: 'story', id: 'd2_night_window' });
    // At night the shop is shut.
    expect(applyCh1({ ...night, pos: { x: 8, y: 4 } }, { type: 'interact', target: 'counter_1' }).effects).toContainEqual({ type: 'story', id: 'shop_closed' });
    // The front door won't open; the window is the way.
    const door = { ...night, pos: { x: 18, y: 4 } };
    expect(applyCh1(door, { type: 'interact', target: 'olddoor_1' }).effects).toContainEqual({ type: 'story', id: 'd2_olddoor_night' });
  });

  it('老三 walks a different, nervous route on every attempt, and every draw can still be tailed unseen', () => {
    const night = { ...day2({ 'ch1.d2.wolf_scene': 'yes', 'ch1.d2.met_lady': 'yes', 'ch1.d2.third_confronted': 'yes', 'ch1.d2.night': 'yes', 'ch1.d2.night_seen': 'yes' }), scene: 'street' as const, pos: { x: 20, y: 7 }, facing: 'up' as Dir, tick: 0 };
    const walkOf = (s: Ch1State) =>
      Array.from({ length: 60 }, (_, t) => patrolsOf({ ...s, tick: t }).map((p) => `${p.pos.x},${p.pos.y},${p.facing}`).join()).join('|');
    let i = 0;
    const rand = () => [0.11, 0.42, 0.73, 0.94][i++ % 4]!;
    const draws = Array.from({ length: 4 }, () => reseedTail(night, rand));
    expect(new Set(draws.map(walkOf)).size).toBeGreaterThan(2);
    // He stops and glances around somewhere along the way.
    expect(draws.some((d) => walkOf(d).split('|').some((v, t, all) => v && all[t + 1] && v.split(',').slice(0, 2).join() === all[t + 1]!.split(',').slice(0, 2).join() && v !== all[t + 1]))).toBe(true);
    // A careful player can always reach the window after he is in, whatever the draw.
    for (let seed = 1; seed <= 40; seed++) {
      const s0: Ch1State = { ...night, flags: { ...night.flags, 'ch1.d2.tail_seed': String(seed * 7919) } };
      const key = (s: Ch1State) => `${s.pos.x},${s.pos.y},${s.tick}`;
      const seen = new Set([key(s0)]);
      const queue = [s0];
      let found = false;
      while (queue.length && !found) {
        const s = queue.shift()!;
        if (s.tick > 120) continue;
        for (const cmd of [{ type: 'wait' as const }, ...(['up', 'down', 'left', 'right'] as const).map((dir) => ({ type: 'step' as const, dir }))]) {
          const r = applyCh1(s, cmd);
          if (r.effects.some((e) => e.type === 'caught' || e.type === 'sceneChanged' || e.type === 'story')) continue;
          if (r.state.pos.x === 21 && r.state.pos.y === 2 && patrolsOf(r.state).length === 0) { found = true; break; }
          if (seen.has(key(r.state))) continue;
          seen.add(key(r.state));
          queue.push(r.state);
        }
      }
      expect(found, `seed ${seed * 7919}`).toBe(true);
    }
  }, 30_000); // 40 BFS searches; slower CI runners need more than the default 5 s.
});

describe('汤要凉了', () => {
  const accepted = (): Ch1State => {
    let s = walk(toEastRoad(), { x: 17, y: 4 });
    s = act(s, { type: 'interact', target: 'pig_third' }, [0]).s;
    expect(s.items).toEqual(['medicine']);
    expect(currentHint(s)).toBe('hint.errand');
    return s;
  };

  /** Walks a list of tiles one step at a time, collecting effects. */
  const route = (s: Ch1State, tiles: Pos[], choices: number[] = []) => {
    let cur = s;
    const fx: Ch1Effect[] = [];
    for (const p of tiles) {
      const r = act(cur, { type: 'step', dir: dirBetween(cur.pos, p) }, choices);
      cur = r.s;
      fx.push(...r.fx);
      if (r.fx.some((e) => e.type === 'cooled') || medicineCold(cur)) return { s: cur, fx, cold: true };
    }
    return { s: cur, fx, cold: false };
  };
  const roadTo = (fromX: number, toX: number) =>
    Array.from({ length: fromX - toX }, (_, i) => ({ x: fromX - 1 - i, y: 4 }));

  it('the budget is the shortest route plus the slack; one slip-up with the weasel fits in it, two do not', () => {
    const s = accepted();
    expect(s.heat).toBe(13 + ERRAND_SLACK);
    expect(WEASEL_DELAY).toBeLessThan(ERRAND_SLACK);
    expect(2 * WEASEL_DELAY).toBeGreaterThan(ERRAND_SLACK);
  });

  it('fighting the weasel off costs a little warmth, and he is gone', () => {
    const r = route(accepted(), roadTo(17, 4), [0]);
    expect(r.fx).toContainEqual({ type: 'story', id: 'east_weasel' });
    expect(r.cold).toBe(false);
    expect(r.fx).toContainEqual({ type: 'story', id: 'thatched_medicine' });
  });

  it('slipping away can fail; each failure costs warmth and he keeps hold', () => {
    // dodge → fails, dodge → fails, dodge → works: two failures and the soup goes cold on the way.
    const r = route(accepted(), roadTo(17, 4), [1, 1, 1, 1, 1, 0]);
    expect(r.fx).toContainEqual({ type: 'story', id: 'east_weasel_cling' });
    expect(r.cold).toBe(true);
    // One failure is fine.
    const ok = route(accepted(), roadTo(17, 4), [1, 1, 1, 0]);
    expect(ok.cold).toBe(false);
    expect(ok.fx).toContainEqual({ type: 'story', id: 'thatched_medicine' });
  });

  it('going round by the wooden house does not help: he still darts out', () => {
    const detour = [...roadTo(17, 13), { x: 13, y: 3 }, { x: 12, y: 3 }];
    const r = route(accepted(), detour, [0]);
    expect(r.fx).toContainEqual({ type: 'story', id: 'east_weasel' });
  });

  it('fight him off, deliver it warm; 猪老大 drinks it and 老三 pays 15', () => {
    const r = route(accepted(), roadTo(17, 4), [0]);
    expect(r.cold).toBe(false);
    expect(r.fx).toContainEqual({ type: 'story', id: 'thatched_medicine' });
    let s = r.s;
    expect(s.flags['job.errand_01']).toBe('delivered');
    expect(s.items).toEqual([]);
    expect(s.heat).toBeNull();
    expect(currentHint(s)).toBe('hint.errand_return');
    s = walk(s, { x: 17, y: 3 }, true);
    s = act(s, { type: 'interact', target: 'pig_third' }).s;
    expect(s.flags['job.errand_01']).toBe('done');
    expect(s.acorns).toBe(5 + 15);
  });

  it('saves the remaining warmth', () => {
    const s = accepted();
    expect(deserializeCh1(serializeCh1(s))?.heat).toBe(s.heat);
  });
});

describe('兔妈妈杂货店', () => {
  it('the shelves either side of the rabbit open the shop; buying costs acorns, one of each', () => {
    let s = walk(walk(start(), { x: 4, y: 7 }), { x: 8, y: 4 });
    expect(applyCh1(s, { type: 'interact', target: 'counter_1' }).effects).toEqual([{ type: 'shop' }]);
    s = applyCh1(s, { type: 'buy', item: 'cake' }).state;
    expect(s.acorns).toBe(0);
    expect(s.items).toEqual(['cake']);
    expect(applyCh1(s, { type: 'buy', item: 'cake' }).effects).toEqual([{ type: 'rejected', reason: 'cannot-buy' }]);
    expect(applyCh1({ ...s, acorns: 99 }, { type: 'buy', item: 'cake' }).effects[0]!.type).toBe('rejected');
  });
});

describe('谁的地盘', () => {
  const base = (clear?: string): Ch1State => ({
    ...newCh1Game(),
    scene: 'street',
    pos: { x: 1, y: 5 },
    facing: 'left',
    flags: {
      'ch1.intro_seen': 'yes', 'ch1.debt_seen': 'yes', 'ch1.police_talked': 'yes',
      'job.goods_01': 'done', 'job.goods_01.collect': 'threat',
      ...(clear ? { 'job.clear_01': clear } : {}),
    },
  });

  it('the bridge is off limits until the police ask; then the fight starts on arrival', () => {
    expect(applyCh1(base('offered'), { type: 'step', dir: 'left' }).effects).toEqual([{ type: 'story', id: 'street_bridge_blocked' }]);
    const r = applyCh1(base('accepted'), { type: 'step', dir: 'left' });
    expect(r.state.scene).toBe('bridge');
    expect(r.effects).toContainEqual({ type: 'story', id: 'bridge_fight' });
    // 两个人一进桥洞就已经站在那儿，不是开打才冒出来。
    expect(npcsIn(r.state).map((n) => n.id).sort()).toEqual(['weasel_bridge', 'wolf_bridge']);
    expect(npcsIn({ ...r.state, flags: { ...r.state.flags, 'job.clear_01': 'cleared' } })).toEqual([]);
    expect(currentHint(base('accepted'))).toBe('hint.clear');
  });

  it('after clearing the bridge the police renege: a favor, or one acorn and a threat; the weasel still waylays the soup errand', () => {
    // 打完桥洞回来，小巷要进得去（作者 2026-12-02 报的 bug）。
    const back = applyCh1({ ...base('cleared'), scene: 'street', pos: { x: 9, y: 16 } }, { type: 'step', dir: 'down' });
    expect(back.state.scene).toBe('alley');
    const cleared = { ...base('cleared'), scene: 'alley' as const, pos: { x: 2, y: 3 } };
    expect(currentHint(cleared)).toBe('hint.clear_return');
    const favor = act(cleared, { type: 'interact', target: 'badger_1' }, [0]).s;
    expect(favor.flags['job.clear_01']).toBe('done');
    expect(favor.flags['job.clear_01.paid']).toBe('favor');
    expect(favor.acorns).toBe(5);
    const paid = act(cleared, { type: 'interact', target: 'badger_1' }, [1]).s;
    expect(paid.flags['job.clear_01']).toBe('done');
    expect(paid.flags['job.clear_01.paid']).toBe('insist');
    expect(paid.acorns).toBe(5 + 1);
    const errand: Ch1State = { ...paid, scene: 'thatched', pos: { x: 13, y: 4 }, flags: { ...paid.flags, 'job.errand_01': 'accepted' }, items: ['medicine'], heat: 10 };
    expect(act(errand, { type: 'step', dir: 'left' }).fx).toContainEqual({ type: 'story', id: 'east_weasel' });
  });
});

describe('任务标记', () => {
  it('yellow ! on whoever has a job to give, ? on whoever is owed a turn-in', () => {
    const g = newCh1Game();
    expect(questMark(g, 'rabbit')).toBe('!');
    expect(questMark({ ...g, flags: { 'job.goods_01': 'accepted' } }, 'rabbit')).toBeNull();
    expect(questMark({ ...g, flags: { 'job.goods_01': 'delivered' } }, 'rabbit')).toBe('?');
    expect(questMark({ ...g, flags: { 'job.goods_01': 'done' } }, 'rabbit')).toBeNull();
    const afterGoods = { ...g, scene: 'alley' as const, flags: { 'job.goods_01': 'done', 'ch1.police_talked': 'yes' } };
    expect(questMark(afterGoods, 'badger_1')).toBe('!');
    expect(questMark({ ...afterGoods, flags: { ...afterGoods.flags, 'job.clear_01': 'accepted' } }, 'badger_1')).toBeNull();
    expect(questMark({ ...afterGoods, flags: { ...afterGoods.flags, 'job.clear_01': 'cleared' } }, 'badger_2')).toBe('?');
    expect(questMark({ ...g, flags: {} }, 'pig_eldest')).toBe('!');
    expect(questMark({ ...g, flags: { 'ch1.case_accepted': 'yes' } }, 'pig_third')).toBe('!');
    expect(questMark({ ...g, flags: { 'ch1.case_accepted': 'yes', 'ch1.met_third': 'yes', 'job.errand_01': 'delivered' } }, 'pig_third')).toBe('?');
    expect(questMark({ ...g, flags: { 'ch1.day': '2' } }, 'mouse_f')).toBe('!');
    expect(questMark({ ...g, flags: { 'ch1.day': '2', 'side.dinner': 'fetched' } }, 'mouse_f')).toBe('?');
    expect(questMark(g, 'roommate')).toBeNull();
  });
});


/** The night of day 2 right after the window scene, standing in the 猪家 yard. */
const nightYard = (extra: Ch1State['flags'] = {}): Ch1State => ({
  ...day2({
    'ch1.d2.wolf_scene': 'yes', 'ch1.d2.met_lady': 'yes', 'ch1.d2.third_confronted': 'yes', 'ch1.clue.will_forced': 'yes',
    'ch1.clue.death_mistake': 'yes', 'ch1.d2.night': 'yes', 'ch1.d2.night_seen': 'yes', 'ch1.d2.overheard': 'yes',
    'ch1.d2.lady_deal': 'offered', 'job.goods_01': 'done', 'ch1.d2.yard_seen': 'yes', ...extra,
  }),
  scene: 'thatched',
  pos: { x: 9, y: 7 },
});

/** Sneak past 老三 (pacing the yard) to a tile next to `goal`. */
function sneak(s: Ch1State, goal: Pos): Ch1State {
  const { prev, cmd } = solveStealth(s, goal);
  return applyCh1(prev, cmd).state;
}

const day3 = (extra: Ch1State['flags'] = {}, items: Ch1State['items'] = []): Ch1State => ({
  ...nightYard({ 'ch1.day': '3', ...extra }),
  scene: 'street',
  pos: { x: 3, y: 4 },
  items,
});

describe('night of day 2 (optional)', () => {
  it('back in the yard, 老三 paces it: walking straight in gets the duck caught', () => {
    const s = { ...nightYard(), flags: { ...nightYard().flags, 'ch1.d2.yard_seen': undefined } } as Ch1State;
    const r = act({ ...s, scene: 'street', pos: { x: 20, y: 7 } }, { type: 'step', dir: 'down' });
    expect(r.fx).toContainEqual({ type: 'story', id: 'd2_night_yard' });
    expect(stealthActive(r.s)).toBe(true);
    expect(patrolsOf(r.s).map((p) => p.character)).toEqual(['pig_third']);
    expect(currentHint(r.s)).toBe('hint.d2.yard');
    expect(() => walk(r.s, { x: 11, y: 3 })).toThrow('caught');
    // Before the eavesdrop (and by day) the yard is quiet.
    expect(patrolsOf({ ...r.s, flags: { ...r.s.flags, 'ch1.d2.overheard': undefined } } as Ch1State)).toHaveLength(0);
  });

  it('老二\'s wood house: no watch inside, search freely for the jewelry and the blackmail ledger', () => {
    let s = sneak(nightYard(), { x: 11, y: 2 });
    expect(s.pos).toEqual({ x: 11, y: 3 });
    s = act(s, { type: 'interact', target: 'wooddoor_1' }).s;
    expect(s.scene).toBe('woodroom');
    expect(stealthActive(s)).toBe(false);
    expect(patrolsOf(s)).toHaveLength(0);
    expect(currentHint(s)).toBe('hint.d2.wood');
    // 老二 talks in his sleep; the old man's things carry price tags. Neither ends the search.
    s = walk(s, { x: 1, y: 3 });
    expect(act(s, { type: 'interact', target: 'secondbed_2' }).fx).toContainEqual({ type: 'story', id: 'wood_bed' });
    expect(act(walk(s, targetPos(s, 'relics_1')!, true), { type: 'interact', target: 'relics_1' }).fx).toContainEqual({ type: 'story', id: 'wood_relics' });
    s = walk(s, targetPos(s, 'shoebox_1')!, true);
    s = act(s, { type: 'interact', target: 'shoebox_1' }).s;
    expect(s.items).toContain('jewelry');
    expect(s.flags['ch1.d3.jewelry']).toBe('stolen');
    expect(currentHint(s)).toBe('hint.d2.wood');
    s = walk(s, targetPos(s, 'ledger_1')!, true);
    s = act(s, { type: 'interact', target: 'ledger_1' }).s;
    expect(s.flags['ch1.clue.blackmail']).toBe('yes');
    expect(caseNotes(s)).toContain('note.blackmail');
    expect(act(s, { type: 'interact', target: 'ledger_1' }).fx).toContainEqual({ type: 'story', id: 'wood_ledger_again' });
    expect(currentHint(s)).toBe('hint.d2.wood_out');
    // Out the south door, back in front of the wood house; it's done now.
    s = walk(s, { x: 4, y: 5 });
    s = act(s, { type: 'step', dir: 'down' }).s;
    expect(s.scene).toBe('thatched');
    expect(s.pos).toEqual({ x: 11, y: 3 });
    expect(act(s, { type: 'interact', target: 'wooddoor_1' }).fx).toContainEqual({ type: 'story', id: 'd2_wooddoor_done' });
    // Anyone else's door: knocking by day, and at night the duck is no burglar.
    expect(act({ ...s, pos: { x: 4, y: 4 } }, { type: 'interact', target: 'housedoor_1' }).fx).toContainEqual({ type: 'story', id: 'house_night' });
    expect(act({ ...s, pos: { x: 4, y: 4 }, flags: { ...s.flags, 'ch1.day': '3' } }, { type: 'interact', target: 'housedoor_1' }).fx).toContainEqual({ type: 'story', id: 'house_day' });
    // The study is still unvisited, so the hint keeps pointing at the yard; once it is done, bed.
    expect(currentHint(s)).toBe('hint.d2.yard');
    // The mice's dinner and the wolf are still open: bed, or dig a little more.
    expect(currentHint({ ...s, flags: { ...s.flags, 'ch1.d2.study': 'yes' } })).toBe('hint.d2.sleep_more');
    expect(currentHint({ ...s, flags: { ...s.flags, 'ch1.d2.study': 'yes', 'side.dinner': 'done', 'ch1.d2.wolf_talked': 'yes', 'job.clear_01': 'done', 'job.errand_01': 'done' } })).toBe('hint.d2.sleep');
  });

  it('the study: 老三 comes in after the duck; search the desk, the photo and the wastebasket unseen, then out the window', () => {
    let s = sneak(nightYard(), { x: 15, y: 2 });
    s = act(s, { type: 'interact', target: 'studywindow_1' }).s;
    expect(s.scene).toBe('study');
    expect(stealthActive(s)).toBe(true);
    expect(currentHint(s)).toBe('hint.d2.study');
    // He isn't in yet; a few turns later he comes through the door.
    expect(patrolsOf(s)).toHaveLength(0);
    expect(patrolsOf({ ...s, tick: 3 })[0]).toMatchObject({ character: 'pig_third', pos: { x: 7, y: 6 } });
    // The moment he comes in, he talks to himself in the dark (once).
    const inside = act(act(act(s, { type: 'wait' }).s, { type: 'wait' }).s, { type: 'wait' });
    expect(inside.fx).toContainEqual({ type: 'story', id: 'study_third_in' });
    expect(act(inside.s, { type: 'wait' }).fx).not.toContainEqual({ type: 'story', id: 'study_third_in' });
    const finds = [['draft_1', 'ch1.clue.will_draft'], ['photo_1', 'ch1.clue.eldest_origin'], ['basket_1', 'ch1.clue.wrappers']] as const;
    for (const [target, flag] of finds) {
      expect(s.flags['ch1.d2.study']).toBeUndefined();
      s = sneak(s, targetPos(s, target)!);
      s = act(s, { type: 'interact', target }).s;
      expect(s.flags[flag]).toBe('yes');
      expect(act(s, { type: 'interact', target }).fx).toContainEqual({ type: 'story', id: `study_${target.replace('_1', '')}_again` });
    }
    expect(s.flags['ch1.d2.study']).toBe('yes');
    expect(currentHint(s)).toBe('hint.d2.study_out');
    // Out of the window: 老三 is indoors now, so the yard is empty.
    s = sneak(s, { x: 0, y: 3 });
    s = act(s, { type: 'step', dir: 'left' }).s;
    expect(s.scene).toBe('thatched');
    expect(s.pos).toEqual({ x: 15, y: 3 });
    expect(stealthActive(s)).toBe(false);
    expect(patrolsOf(s)).toHaveLength(0);
    expect(act({ ...s, pos: { x: 15, y: 3 } }, { type: 'interact', target: 'studywindow_1' }).fx).toContainEqual({ type: 'story', id: 'd2_study_again' });
    // By daylight neither house can be entered.
    const day = { ...s, flags: { ...s.flags, 'ch1.day': '3' } };
    expect(applyCh1(day, { type: 'interact', target: 'studywindow_1' }).effects).toContainEqual({ type: 'story', id: 'studywindow_day' });
    expect(applyCh1({ ...day, pos: { x: 11, y: 3 } }, { type: 'interact', target: 'wooddoor_1' }).effects).toContainEqual({ type: 'story', id: 'wooddoor_day' });
  });

  it('in the study, walking into 老三\'s sight fails', () => {
    let s = sneak(nightYard(), { x: 15, y: 2 });
    s = act(s, { type: 'interact', target: 'studywindow_1' }).s;
    expect(isCaught({ ...s, pos: { x: 7, y: 4 }, tick: 3 })).toBe(true);
  });
});

describe('day 3', () => {
  it('buying from 老二: 100, then 15 once threatened; too poor means earning it first', () => {
    let s = walk({ ...day3({}), acorns: 5 }, { x: 20, y: 8 });
    s = walk(s, { x: 10, y: 3 }, true);
    s = act(s, { type: 'interact', target: 'pig_second' }).s;
    expect(s.flags['ch1.d3.price']).toBe('15');
    expect(s.items).not.toContain('jewelry');
    s = { ...s, acorns: 20 };
    expect(act(s, { type: 'interact', target: 'pig_second' }).fx).toContainEqual({ type: 'story', id: 'd3_second_pay' });
    s = act(s, { type: 'interact', target: 'pig_second' }, [0]).s;
    expect(s.items).toContain('jewelry');
    expect(s.acorns).toBe(5);
    expect(s.flags['ch1.d3.jewelry']).toBe('bought');
    expect(currentHint(s)).toBe('hint.d3.give');
  });

  it('the badger owes the duck a favor: he can make 老二 hand the jewelry over for nothing, once', () => {
    let s = walk({ ...day3({ 'job.clear_01': 'done', 'job.clear_01.paid': 'favor' }), acorns: 0 }, { x: 20, y: 8 });
    s = walk(s, { x: 10, y: 3 }, true);
    s = act(s, { type: 'interact', target: 'pig_second' }, [0]).s;
    expect(s.items).toContain('jewelry');
    expect(s.acorns).toBe(0);
    expect(s.flags['ch1.d3.jewelry']).toBe('favor');
    expect(s.flags['job.clear_01.paid']).toBe('used');
    expect(act(s, { type: 'interact', target: 'pig_second' }).fx).toContainEqual({ type: 'story', id: 'd3_second_after' });
  });

  it('full day: hand over the jewelry, the kite, the rabbit, confront 老三, report, the wolf and the IOU', () => {
    let s = day3({ 'ch1.d3.jewelry': 'stolen', 'ch1.clue.wrappers': 'yes', 'ch1.clue.eldest_origin': 'yes', 'ch1.d2.study': 'yes' }, ['jewelry']);
    s = { ...s, acorns: 0 };
    expect(currentHint(s)).toBe('hint.d3.give');
    // 老三 has nothing to confess yet.
    // The lady: two secrets, then she is gone.
    s = walk(s, { x: 18, y: 4 });
    s = act(s, { type: 'interact', target: 'olddoor_1' }).s;
    expect(s.items).not.toContain('jewelry');
    expect(s.flags['ch1.clue.brothers_deal']).toBe('yes');
    expect(s.flags['ch1.d3.lady_gone']).toBe('yes');
    expect(act(s, { type: 'interact', target: 'olddoor_1' }).fx).toContainEqual({ type: 'story', id: 'd3_olddoor_gone' });
    expect(currentHint(s)).toBe('hint.d3.report_more');
    // The rabbit won't talk about anything else until the duck pays back the thirty acorns.
    s = walk(s, { x: 9, y: 4 });
    expect(act(s, { type: 'interact', target: 'rabbit' }).fx).toContainEqual({ type: 'story', id: 'rabbit_debt_short' });
    s = { ...s, acorns: 30 };
    expect(questMark(s, 'rabbit')).toBe('?');
    // Not yet: she nags, nothing changes.
    expect(act(s, { type: 'interact', target: 'rabbit' }, [1]).s.flags['ch1.debt_paid']).toBeUndefined();
    s = act(s, { type: 'interact', target: 'rabbit' }, [0]).s;
    expect(s.flags['ch1.debt_paid']).toBe('yes');
    expect(s.acorns).toBe(0);
    // Now the rabbit wants the kite down first.
    let r = act(s, { type: 'interact', target: 'rabbit' });
    expect(r.fx).toContainEqual({ type: 'story', id: 'rabbit_wrappers_ask' });
    s = r.s;
    expect(s.flags['job.kite_01']).toBe('accepted');
    expect(currentHint(s)).toBe('hint.kite.ladder');
    expect(act(s, { type: 'interact', target: 'rabbit' }).fx).toContainEqual({ type: 'story', id: 'rabbit_wrappers_wait' });
    s = walk(s, { x: 2, y: 6 });
    expect(act(s, { type: 'interact', target: 'kite_1' }).fx).toContainEqual({ type: 'story', id: 'kite_no_ladder' });
    s = walk(s, { x: 14, y: 6 }, true);
    s = act(s, { type: 'interact', target: 'boar' }).s;
    expect(s.items).toContain('ladder');
    s = walk(s, { x: 2, y: 6 });
    s = act(s, { type: 'interact', target: 'kite_1' }).s;
    expect(s.items).toEqual(['kite']);
    expect(currentHint(s)).toBe('hint.kite.return');
    s = walk(s, { x: 9, y: 4 });
    s = act(s, { type: 'interact', target: 'rabbit' }).s;
    expect(s.flags['job.kite_01']).toBe('done');
    expect(s.acorns).toBe(10);
    expect(s.flags['ch1.clue.rabbit_carrots']).toBe('yes');
    // All four clues: 老三 confesses; take the hush money.
    s = walk(s, { x: 20, y: 8 });
    s = walk(s, { x: 17, y: 3 }, true);
    r = act(s, { type: 'interact', target: 'pig_third' }, [2]);
    expect(r.fx).toContainEqual({ type: 'story', id: 'd3_third_confront' });
    s = r.s;
    expect(s.flags['ch1.d3.death']).toBe('hush');
    expect(s.acorns).toBe(60);
    // Report: tell him about his origin. 15 + 5 for the origin (the death was hushed up).
    s = walk(s, { x: 4, y: 5 }, true);
    r = act(s, { type: 'interact', target: 'pig_eldest' }, [0]);
    expect(r.fx).toContainEqual({ type: 'story', id: 'd3_report' });
    s = r.s;
    expect(s.flags['ch1.d3.origin_told']).toBe('yes');
    expect(s.acorns).toBe(80);
    // 主线结束，但还能四处走走：各人讲后来的事，回家上床才「第一章完」。
    expect(s.ended).toBe(false);
    expect(s.flags['ch1.epilogue']).toBe('yes');
    expect(s.scene).toBe('thatched');
    expect(currentHint(s)).toBe('hint.epilogue');
    expect(act({ ...s, pos: { x: 17, y: 4 } }, { type: 'interact', target: 'pig_third' }).fx).toContainEqual({ type: 'story', id: 'epi_third' });
    expect(act({ ...s, pos: { x: 4, y: 4 } }, { type: 'interact', target: 'pig_eldest' }).fx).toContainEqual({ type: 'story', id: 'epi_eldest' });
    // 尾声里狼站在镇上的大地图，不在猪家院里（作者 2026-12-03）。
    expect(act({ ...s, scene: 'street' as const, pos: { x: 4, y: 7 } }, { type: 'interact', target: 'wolf_epi' }).fx).toContainEqual({ type: 'story', id: 'epi_wolf' });
    const home = { ...s, scene: 'duck_home' as const, pos: { x: 2, y: 1 } };
    s = act(home, { type: 'interact', target: 'bed_1' }).s;
    expect(s.ended).toBe(true);
  });

  it('without all four clues 老三 has nothing to say; 老大 waits for the lady’s secrets', () => {
    const s = { ...day3({ 'job.errand_01': 'done' }), scene: 'thatched' as const, pos: { x: 17, y: 4 } };
    expect(applyCh1(s, { type: 'interact', target: 'pig_third' }).effects).toContainEqual({ type: 'story', id: 'd3_third' });
    expect(applyCh1({ ...s, pos: { x: 4, y: 4 } }, { type: 'interact', target: 'pig_eldest' }).effects).toContainEqual({ type: 'story', id: 'd3_eldest_wait' });
  });
});

describe('grey branches (作者 2026-12-03)', () => {
  const report = (flags: Ch1State['flags'], choices: number[]) =>
    play({ ...day3({ 'ch1.clue.brothers_deal': 'yes', ...flags }), acorns: 0 }, CH1_SEQUENCES.d3_report, choices);

  it('pocketing things: the teapot in the wood house, the pouch in the study; the brothers blame each other later', () => {
    let s = sneak(nightYard(), { x: 11, y: 2 });
    s = act(s, { type: 'interact', target: 'wooddoor_1' }).s;
    s = walk(s, targetPos(s, 'relics_1')!, true);
    const left = act(s, { type: 'interact', target: 'relics_1' }, [1]).s;
    expect(left.flags['ch1.loot.teapot']).toBeUndefined();
    const took = act(s, { type: 'interact', target: 'relics_1' }, [0]);
    expect(took.s.flags['ch1.loot.teapot']).toBe('taken');
    expect(took.s.acorns).toBe(s.acorns + 12);
    expect(act(took.s, { type: 'interact', target: 'relics_1' }).fx).toContainEqual({ type: 'story', id: 'wood_relics_again' });

    const purse = play({ ...s, acorns: 0 }, CH1_SEQUENCES.study_shelf, [0]);
    expect(purse.flags['ch1.loot.purse']).toBe('taken');
    expect(purse.acorns).toBe(20);
    const said = (seq: Sequence): string[] =>
      seq.flatMap((st) => (st.k === 'say' ? [st.text] : st.k === 'ifFlag' ? [...said(st.then), ...said(st.else ?? [])] : []));
    expect(said(CH1_SEQUENCES.d3_third)).toContain('d3.third.purse.1');
    expect(said(CH1_SEQUENCES.epi_second)).toContain('epi.second.teapot.1');
  });

  it('taking 老三\'s hush money and selling him out anyway pays for the death too', () => {
    const kept = report({ 'ch1.d3.death': 'hush' }, [0]);
    expect(kept.flags['ch1.d3.death']).toBe('hush');
    expect(kept.acorns).toBe(15);
    const sold = report({ 'ch1.d3.death': 'hush' }, [1]);
    expect(sold.flags['ch1.d3.death']).toBe('sold');
    expect(sold.acorns).toBe(20);
  });

  it('老二\'s consulting fee: offered once the lady has talked; keeping quiet costs the 5 for his secret', () => {
    const s = { ...day3({ 'ch1.clue.brothers_deal': 'yes', 'ch1.d3.jewelry': 'stolen' }), scene: 'thatched' as const, pos: { x: 10, y: 4 }, acorns: 0 };
    const r = act(s, { type: 'interact', target: 'pig_second' }, [0]);
    expect(r.fx).toContainEqual({ type: 'story', id: 'd3_second_bribe' });
    expect(r.s.flags['ch1.d3.second_bribe']).toBe('taken');
    expect(r.s.acorns).toBe(20);
    expect(act(r.s, { type: 'interact', target: 'pig_second' }).fx).toContainEqual({ type: 'story', id: 'd3_second_stolen' });
    const kept = report({ 'ch1.d3.second_bribe': 'taken' }, [0]);
    expect(kept.flags['ch1.d3.second_bribe']).toBe('kept');
    expect(kept.acorns).toBe(10);
    const sold = report({ 'ch1.d3.second_bribe': 'taken' }, [1]);
    expect(sold.flags['ch1.d3.second_bribe']).toBe('sold');
    expect(sold.acorns).toBe(15);
  });

  it('keeping one earring back: the lady notices; Judy buys it, no questions asked', () => {
    let s = day3({ 'ch1.d3.jewelry': 'stolen' }, ['jewelry']);
    s = play(s, CH1_SEQUENCES.d3_lady_give, [1]);
    expect(s.items).toEqual(['earring']);
    expect(s.flags['ch1.earring']).toBe('kept');
    s = { ...s, acorns: 0, pos: { x: 9, y: 4 }, flags: { ...s.flags, 'job.goods_01': 'done', 'ch1.debt_paid': 'yes' } };
    const r = act(s, { type: 'interact', target: 'rabbit' }, [0]);
    expect(r.fx).toContainEqual({ type: 'story', id: 'rabbit_earring' });
    expect(r.s.items).toEqual([]);
    expect(r.s.acorns).toBe(10);
    expect(r.s.flags['ch1.earring']).toBe('sold');
  });

  it('skimming the goods: the weasel can be bought off with it, or the wolf buys it back', () => {
    const skimmed = play({ ...newCh1Game(), items: ['goods'], flags: { 'job.goods_01': 'accepted' } }, CH1_SEQUENCES.alley_deliver, [1, 0]);
    expect(skimmed.items).toEqual(['carrot', 'payment']);
    expect(skimmed.flags['job.goods_01.skim']).toBe('yes');
    const weasel = play({ ...skimmed, acorns: 0 }, CH1_SEQUENCES.east_weasel_cling, [2]);
    expect(weasel.flags['ch1.weasel_cling']).toBe('no');
    expect(weasel.items).not.toContain('carrot');
    expect(weasel.acorns).toBe(5);
    const wolf = play({ ...skimmed, acorns: 0 }, CH1_SEQUENCES.d2_wolf_again, [0]);
    expect(wolf.flags['job.goods_01.skim']).toBe('sold');
    expect(wolf.acorns).toBe(6);
  });

  it('田鼠大叔 bets the winter savings: keep his secret for tea money, or tell 大婶 for her thank-you', () => {
    const base = { ...newCh1Game(), acorns: 0, flags: { 'side.dinner': 'accepted' } };
    const kept = play(base, CH1_SEQUENCES.d2_mouse_m_fetch, [0]);
    expect(kept.flags['side.dinner.secret']).toBe('kept');
    expect(kept.acorns).toBe(5);
    const told = play(play(base, CH1_SEQUENCES.d2_mouse_m_fetch, [1]), CH1_SEQUENCES.side_dinner_done, []);
    expect(told.flags['side.dinner.secret']).toBe('told');
    expect(told.acorns).toBe(5);
    expect(told.flags['side.dinner']).toBe('done');
  });
});

describe('earlier choices change people later (作者 2026-12-16)', () => {
  const said = (seq: Sequence): string[] =>
    seq.flatMap((st) =>
      st.k === 'say' ? [st.text]
      : st.k === 'ifFlag' || st.k === 'ifAcorns' ? [...said(st.then), ...said(st.else ?? [])]
      : st.k === 'choice' ? st.options.flatMap((o) => said(o.then))
      : []);
  const epi = (flags: Ch1State['flags'] = {}) => day3({ 'ch1.epilogue': 'yes', ...flags });
  const talk = (s: Ch1State, scene: Ch1State['scene'], pos: Pos, target: string) =>
    act({ ...s, scene, pos }, { type: 'interact', target });

  it('the weasel: fed the goods he gets hooked and hangs about Judy’s shop; beaten, he fetches the wolf', () => {
    const skimmed = { ...newCh1Game(), items: ['carrot' as const], flags: { 'job.goods_01.skim': 'yes', 'ch1.weasel_cling': 'yes' } };
    const fed = play(skimmed, CH1_SEQUENCES.east_weasel_cling, [2]);
    expect(fed.flags['ch1.weasel_carrot']).toBe('yes');
    const beaten = play({ ...newCh1Game(), flags: { 'ch1.weasel_cling': 'yes' } }, CH1_SEQUENCES.bridge_fight, []);
    expect(beaten.flags['ch1.weasel_grudge']).toBe('yes');

    // Day 3: the hooked weasel begs outside the shop; nobody is there otherwise.
    expect(talk(day3({ 'ch1.weasel_carrot': 'yes' }), 'street', { x: 13, y: 3 }, 'weasel_shop').fx).toContainEqual({ type: 'story', id: 'd3_weasel_hooked' });
    expect(npcsIn(day3()).map((n) => n.id)).not.toContain('weasel_shop');
    // Epilogue: hooked → he runs Judy’s errands on credit; only beaten → he stands by the wolf and gloats.
    expect(talk(epi({ 'ch1.weasel_carrot': 'yes' }), 'street', { x: 13, y: 3 }, 'weasel_shop').fx).toContainEqual({ type: 'story', id: 'epi_weasel_hooked' });
    expect(talk(epi({ 'ch1.weasel_grudge': 'yes' }), 'street', { x: 3, y: 5 }, 'weasel_epi').fx).toContainEqual({ type: 'story', id: 'epi_weasel_grudge' });
    expect(npcsIn({ ...epi({ 'ch1.weasel_grudge': 'yes', 'ch1.weasel_carrot': 'yes' }), scene: 'street' }).map((n) => n.id)).not.toContain('weasel_epi');
    expect(said(CH1_SEQUENCES.d3_report)).toContain('end3.weasel');
    expect(said(CH1_SEQUENCES.epi_wolf)).toContain('epi.wolf.weasel');
    expect(said(CH1_SEQUENCES.epi_rabbit)).toContain('epi.rabbit.weasel');
  });

  it('the wolf remembers the duck at the gate and in the epilogue', () => {
    const lines = said(CH1_SEQUENCES.d3_report);
    expect(lines).toEqual(expect.arrayContaining(['end3.0c', 'end3.0c.beat', 'end3.0c.threat']));
    expect(said(CH1_SEQUENCES.epi_wolf)).toEqual(expect.arrayContaining(['epi.wolf.beat.1', 'epi.wolf.threat']));
  });

  it('Ollie picks up what Drake did: three grey deeds and he keeps the change; none and he wants to be a detective', () => {
    const at = (flags: Ch1State['flags']) => talk(epi(flags), 'duck_home', { x: 5, y: 4 }, 'roommate').fx;
    expect(at({})).toContainEqual({ type: 'story', id: 'epi_roommate_clean' });
    expect(at({ 'ch1.loot.teapot': 'taken' })).toContainEqual({ type: 'story', id: 'epi_roommate' });
    const grey = { 'ch1.loot.teapot': 'taken', 'job.goods_01.skim': 'sold', 'side.dinner.secret': 'kept' };
    expect(greyDeeds(epi(grey))).toBe(3);
    expect(at(grey)).toContainEqual({ type: 'story', id: 'epi_roommate_grey' });
  });

  it('田鼠大叔 bet on the Hoggs keeping their houses: kept quiet, he lost it all and asks for a loan', () => {
    const kept = { ...epi({ 'side.dinner.secret': 'kept' }), acorns: 10 };
    const lent = play(kept, CH1_SEQUENCES.epi_mouse_m, [0]);
    expect(lent.flags['side.dinner.loan']).toBe('lent');
    expect(lent.acorns).toBe(5);
    expect(play(lent, CH1_SEQUENCES.epi_mouse_m, [0]).acorns).toBe(5);
    const refused = play(kept, CH1_SEQUENCES.epi_mouse_m, [1]);
    expect(refused.flags['side.dinner.loan']).toBe('refused');
    expect(refused.acorns).toBe(10);
    const broke = play({ ...kept, acorns: 2 }, CH1_SEQUENCES.epi_mouse_m, [0]);
    expect(broke.flags['side.dinner.loan']).toBeUndefined();
    expect(broke.acorns).toBe(2);
    expect(said(CH1_SEQUENCES.d2_mouse_m_fetch)).toContain('mouse.secret.3b');
  });
});

describe('case notes', () => {
  it('collects notes in order as clue flags are set', async () => {
    const { caseNotes } = await import('../../src/ch1/rules');
    const base = { flags: {} } as unknown as Parameters<typeof caseNotes>[0];
    expect(caseNotes(base)).toEqual([]);
    const s = { flags: { 'ch1.d2.met_lady': 'yes', 'ch1.case_accepted': 'yes' } } as unknown as Parameters<typeof caseNotes>[0];
    expect(caseNotes(s)).toEqual(['note.case', 'note.lady']);
  });
});
