import type { Locator, Page } from '@playwright/test';
import { test, expect, ready, noOverflow } from './fixtures';

type ChipGeometry = { inside: boolean; height: number; right: number; rowRight: number; scrollLeft: number };

async function geometry(strip: Locator, label: string): Promise<ChipGeometry> {
  const measured = await strip.evaluate((row, name) => {
    const chip = [...row.querySelectorAll('button')].find((button) => (button.textContent ?? '').trim().startsWith(name));
    if (!chip || !(row instanceof HTMLElement)) return null;
    const chipBox = chip.getBoundingClientRect();
    const rowBox = row.getBoundingClientRect();
    return {
      inside: chipBox.width > 0 && chipBox.left >= rowBox.left - 1 && chipBox.right <= rowBox.right + 1,
      height: chipBox.height,
      right: chipBox.right,
      rowRight: rowBox.right,
      scrollLeft: row.scrollLeft,
    };
  }, label);
  if (!measured) throw new Error(`no chip starting with ${label}`);
  return measured;
}

async function wheelUntilInside(page: Page, strip: Locator, label: string, delta: number) {
  const stripBox = await strip.boundingBox();
  if (!stripBox) throw new Error('chip strip has no box');
  await page.mouse.move(stripBox.x + stripBox.width / 2, stripBox.y + Math.min(stripBox.height / 2, 20));
  // Linux WebKit applies a smaller wheel delta than Chromium, so the same
  // gesture needs more repetitions before the last chip clears the row.
  for (let attempt = 0; attempt < 40; attempt += 1) {
    if ((await geometry(strip, label)).inside) return;
    await page.mouse.wheel(delta, 0);
  }
}

/**
 * locator.click scrolls an off-screen control into view on its own, so it
 * cannot catch a strip the pointer cannot reach. The wheel and the coordinate
 * click do not scroll for us.
 */
for (const [path, group, firstName, lastName, query] of [
  ['/games', 'Filter games by type', 'All games', 'Side games', 'filter=side'],
  ['/blog', 'Filter posts by topic', 'All posts', 'Product updates', 'topic=product'],
] as const) {
  test(`${path} chip strip scrolls, selects, and stays on the page`, async ({ page, audit }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    await page.goto(path);
    await ready(page);
    await page.getByRole('button', { name: 'Decline', exact: true }).click();
    const strip = page.getByRole('group', { name: group });
    await strip.scrollIntoViewIfNeeded();
    const first = strip.getByRole('button', { name: new RegExp(`^${firstName}`) });
    const last = strip.getByRole('button', { name: new RegExp(`^${lastName}`) });
    await expect(first).toHaveAttribute('aria-current', 'true');
    const offScreen = await geometry(strip, lastName);
    expect(offScreen.inside, JSON.stringify(offScreen)).toBe(false);
    expect(offScreen.right).toBeGreaterThan(offScreen.rowRight + 8);
    expect(offScreen.height).toBeGreaterThanOrEqual(44);
    await noOverflow(page);

    await wheelUntilInside(page, strip, lastName, 280);
    const revealed = await geometry(strip, lastName);
    expect(revealed.scrollLeft).toBeGreaterThan(offScreen.scrollLeft);
    expect(revealed.inside, JSON.stringify(revealed)).toBe(true);
    await noOverflow(page);

    const lastBox = await last.boundingBox();
    if (!lastBox) throw new Error(`${lastName} has no box after scrolling`);
    await page.mouse.click(lastBox.x + lastBox.width / 2, lastBox.y + lastBox.height / 2);
    await expect(page).toHaveURL(new RegExp(query));
    await expect(last).toHaveAttribute('aria-current', 'true');
    await expect(last).not.toHaveAttribute('aria-pressed', /.+/);
    const historyLength = await page.evaluate(() => window.history.length);
    const again = await last.boundingBox();
    if (!again) throw new Error(`${lastName} moved off the strip after selection`);
    await page.mouse.click(again.x + again.width / 2, again.y + again.height / 2);
    await expect.poll(() => page.evaluate(() => window.history.length)).toBe(historyLength);

    await page.reload();
    await ready(page);
    await expect(page).toHaveURL(new RegExp(query));
    const stripAfter = page.getByRole('group', { name: group });
    const lastAfter = stripAfter.getByRole('button', { name: new RegExp(`^${lastName}`) });
    const firstAfter = stripAfter.getByRole('button', { name: new RegExp(`^${firstName}`) });
    await expect(lastAfter).toHaveAttribute('aria-current', 'true');
    await lastAfter.focus();
    for (let step = 0; step < 12 && await firstAfter.evaluate((el) => el !== document.activeElement); step += 1) {
      await page.keyboard.press('Shift+Tab');
    }
    await expect(firstAfter).toBeFocused();
    expect(await firstAfter.evaluate((el) => parseFloat(getComputedStyle(el).outlineWidth))).toBeGreaterThan(0);
    expect((await geometry(stripAfter, firstName)).inside).toBe(true);
    const firstBox = await firstAfter.boundingBox();
    if (!firstBox) throw new Error(`${firstName} has no box`);
    await page.mouse.click(firstBox.x + firstBox.width / 2, firstBox.y + firstBox.height / 2);
    await expect(page).toHaveURL((url) => url.search === '');
    await noOverflow(page);
    expect(audit.providers).toEqual([]);
  });
}
