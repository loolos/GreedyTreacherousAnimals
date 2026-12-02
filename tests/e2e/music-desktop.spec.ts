import { expect, test } from '@playwright/test';
import { shot } from './helpers';

test('music waits for a click, loads per scene, and the toggle is remembered', async ({ page }) => {
  const music: string[] = [];
  page.on('request', (r) => {
    const m = /assets\/music\/(\d\d)\.mp3/.exec(r.url());
    if (m) music.push(m[1]!);
  });
  await page.goto('./');
  await page.evaluate(() => localStorage.clear());
  await page.reload();

  const toggle = page.getByTestId('music-toggle');
  await expect(toggle).toHaveAttribute('data-on', 'true');
  await page.waitForTimeout(300);
  expect(music).toEqual([]); // nothing loads before the first interaction

  await page.getByTestId('btn-new').click();
  await expect.poll(() => music.includes('01')).toBe(true);
  expect(music.filter((id) => id !== '01')).toEqual([]); // other scenes stay unloaded

  // HUD toggle turns music off, and the choice survives a reload.
  const hudToggle = page.getByTestId('game').getByTestId('music-toggle');
  await hudToggle.click();
  await expect(hudToggle).toHaveAttribute('data-on', 'false');
  await shot(page, 'music-hud-off');
  expect(await page.evaluate(() => localStorage.getItem('gta.settings.music'))).toBe('off');
  await page.reload();
  await expect(page.getByTestId('music-toggle')).toHaveAttribute('data-on', 'false');

  // Chapter 1 with music off downloads nothing.
  music.length = 0;
  await page.goto('./?chapter=1');
  await page.getByTestId('game').click();
  await page.waitForTimeout(500);
  expect(music).toEqual([]);
  await page.getByTestId('music-toggle').click();
  await expect(page.getByTestId('music-toggle')).toHaveAttribute('data-on', 'true');
  await expect.poll(() => music.includes('03')).toBe(true);
});
