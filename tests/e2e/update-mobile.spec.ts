import { expect, test, type Page } from '@playwright/test';
import { shot } from './helpers';

test.use({ reducedMotion: 'reduce' });

/** Pretends the site has been redeployed: version.json now answers a different version. */
async function fakeNewVersion(page: Page, version = 'next-build') {
  await page.route('**/version.json*', (route) =>
    route.fulfill({ contentType: 'application/json', body: JSON.stringify({ version }) }),
  );
}

async function expectOnScreen(page: Page, testId: string) {
  const box = (await page.getByTestId(testId).boundingBox())!;
  const vw = page.viewportSize()!.width;
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(vw);
  expect(box.height).toBeGreaterThanOrEqual(44);
  return box;
}

async function expectBelowHud(page: Page) {
  await expect
    .poll(async () => {
      const hud = (await page.locator('header.hud').boundingBox())!;
      const btn = (await page.getByTestId('update-btn').boundingBox())!;
      return btn.y - (hud.y + hud.height);
    })
    .toBeGreaterThanOrEqual(0);
}

test('no update button while the site is on the same version', async ({ page }) => {
  await page.goto('./');
  await expect(page.getByTestId('start-screen')).toBeVisible();
  await page.waitForTimeout(500);
  await expect(page.getByTestId('update-btn')).toHaveCount(0);
});

test('a new version shows a tappable button that reloads and keeps the save', async ({ page }) => {
  await page.goto('./');
  await page.evaluate(() => localStorage.clear());
  await fakeNewVersion(page);
  await page.reload();

  // Start screen: the button shows up and fits a portrait phone.
  await expect(page.getByTestId('update-btn')).toBeVisible();
  await expectOnScreen(page, 'update-btn');
  await expectOnScreen(page, 'update-close');
  await shot(page, 'update-01-start');

  // In the game it sits below the HUD, so it never covers the hint, basket, music or menu.
  await page.getByTestId('btn-new').tap();
  await expect(page.getByTestId('game')).toBeVisible();
  await expectBelowHud(page);
  await shot(page, 'update-02-game');

  // × hides it for now.
  await page.getByTestId('update-close').tap();
  await expect(page.getByTestId('update-btn')).toHaveCount(0);

  // Reload, then update: the page reloads on the new version and the save is still there.
  await page.evaluate(() => localStorage.setItem('gta.update-test', 'kept'));
  await page.reload();
  await page.getByTestId('update-btn').tap();
  await page.waitForURL(/[?&]v=next-build/).catch(() => {});
  await expect(page.getByTestId('start-screen')).toBeVisible();
  await expect(page).not.toHaveURL(/[?&]v=/);
  expect(await page.evaluate(() => localStorage.getItem('gta.update-test'))).toBe('kept');
});

test('fits the chapter 1 screen too', async ({ page }) => {
  await fakeNewVersion(page);
  await page.goto('./?chapter=1');
  await expect(page.getByTestId('update-btn')).toBeVisible();
  await expectOnScreen(page, 'update-btn');
  await expectBelowHud(page);
  await shot(page, 'update-03-ch1');
  // Updating keeps ?chapter=1.
  await page.getByTestId('update-btn').tap();
  await page.waitForLoadState('load');
  await expect(page).toHaveURL(/chapter=1/);
});
