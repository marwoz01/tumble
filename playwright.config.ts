import { defineConfig } from '@playwright/test';

const PORT = 8790;

/**
 * End-to-end tests against the web export of the game (`npm run e2e`).
 * Uses the locally installed Chrome; WebGL runs on SwiftShader so it also works headless.
 */
export default defineConfig({
  testDir: 'e2e',
  timeout: 120_000,
  expect: { timeout: 15_000 },
  fullyParallel: true,
  workers: process.env.CI ? 2 : 4,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    // Phone-sized, but at 1x pixel density: WebGL runs on the CPU here, so pixels cost time.
    viewport: { width: 400, height: 820 },
    deviceScaleFactor: 1,
    baseURL: `http://127.0.0.1:${PORT}`,
    channel: 'chrome',
    launchOptions: {
      args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'],
    },
    trace: 'retain-on-failure',
  },
  webServer: {
    command: `npm run build:web && node scripts/serve-web.mjs dist-web ${PORT}`,
    url: `http://127.0.0.1:${PORT}`,
    reuseExistingServer: !process.env.CI,
    timeout: 300_000,
  },
});
