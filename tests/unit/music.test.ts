import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AMBIENTS, ch1Ambient, ch1Cue, POOLS, prologueCue, SONGS, STINGS } from '../../src/audio/cues';
import { PROLOGUE_SEQUENCES } from '../../src/content/script/prologue';
import { DUCK_MS, FADE_MS, GAP_MS, MUSIC_KEY, SWITCH_FADE_MS, TITLE_CUT_MS, MusicPlayer, type AudioBackend, type AudioId } from '../../src/audio/music';
import { CH1_SEQUENCES } from '../../src/ch1/script';
import { existsSync } from 'node:fs';
import { join } from 'node:path';

class MemStorage {
  data = new Map<string, string>();
  getItem(k: string) {
    return this.data.get(k) ?? null;
  }
  setItem(k: string, v: string) {
    this.data.set(k, v);
  }
  removeItem(k: string) {
    this.data.delete(k);
  }
}

interface FakeChannel {
  playing: boolean;
  level: number;
  rewinds: number;
  end: () => void;
}

function fakeBackend() {
  const channels = new Map<AudioId, FakeChannel>();
  let unlocks = 0;
  const backend: AudioBackend = {
    unlock: () => {
      unlocks++;
    },
    create: (id, _def, _loop, onEnded) => {
      const c: FakeChannel = { playing: false, level: 0, rewinds: 0, end: () => ((c.playing = false), onEnded()) };
      channels.set(id, c);
      return {
        play: () => (c.playing = true),
        pause: () => (c.playing = false),
        setLevel: (v) => (c.level = v),
        rewind: () => c.rewinds++,
      };
    },
  };
  return { backend, channels, unlocks: () => unlocks };
}

describe('music cues', () => {
  it('prologue: title/field 01, wolf at the door 04, showdown 06, ending 02', () => {
    expect(prologueCue({ scene: 'field', act: 1, story: null })).toBe('01');
    expect(prologueCue({ scene: 'field', act: 1, story: 'intro' })).toBe('01');
    expect(prologueCue({ scene: 'home', act: 1, story: 'act2' })).toBe('04');
    expect(prologueCue({ scene: 'home', act: 3, story: null })).toBe('04');
    expect(prologueCue({ scene: 'home', act: 3, story: 'act3' })).toBe('06');
    expect(prologueCue({ scene: 'home', act: 'done', story: 'act3' })).toBe('02');
  });

  it('chapter 1: map 03, rabbit 07, thatched 04, alley 05, wolf 06, ending 02', () => {
    expect(ch1Cue({ scene: 'duck_home', ended: false, story: 'home_intro' })).toBe('03');
    expect(ch1Cue({ scene: 'street', ended: false, story: null })).toBe('03');
    expect(ch1Cue({ scene: 'street', ended: false, story: 'street_offer' })).toBe('07');
    expect(ch1Cue({ scene: 'street', ended: false, story: 'street_alley_blocked' })).toBe('03');
    expect(ch1Cue({ scene: 'thatched', ended: false, story: 'thatched_brief' })).toBe('04');
    expect(ch1Cue({ scene: 'alley', ended: false, story: null })).toBe('05');
    expect(ch1Cue({ scene: 'alley', ended: false, story: 'alley_deliver' })).toBe('06');
    expect(ch1Cue({ scene: 'street', ended: true, story: 'street_pay' })).toBe('02');
    // every chapter-1 event maps to some track
    for (const id of Object.keys(CH1_SEQUENCES) as (keyof typeof CH1_SEQUENCES)[]) {
      expect(POOLS[ch1Cue({ scene: 'street', ended: false, story: id })]).toBeDefined();
    }
  });

  it('every track file exists under public/', () => {
    for (const def of [...Object.values(SONGS), ...Object.values(STINGS), ...Object.values(AMBIENTS)]) {
      expect(existsSync(join(__dirname, '../../public', def.file)), def.file).toBe(true);
    }
    expect(SONGS['02'].loop).toBe(false);
    for (const pool of Object.values(POOLS)) for (const id of pool) expect(SONGS[id]).toBeDefined();
  });
});

