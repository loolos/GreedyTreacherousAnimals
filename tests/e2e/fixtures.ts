import { test as base } from '@playwright/test';

export { expect } from '@playwright/test';
export type { Page } from '@playwright/test';

/**
 * The game defaults to English, but the story specs check the Chinese lines verbatim:
 * this `test` pins the language to Chinese before every page load (it survives localStorage.clear()
 * and reloads). Specs about the English default or the language switch import from
 * '@playwright/test' directly instead (see lang-desktop.spec.ts).
 */
export const test = base.extend({
  page: async ({ page }, use) => {
    await page.addInitScript(() => localStorage.setItem('gta.lang', 'zh'));
    await use(page);
  },
});
