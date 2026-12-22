import { test, expect, ready, tag, origin } from './fixtures';
const key = 'golo.analytics.consent.v2';
test('privacy named-property collision: direct, reload, navigation and decline', async ({ page, audit }) => {
  // Current copy puts #clarity on /cookies. Recreate that real DOM named
  // property on /privacy before hydration, preserving coverage if copy moves.
  await page.addInitScript(() => {
    document.addEventListener('DOMContentLoaded', () => {
      if (!document.getElementById('clarity')) {
        const section = document.createElement('section');
        section.id = 'clarity'; section.textContent = 'Historical Clarity section';
        document.body.append(section);
      }
    });
  });
  await page.goto('/privacy');
  await ready(page);
  await expect(page.locator('#clarity')).toBeVisible();
  expect(await page.evaluate(() => (window as unknown as { clarity: unknown }).clarity === document.getElementById('clarity'))).toBe(true);
  await expect(page.getByRole('region', { name: 'Analytics choice', exact: true })).toBeVisible();
  expect(audit.providers).toEqual([]);
  await page.reload(); await ready(page);
  await page.getByRole('button', { name: 'Decline', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Decline analytics', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await page.reload(); await ready(page);
  await expect(page.getByRole('region', { name: 'Analytics choice', exact: true })).toHaveCount(0);
  await page.goto('/'); await ready(page);
  await page.getByRole('link', { name: 'Privacy choices', exact: true }).click();
  await expect(page).toHaveURL(/\/privacy#analytics-choices$/);
  await expect(page.getByRole('button', { name: 'Decline analytics', exact: true })).toHaveAttribute('aria-pressed', 'true');
  expect(audit.providers).toEqual([]);
});
test('allow persists; withdrawal reloads, clears cookies and stops requests', async ({ page, context, audit }) => {
  await page.goto('/privacy'); await ready(page);
  await page.getByRole('group', { name: 'Analytics choice' }).getByRole('button', { name: 'Allow analytics' }).click();
  await expect.poll(() => audit.providers.length).toBe(1);
  expect(audit.providers).toEqual([tag]);
  expect(await page.evaluate(() => window.__goloAnalyticsConfigured)).toBe(true);
  const dataLayer = await page.evaluate(() => JSON.stringify(window.dataLayer));
  expect(dataLayer).toContain('G-BROWSERTEST');
  expect(dataLayer).not.toMatch(/@/);
  await expect(page.locator('script[src*="clarity.ms"]')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Allow analytics', exact: true })).toHaveAttribute('aria-pressed', 'true');
  // The reload's tag request happens after AnalyticsLoader's deferred effect
  // and Next's afterInteractive script. On WebKit and Firefox a poll for "at
  // least one" succeeds on the pre-reload request, so the baseline was saved
  // before the reload's own request. Wait for that script's load event. A
  // cached tag still fires load and does not have to add a second request.
  await page.addInitScript(() => {
    document.addEventListener('load', (event) => {
      const target = event.target;
      if (!(target instanceof HTMLScriptElement)) return;
      if (!target.src.includes('googletagmanager.com/gtag/js')) return;
      (window as Window & { __goloTagLoaded?: boolean }).__goloTagLoaded = true;
    }, true);
  });
  await page.reload();
  await expect.poll(() => page.evaluate(() => {
    const state = window as Window & { __goloAnalyticsConfigured?: boolean; __goloTagLoaded?: boolean };
    return state.__goloAnalyticsConfigured === true && state.__goloTagLoaded === true;
  })).toBe(true);
  const engine = page.context().browser()?.browserType().name();
  const grantedLoads = audit.providers.length;
  if (engine === 'chromium') expect(grantedLoads).toBe(2);
  else expect(grantedLoads).toBeGreaterThanOrEqual(1);
  await context.addCookies(['_ga', '_ga_BROWSER', '_clck', '_clsk'].map(name => ({ name, value: 'synthetic', url: origin })));
  const navigated = page.waitForEvent('framenavigated', frame => frame === page.mainFrame());
  await page.getByRole('button', { name: 'Decline analytics', exact: true }).click();
  await navigated; await ready(page);
  expect(await page.evaluate(k => localStorage.getItem(k), key)).toBe('denied');
  expect((await context.cookies()).filter(c => /^(_ga|_cl)/.test(c.name))).toEqual([]);
  expect(await page.evaluate(() => window.__goloAnalyticsConfigured)).toBeUndefined();
  await page.reload(); await ready(page);
  expect(audit.providers.every((url) => url === tag)).toBe(true);
  expect(audit.providers.length).toBe(grantedLoads);
  await expect(page.locator('script[src*="clarity.ms"]')).toHaveCount(0);
});
test('GPC overrides a saved grant', async ({ page, audit }) => {
  await page.addInitScript(k => {
    localStorage.setItem(k, 'granted');
    Object.defineProperty(navigator, 'globalPrivacyControl', { value: true });
  }, key);
  await page.goto('/privacy'); await ready(page);
  await expect(page.getByRole('button', { name: 'Allow analytics' })).toBeDisabled();
  await expect(page.getByRole('status')).toContainText('Global Privacy Control');
  expect(audit.providers).toEqual([]);
});
test('unavailable storage supports a page-only decline', async ({ page, audit }) => {
  await page.addInitScript(() => Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('Blocked', 'SecurityError'); } }));
  await page.goto('/privacy'); await ready(page);
  await page.getByRole('button', { name: 'Decline analytics' }).click();
  await expect(page.getByRole('status')).toContainText("isn't letting the site save");
  await page.reload(); await ready(page);
  await expect(page.getByRole('region', { name: 'Analytics choice', exact: true })).toBeVisible();
  expect(audit.providers).toEqual([]);
});
test('cookies contains the native Clarity named property', async ({ page, audit }) => {
  await page.goto('/cookies'); await ready(page);
  await expect(page.locator('#clarity')).toBeVisible();
  expect(await page.evaluate(() => (window as unknown as { clarity: unknown }).clarity === document.getElementById('clarity'))).toBe(true);
  await page.getByRole('button', { name: 'Decline analytics' }).click();
  expect(audit.providers).toEqual([]);
});
