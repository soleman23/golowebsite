import { test, expect, ready, noOverflow } from './fixtures';
import { establishedPages } from './routes';
for (const path of establishedPages) {
  test(`page health ${path}`, async ({ page, audit }) => {
    await page.goto(path); await ready(page); await noOverflow(page);
    expect(audit.providers).toEqual([]);
  });
}
for (const width of [320, 390, 760, 1280]) {
  test(`navigation and FAQ at ${width}px`, async ({ page, audit }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto('/'); await ready(page); await noOverflow(page);
    await page.getByRole('button', { name: 'Decline', exact: true }).click();
    const nav = page.getByRole('navigation', { name: 'Primary', exact: true });
    const opener = nav.getByRole('button', { name: 'Open menu' });
    if (await opener.isVisible()) {
      await opener.focus(); await page.keyboard.press('Enter');
      await expect(nav.getByRole('button', { name: 'Close menu' }).first()).toHaveAttribute('aria-expanded', 'true');
      await noOverflow(page);
      await page.keyboard.press('Escape');
      await expect(opener).toHaveAttribute('aria-expanded', 'false');
      await expect(opener).toBeFocused();
      await page.keyboard.press('Enter');
      await nav.getByRole('button', { name: 'Close menu' }).first().click();
      await opener.click();
    }
    await nav.getByRole('link', { name: 'Games', exact: true }).filter({ visible: true }).click();
    await expect(page).toHaveURL(/\/games$/);
    if (width <= 760) {
      await expect(opener).toHaveAttribute('aria-expanded', 'false');
      await opener.click();
    }
    await expect(nav.getByRole('link', { name: 'Games', exact: true }).filter({ visible: true })).toHaveAttribute('aria-current', 'page');
    if (width <= 760) await page.keyboard.press('Escape');
    await noOverflow(page);
    await page.goto('/faq'); await ready(page);
    const question = page.getByRole('main').getByRole('button', { expanded: false }).first();
    const name = (await question.innerText()).replace(/\s*\+$/, '').trim();
    await question.focus(); await page.keyboard.press('Tab'); await page.keyboard.press('Shift+Tab');
    await expect(question).toBeFocused();
    expect(await question.evaluate(el => parseFloat(getComputedStyle(el, '::after').outlineWidth))).toBeGreaterThan(0);
    await page.keyboard.press('Enter');
    const expanded = page.getByRole('button', { name, exact: true });
    await expect(expanded).toHaveAttribute('aria-expanded', 'true');
    await expect(page.getByRole('region', { name, exact: true })).toBeVisible();
    await noOverflow(page);
    await expanded.press('Enter'); await expect(expanded).toHaveAttribute('aria-expanded', 'false');
    expect(audit.providers).toEqual([]);
  });
}
for (const [path, group, label, query] of [
  ['/games', 'Filter games by type', 'Match play', 'filter=match'],
  ['/blog', 'Filter posts by topic', 'Side-game etiquette', 'topic=etiquette'],
]) {
  test(`filter ${path} changes results and URL`, async ({ page, audit }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(path); await ready(page);
    await page.getByRole('button', { name: 'Decline', exact: true }).click();
    await expect(page.getByRole('group', { name: group }).getByRole('button').first()).toHaveAttribute('aria-current', 'true');
    const results = path === '/games'
      ? page.getByRole('region', { name: 'Every game GoLo scores' }).getByRole('listitem')
      : page.getByRole('region', { name: /Latest posts|Side-game etiquette/ }).getByRole('listitem');
    const before = await results.filter({ visible: true }).allTextContents();
    const chip = page.getByRole('group', { name: group }).getByRole('button', { name: new RegExp(label) });
    // Keyboard activation remains stable when focus scrolls a snapping chip strip.
    await chip.focus(); await chip.press('Enter');
    await expect(chip).toHaveAttribute('aria-current', 'true');
    await expect(page).toHaveURL(new RegExp(query));
    let visibleCount = 0;
    await expect.poll(async () => {
      const texts = await results.filter({ visible: true }).allTextContents();
      visibleCount = texts.length;
      return texts;
    }).not.toEqual(before);
    expect(visibleCount).toBeGreaterThan(0);
    await noOverflow(page);
    await page.reload(); await ready(page);
    await expect(chip).toHaveAttribute('aria-current', 'true');
    expect(audit.providers).toEqual([]);
  });
}
for (const path of ['/glossary', '/rules']) {
  test(`search ${path} and clear with keyboard`, async ({ page, audit }) => {
    await page.setViewportSize({ width: 320, height: 844 });
    await page.goto(path); await ready(page);
    await page.getByRole('button', { name: 'Decline', exact: true }).click();
    const search = page.getByRole('searchbox');
    await search.fill('zzzxnonexistent');
    await expect(page.getByRole('main')).toContainText(/No (?:terms|rules|results|match)/i);
    expect(page.url()).not.toContain('zzzxnonexistent');
    await noOverflow(page);
    await search.press('Escape'); await expect(search).toHaveValue(''); await expect(search).toBeFocused();
    await search.fill('bunker');
    await expect(page.getByRole('main').getByRole('link', { name: /bunker/i }).filter({ visible: true }).first()).toBeVisible();
    await noOverflow(page);
    expect(audit.providers).toEqual([]);
  });
}
test('chooser updates recommendations and persists answers in URL', async ({ page, audit }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/games/chooser'); await ready(page);
  await page.getByRole('button', { name: 'Decline', exact: true }).click();
  const players = page.getByRole('group', { name: 'How many are playing?' });
  await players.getByRole('radio', { name: '4', exact: true }).check();
  await expect(page).toHaveURL(/players=4/);
  await expect(page.getByRole('region', { name: 'What to play' }).getByRole('link', { name: /guide/i }).first()).toBeVisible();
  await noOverflow(page);
  await page.reload(); await ready(page);
  await expect(players.getByRole('radio', { name: '4', exact: true })).toBeChecked();
  expect(audit.providers).toEqual([]);
});
test('newsletter validates locally and displays mocked submission success', async ({ page, audit }) => {
  let submissions = 0;
  await page.route('http://127.0.0.1:3100/api/subscribe', async route => {
    expect(route.request().method()).toBe('POST');
    expect(route.request().postDataJSON()).toMatchObject({ email: 'browser@example.test' });
    submissions++;
    await route.fulfill({ json: { ok: true } });
  });
  await page.goto('/blog'); await ready(page);
  await page.getByRole('button', { name: 'Decline', exact: true }).click();
  const email = page.getByRole('textbox', { name: 'Email address' });
  await email.fill('invalid');
  await page.getByRole('button', { name: 'Join the list' }).click();
  await expect(email).toHaveAttribute('aria-invalid', 'true');
  await expect(email).toBeFocused();
  expect(submissions).toBe(0);
  await email.fill('browser@example.test');
  await page.getByRole('button', { name: 'Join the list' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'on the list' })).toBeVisible();
  expect(submissions).toBe(1);
  expect(audit.providers).toEqual([]);
  expect(audit.errors.join('\n')).not.toContain('browser@example.test');
});
test('both store buttons link to the live listings and send the same click event', async ({ page }) => {
  const stores = [
    ['app_store', 'Download on the App Store', 'https://apps.apple.com/us/app/golo-golf-skins-side-games/id6827364597?pt=129215873&ct=website&mt=8'],
    ['google_play', 'Get it on Google Play', 'https://play.google.com/store/apps/details?id=golf.golo.app'],
  ] as const;
  // The click event is what's under test, so the new tab never opens.
  await page.addInitScript(() => {
    window.addEventListener('click', event => {
      if ((event.target as Element).closest?.('a[target="_blank"]')) event.preventDefault();
    }, true);
  });
  await page.goto('/'); await ready(page);
  await page.getByRole('region', { name: 'Analytics choice', exact: true }).getByRole('button', { name: /^Allow/ }).click();
  await expect.poll(() => page.evaluate(() => window.__goloAnalyticsConfigured)).toBe(true);
  for (const [section, placement] of [['#top', 'hero'], ['#get', 'final_cta']]) {
    for (const [store, name, href] of stores) {
      const link = page.locator(section).getByRole('link', { name, exact: true });
      await expect(link).toHaveAttribute('href', href);
      await expect(link).toHaveAttribute('target', '_blank');
      await expect(link).toHaveAttribute('rel', 'noopener noreferrer');
      await link.click();
      const sent = await page.evaluate(() => (window.dataLayer ?? []).map(entry => Array.from(entry as ArrayLike<unknown>)).filter(entry => entry[1] === 'store_button_click').at(-1)?.[2]);
      expect(sent).toMatchObject({ store, placement, destination_configured: true });
    }
  }
  await expect(page.getByRole('main')).not.toContainText(/coming soon/i);
});
test('a campaign landing names its campaign in both store links', async ({ page }) => {
  await page.goto('/?utm_source=table_tent&utm_medium=print&utm_campaign=golo_launch_2026q4_sim_bay&utm_content=qr'); await ready(page);
  for (const section of ['#top', '#get']) {
    await expect(page.locator(section).getByRole('link', { name: 'Download on the App Store', exact: true }))
      .toHaveAttribute('href', 'https://apps.apple.com/us/app/golo-golf-skins-side-games/id6827364597?pt=129215873&ct=golo_launch_2026q4_sim_bay&mt=8');
    await expect(page.locator(section).getByRole('link', { name: 'Get it on Google Play', exact: true }))
      .toHaveAttribute('href', /&referrer=utm_source%3Dtable_tent%26utm_medium%3Dprint%26utm_campaign%3Dgolo_launch_2026q4_sim_bay$/);
  }
});
test('every page offers the iPhone app to Safari', async ({ page }) => {
  // Safari on iPhone draws the banner itself, so the tag is all the site
  // controls. One home page, one text page, one post: they build metadata
  // three different ways, and any of them could drop the layout's value.
  for (const path of ['/', '/faq', '/blog/who-pays-first']) {
    await page.goto(path);
    await expect(page.locator('meta[name="apple-itunes-app"]')).toHaveAttribute('content', 'app-id=6827364597');
  }
});
