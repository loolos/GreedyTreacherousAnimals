import { expect, test, type Page } from './fixtures';
import { applyBrawl, startBrawl, type BrawlCommand } from '../../src/ch1/brawl';
import { applyCh1, brawlSetup, newCh1Game, patrolsOf, type Ch1State } from '../../src/ch1/rules';
import { solveBrawl, stallBrawl } from '../unit/brawlSolver';
import { shot } from './helpers';

const dialogue = (page: Page) => page.getByTestId('dialogue');
const player = (page: Page) => page.getByTestId('token-player');

/** Click through dialogue until a choice shows or the game is idle. */
async function skip(page: Page) {
  for (let i = 0; i < 300; i++) {
    if (await page.getByTestId('choices').isVisible()) return;
    if (await page.getByTestId('ch1-end').isVisible()) return;
    if (await page.getByTestId('hp').isVisible()) return; // a fight has started
    if ((await page.getByTestId('game').getAttribute('data-busy')) !== 'true') return;
    if (await dialogue(page).isVisible()) await page.keyboard.press('Enter');
    await page.waitForTimeout(60);
  }
  throw new Error('dialogue never finished');
}

/** Taps a tile like a player would; the town scrolls, so the tile may be off screen (the tap still lands on it). */
/** Clicks through dialogue until `who` is speaking. */
async function advanceTo(page: Page, who: string) {
  for (let i = 0; i < 40; i++) {
    if ((await dialogue(page).getAttribute('data-speaker')) === who) return;
    await page.keyboard.press('Enter');
    await page.waitForTimeout(80);
  }
  throw new Error(`${who} never spoke`);
}

async function walkTo(page: Page, x: number, y: number) {
  const t = page.locator(`.tile[data-tile="${x},${y}"]`);
  const box = await t.boundingBox();
  if (!box) throw new Error(`no tile ${x},${y}`);
  await t.dispatchEvent('click', { clientX: box.x + box.width / 2, clientY: box.y + box.height / 2 });
}

async function expectAt(page: Page, x: number, y: number) {
  await expect(player(page)).toHaveAttribute('data-x', String(x), { timeout: 8000 });
  await expect(player(page)).toHaveAttribute('data-y', String(y));
}

/** Moves that cross the alley unseen from its entrance to the wolf (BFS over position × time). */
function alleySolution(): ('up' | 'down' | 'left' | 'right' | 'wait')[] {
  const s0: Ch1State = {
    ...newCh1Game(),
    scene: 'alley',
    pos: { x: 5, y: 1 },
    facing: 'down',
    flags: { 'ch1.intro_seen': 'yes', 'ch1.debt_seen': 'yes', 'ch1.alley_seen': 'yes', 'job.goods_01': 'accepted' },
    items: ['goods'],
  };
  const key = (s: Ch1State) => `${s.pos.x},${s.pos.y},${s.tick % 60}`;
  const seen = new Set([key(s0)]);
  const queue: { s: Ch1State; moves: ('up' | 'down' | 'left' | 'right' | 'wait')[] }[] = [{ s: s0, moves: [] }];
  while (queue.length) {
    const { s, moves } = queue.shift()!;
    for (const m of ['wait', 'up', 'down', 'left', 'right'] as const) {
      const r = applyCh1(s, m === 'wait' ? { type: 'wait' } : { type: 'step', dir: m });
      if (r.effects.some((e) => e.type === 'caught' || e.type === 'sceneChanged' || e.type === 'bumped')) continue;
      if (r.effects.some((e) => e.type === 'story' && e.id === 'alley_deliver')) return [...moves, m];
      if (seen.has(key(r.state))) continue;
      seen.add(key(r.state));
      queue.push({ s: r.state, moves: [...moves, m] });
    }
  }
  throw new Error('no solution');
}

type Move = 'up' | 'down' | 'left' | 'right' | 'wait';

/** Moves through a stealth area unseen until `done` holds (BFS over position × time). */
function stealthMoves(s0: Ch1State, done: (s: Ch1State) => boolean): Move[] {
  const key = (s: Ch1State) => `${s.pos.x},${s.pos.y},${s.tick % 240}`;
  const seen = new Set([key(s0)]);
  const queue: { s: Ch1State; moves: Move[] }[] = [{ s: s0, moves: [] }];
  while (queue.length) {
    const { s, moves } = queue.shift()!;
    for (const m of ['wait', 'up', 'down', 'left', 'right'] as const) {
      const r = applyCh1(s, m === 'wait' ? { type: 'wait' } : { type: 'step', dir: m });
      if (r.effects.some((e) => e.type === 'caught' || e.type === 'sceneChanged' || e.type === 'bumped' || e.type === 'story')) continue;
      if (done(r.state)) return [...moves, m];
      if (seen.has(key(r.state))) continue;
      seen.add(key(r.state));
      queue.push({ s: r.state, moves: [...moves, m] });
    }
  }
  throw new Error('no solution');
}

