import { defineConfig, devices } from '@playwright/test';

/**
 * E2E runs against the Vite dev server under the GitHub Pages base path.
 * If Playwright's bundled Chromium cannot be downloaded, point
 * PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH at a local Chrome/Chromium binary.
 */
const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined;
const PORT = 5179;
const PREVIEW_PORT = 5180;

export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 120_000,
  // Every test starts its own page with its own save, so they can run side by side (CI runners have 4 cores; leave one for the dev server).
  fullyParallel: true,
  workers: 3,
  reporter: [['list']],
  use: {
    baseURL: `http://localhost:${PORT}/GreedyTreacherousAnimals/`,
    launchOptions: { executablePath },
    trace: 'retain-on-failure',
  },
  projects: [
    {
      name: 'mobile',
      use: { ...devices['Desktop Chrome'], viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 },
      testMatch: /mobile\.spec\.ts/,
    },
    {
      name: 'desktop',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } },
      testMatch: /desktop\.spec\.ts/,
    },
    {
      // 离线下载只在构建好的网站上工作：跑之前要先 npm run build（CI 里已经先构建了）。
      name: 'offline',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 390, height: 844 },
        hasTouch: true,
        isMobile: true,
        baseURL: `http://localhost:${PREVIEW_PORT}/GreedyTreacherousAnimals/`,
      },
      testMatch: /preview\.spec\.ts/,
    },
  ],
  webServer: [
    {
      command: `npx vite --port ${PORT} --strictPort`,
      url: `http://localhost:${PORT}/GreedyTreacherousAnimals/`,
      reuseExistingServer: !process.env.CI,
      timeout: 60_000,
    },
    {
      command: `npx vite preview --port ${PREVIEW_PORT} --strictPort`,
      url: `http://localhost:${PREVIEW_PORT}/GreedyTreacherousAnimals/`,
      reuseExistingServer: !process.env.CI,
      timeout: 60_000,
    },
  ],
});
