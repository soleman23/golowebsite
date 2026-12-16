import { defineConfig } from '@playwright/test';
import base from './playwright.config';

/**
 * WebKit and Firefox only. The required pull-request command is
 * `playwright test` with playwright.config.ts, which stays on Chromium.
 * One shared server: Playwright starts webServer once for every project.
 */
export default defineConfig({
  ...base,
  projects: [
    { name: 'webkit', use: { browserName: 'webkit' } },
    { name: 'firefox', use: { browserName: 'firefox' } },
  ],
});
