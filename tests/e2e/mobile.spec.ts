import { expect, test, type Page } from './fixtures';
import { dialogue, expectPlayerAt, game, readLine, shot, skipDialogue } from './helpers';

test.use({ reducedMotion: 'reduce' });

const tile = (page: Page, x: number, y: number) => page.locator(`[data-tile="${x},${y}"]`);
const tap = (page: Page, x: number, y: number) => tile(page, x, y).tap();

async function harvest(page: Page, x: number, y: number, n: number, line: string, expr: string) {
  await tap(page, x, y);
  await expect(dialogue(page)).toHaveAttribute('data-speaker', 'rabbit_mother');
  await expect(page.getByTestId('portrait')).toHaveAttribute('data-expr', expr);
  await expect(page.getByTestId('carrot-count')).toHaveText(String(n));
  await readLine(page, line, 'tap', { portrait: 'left' });
}

test('full prologue on a portrait phone, by tapping', async ({ page }) => {
  await page.goto('./');
  await page.evaluate(() => localStorage.clear());
  await page.reload();

  // Start screen: only 「小兔子乖乖」, no game title, no 继续 without a save.
  const start = page.getByTestId('start-screen');
  await expect(start).toContainText('小兔子乖乖');
  await expect(start).not.toContainText('GTA');
  await expect(page.getByTestId('btn-continue')).toHaveCount(0);
  await shot(page, 'mobile-01-start');
  await page.getByTestId('btn-new').tap();

  // Act 1 intro
  await readLine(page, '森林边上，太阳快落山了。', 'tap', { speaker: 'narration', portrait: 'none' });
  await expect(page.getByTestId('portrait')).toHaveAttribute('data-expr', 'neutral');
  await shot(page, 'mobile-02-act1-intro');
  await readLine(page, '天快黑了。收完这三垄，就回家给孩子们做饭。', 'tap', { portrait: 'left' });
  await expect(page.getByTestId('hint')).toHaveText('用 WASD / 方向键移动，或点击地面。');
  await shot(page, 'mobile-03-act1-field');

  // The whole 10×8 field fits a portrait phone: corners, scarecrow and exit are all on screen.
  const vw = page.viewportSize()!.width;
  for (const [x, y] of [[0, 0], [9, 7], [7, 2], [9, 4]] as const) {
    const box = await tile(page, x, y).boundingBox();
    expect(box && box.x >= 0 && box.x + box.width <= vw + 0.5).toBe(true);
  }

  // Leaving early is refused.
  await tap(page, 7, 4);
  await expectPlayerAt(page, 7, 4);
  await tap(page, 8, 4);
  await expectPlayerAt(page, 8, 4);
  await tap(page, 9, 4);
  await readLine(page, '还没收完呢，空着手回去像什么话。', 'tap', { speaker: 'rabbit_mother' });
  await expect(page.getByTestId('map')).toHaveAttribute('data-scene', 'field');

  // Harvest three carrots by tapping them (walk adjacent + interact).
  await tap(page, 5, 4);
  await expect(page.getByTestId('carrot-count')).toHaveText('1');
  await readLine(page, '长得真好。', 'tap', { portrait: 'left' });
  // Tapping a harvested plot does nothing.
  await tap(page, 5, 4);
  await page.waitForTimeout(400);
  await expect(dialogue(page)).toHaveCount(0);
  await expect(page.getByTestId('carrot-count')).toHaveText('1');
  await harvest(page, 5, 2, 2, '这个头也不小。', 'thinking');
  await tap(page, 5, 4); // no-op, walks nowhere new
  await tap(page, 4, 5);
  await expectPlayerAt(page, 4, 5);
  await harvest(page, 5, 6, 3, '嗯……今年这批，成色真不错。', 'smug');
  await expect(page.getByTestId('hint')).toHaveText('沿着小路回家。');
  await expect(page.getByTestId('exit-marker')).toBeVisible();

  // Basket shows the item.
  await page.getByTestId('basket').tap();
  await expect(page.getByTestId('item-name')).toContainText('胡萝卜');
  await expect(page.getByTestId('item-desc')).toHaveText('新鲜的胡萝卜，个头饱满，今年长得格外好。');
  await shot(page, 'mobile-04-basket');
  await page.getByTestId('basket-pop').tap();

  // Walk home.
  await tap(page, 6, 5);
  await expectPlayerAt(page, 6, 5);
  await tap(page, 8, 4);
  await expectPlayerAt(page, 8, 4);
  await tap(page, 9, 4);

  // Act 2 cutscene in the home scene.
  await expect(page.getByTestId('map')).toHaveAttribute('data-scene', 'home');
  await expect(game(page)).toHaveAttribute('data-busy', 'true');
  await readLine(page, '与此同时，兔子家门口。', 'tap', { speaker: 'narration' });
  await readLine(page, '咚、咚、咚。', 'tap', { speaker: 'sfx', portrait: 'none' });
  await expect(page.getByTestId('portrait')).toHaveAttribute('data-expr', 'menacing');
  await shot(page, 'mobile-05-act2-wolf');
  await readLine(page, '小兔儿乖乖，把门开开。', 'tap', { speaker: 'wolf', portrait: 'right' });
  await expect(page.getByTestId('speaker-name')).toHaveText('（屋内）豆豆');
  await shot(page, 'mobile-06-act2-inside');
  await readLine(page, '是妈妈吗？我去开——', 'tap', { portrait: 'none' });
  await readLine(page, '别动！妈妈说过，先听声音。', 'tap', { speaker: 'maomao' });
  await skipDialogue(page, 'tap');
  await expect(game(page)).toHaveAttribute('data-act', '2');
  await expect(page.getByTestId('hint')).toHaveText('走到家门口。');

  // The entrance is sealed.
  await tap(page, 0, 4);
  await readLine(page, '孩子们还在家。', 'tap', { speaker: 'rabbit_mother' });

  // Act 3: walk towards the wolf.
  await tap(page, 4, 4);
  await readLine(page, '哟，大、大姐，您可算回来了。', 'tap', { speaker: 'wolf', portrait: 'right' });
  await expect(game(page)).toHaveAttribute('data-act', '3');
  await readLine(page, '哎呀，又是你呀，小可怜。阿姨跟你说过多少回了，再到这儿来，阿姨就把你的牙一颗一颗拔下来，串成项链给孩子们玩。', 'tap', { portrait: 'left' });
  await readLine(page, /上回的货早没了/, 'tap');
  await readLine(page, /给我的宝贝们唱儿歌/, 'tap');
  await readLine(page, /唱儿歌怎么了/, 'tap');
  // The carrot comes out: only from here on is the wolf scared.
  await readLine(page, '兔妈妈从篮子里抽出一根胡萝卜，抵住了狼。', 'tap', { speaker: 'narration' });

  // CG with the normal dialogue box overlaid, portraits still shown.
  await expect(page.getByTestId('cg')).toBeVisible();
  await expect(dialogue(page)).toHaveAttribute('data-portrait', 'right');
  await expect(page.getByTestId('speaker-name')).toHaveText('狼');
  await shot(page, 'mobile-07-cg');
  await readLine(page, /里头该、该不会藏着刀吧/, 'tap', { speaker: 'wolf', portrait: 'right' });
  await expect(page.getByTestId('portrait')).toHaveAttribute('data-expr', 'sinister');
  await readLine(page, '你猜呀，乖。猜错了也没关系，阿姨会帮你缝好的。', 'tap', { portrait: 'left' });
  await readLine(page, '听好了。这批胡萝卜我还要加工很久，才能给你们这些垃圾用上。', 'tap', { portrait: 'left' });
  await readLine(page, /老地方，自然有人去找你/, 'tap');
  await readLine(page, '是、是……', 'tap', { speaker: 'wolf', portrait: 'right' });
  await expect(page.getByTestId('cg')).toHaveCount(0);

  await readLine(page, /你哥哥的事，还记得吧/, 'tap', { portrait: 'left' });
  await readLine(page, '……', 'tap');
  await readLine(page, /那年冬天，雪下得好大呀/, 'tap');
  await readLine(page, '你要是再敢往阿姨家多走一步呀，阿姨就让你去陪他，好不好？', 'tap');
  await readLine(page, '我这就走！再也不来了！', 'tap');
  await expect(page.getByTestId('token-wolf')).toHaveAttribute('data-hidden', 'true');
  await readLine(page, '（清了清嗓子）', 'tap');
  await skipDialogueUntil(page, '这批……是给客人的。');
  await readLine(page, '这批……是给客人的。', 'tap', { portrait: 'left' });

  await expect(page.getByTestId('toast')).toHaveText('胡萝卜 已更名为 致幻胡萝卜');
  await expect(page.getByTestId('door')).toHaveAttribute('data-open', 'true');

  // Ending
  const ending = page.getByTestId('ending');
  await expect(ending).toBeVisible({ timeout: 15_000 });
  await expect(page.getByTestId('ending-title')).toHaveAttribute('aria-label', 'Greedy Treacherous Animals');
  await expect(ending).toContainText('贪婪而狡诈的动物');
  await expect(ending).toContainText('Small animals. Big crimes.');
  await expect(page.getByTestId('ending-tbc')).toHaveCount(0);
  await expect(page.getByTestId('ending-restart')).toBeVisible();
  await shot(page, 'mobile-08-ending');

  // The renamed item is saved.
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('gta.prologue.save') ?? 'null'));
  expect(saved.state).toMatchObject({ act: 'done', carrotRenamed: true });
  expect(await page.content()).not.toContain('毒品');

  // A finished prologue has nothing to continue: after a reload only 「开始」 is offered.
  await page.reload();
  await expect(page.getByTestId('start-screen')).toBeVisible();
  await expect(page.getByTestId('btn-continue')).toHaveCount(0);
  await page.getByTestId('btn-new').tap();
  await readLine(page, '森林边上，太阳快落山了。', 'tap');
  await expect(page.getByTestId('carrot-count')).toHaveText('0');
});

