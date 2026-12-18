import { test as base, expect, type Page } from '@playwright/test';
import { isCancelledRequest, isIgnoredConsoleError, isIgnoredHttpStatus, isIgnoredPageError } from './audit-rules';
export { expect };
export const origin = 'http://127.0.0.1:3100';
export const tag = 'https://www.googletagmanager.com/gtag/js?id=G-BROWSERTEST';
type Audit = {
  providers: string[];
  errors: string[];
  /** The document response may use this status. Other responses still fail. */
  allowDocumentStatus: (status: number) => void;
};
export const test = base.extend<{ audit: Audit }>({
  audit: [async ({ context }, use, info) => {
    const providers: string[] = [], errors: string[] = [], allowedDocumentStatuses = new Set<number>();
    const audit: Audit = {
      providers,
      errors,
      allowDocumentStatus(status) { allowedDocumentStatuses.add(status); },
    };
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
      page.on('pageerror', error => {
        if (isIgnoredPageError(error.message)) return;
        errors.push(`Uncaught: ${error.message}`);
      });
      page.on('console', message => {
        if (message.type() !== 'error') return;
        if (isIgnoredConsoleError(message.text(), allowedDocumentStatuses)) return;
        errors.push(`Console: ${message.text()}`);
      });
      page.on('response', response => {
        if (new URL(response.url()).origin !== origin || response.status() < 400) return;
        if (isIgnoredHttpStatus(response.status(), response.request().resourceType(), allowedDocumentStatuses)) return;
        errors.push(`HTTP ${response.status()}: ${response.url()}`);
      });
      page.on('requestfailed', request => {
        // Next cancels prefetch/navigation requests when changing routes.
        // HTTP errors are not in the cancellation list.
        if (new URL(request.url()).origin === origin && !isCancelledRequest(request.failure()?.errorText))
          errors.push(`Resource: ${request.url()} ${request.failure()?.errorText}`);
      });
    });
    await use(audit);
    await info.attach('browser-audit', { body: JSON.stringify({ providers, errors }, null, 2), contentType: 'application/json' });
    expect(errors, 'Unexpected browser errors or network traffic').toEqual([]);
  }, { auto: true }],
});
export async function ready(page: Page) {
  await expect.poll(() => page.evaluate(() => window.__goloAnalyticsAllowed)).toBe(false);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  // Linux WebKit left document.fonts.ready pending on /how-it-works after the
  // heading was visible (run 50336785075). The site uses system fonts. A
  // browser that settles the promise still wins the race immediately.
  await page.evaluate(() => Promise.race([
    document.fonts.ready,
    new Promise((resolve) => window.setTimeout(resolve, 2000)),
  ]));
}
export async function noOverflow(page: Page) {
  const geometry = await page.evaluate(() => {
    const viewport = document.documentElement.clientWidth;
    const width = Math.max(document.documentElement.scrollWidth, document.body.scrollWidth);
    const offenders: { right: number; tag: string; cls: string }[] = [];
    if (width > viewport + 1) {
      for (const el of document.querySelectorAll('body *')) {
        const rect = el.getBoundingClientRect();
        if (rect.width < 20 || rect.right <= viewport + 1) continue;
        let clipped = false;
        for (let parent = el.parentElement; parent && parent !== document.body; parent = parent.parentElement) {
          const overflow = getComputedStyle(parent).overflowX;
          if (overflow !== 'hidden' && overflow !== 'clip' && overflow !== 'auto' && overflow !== 'scroll') continue;
          const parentRect = parent.getBoundingClientRect();
          if (parentRect.left >= -1 && parentRect.right <= viewport + 1) {
            clipped = true;
            break;
          }
        }
        if (!clipped) offenders.push({ right: Math.round(rect.right), tag: el.tagName, cls: String(el.className).slice(0, 60) });
      }
      offenders.sort((a, b) => b.right - a.right);
    }
    return { viewport, width, offenders: offenders.slice(0, 4) };
  });
  expect(geometry.width, JSON.stringify(geometry)).toBeLessThanOrEqual(geometry.viewport + 1);
}
