import { expect, test } from './fixtures';
import { dialogue } from './helpers';

/**
 * 离线下载要用构建好的网站（vite preview，见 playwright.config.ts 的 offline 项目），
 * 开发服务器上这个功能是关掉的。
 */
test.use({ reducedMotion: 'reduce' });

const packCaches = (page: import('@playwright/test').Page) =>
  page.evaluate(async () => (await caches.keys()).filter((k) => k.startsWith('gta-offline-pack-')));

test('download for offline from the menu, then play with no connection', async ({ page, context }) => {
  await page.goto('./');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.getByTestId('btn-new').tap();
  await page.getByTestId('menu-button').tap();

  const btn = page.getByTestId('offline-btn');
  await expect(btn).toHaveText('⬇\u00a0离线下载');
  await expect(page.getByTestId('offline-size')).toHaveText(/^约 \d+ MB，下载后断网也能玩。$/);
  await btn.tap();
  await expect(page.getByTestId('offline-ready')).toHaveText('✓ 已可离线游玩', { timeout: 90_000 });
  expect(await packCaches(page)).toHaveLength(1);
  await page.getByTestId('menu-resume').tap();
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);

  // 断网：重新打开网站，开始画面的封面图、剧情都还在。
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByTestId('start-screen')).toBeVisible();
  await expect
    .poll(() => page.evaluate(() => (document.querySelector('.start-art') as HTMLImageElement | null)?.naturalWidth ?? 0))
    .toBeGreaterThan(0);
  await page.getByTestId('btn-new').tap();
  await expect(dialogue(page).getByTestId('dialogue-text')).toHaveText('森林边上，太阳快落山了。');

  // 音乐（<audio> 发 Range 请求）离线也能从缓存切片拿到。
  const range = await page.evaluate(async () => {
    const res = await fetch('assets/music/01.mp3', { headers: { Range: 'bytes=0-99' } });
    return { status: res.status, len: (await res.arrayBuffer()).byteLength };
  });
  expect(range).toEqual({ status: 206, len: 100 });

  // 带参数的地址（第一章入口）离线也能打开。
  await page.goto('./?chapter=1');
  await page.getByTestId('menu-button').tap();
  await expect(page.getByTestId('offline-ready')).toBeVisible();
  await context.setOffline(false);

  // 删除离线数据：回到「离线下载」按钮。
  await page.getByTestId('offline-remove').tap();
  await expect(page.getByTestId('offline-btn')).toBeVisible();
  expect(await packCaches(page)).toHaveLength(0);
});

test('after the site updates, the offline copy refreshes itself and only fetches changed files', async ({ page, context }) => {
  await page.goto('./');
  await page.getByTestId('btn-new').tap();
  await page.getByTestId('menu-button').tap();
  await page.getByTestId('offline-btn').tap();
  await expect(page.getByTestId('offline-ready')).toBeVisible({ timeout: 90_000 });
  const [oldPack] = await packCaches(page);

  // 假装网站发了新版本：清单换了版本号，index.html 的内容变了。
  const real = await (await page.request.get('offline-manifest.json')).json();
  const next = {
    version: 'next-build',
    files: real.files.map((f: { path: string; hash: string }) => (f.path === 'index.html' ? { ...f, hash: 'changed' } : f)),
  };
  const fetched: string[] = [];
  await context.route('**/offline-manifest.json*', (route) => route.fulfill({ json: next }));
  page.on('request', (r) => fetched.push(new URL(r.url()).pathname));

  await page.reload();
  await expect.poll(() => packCaches(page), { timeout: 60_000 }).toEqual(['gta-offline-pack-next-build']);
  expect(oldPack).not.toBe('gta-offline-pack-next-build');
  // 只重新下载了变了的 index.html，没再下一遍音乐。
  expect(fetched.filter((p) => p.includes('/assets/music/'))).toEqual([]);
  await page.getByTestId('btn-new').tap();
  await page.getByTestId('menu-button').tap();
  await expect(page.getByTestId('offline-ready')).toBeVisible();
});
