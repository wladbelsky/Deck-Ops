// Playwright Test config — run in the Playwright Docker image (tools/test.ps1)
const { defineConfig } = require('@playwright/test');

module.exports = defineConfig({
  testDir: 'tests',
  // (a folder a run: two runs at once emptied each other's)
  outputDir: 'test-results/' + (process.env.RUN || 'run'),
  timeout: 2 * 60 * 1000,
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  workers: process.env.CI ? 2 : 4,
  reporter: [['list']],
  use: {
    baseURL: 'http://127.0.0.1:8787',
    viewport: { width: 1600, height: 900 },
    deviceScaleFactor: 1,
    timezoneId: 'UTC',
    locale: 'en-GB',
    trace: 'off',
    browserName: 'chromium',
    // (somebody has played here before: the welcome is for the first time only, and has a test of its own)
    storageState: {
      cookies: [],
      origins: [{ origin: 'http://127.0.0.1:8787', localStorage: [{ name: 'deckops.hello', value: 'true' }] }],
    },
  },
  webServer: {
    command: 'node tests/support/serve.js 8787',
    url: 'http://127.0.0.1:8787/index.html',
    reuseExistingServer: !process.env.CI,
  },
});
