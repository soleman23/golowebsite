import { defineConfig } from '@playwright/test';
import base from './playwright.config';

/**
 * WebKit and Firefox only. The required pull-request command is
 * `playwright test` with playwright.config.ts, which stays on Chromium.
 * One shared server: Playwright starts webServer once for every project.
 */
export default defineConfig({
  ...base,
  // The four-width page checks need more than the Chromium 30s budget on
  // Linux WebKit. One worker keeps WebKit and Firefox from crashing each
  // other on the shared runner. Chromium's config is unchanged.
  timeout: 60_000,
  workers: 1,
  fullyParallel: false,
  projects: [
    { name: 'webkit', use: { browserName: 'webkit' } },
    { name: 'firefox', use: { browserName: 'firefox' } },
  ],
});