describe('MusicPlayer', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('waits for the first user interaction before loading or playing anything', () => {
    const f = fakeBackend();
    const m = new MusicPlayer(f.backend, new MemStorage());
    m.setCue('01');
    expect(f.channels.size).toBe(0);
    m.unlock();
    expect(f.unlocks()).toBe(1);
    expect(f.channels.get('01')?.playing).toBe(true);
    vi.advanceTimersByTime(FADE_MS + 100);
    expect(f.channels.get('01')?.level).toBe(1);
  });

  it('only loads a track when its scene needs it; a scene change fades the old one out over 5s, then starts the new one', () => {
    expect(SWITCH_FADE_MS).toBe(5_000);
    const f = fakeBackend();
    const m = new MusicPlayer(f.backend, null);
    m.unlock();
    m.setCue('03');
    vi.advanceTimersByTime(FADE_MS + 100);
    expect([...f.channels.keys()]).toEqual(['03']);
    m.setCue('05');
    const a = f.channels.get('03')!;
    vi.advanceTimersByTime(SWITCH_FADE_MS / 2);
    expect(a.playing).toBe(true);
    expect(a.level).toBeGreaterThan(0.3);
    expect(a.level).toBeLessThan(0.7);
    expect(f.channels.has('05')).toBe(false); // the next one waits for the fade-out
    vi.advanceTimersByTime(SWITCH_FADE_MS / 2 + 100);
    expect(a.playing).toBe(false);
    expect(a.level).toBe(0);
    const b = f.channels.get('05')!;
    expect(b.playing).toBe(true);
    expect(m.current).toBe('05');
    vi.advanceTimersByTime(FADE_MS + 100);
    expect(b.level).toBe(1);
  });

  it('coming back to the same scene during the fade-out keeps the same track going', () => {
    const f = fakeBackend();
    const m = new MusicPlayer(f.backend, null);
    m.unlock();
    m.setCue('03');
    vi.advanceTimersByTime(FADE_MS + 100);
    m.setCue('05');
    vi.advanceTimersByTime(2_000);
    m.setCue('03');
    vi.advanceTimersByTime(SWITCH_FADE_MS + FADE_MS);
    expect(m.current).toBe('03');
    expect(f.channels.get('03')!.level).toBe(1);
    expect(f.channels.get('03')!.rewinds).toBe(1);
    expect(f.channels.has('05')).toBe(false);
    // Hopping through several scenes during one fade-out lands on the last one only.
    m.setCue('05');
    vi.advanceTimersByTime(1_000);
    m.setCue('04');
    vi.advanceTimersByTime(1_000);
    m.setCue('06');
    vi.advanceTimersByTime(SWITCH_FADE_MS);
    expect(m.current).toBe('06');
    expect(f.channels.has('05')).toBe(false);
    expect(f.channels.has('04')).toBe(false);
  });

  it('the title reveal starts its music at once; the old track fades out over 1.5s meanwhile', () => {
    const f = fakeBackend();
    const m = new MusicPlayer(f.backend, null);
    m.unlock();
    m.setCue('06');
    vi.advanceTimersByTime(FADE_MS + 100);
    m.setCue('02');
    const title = f.channels.get('02')!;
    expect(title.playing).toBe(true);
    expect(title.level).toBe(1);
    expect(m.current).toBe('02');
    const old = f.channels.get('06')!;
    vi.advanceTimersByTime(TITLE_CUT_MS / 2);
    expect(old.level).toBeGreaterThan(0.3);
    expect(old.level).toBeLessThan(0.7);
    vi.advanceTimersByTime(TITLE_CUT_MS / 2 + 100);
    expect(old.playing).toBe(false);
  });

  it('turning music off fades out, persists, and is remembered next time', () => {
    const storage = new MemStorage();
    const f = fakeBackend();
    const m = new MusicPlayer(f.backend, storage);
    m.unlock();
    m.setCue('01');
    vi.advanceTimersByTime(FADE_MS + 100);
    m.setEnabled(false);
    expect(storage.getItem(MUSIC_KEY)).toBe('off');
    vi.advanceTimersByTime(FADE_MS + 100);
    expect(f.channels.get('01')!.playing).toBe(false);
    m.setCue('03');
    expect(f.channels.has('03')).toBe(false);

    const f2 = fakeBackend();
    const again = new MusicPlayer(f2.backend, storage);
    expect(again.isEnabled()).toBe(false);
    again.unlock();
    again.setCue('03');
    expect(f2.channels.size).toBe(0);
    again.setEnabled(true);
    expect(storage.getItem(MUSIC_KEY)).toBe('on');
    expect(f2.channels.get('03')?.playing).toBe(true);
  });

  it('the one-shot sting restarts from the top each time it is cued', () => {
    const f = fakeBackend();
    const m = new MusicPlayer(f.backend, null);
    m.unlock();
    m.setCue('02');
    vi.advanceTimersByTime(FADE_MS + 100);
    m.setCue('01');
    vi.advanceTimersByTime(SWITCH_FADE_MS + FADE_MS);
    m.setCue('02');
    vi.advanceTimersByTime(SWITCH_FADE_MS + 100);
    expect(f.channels.get('02')!.rewinds).toBe(2);
  });

  it('pauses while the tab is hidden', () => {
    const f = fakeBackend();
    const m = new MusicPlayer(f.backend, null);
    m.unlock();
    m.setCue('07');
    m.setHidden(true);
    expect(f.channels.get('07')!.playing).toBe(false);
    m.setHidden(false);
    expect(f.channels.get('07')!.playing).toBe(true);
  });

  it('a sting ducks the scene music, then the scene music comes back where it was', () => {
    const f = fakeBackend();
    const m = new MusicPlayer(f.backend, null);
    m.unlock();
    m.setCue('04');
    vi.advanceTimersByTime(FADE_MS + 100);
    m.playSting('11');
    const bgm = f.channels.get('04')!;
    const sting = f.channels.get('11')!;
    expect(sting.playing).toBe(true);
    expect(sting.level).toBe(1);
    vi.advanceTimersByTime(DUCK_MS + 100);
    expect(bgm.playing).toBe(false);
    expect(m.current).toBe(null);
    sting.end();
    expect(m.currentSting).toBe(null);
    expect(bgm.playing).toBe(true);
    vi.advanceTimersByTime(FADE_MS + 100);
    expect(bgm.level).toBe(1);
    expect(bgm.rewinds).toBe(1); // rewound once when first picked; resumes after the sting, not restart
  });

  it('stings respect the toggle, can be cut short, and give way to the ending title', () => {
    const f = fakeBackend();
    const m = new MusicPlayer(f.backend, null);
    m.playSting('09'); // before any interaction: nothing
    expect(f.channels.size).toBe(0);
    m.unlock();
    m.setCue('05');
    m.playSting('09');
    m.stopSting();
    expect(f.channels.get('09')!.playing).toBe(false);
    expect(m.current).toBe('05');
    m.playSting('10');
    m.setCue('02');
    expect(f.channels.get('10')!.playing).toBe(false);
    expect(m.current).toBe('02');
    m.setEnabled(false);
    m.playSting('12');
    expect(f.channels.has('12')).toBe(false);
  });
});

