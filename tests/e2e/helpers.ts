import { expect, type Page } from '@playwright/test';

/** Screenshots are only written when SHOTS_DIR is set (not part of the repo). */
export async function shot(page: Page, name: string) {
  const dir = process.env.SHOTS_DIR;
  if (dir) await page.screenshot({ path: `${dir}/${name}.png` });
}

export const game = (page: Page) => page.getByTestId('game');
export const dialogue = (page: Page) => page.getByTestId('dialogue');

/** Waits until the player's token stands on (x, y). */
export async function expectPlayerAt(page: Page, x: number, y: number) {
  const token = page.getByTestId('token-rabbit_mother');
  await expect(token).toHaveAttribute('data-x', String(x));
  await expect(token).toHaveAttribute('data-y', String(y));
}

/** Waits for a dialogue line, checks its text, then advances past it. */
export async function readLine(
  page: Page,
  text: string | RegExp,
  how: 'tap' | 'click' | 'key',
  opts: { speaker?: string; portrait?: 'left' | 'right' | 'none' } = {},
) {
  const box = dialogue(page);
  await expect(box).toBeVisible();
  await expect(box.getByTestId('dialogue-text')).toHaveText(text);
  if (opts.speaker) await expect(box).toHaveAttribute('data-speaker', opts.speaker);
  if (opts.portrait) await expect(box).toHaveAttribute('data-portrait', opts.portrait);
  await advance(page, how);
}

async function advance(page: Page, how: 'tap' | 'click' | 'key') {
  const box = dialogue(page);
  // First input may only complete the typewriter; repeat until the line is gone.
  const before = await box.getByTestId('dialogue-text').textContent();
  const press = async (i: number) => {
    if (how === 'tap') await box.tap();
    else if (how === 'click') await box.click();
    else await page.keyboard.press(i % 2 ? 'Enter' : 'Space');
  };
  // Typewriter still running: the first input only completes the line.
  if ((await box.getAttribute('data-done')) === 'false') {
    await press(1);
    await expect(box).toHaveAttribute('data-done', 'true');
  }
  for (let i = 0; i < 4; i++) {
    await press(i);
    const changed = await page
      .waitForFunction(
        (prev) => {
          const el = document.querySelector('[data-testid="dialogue-text"]');
          return !el || el.textContent !== prev;
        },
        before,
        { timeout: 600 },
      )
      .then(() => true)
      .catch(() => false);
    if (changed) return;
  }
  throw new Error(`dialogue did not advance: ${before}`);
}

/** Advance every remaining line until the game is no longer busy (or the ending shows). */
export async function skipDialogue(page: Page, how: 'tap' | 'click' | 'key') {
  for (let i = 0; i < 200; i++) {
    if (await page.getByTestId('ending').isVisible()) return;
    if ((await game(page).getAttribute('data-busy')) !== 'true') return;
    if (await dialogue(page).isVisible()) await advance(page, how);
    else await page.waitForTimeout(100);
  }
  throw new Error('dialogue never finished');
}