async function skipDialogueUntil(page: Page, text: string) {
  for (let i = 0; i < 20; i++) {
    const cur = await page.getByTestId('dialogue-text').textContent();
    if (cur === text) return;
    await readLine(page, cur ?? '', 'tap');
  }
}

test('reload resumes from the autosave; 重新开始 clears it', async ({ page }) => {
  await page.goto('./');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.getByTestId('btn-new').tap();
  await skipDialogue(page, 'tap');
  await tap(page, 5, 4);
  await readLine(page, '长得真好。', 'tap');
  await tap(page, 3, 5);
  await expectPlayerAt(page, 3, 5);
  await expect(page.getByTestId('carrot-count')).toHaveText('1');

  await page.reload();
  await expect(page.getByTestId('btn-continue')).toBeVisible();
  await page.getByTestId('btn-continue').tap();
  await expect(page.getByTestId('carrot-count')).toHaveText('1');
  await expectPlayerAt(page, 3, 5);
  await expect(game(page)).toHaveAttribute('data-busy', 'false'); // intro is not replayed
  await expect(page.locator('[data-object="carrot_2"] [data-harvested]')).toHaveCount(1);

  // Menu → 重新开始
  await page.getByTestId('menu-button').tap();
  await page.getByTestId('menu-restart').tap();
  await page.getByTestId('menu-restart-confirm').tap();
  await readLine(page, '森林边上，太阳快落山了。', 'tap');
  await expect(page.getByTestId('carrot-count')).toHaveText('0');
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('gta.prologue.save') ?? 'null'));
  expect(saved.state.harvested).toEqual([]);
});

test('a corrupt save falls back to a new game with a notice', async ({ page }) => {
  await page.goto('./');
  await page.evaluate(() => localStorage.setItem('gta.prologue.save', '{"schemaVersion":1,"state":{"scene":"moon"'));
  await page.reload();
  await expect(page.getByTestId('corrupt-notice')).toBeVisible();
  await expect(page.getByTestId('btn-continue')).toHaveCount(0);
  await page.getByTestId('btn-new').tap();
  await readLine(page, '森林边上，太阳快落山了。', 'tap');
});

test('missing art never shows a broken image', async ({ page }) => {
  await page.route('**/portraits/**', (route) => route.abort());
  await page.goto('./');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.getByTestId('btn-new').tap();
  await readLine(page, '森林边上，太阳快落山了。', 'tap');
  await expect(page.getByTestId('portrait')).toContainText('🐰');
  const broken = await page.evaluate(() =>
    [...document.images].filter((img) => img.complete && img.naturalWidth === 0).length,
  );
  expect(broken).toBe(0);
});