/** Tails 老三 from the 猪家 gate on the night of day 2 to the North Street window, after he has gone in. */
function nightSolution(seed: string | undefined): Move[] {
  const s0: Ch1State = {
    ...newCh1Game(),
    scene: 'street',
    pos: { x: 20, y: 7 },
    facing: 'up',
    flags: {
      'ch1.intro_seen': 'yes', 'ch1.debt_seen': 'yes', 'ch1.case_accepted': 'yes', 'ch1.day': '2',
      'ch1.d2.met_lady': 'yes', 'ch1.d2.third_confronted': 'yes', 'ch1.d2.night': 'yes', 'ch1.d2.night_seen': 'yes',
      ...(seed ? { 'ch1.d2.tail_seed': seed } : {}),
    },
  };
  return stealthMoves(s0, (s) => s.pos.x === 21 && s.pos.y === 2 && patrolsOf(s).length === 0);
}

/** The saved game (in the yard the save is the retry checkpoint, which the break-ins move forward). */
async function savedGame(page: Page): Promise<Ch1State> {
  return page.evaluate(() => JSON.parse(localStorage.getItem('gta.ch1.save')!).state as Ch1State);
}

async function playMoves(page: Page, moves: Move[]) {
  for (const m of moves) {
    const before = await page.getByTestId('map').getAttribute('data-tick');
    await page.keyboard.press(KEYS[m]);
    await expect(page.getByTestId('map')).not.toHaveAttribute('data-tick', before ?? '', { timeout: 3000 });
    await page.waitForTimeout(200);
  }
  await expect(page.getByTestId('fail')).toBeHidden();
}

