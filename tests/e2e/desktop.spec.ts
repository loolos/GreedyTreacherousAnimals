import { expect, test, type Page } from './fixtures';
import { expectPlayerAt, game, readLine, shot, skipDialogue } from './helpers';

async function press(page: Page, key: string, times = 1) {
  for (let i = 0; i < times; i++) {
    await page.keyboard.press(key);
    await page.waitForTimeout(230);
  }
}

test('desktop keyboard playthrough (WASD / arrows + E / Space / Enter)', async ({ page }) => {
  await page.goto('./');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await shot(page, 'desktop-01-start');
  // The cover can be looked at whole.
  await page.getByTestId('view-cover').click();
  await expect(page.getByTestId('image-viewer')).toBeVisible();
  await page.mouse.wheel(0, -300);
  await expect(page.getByTestId('cg-frame')).not.toHaveAttribute('data-zoom', '1.00');
  await page.getByTestId('image-viewer-close').click();
  await expect(page.getByTestId('image-viewer')).toHaveCount(0);
  await page.getByTestId('btn-new').click();
  await readLine(page, '森林边上，太阳快落山了。', 'key');
  await readLine(page, '天快黑了。收完这三垄，就回家给孩子们做饭。', 'key');

  await press(page, 'w'); // (4,2)
  await expectPlayerAt(page, 4, 2);
  await expect(page.getByTestId('hint')).toHaveText('按 E / 空格，或点击胡萝卜收获。');
  await shot(page, 'desktop-02-act1');
  await press(page, 'e');
  await readLine(page, '长得真好。', 'key', { portrait: 'left' });
  await press(page, 'ArrowDown', 2); // (4,4)
  await press(page, 'e');
  await readLine(page, '这个头也不小。', 'key');
  await press(page, 's', 2); // (4,6)
  await expectPlayerAt(page, 4, 6);
  await press(page, 'Enter');
  await readLine(page, '嗯……今年这批，成色真不错。', 'key');
  await expect(page.getByTestId('carrot-count')).toHaveText('3');

  await press(page, 'ArrowUp'); // (4,5)
  await press(page, 'd', 4); // (8,5)
  await press(page, 'w'); // (8,4)
  await expectPlayerAt(page, 8, 4);
  await press(page, 'ArrowRight'); // exit → home

  await expect(page.getByTestId('map')).toHaveAttribute('data-scene', 'home');
  await readLine(page, '与此同时，兔子家门口。', 'key');
  await readLine(page, '咚、咚、咚。', 'key');
  await expect(page.getByTestId('dialogue')).toHaveAttribute('data-portrait', 'right');
  await shot(page, 'desktop-03-act2-wolf');
  await skipDialogue(page, 'key');
  await expect(game(page)).toHaveAttribute('data-act', '2');

  // Input is unlocked again: walk right until act 3 fires (within 2 tiles of the wolf).
  await press(page, 'ArrowRight', 3);
  await expect(game(page)).toHaveAttribute('data-act', '3');
  for (let i = 0; i < 6; i++) {
    const text = (await page.getByTestId('dialogue-text').textContent()) ?? '';
    await readLine(page, text, 'key');
  }
  await expect(page.getByTestId('cg')).toBeVisible();
  await expect(page.getByTestId('dialogue-text')).toHaveText(/就是道上传的那、那一把吧/, { timeout: 5000 });
  await shot(page, 'desktop-04-cg');
  await skipDialogue(page, 'key');

  await expect(page.getByTestId('ending')).toBeVisible({ timeout: 20_000 });
  // Title, subtitle, 未完待续 and the button fade in one by one.
  await expect(page.getByTestId('ending-title')).toHaveCSS('opacity', '1', { timeout: 10_000 });
  await expect(page.getByTestId('ending-restart')).toHaveCSS('opacity', '0');
  await expect(page.getByTestId('ending-restart')).toHaveCSS('opacity', '1', { timeout: 10_000 });
  await expect(page.getByTestId('ending-chapter1')).toBeVisible();
  // The poster opens full screen (zoomable) and closes again.
  await page.getByTestId('ending-poster').click();
  await expect(page.getByTestId('image-viewer')).toBeVisible();
  await page.getByTestId('image-viewer-close').click();
  await expect(page.getByTestId('image-viewer')).toHaveCount(0);
  await shot(page, 'desktop-05-ending');
  await page.getByTestId('ending-restart').click();
  await expect(page.getByTestId('dialogue-text')).toBeVisible();
});
