/** Breadth-first solver for chapter-1 fights (plain moves only), shared by unit and e2e tests. */
import { applyBrawl, brawlLost, brawlWon, type BrawlCommand, type BrawlState } from '../../src/ch1/brawl';

const MOVES: BrawlCommand[] = [
  { type: 'wait' },
  { type: 'step', dir: 'up' },
  { type: 'step', dir: 'down' },
  { type: 'step', dir: 'left' },
  { type: 'step', dir: 'right' },
];

const key = (b: BrawlState) =>
  JSON.stringify([b.duck, b.hp, b.turn % 2, b.haste, b.chili, b.items, b.foes.map((f) => [f.pos, f.nerve, f.stun, f.reel, f.winded, f.tele, f.fled, f.facing])]);

/** Shortest winning line of plain moves (no items), or null. */
export function solveBrawl(b0: BrawlState, limit = 60): BrawlCommand[] | null {
  const seen = new Set([key(b0)]);
  let frontier: { b: BrawlState; moves: BrawlCommand[] }[] = [{ b: b0, moves: [] }];
  for (let depth = 0; depth < limit && frontier.length; depth++) {
    const next: typeof frontier = [];
    for (const { b, moves } of frontier) {
      for (const m of MOVES) {
        const r = applyBrawl(b, m);
        if (r.events.some((e) => e.type === 'bumped')) continue;
        if (brawlWon(r.state)) return [...moves, m];
        if (brawlLost(r.state)) continue;
        const k = key(r.state);
        if (seen.has(k)) continue;
        seen.add(k);
        next.push({ b: r.state, moves: [...moves, m] });
      }
    }
    frontier = next;
  }
  return null;
}


/** A line of `n` plain moves that neither wins nor loses (stalling a fight), or null. */
export function stallBrawl(b0: BrawlState, n: number): BrawlCommand[] | null {
  const go = (b: BrawlState, left: number): BrawlCommand[] | null => {
    if (left === 0) return [];
    for (const m of MOVES) {
      const r = applyBrawl(b, m);
      if (r.state === b || r.events.some((e) => e.type === 'bumped')) continue;
      if (brawlWon(r.state) || brawlLost(r.state) || r.state.hp < b.hp) continue;
      const rest = go(r.state, left - 1);
      if (rest) return [m, ...rest];
    }
    return null;
  };
  return go(b0, n);
}