const KEYS = { up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight', wait: 'q' } as const;

/** Plays a fight from its known starting state with the solver's moves. */
async function fight(page: Page, game: Ch1State, id: 'wolf_alley' | 'bridge' | 'weasel_yard') {
  const moves = solveBrawl(startBrawl(brawlSetup(game, id)));
  if (!moves) throw new Error('fight not solvable');
  await expect(page.getByTestId('hp')).toBeVisible({ timeout: 8000 });
  // The save's first fight opens with the how-to popup.
  const tutorial = page.getByTestId('brawl-tutorial');
  if (await tutorial.isVisible()) {
    await shot(page, 'ch1-brawl-tutorial');
    await page.getByTestId('brawl-tutorial-ok').click();
  }
  for (const m of moves as BrawlCommand[]) {
    const before = await page.getByTestId('map').getAttribute('data-beat');
    await page.keyboard.press(m.type === 'wait' ? 'q' : m.type === 'step' ? KEYS[m.dir] : 'q');
    await expect(page.getByTestId('map')).not.toHaveAttribute('data-beat', before ?? '', { timeout: 3000 });
  }
  await expect(page.getByTestId('hp')).toBeHidden({ timeout: 8000 });
  return (moves as BrawlCommand[]).reduce((b, m) => applyBrawl(b, m).state, startBrawl(brawlSetup(game, id)));
}

test('chapter 1 day 1: opening, the job, getting caught, retry, delivery, the brothers and bed', async ({ page }) => {
  await page.goto('./?chapter=1');
  await page.evaluate(() => localStorage.clear());
  await page.reload();

  // 0. The chapter's title card on black.
  await expect(page.getByTestId('ch1-title-card')).toContainText('谁怕大坏狼');
  await page.waitForTimeout(900);
  await shot(page, 'ch1-00-title');
  // 1. Home: intro, roommate relays the message.
  await expect(dialogue(page).getByTestId('dialogue-text')).toHaveText('镇子北街上，一间兼作侦探事务所的出租屋。上午十点，侦探还没起床。');
  // 「跳过」 runs through the whole talk at once.
  await page.getByTestId('dialogue-skip').click();
  await expect(dialogue(page)).toBeHidden({ timeout: 8000 });
  await expect(page.getByTestId('hint')).toHaveText('出门，去茅草屋找猪老大。');
  await shot(page, 'ch1-01-home');

  // 2. Street: the rabbit asks for her money, then offers the job.
  await walkTo(page, 4, 7);
  await expect(page.getByTestId('map')).toHaveAttribute('data-scene', 'street', { timeout: 8000 });
  await expect(dialogue(page)).toHaveAttribute('data-speaker', 'rabbit_mother');
  await skip(page);
  // 有活可接的人头顶是黄色「！」。
  await expect(page.getByTestId('quest-rabbit')).toHaveAttribute('data-mark', '!');
  await shot(page, 'ch1-01b-quest-mark');
  await walkTo(page, 9, 2); // tap the rabbit: walk to her counter and talk
  await expect(dialogue(page)).toBeVisible({ timeout: 8000 });
  // Skipping stops at the choice, with her question still on screen.
  await page.getByTestId('dialogue-skip').click();
  await expect(page.getByTestId('choices')).toBeVisible();
  await expect(dialogue(page)).toBeVisible();
  await shot(page, 'ch1-02-offer');
  await page.getByTestId('choice-0').click();
  await skip(page);
  await expect(page.getByTestId('quest-rabbit')).toHaveCount(0);
  await page.getByTestId('pocket').click();
  await expect(page.getByTestId('item-goods')).toContainText('致幻胡萝卜');
  await page.getByTestId('pocket').click();

  // 3. Alley: walk straight into a badger's sight → task failed → retry.
  await walkTo(page, 9, 16);
  await expectAt(page, 9, 16);
  await page.keyboard.press('ArrowDown');
  await expect(page.getByTestId('map')).toHaveAttribute('data-scene', 'alley', { timeout: 8000 });
  await skip(page);
  await expect(page.getByTestId('vision').first()).toBeVisible();
  for (let i = 0; i < 6 && !(await page.getByTestId('fail').isVisible()); i++) {
    await page.keyboard.press('ArrowDown');
    await page.waitForTimeout(260);
  }
  await expect(page.getByTestId('fail')).toBeVisible();
  await shot(page, 'ch1-03-caught');
  await page.getByTestId('retry').click();
  await expect(page.getByTestId('fail')).toBeHidden();
  await expectAt(page, 5, 1);
  await expect(page.getByTestId('map')).toHaveAttribute('data-tick', '0');

  // 4. Cross unseen, deliver, beat the wolf for the money.
  for (const m of alleySolution()) {
    const before = await page.getByTestId('map').getAttribute('data-tick');
    await page.keyboard.press(KEYS[m]);
    if ((await page.getByTestId('game').getAttribute('data-busy')) === 'true') break;
    await expect(page.getByTestId('map')).not.toHaveAttribute('data-tick', before ?? '', { timeout: 3000 });
    await page.waitForTimeout(200);
  }
  await expect(page.getByTestId('fail')).toBeHidden();
  // First the temptation to skim one from the package: leave it sealed.
  await expect(dialogue(page)).toHaveAttribute('data-speaker', 'duck_detective');
  await skip(page);
  await page.getByTestId('choice-0').click();
  await expect(dialogue(page)).toHaveAttribute('data-speaker', 'wolf');
  await skip(page);
  await page.getByTestId('choice-1').click();
  await skip(page);
  // 「揍他一顿」 is a short tutorial fight.
  const x = Number(await player(page).getAttribute('data-x'));
  const y = Number(await player(page).getAttribute('data-y'));
  await shot(page, 'ch1-03b-fight');
  await fight(page, { ...newCh1Game(), scene: 'alley', pos: { x, y } }, 'wolf_alley');
  await skip(page);
  await expect(page.getByTestId('hint')).toHaveText('把货款交给兔妈妈。');

  // 5. Back to the rabbit: paid 20.
  await walkTo(page, 5, 0);
  await expect(page.getByTestId('map')).toHaveAttribute('data-scene', 'street', { timeout: 15000 });
  await walkTo(page, 9, 3);
  await expect(dialogue(page)).toBeVisible({ timeout: 8000 });
  await skip(page);
  await expect(page.getByTestId('acorns')).toContainText('25');

  // 6. Thatched house: the case.
  await walkTo(page, 20, 8);
  await expect(page.getByTestId('map')).toHaveAttribute('data-scene', 'thatched', { timeout: 15000 });
  await expect(dialogue(page)).toBeHidden(); // 猪老大's job starts only when he is talked to
  await walkTo(page, 4, 5);
  await expect(dialogue(page)).toBeVisible({ timeout: 8000 });
  await skip(page);
  await expect(page.getByTestId('hint')).toHaveText('猪家宅地里，木头屋找猪老二，砖头屋找猪老三。');

  // 7. Same yard: 老二, then 老三 (decline the errand for now).
  await walkTo(page, 10, 3);
  await expect(dialogue(page)).toHaveAttribute('data-speaker', 'narration', { timeout: 8000 });
  await skip(page);
  await walkTo(page, 17, 3);
  await expect(dialogue(page)).toBeVisible({ timeout: 8000 });
  await skip(page);
  await expect(page.getByTestId('choices')).toBeVisible();
  await shot(page, 'ch1-04-third');
  await page.getByTestId('choice-1').click();
  await skip(page);
  await expect(page.getByTestId('hint')).toHaveText(/回家睡/);

  // 8. Home to bed: day 1 ends.
  await walkTo(page, 9, 8);
  await expect(page.getByTestId('map')).toHaveAttribute('data-scene', 'street', { timeout: 15000 });
  await walkTo(page, 3, 3);
  await expect(page.getByTestId('map')).toHaveAttribute('data-scene', 'duck_home', { timeout: 15000 });
  await walkTo(page, 1, 1);
  await expect(dialogue(page)).toBeVisible({ timeout: 8000 });
  await skip(page);
  await page.getByTestId('choice-0').click();
  await skip(page);
  // Day 2 starts at home.
  await expect(page.getByTestId('map')).toHaveAttribute('data-scene', 'duck_home', { timeout: 8000 });
  await expect(page.getByTestId('hint')).toHaveText('猪家宅地那边有人在吵架，去看看。');
  await expect(page.getByTestId('ch1-end')).toBeHidden();
});

test('day 2: the wolf\'s scene, asking around, the lady in the North Street house, 老三, bed', async ({ page }) => {
  await page.goto('./?chapter=1');
  const state: Ch1State = {
    ...newCh1Game(),
    scene: 'street',
    pos: { x: 3, y: 4 },
    facing: 'down',
    flags: {
      'ch1.intro_seen': 'yes', 'ch1.debt_seen': 'yes', 'ch1.case_accepted': 'yes',
      'ch1.met_second': 'yes', 'ch1.met_third': 'yes', 'job.errand_01': 'offered', 'ch1.day': '2',
      'job.goods_01': 'done', 'job.goods_01.collect': 'threat',
    },
  };
  await page.evaluate((s) => {
    localStorage.clear();
    localStorage.setItem('gta.ch1.save', JSON.stringify({ schemaVersion: 2, savedAt: new Date().toISOString(), state: s }));
  }, state);
  await page.reload();

  // The 猪家 yard: the wolf is being thrown out.
  await walkTo(page, 20, 8);
  await expect(page.getByTestId('map')).toHaveAttribute('data-scene', 'thatched', { timeout: 15000 });
  await expect(dialogue(page)).toHaveAttribute('data-speaker', 'narration', { timeout: 8000 });
  await advanceTo(page, 'wolf');
  await shot(page, 'ch1-09-d2-wolf');
  // All three brothers stand together against him.
  await advanceTo(page, 'pig_second');
  await shot(page, 'ch1-09b-d2-lineup');
  await skip(page);
  await expect(page.getByTestId('hint')).toHaveText('到镇上多找人聊聊，看能打听到什么线索。');

  // The pigeon knows the lady came to the brick house.
  await walkTo(page, 9, 8);
  await expect(page.getByTestId('map')).toHaveAttribute('data-scene', 'street', { timeout: 15000 });
  await walkTo(page, 17, 6);
  await expect(dialogue(page)).toHaveAttribute('data-speaker', 'pigeon', { timeout: 8000 });
  await skip(page);
  await expect(page.getByTestId('hint')).toHaveText('有点眉目了。再多问几个人，对一对说法。');
  // The boar saw her heading to the North Street house the nights after the old man died.
  await walkTo(page, 14, 6);
  await expect(dialogue(page)).toBeVisible({ timeout: 8000 });
  await skip(page);
  await expect(page.getByTestId('hint')).toHaveText('去北街看看那栋小楼。');
  await walkTo(page, 18, 3);
  await expect(dialogue(page)).toBeVisible({ timeout: 8000 });
  await advanceTo(page, 'woman');
  await shot(page, 'ch1-10-d2-lady');
  await skip(page);
  await expect(page.getByTestId('hint')).toHaveText('回猪家宅地，找猪老三问个明白。');

  // 老三 finally loses his calm.
  await walkTo(page, 20, 8);
  await expect(page.getByTestId('map')).toHaveAttribute('data-scene', 'thatched', { timeout: 15000 });
  await walkTo(page, 17, 3);
  await expect(dialogue(page)).toBeVisible({ timeout: 8000 });
  await skip(page);
  // Night falls: back to the North Street house, past the night watch.
  await expect(page.getByTestId('hint')).toHaveText('天黑了。老三溜出了院子：跟上他，别被他发现。');
  await expect(page.getByTestId('tint')).toHaveAttribute('data-night', 'yes');
  await walkTo(page, 9, 8);
  await expect(page.getByTestId('map')).toHaveAttribute('data-scene', 'street', { timeout: 15000 });
  await expect(dialogue(page)).toBeVisible({ timeout: 8000 });
  await skip(page);
  await expect(page.getByTestId('vision').first()).toBeVisible();
  await shot(page, 'ch1-12-night');
  // 老三's walk is drawn fresh each attempt: solve for the one this game drew.
  await playMoves(page, nightSolution((await savedGame(page)).flags['ch1.d2.tail_seed']));
  await expectAt(page, 21, 2);
  await page.keyboard.press('Enter');
  await expect(dialogue(page)).toBeVisible({ timeout: 8000 });
  await advanceTo(page, 'woman');
  await shot(page, 'ch1-13-window');
  await skip(page);
  await expect(page.getByTestId('hint')).toHaveText('还早。可以回猪家院子：趁老二睡着摸进木头屋翻一翻，或者翻砖头屋最左边的书房窗户，看看老三藏了什么。不然就回家睡觉。');

  // The case notes in the menu collect every clue so far.
  await page.getByTestId('menu-button').click();
  await page.getByTestId('menu-notes').click();
  await expect(page.getByTestId('notes').locator('li')).toHaveCount(9);
  await expect(page.getByTestId('notes')).toContainText('北街小楼里的小姐始终没开门');
  await expect(page.getByTestId('notes')).toContainText('夜里在北街小楼窗下偷听到');
  await shot(page, 'ch1-11-notes');
  await page.getByTestId('notes-back').click();
  await page.getByTestId('menu-resume').click();

  // Home to bed without the jewelry: day 3 starts, and it has to be bought from 老二.
  await walkTo(page, 3, 3);
  await expect(page.getByTestId('map')).toHaveAttribute('data-scene', 'duck_home', { timeout: 15000 });
  await walkTo(page, 1, 1);
  await expect(dialogue(page)).toBeVisible({ timeout: 8000 });
  await skip(page);
  await page.getByTestId('choice-0').click();
  await skip(page);
  await expect(page.getByTestId('hint')).toHaveText('去猪家宅地的木头屋，找老二把首饰要回来。');
  await expect(page.getByTestId('ch1-end')).toBeHidden();
});

test('night of day 2 and day 3: steal the jewelry, the study, hand it over, report, the wolf and the IOU', async ({ page }) => {
  await page.goto('./?chapter=1');
  const state: Ch1State = {
    ...newCh1Game(),
    scene: 'thatched',
    pos: { x: 9, y: 7 },
    facing: 'up',
    flags: {
      'ch1.intro_seen': 'yes', 'ch1.debt_seen': 'yes', 'ch1.case_accepted': 'yes',
      'ch1.met_second': 'yes', 'ch1.met_third': 'yes', 'job.errand_01': 'offered', 'ch1.day': '2',
      'job.goods_01': 'done', 'job.goods_01.collect': 'threat',
      'ch1.d2.wolf_scene': 'yes', 'ch1.d2.met_lady': 'yes', 'ch1.d2.third_confronted': 'yes', 'ch1.clue.will_forced': 'yes',
      'ch1.clue.death_mistake': 'yes', 'ch1.d2.night': 'yes', 'ch1.d2.night_seen': 'yes', 'ch1.d2.overheard': 'yes',
      'ch1.d2.lady_deal': 'offered', 'ch1.d2.yard_seen': 'yes', 'ch1.d2.study_third_in': 'yes',
    },
  };
  await page.evaluate((s) => {
    localStorage.clear();
    localStorage.setItem('gta.ch1.save', JSON.stringify({ schemaVersion: 2, savedAt: new Date().toISOString(), state: s }));
  }, state);
  await page.reload();
  await expect(page.getByTestId('tint')).toHaveAttribute('data-night', 'yes');

  // 老三 is pacing the yard: sneak to 老二's wood house; the shoebox under the bed.
  await expect(page.getByTestId('vision').first()).toBeVisible();
  await shot(page, 'ch1-18-yard');
  await playMoves(page, stealthMoves(state, (s) => s.pos.x === 11 && s.pos.y === 3));
  await expectAt(page, 11, 3);
  await page.keyboard.press('Enter');
  await expect(dialogue(page)).toBeVisible({ timeout: 8000 });
  await skip(page);
  // Inside: nobody on watch, 老二 sound asleep. The shoebox, then the ledger, then out the south door.
  await expect(page.getByTestId('map')).toHaveAttribute('data-scene', 'woodroom', { timeout: 15000 });
  await expect(page.getByTestId('vision')).toHaveCount(0);
  for (const [x, y] of [[2, 2], [8, 4]] as const) {
    await walkTo(page, x, y);
    await expect(dialogue(page)).toBeVisible({ timeout: 8000 });
    if (x === 8) await shot(page, 'ch1-18b-woodroom');
    await skip(page);
  }
  await expect(page.getByTestId('hint')).toHaveText('木头屋翻完了。从南边的门出去。');
  await walkTo(page, 4, 5);
  await expectAt(page, 4, 5);
  await page.keyboard.press('ArrowDown');
  await expect(page.getByTestId('map')).toHaveAttribute('data-scene', 'thatched', { timeout: 15000 });
  await expectAt(page, 11, 3);
  // The study is still to do, so no bed yet.
  await expect(page.getByTestId('hint')).toHaveText('老三在院子里踱步。别走进他面前的黄色格子，趁他走远再摸到木头屋门口或砖屋的书房窗下。');

  // 老三's study: climb in through the window; he comes in after the duck. Desk, photo, wastebasket.
  await playMoves(page, stealthMoves(await savedGame(page), (s) => s.pos.x === 15 && s.pos.y === 3));
  await expectAt(page, 15, 3);
  await page.keyboard.press('Enter');
  await expect(dialogue(page)).toBeVisible({ timeout: 8000 });
  await skip(page);
  await expect(page.getByTestId('map')).toHaveAttribute('data-scene', 'study', { timeout: 15000 });
  const clear = (s: Ch1State) => patrolsOf(s).every((p) => Math.abs(p.pos.x - s.pos.x) + Math.abs(p.pos.y - s.pos.y) > 1);
  for (const [x, y] of [[8, 2], [5, 1], [2, 6]] as const) {
    // Right after climbing in, the save may still be the yard: the duck is at the window, turn 0.
    const g = await savedGame(page);
    const from: Ch1State =
      g.scene === 'study' ? g : { ...g, scene: 'study', pos: { x: 1, y: 3 }, facing: 'right', tick: 0, flags: { ...g.flags, 'ch1.d2.study_entered': 'yes' } };
    await playMoves(page, stealthMoves(from, (s) => s.pos.x === x && s.pos.y === y && clear(s)));
    if (x === 8) await shot(page, 'ch1-19-study');
    await page.keyboard.press('Enter');
    await expect(dialogue(page)).toBeVisible({ timeout: 8000 });
    if (x === 5) {
      // The family photo, and what is written on its back.
      for (let i = 0; i < 40 && !(await page.getByTestId('cg').isVisible()); i++) {
        await page.keyboard.press('Enter');
        await page.waitForTimeout(120);
      }
      await expect(page.getByTestId('cg')).toHaveAttribute('data-asset', 'ch1.pig_family_photo');
      await shot(page, 'ch1-15-photo');
    }
    await skip(page);
  }
  await expect(page.getByTestId('hint')).toHaveText('书房都翻遍了。趁老三没注意，从西边的窗户出去。');
  await playMoves(page, stealthMoves(await savedGame(page), (s) => s.pos.x === 1 && s.pos.y === 3));
  await page.keyboard.press('ArrowLeft');
  await expect(page.getByTestId('map')).toHaveAttribute('data-scene', 'thatched', { timeout: 15000 });
  await expect(page.getByTestId('hint')).toHaveText(/回家睡/);

  // Out of the yard (老三 is indoors now, so just walk), bed, then day 3.
  await walkTo(page, 9, 7);
  await expectAt(page, 9, 7);
  await page.keyboard.press('ArrowDown');
  await expect(page.getByTestId('map')).toHaveAttribute('data-scene', 'street', { timeout: 15000 });
  await walkTo(page, 3, 3);
  await expect(page.getByTestId('map')).toHaveAttribute('data-scene', 'duck_home', { timeout: 15000 });
  await walkTo(page, 1, 1);
  await expect(dialogue(page)).toBeVisible({ timeout: 8000 });
  await skip(page);
  await page.getByTestId('choice-0').click();
  await skip(page);
  await expect(page.getByTestId('hint')).toHaveText('把首饰送到北街小楼，交给那位小姐。');
  await expect(page.getByTestId('tint')).not.toHaveAttribute('data-night', 'yes');

  // The lady takes the jewelry, tells two secrets and leaves.
  await walkTo(page, 4, 7);
  await expect(page.getByTestId('map')).toHaveAttribute('data-scene', 'street', { timeout: 15000 });
  await walkTo(page, 18, 4);
  await expectAt(page, 18, 4);
  await page.keyboard.press('Enter');
  await expect(dialogue(page)).toBeVisible({ timeout: 8000 });
  // The duck could keep one earring back: hand it all over.
  await skip(page);
  await page.getByTestId('choice-0').click();
  // Only a silhouette until the jewelry is in her hands; then she opens the door and shows herself.
  await expect(dialogue(page)).toHaveAttribute('data-speaker', 'woman');
  await advanceTo(page, 'cat_lady');
  await expect(dialogue(page).locator('img')).toBeVisible();
  await page.waitForTimeout(700);
  await shot(page, 'ch1-17-cat-lady');
  // Handing it over, she recalls the night the old man brought her the jewelry box.
  for (let i = 0; i < 40 && !(await page.getByTestId('cg').isVisible()); i++) {
    await page.keyboard.press('Enter');
    await page.waitForTimeout(120);
  }
  await expect(page.getByTestId('cg')).toHaveAttribute('data-asset', 'ch1.flashback_jewelry');
  await expect(dialogue(page)).toBeVisible();
  await shot(page, 'ch1-14-jewelry');
  await skip(page);
  await expect(page.getByTestId('hint')).toHaveText(/向猪老大汇报/);

  // The report, then the wolf.
  await walkTo(page, 20, 8);
  await expect(page.getByTestId('map')).toHaveAttribute('data-scene', 'thatched', { timeout: 15000 });
  await walkTo(page, 4, 4);
  await expectAt(page, 4, 4);
  await page.keyboard.press('Enter');
  await expect(dialogue(page)).toBeVisible({ timeout: 8000 });
  await skip(page);
  await expect(page.getByTestId('choices')).toBeVisible();
  await page.getByTestId('choice-0').click();
  await advanceTo(page, 'wolf');
  await shot(page, 'ch1-16-wolf');
  // After the screen goes black, the duck's closing narration is still readable over it.
  for (let i = 0; i < 80 && !((await dialogue(page).getByTestId('dialogue-text').textContent().catch(() => '')) ?? '').includes('房租'); i++) {
    await page.keyboard.press('Enter');
    await page.waitForTimeout(150);
  }
  await expect(dialogue(page)).toBeVisible();
  await expect(dialogue(page).getByTestId('dialogue-text')).toContainText('房租');
  await page.waitForTimeout(1500);
  await shot(page, 'ch1-05b-closing');
  await skip(page);
  // The main story is over, but the duck can still walk around: the wolf has his IOU and means to sue.
  await expect(page.getByTestId('ch1-end')).toBeHidden();
  await expect(page.getByTestId('hint')).toHaveText(/主线结束了/);
  // The wolf waits out in town now, not in the 猪家 yard.
  await walkTo(page, 9, 8);
  await expect(page.getByTestId('map')).toHaveAttribute('data-scene', 'street', { timeout: 15000 });
  await walkTo(page, 4, 7);
  await expectAt(page, 4, 7);
  await page.keyboard.press('Enter');
  await expect(dialogue(page)).toHaveAttribute('data-speaker', 'wolf', { timeout: 8000 });
  await expect(dialogue(page).getByTestId('dialogue-text')).toContainText('状子');
  await shot(page, 'ch1-05c-epilogue');
  await skip(page);
  // Home to bed: only now does the chapter end.
  await walkTo(page, 3, 3);
  await expect(page.getByTestId('map')).toHaveAttribute('data-scene', 'duck_home', { timeout: 15000 });
  await walkTo(page, 1, 1);
  await expect(dialogue(page)).toBeVisible({ timeout: 8000 });
  await skip(page);
  await expect(page.getByTestId('ch1-end')).toBeVisible({ timeout: 15000 });
  await expect(page.getByTestId('ch1-tbc')).toHaveText('第一章完');
  await shot(page, 'ch1-05-end');
});

test('汤要凉了: dawdling lets the soup go cold; retry and fight the weasel off', async ({ page }) => {
  await page.goto('./?chapter=1');
  const state: Ch1State = {
    ...newCh1Game(),
    scene: 'thatched',
    pos: { x: 17, y: 4 },
    facing: 'up',
    flags: { 'ch1.intro_seen': 'yes', 'ch1.debt_seen': 'yes', 'ch1.case_accepted': 'yes', 'ch1.met_second': 'yes' },
  };
  await page.evaluate((s) => {
    localStorage.clear();
    localStorage.setItem('gta.ch1.save', JSON.stringify({ schemaVersion: 2, savedAt: new Date().toISOString(), state: s }));
  }, state);
  await page.reload();
  await expect(page.getByTestId('map')).toHaveAttribute('data-scene', 'thatched');

  // Accept the errand from 老三.
  await page.keyboard.press('e');
  await skip(page);
  await page.getByTestId('choice-0').click();
  await skip(page);
  await expect(page.getByTestId('heat')).toContainText('16');

  // Dawdle and the soup goes cold → task failed → retry.
  for (let i = 0; i < 20 && !(await page.getByTestId('fail').isVisible()); i++) {
    await page.keyboard.press(i % 2 ? 'ArrowUp' : 'ArrowDown');
    await page.waitForTimeout(220);
  }
  await expect(page.getByTestId('fail')).toContainText('汤凉了');
  await shot(page, 'ch1-06-cold');
  await page.getByTestId('retry').click();
  await expect(page.getByTestId('map')).toHaveAttribute('data-scene', 'thatched');
  await expect(page.getByTestId('heat')).toContainText('16');

  // Straight down the road: the weasel grabs the duck; fight him off.
  await walkTo(page, 4, 4);
  await expect(dialogue(page)).toHaveAttribute('data-speaker', 'weasel', { timeout: 8000 });
  await skip(page);
  await expect(page.getByTestId('choices')).toBeVisible();
  await page.getByTestId('choice-0').click();
  await skip(page);

  // Brawling too long cools the soup as well: stall until it fails, then retry from the errand start.
  await page.getByTestId('brawl-tutorial-ok').click();
  {
    const x0 = Number(await player(page).getAttribute('data-x'));
    const y0 = Number(await player(page).getAttribute('data-y'));
    const g = { ...state, pos: { x: x0, y: y0 }, items: ['medicine' as const], flags: { ...state.flags, 'job.errand_01': 'accepted' } };
    const stall = stallBrawl(startBrawl(brawlSetup(g, 'weasel_yard')), 30);
    if (!stall) throw new Error('cannot stall the weasel fight');
    for (const m of stall) {
      if (await page.getByTestId('fail').isVisible()) break;
      const before = await page.getByTestId('map').getAttribute('data-beat');
      await page.keyboard.press(m.type === 'step' ? KEYS[m.dir] : 'q');
      await expect(page.getByTestId('map')).not.toHaveAttribute('data-beat', before ?? '', { timeout: 3000 });
    }
  }
  await expect(page.getByTestId('fail')).toContainText('汤凉了');
  await page.getByTestId('retry').click();
  await expect(page.getByTestId('hp')).toBeHidden({ timeout: 8000 });
  await expect(page.getByTestId('heat')).toContainText('16');
  await walkTo(page, 4, 4);
  await expect(dialogue(page)).toHaveAttribute('data-speaker', 'weasel', { timeout: 8000 });
  await skip(page);
  await page.getByTestId('choice-0').click();
  await skip(page);
  const x = Number(await player(page).getAttribute('data-x'));
  const y = Number(await player(page).getAttribute('data-y'));
  const end = await fight(page, { ...state, pos: { x, y }, items: ['medicine'], flags: { ...state.flags, 'job.errand_01': 'accepted' } }, 'weasel_yard');
  await skip(page);
  // The duck carries on from where the fight ended (no snapping back).
  await expectAt(page, end.duck.x, end.duck.y);
  await expect(page.getByTestId('token-weasel')).toHaveCount(0);
  await walkTo(page, 4, 4);
  await expect(dialogue(page)).toHaveAttribute('data-speaker', 'duck_detective', { timeout: 8000 });
  await skip(page);
  await expect(page.getByTestId('fail')).toBeHidden();
  await expect(page.getByTestId('hint')).toHaveText('回砖头屋找猪老三领报酬。');
});

test('兔妈妈杂货店 and 谁的地盘: buy items, clear the bridge, get paid', async ({ page }) => {
  await page.goto('./?chapter=1');
  const state: Ch1State = {
    ...newCh1Game(),
    scene: 'street',
    pos: { x: 8, y: 4 },
    facing: 'up',
    acorns: 30,
    flags: {
      'ch1.intro_seen': 'yes', 'ch1.debt_seen': 'yes', 'ch1.case_accepted': 'yes', 'ch1.police_talked': 'yes',
      'job.goods_01': 'done', 'job.goods_01.collect': 'threat', 'job.clear_01': 'accepted',
    },
  };
  await page.evaluate((s) => {
    localStorage.clear();
    localStorage.setItem('gta.ch1.save', JSON.stringify({ schemaVersion: 2, savedAt: new Date().toISOString(), state: s }));
  }, state);
  await page.reload();

  // 镇子地图能用加减号缩放；缩小后格子变小，放大回来恢复。
  const tileW = async () => (await page.getByTestId('token-rabbit').boundingBox())!.width;
  const w0 = await tileW();
  await page.getByTestId('zoom-out').click();
  await expect.poll(tileW).toBeLessThan(w0 * 0.85);
  await shot(page, 'ch1-06-zoom-out');
  await page.getByTestId('zoom-in').click();
  await expect.poll(tileW).toBeCloseTo(w0, 0);
  // The shelf next to the rabbit is the shop.
  await walkTo(page, 8, 3);
  await expect(page.getByTestId('shop')).toBeVisible({ timeout: 8000 });
  await page.getByTestId('buy-cake').click();
  await page.getByTestId('buy-slingshot').click();
  await expect(page.getByTestId('acorns')).toContainText('13');
  await expect(page.getByTestId('buy-cake')).toBeDisabled();
  await shot(page, 'ch1-07-shop');
  await page.getByTestId('shop-close').click();

  // West to the bridge: the fight starts; the item buttons are there.
  await walkTo(page, 0, 5);
  await expect(page.getByTestId('map')).toHaveAttribute('data-scene', 'bridge', { timeout: 15000 });
  await skip(page);
  await expect(page.getByTestId('use-slingshot')).toBeVisible({ timeout: 8000 });
  await expect(page.getByTestId('use-cake')).toBeDisabled();
  await shot(page, 'ch1-08-bridge');
  await fight(page, { ...state, items: ['cake', 'slingshot'] }, 'bridge');
  // 打赢后放插画：鸭子把两个揍趴，对话叠在插画上。
  await expect(page.getByTestId('cg')).toHaveAttribute('data-asset', 'ch1.bridge_beatdown', { timeout: 8000 });
  await expect(page.getByTestId('dialogue')).toBeVisible();
  await shot(page, 'ch1-09-bridge-cg');
  // The picture can be zoomed (wheel / pinch) and dragged, and reset.
  const frame = page.getByTestId('cg-frame');
  await frame.hover();
  await page.mouse.wheel(0, -300);
  await expect(frame).not.toHaveAttribute('data-zoom', '1.00');
  const box = await frame.boundingBox();
  await page.mouse.move(box!.x + box!.width / 2, box!.y + box!.height / 2);
  await page.mouse.down();
  await page.mouse.move(box!.x + box!.width / 2 + 80, box!.y + box!.height / 2 + 30, { steps: 5 });
  await page.mouse.up();
  await expect(page.getByTestId('dialogue')).toBeVisible(); // a drag does not advance the story
  await page.getByTestId('cg-reset').click();
  await expect(frame).toHaveAttribute('data-zoom', '1.00');
  await skip(page);
  await expect(page.getByTestId('cg')).toBeHidden();
  await expect(page.getByTestId('hint')).toHaveText('回小巷找獾警察领钱。');
});

test('the chapter 1 opening plays again if you leave in the middle of it', async ({ page }) => {
  await page.goto('./?chapter=1');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  const intro = '镇子北街上，一间兼作侦探事务所的出租屋。上午十点，侦探还没起床。';
  await expect(dialogue(page).getByTestId('dialogue-text')).toHaveText(intro);
  await page.reload();
  await expect(dialogue(page).getByTestId('dialogue-text')).toHaveText(intro);

  // From the title screen, a half-played chapter 1 can be continued or started over.
  await page.goto('./');
  await expect(page.getByTestId('btn-chapter1')).toHaveText('继续第一章');
  await page.getByTestId('btn-chapter1-fresh').click();
  await expect(dialogue(page).getByTestId('dialogue-text')).toHaveText(intro);
});
