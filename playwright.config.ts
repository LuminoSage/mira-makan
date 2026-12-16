import { defineConfig, devices } from '@playwright/test';

// Run after `npm run build`. WebKit here is Playwright's WebKit build — an
// emulation of Safari, labelled as such in QA.md; real-device checks are listed there.
export default defineConfig({
  testDir: 'e2e',
  timeout: 90_000,
  // Generous: four browser engines in parallel on a laptop can slow page loads
  // to several seconds (measured ~1 s per page when run alone).
  expect: { timeout: 20_000 },
  fullyParallel: true,
  workers: process.env.CI ? 2 : 3,
  // Playwright's WebKit on Windows can stop producing frames for a while when
  // the machine is busy, which stalls any action that waits for the page.
  // A test that passes only on its retry is still listed as "flaky" in the summary.
  retries: 1,
  reporter: [['list']],
  use: {
    baseURL: 'http://localhost:4173',
    locale: 'id-ID',
    timezoneId: 'Asia/Jakarta',
    trace: 'retain-on-failure',
  },
  webServer: {
    command: 'npx vite preview --port 4173 --strictPort',
    url: 'http://localhost:4173',
    reuseExistingServer: true,
    timeout: 60_000,
  },
  projects: [
    {
      // Narrow-screen regression baseline (spec §5.3).
      name: 'phone-375',
      use: { browserName: 'chromium', viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true, deviceScaleFactor: 3 },
    },
    {
      // The iPhone 17 Pro's own reported CSS viewport, read from Playwright's device profile (emulated WebKit).
      name: 'iphone-17-pro-webkit',
      use: { ...devices['iPhone 17 Pro'] },
    },
    {
      name: 'desktop-chromium',
      use: { browserName: 'chromium', viewport: { width: 1280, height: 800 } },
    },
    {
      name: 'desktop-webkit',
      use: { browserName: 'webkit', viewport: { width: 1280, height: 800 } },
    },
  ],
});
