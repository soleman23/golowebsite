import type { Page } from '@playwright/test';
import { test, expect, ready, noOverflow, origin } from './fixtures';
import { addedPages } from './routes';

const widths = [320, 760, 1100, 1440];

async function decline(page: Page) {
  const button = page.getByRole('button', { name: 'Decline', exact: true });
  if (await button.isVisible()) await button.click();
  await expect.poll(() => page.evaluate(() => localStorage.getItem('golo.analytics.consent.v2'))).toBe('denied');
}

/** Programmatic focus does not show :focus-visible. Tab away and back does. */
async function keyboardRing(page: Page, locator: ReturnType<Page['getByRole']>) {
  await locator.focus();
  await page.keyboard.press('Tab');
  await page.keyboard.press('Shift+Tab');
  await expect(locator).toBeFocused();
  expect(await locator.evaluate((el) => parseFloat(getComputedStyle(el).outlineWidth))).toBeGreaterThan(0);
}

for (const { path, heading } of addedPages) {
  test(`page health ${path}`, async ({ page, audit }) => {
    for (const width of widths) {
      await page.setViewportSize({ width, height: 900 });
      // WebKit on Linux can leave the load event waiting on a prefetch it
      // already cancelled. The document is ready before that. Status, the
      // heading, and the layout checks below still have to pass.
      const response = await page.goto(path, { waitUntil: 'domcontentloaded' });
      expect(response?.status(), path).toBe(200);
      await ready(page);
      await noOverflow(page);
      await expect(page.getByRole('heading', { level: 1 })).toContainText(heading);
      await decline(page);
      const footer = page.getByRole('contentinfo');
      const privacy = footer.getByRole('link', { name: 'Privacy Policy', exact: true });
      await expect(privacy).toBeVisible();
      await expect(privacy).toHaveAttribute('href', '/privacy');
      const nav = page.getByRole('navigation', { name: 'Primary', exact: true });
      if (width <= 760) await expect(nav.getByRole('button', { name: 'Open menu' })).toBeVisible();
      else await expect(nav.getByRole('link', { name: 'Games', exact: true })).toBeVisible();
      if (width === 320 || width === 1440) await keyboardRing(page, privacy);
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', `${origin}${path}`);
      const robots = page.locator('meta[name="robots"]');
      if (path === '/acceptable-use') {
        await expect(robots).toHaveAttribute('content', /noindex/);
      } else {
        expect(await robots.count()).toBe(0);
      }
    }
    if (path === '/contact') {
      const name = page.getByRole('textbox', { name: 'YOUR NAME' });
      await keyboardRing(page, name);
      await expect(page.getByRole('button', { name: 'Send message', exact: true })).toBeVisible();
    }
    await page.getByRole('contentinfo').getByRole('link', { name: 'Privacy Policy', exact: true }).click();
    await expect(page).toHaveURL(/\/privacy$/);
    await ready(page);
    expect(audit.providers).toEqual([]);
  });
}