describe('MusicPlayer rotation', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  /** 把当前曲子放完（含 plays 次重复）。 */
  const finish = (f: ReturnType<typeof fakeBackend>, m: MusicPlayer) => {
    const id = m.current!;
    for (let i = 0; i < ((SONGS[id] as { plays?: number }).plays ?? 1); i++) f.channels.get(id)!.end();
  };

  it('chapter 1 ambience: quiet indoors, wind outside, water under the bridge', () => {
    expect(ch1Ambient('duck_home')).toBe(null);
    expect(ch1Ambient('street')).toBe('wind');
    expect(ch1Ambient('bridge')).toBe('river');
  });

  it('starts with the theme, then a 10s gap with ambience only, then a different track', () => {
    expect(GAP_MS).toBe(10_000);
    const f = fakeBackend();
    const m = new MusicPlayer(f.backend, null, () => 0.99);
    m.unlock();
    m.setCue('03', 'wind');
    vi.advanceTimersByTime(FADE_MS + 100);
    expect(m.current).toBe('03');
    expect(f.channels.has('ambient:wind')).toBe(false);
    finish(f, m);
    expect(m.inGap).toBe(true);
    expect(m.current).toBe(null);
    expect(m.currentAmbient).toBe('wind');
    vi.advanceTimersByTime(GAP_MS - 100);
    expect(f.channels.get('ambient:wind')!.level).toBe(1);
    vi.advanceTimersByTime(200);
    expect(m.inGap).toBe(false);
    expect(m.current).toBe('na-village');
    expect(f.channels.get('na-village')!.rewinds).toBe(1);
    vi.advanceTimersByTime(FADE_MS + 100);
    expect(f.channels.get('ambient:wind')!.playing).toBe(false);
  });

  it('never plays the same track twice in a row', () => {
    const f = fakeBackend();
    let r = 0;
    const m = new MusicPlayer(f.backend, null, () => (r = (r + 0.37) % 1));
    m.unlock();
    m.setCue('07');
    const seen: string[] = [m.current!];
    for (let i = 0; i < 20; i++) {
      finish(f, m);
      vi.advanceTimersByTime(GAP_MS + FADE_MS);
      seen.push(m.current!);
    }
    for (let i = 1; i < seen.length; i++) expect(seen[i]).not.toBe(seen[i - 1]);
    expect(new Set(seen)).toEqual(new Set(POOLS['07']));
  });

  it('short tracks repeat their set number of plays before the gap', () => {
    const f = fakeBackend();
    const m = new MusicPlayer(f.backend, null, () => 0);
    m.unlock();
    m.setCue('05');
    finish(f, m);
    vi.advanceTimersByTime(GAP_MS + 100);
    expect(m.current).toBe('na-tension');
    const ch = f.channels.get('na-tension')!;
    ch.end();
    ch.end();
    expect(m.inGap).toBe(false);
    expect(ch.playing).toBe(true);
    ch.end();
    expect(m.inGap).toBe(true);
  });

  it('prologue: the title theme keeps looping from the start screen through the field, no gap, no other track', () => {
    const f = fakeBackend();
    const m = new MusicPlayer(f.backend, null, () => 0.5);
    m.unlock();
    m.setCue('01'); // 开始画面
    m.setCue('01', 'wind'); // 进入序章田野
    const ch = f.channels.get('01')!;
    expect(ch.rewinds).toBe(1);
    for (let i = 0; i < 10; i++) {
      ch.end();
      expect(m.inGap).toBe(false);
      expect(m.current).toBe('01');
      expect(ch.playing).toBe(true);
    }
    vi.advanceTimersByTime(GAP_MS * 3);
    expect(m.current).toBe('01');
    expect(f.channels.has('ambient:wind')).toBe(false);
    m.setCue('04', 'wind'); // 回家碰见狼
    vi.advanceTimersByTime(SWITCH_FADE_MS + FADE_MS + 200);
    expect(m.current).toBe('04');
  });

  it('the ending title plays once with no gap or follow-up', () => {
    const f = fakeBackend();
    const m = new MusicPlayer(f.backend, null);
    m.unlock();
    m.setCue('02', 'wind');
    f.channels.get('02')!.end();
    expect(m.inGap).toBe(false);
    vi.advanceTimersByTime(GAP_MS * 2);
    expect(f.channels.has('ambient:wind')).toBe(false);
  });

  it('leaving the scene during a gap cancels it', () => {
    const f = fakeBackend();
    const m = new MusicPlayer(f.backend, null);
    m.unlock();
    m.setCue('03', 'wind');
    finish(f, m);
    m.setCue('04', null);
    expect(m.inGap).toBe(false);
    expect(m.current).toBe('04');
    vi.advanceTimersByTime(GAP_MS + FADE_MS);
    expect(m.current).toBe('04');
    expect(m.currentAmbient).toBe(null);
  });
});

describe('story stings', () => {
  const stingsIn = (seq: readonly { k: string }[]): string[] => {
    const out: string[] = [];
    const walk = (s: readonly any[]) => {
      for (const step of s) {
        if (step.k === 'sting') out.push(step.id);
        if (step.k === 'choice') step.options.forEach((o: any) => walk(o.then));
        if (step.k === 'ifFlag') [step.then, step.else ?? []].forEach(walk);
      }
    };
    walk(seq);
    return out;
  };
  it('the twist, the clue and the payday each have their cue', () => {
    expect(stingsIn(PROLOGUE_SEQUENCES.act3)).toEqual(['12']);
    expect(stingsIn(CH1_SEQUENCES.thatched_brief)).toEqual(['11']);
    expect(stingsIn(CH1_SEQUENCES.street_pay)).toEqual(['10']);
  });
});
