import { test as base, expect, type Page } from '@playwright/test';
export { expect };
export const origin = 'http://127.0.0.1:3100';
export const tag = 'https://www.googletagmanager.com/gtag/js?id=G-BROWSERTEST';
export const test = base.extend<{ audit: { providers: string[]; errors: string[] } }>({
  audit: [async ({ context }, use, info) => {
    const providers: string[] = [], errors: string[] = [];
    // A safety boundary, not a resource mock: all local GET resources pass
    // unchanged; unexpected external traffic fails instead of silently passing.
    await context.route('**/*', async route => {
      const request = route.request(), url = new URL(request.url());
      if (request.url() === tag) {
        providers.push(request.url());
        return route.fulfill({ contentType: 'application/javascript', body: '/* Synthetic GA: app queue remains inspectable; no vendor code. */' });
      }
      if (url.origin === 'https://www.google-analytics.com' && url.pathname === '/g/collect') {
        providers.push(request.url());
        return route.fulfill({ status: 204 });
      }
      if (url.origin !== origin || url.pathname.startsWith('/api/') || request.method() !== 'GET') {
        errors.push(`Unexpected request: ${request.method()} ${request.url()}`);
        return route.abort('blockedbyclient');
      }
      return route.continue();
    });
    context.on('page', page => {
      page.on('pageerror', error => errors.push(`Uncaught: ${error.message}`));
      page.on('console', message => {
        if (message.type() === 'error') errors.push(`Console: ${message.text()}`);
      });
      page.on('response', response => {
        if (new URL(response.url()).origin === origin && response.status() >= 400)
          errors.push(`HTTP ${response.status()}: ${response.url()}`);
      });
      page.on('requestfailed', request => {
        // Next cancels prefetch/navigation requests when changing routes.
        // Only Chromium's explicit cancellation is exempt; HTTP errors aren't.
        if (new URL(request.url()).origin === origin && request.failure()?.errorText !== 'net::ERR_ABORTED')
          errors.push(`Resource: ${request.url()} ${request.failure()?.errorText}`);
      });
    });
    await use({ providers, errors });
    await info.attach('browser-audit', { body: JSON.stringify({ providers, errors }, null, 2), contentType: 'application/json' });
    expect(errors, 'Unexpected browser errors or network traffic').toEqual([]);
  }, { auto: true }],
});
export async function ready(page: Page) {
  await expect.poll(() => page.evaluate(() => window.__goloAnalyticsAllowed)).toBe(false);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
}
export async function noOverflow(page: Page) {
  const geometry = await page.evaluate(() => ({ viewport: document.documentElement.clientWidth, width: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) }));
  expect(geometry.width, JSON.stringify(geometry)).toBeLessThanOrEqual(geometry.viewport + 1);
}
