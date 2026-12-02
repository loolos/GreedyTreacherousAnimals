import { expect, test, type Page } from '@playwright/test';
import { applyCh1, newCh1Game, type Ch1State } from '../../src/ch1/rules';
import { shot } from './helpers';

const dialogue = (page: Page) => page.getByTestId('dialogue');
const player = (page: Page) => page.getByTestId('token-player');

/** Click through dialogue until a choice shows or the game is idle. */
async function skip(page: Page) {
  for (let i = 0; i < 300; i++) {
    if (await page.getByTestId('choices').isVisible()) return;
    if (await page.getByTestId('ch1-end').isVisible()) return;
    if ((await page.getByTestId('game').getAttribute('data-busy')) !== 'true') return;
    if (await dialogue(page).isVisible()) await page.keyboard.press('Enter');
    await page.waitForTimeout(60);
  }
  throw new Error('dialogue never finished');
}

async function walkTo(page: Page, x: number, y: number) {
  await page.locator(`[data-tile="${x},${y}"]`).click();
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

const KEYS = { up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight', wait: 'q' } as const;

test('chapter 1 slice: opening, the job, getting caught, retry, delivery and ending', async ({ page }) => {
  await page.goto('./?chapter=1');
  await page.evaluate(() => localStorage.clear());
  await page.reload();

  // 1. Home: intro, roommate relays the message.
  await expect(dialogue(page).getByTestId('dialogue-text')).toHaveText('镇子东头，一间兼作侦探事务所的出租屋。上午十点，侦探还没起床。');
  await skip(page);
  await expect(page.getByTestId('hint')).toHaveText('出门，去茅草屋找朱老大。');
  await shot(page, 'ch1-01-home');

  // 2. Street: the rabbit asks for her money, then offers the job.
  await walkTo(page, 4, 7);
  await expect(page.getByTestId('map')).toHaveAttribute('data-scene', 'street', { timeout: 8000 });
  await expect(dialogue(page)).toHaveAttribute('data-speaker', 'rabbit_mother');
  await skip(page);
  await walkTo(page, 6, 1); // tap the rabbit: walk to her counter and talk
  await expect(dialogue(page)).toBeVisible({ timeout: 8000 });
  await skip(page);
  await expect(page.getByTestId('choices')).toBeVisible();
  await shot(page, 'ch1-02-offer');
  await page.getByTestId('choice-0').click();
  await skip(page);
  await page.getByTestId('pocket').click();
  await expect(page.getByTestId('item-goods')).toContainText('致幻胡萝卜');
  await page.getByTestId('pocket').click();

  // 3. Alley: walk straight into a badger's sight → task failed → retry.
  await walkTo(page, 1, 6);
  await expectAt(page, 1, 6);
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
  await expect(dialogue(page)).toHaveAttribute('data-speaker', 'wolf');
  await skip(page);
  await page.getByTestId('choice-1').click();
  await skip(page);
  await expect(page.getByTestId('hint')).toHaveText('把货款交给兔妈妈。');

  // 5. Back to the rabbit: paid 20.
  await walkTo(page, 5, 0);
  await expect(page.getByTestId('map')).toHaveAttribute('data-scene', 'street', { timeout: 15000 });
  await walkTo(page, 6, 2);
  await expect(dialogue(page)).toBeVisible({ timeout: 8000 });
  await skip(page);
  await expect(page.getByTestId('acorns')).toContainText('25');

  // 6. Thatched house: the case; slice ends.
  await walkTo(page, 11, 3);
  await expect(page.getByTestId('map')).toHaveAttribute('data-scene', 'thatched', { timeout: 15000 });
  await expect(dialogue(page)).toBeVisible();
  await skip(page);
  await expect(page.getByTestId('ch1-end')).toBeVisible({ timeout: 8000 });
  await expect(page.getByTestId('ch1-tbc')).toHaveText('未完待续');
  await shot(page, 'ch1-04-end');
});
