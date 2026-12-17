import { test, expect, ready, noOverflow } from './fixtures';

/**
 * Status, noindex, and the missing canonical are true on main today.
 * The distinct title "Page not found · GoLo" arrives with #318. Until that
 * merges, the current default title is also correct. Locking only the old
 * title would fail #318, and locking only the new one would fail main.
 */
const titlesWhile318IsOpen = [
  'GoLo — Score it. Track it. Settle it.',
  'Page not found · GoLo',
];

const unknown = ['/no-such-page', '/games/not-a-real-guide', '/blog/not-a-real-post'];

for (const path of unknown) {
  test(`unknown route ${path} renders the 404 page`, async ({ page, audit }) => {
    audit.allowDocumentStatus(404);
    const response = await page.goto(path);
    expect(response?.status()).toBe(404);
    await ready(page);
    await noOverflow(page);
    await expect(page.getByRole('heading', { level: 1 })).toContainText("That one's out of bounds.");
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
    await expect(page.locator('link[rel="canonical"]')).toHaveCount(0);
    expect(titlesWhile318IsOpen).toContain(await page.title());
    await page.getByRole('button', { name: 'Decline', exact: true }).click();
    await page.getByRole('link', { name: 'BACK TO THE CLUBHOUSE' }).click();
    await expect(page).toHaveURL(/\/$/);
    await ready(page);
    const home = await page.goto('/faq');
    expect(home?.status()).toBe(200);
    await expect(page.getByRole('heading', { level: 1 })).not.toContainText("That one's out of bounds.");
    expect(audit.providers).toEqual([]);
  });
}
