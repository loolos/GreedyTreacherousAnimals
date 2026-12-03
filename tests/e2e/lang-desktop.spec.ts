import { expect, test } from '@playwright/test';
import { dialogue } from './helpers';

// No language fixture here: this spec checks the English default and the switch itself.

test('English by default; cycling through Simplified and Traditional Chinese is remembered and re-translates the open line', async ({ page }) => {
  await page.goto('./');
  await page.evaluate(() => localStorage.clear());
  await page.reload();

  await expect(page.getByTestId('start-screen')).toContainText('Little Bunnies, Open the Door');
  await expect(page.getByTestId('btn-new')).toHaveText('Start');
  await expect(page).toHaveTitle('Little Bunnies, Open the Door');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');

  // Title screen button → Chinese, and it survives a reload.
  await page.getByTestId('lang-toggle').click();
  await expect(page.getByTestId('btn-new')).toHaveText('开始');
  await expect(page.locator('html')).toHaveAttribute('lang', 'zh-CN');
  await page.reload();
  await expect(page.getByTestId('btn-new')).toHaveText('开始');

  await page.getByTestId('btn-new').click();
  const text = dialogue(page).getByTestId('dialogue-text');
  await expect(text).toHaveText('森林边上，太阳快落山了。');

  // In-game menu: on to Traditional Chinese, then round to English; the line on screen follows.
  await page.getByTestId('menu-button').click();
  await page.getByTestId('menu').getByTestId('lang-toggle').click();
  await expect(page.getByTestId('menu-resume')).toHaveText('繼續遊戲');
  await expect(page.locator('html')).toHaveAttribute('lang', 'zh-TW');
  await page.getByTestId('menu-resume').click();
  await expect(text).toHaveText('森林邊上，太陽快落山了。');
  await page.getByTestId('menu-button').click();
  await page.getByTestId('menu').getByTestId('lang-toggle').click();
  await expect(page.getByTestId('menu-resume')).toHaveText('Resume');
  await page.getByTestId('menu-resume').click();
  await expect(text).toHaveText('At the edge of the forest, the sun is about to set.');
  expect(await page.evaluate(() => localStorage.getItem('gta.lang'))).toBe('en');
});

test('chapter 1 speaks English with English names', async ({ page }) => {
  await page.goto('./?chapter=1');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await expect(dialogue(page).getByTestId('dialogue-text')).toHaveText(
    'A rented room on North Street that doubles as a detective agency. Ten in the morning, and the detective is still in bed.',
  );
  await page.getByTestId('menu-button').click();
  await expect(page.getByTestId('menu-restart')).toHaveText('Restart chapter');
  await page.getByTestId('menu').getByTestId('lang-toggle').click();
  await expect(page.getByTestId('menu-restart')).toHaveText('重新开始本章');
  await page.getByTestId('menu-resume').click();
  await expect(dialogue(page).getByTestId('dialogue-text')).toHaveText('镇子北街上，一间兼作侦探事务所的出租屋。上午十点，侦探还没起床。');
});
