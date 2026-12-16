// Layout, touch, motion, theme and accessibility (acceptance §8.10–§8.12).

import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { expectToast, feedback, isDesktop, isPhone, openApp, recordFeedback } from './helpers';

const SCREENS = ['/', '/jelajahi', '/peta', '/tersimpan', '/tersimpan/tambah'];

test('no horizontal scroll at any window width', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop-chromium', 'widths are swept in one project');
  test.setTimeout(300_000); // 8 widths × 5 screens
  for (const width of [320, 375, 402, 768, 1024, 1280, 1440, 1920]) {
    await page.setViewportSize({ width, height: 800 });
    for (const path of SCREENS) {
      await openApp(page, path);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow, `${path} at ${width}px`).toBeLessThanOrEqual(0);
    }
  }
});

test('touch targets are at least 44px on phones', async ({ page }, info) => {
  test.skip(!isPhone(info), 'phones only');
  for (const path of ['/', '/jelajahi', '/tersimpan', '/tersimpan/tambah']) {
    await openApp(page, path);
    const small = await page.evaluate(() => {
      // A card's name button stretches its hit area over the whole card (::after
      // overlay), so its real target is the card, not the text box.
      const target = (el: HTMLElement) =>
        (el.matches('[data-venue-name]') ? el.closest('article') ?? el : el).getBoundingClientRect();
      return [...document.querySelectorAll<HTMLElement>('button, nav a, a.press, [role="radio"], [role="switch"], [role="tab"]')]
        .filter((el) => {
          if (el.closest('.leaflet-container')) return false;
          const own = el.getBoundingClientRect();
          if (own.width === 0 || own.height === 0) return false;
          const r = target(el);
          return r.height < 44 || r.width < 44;
        })
        .map((el) => `${el.tagName} "${(el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 40)}" ${Math.round(target(el).width)}×${Math.round(target(el).height)}`);
    });
    expect(small, path).toEqual([]);
  }
});

test('inputs never go below 16px (no iOS focus zoom)', async ({ page }) => {
  await openApp(page, '/tersimpan/tambah');
  const sizes = await page.evaluate(() =>
    [...document.querySelectorAll('input, textarea, select')].map((el) => parseFloat(getComputedStyle(el).fontSize)),
  );
  expect(sizes.length).toBeGreaterThan(0);
  expect(Math.min(...sizes)).toBeGreaterThanOrEqual(16);
  await openApp(page, '/jelajahi');
  expect(parseFloat(await page.getByPlaceholder('Cari tempat…').first().evaluate((el) => getComputedStyle(el).fontSize))).toBeGreaterThanOrEqual(16);
});

test('split view only when both panes fit; tabs otherwise', async ({ page }, info) => {
  test.skip(!isDesktop(info), 'desktop only');
  await page.setViewportSize({ width: 1280, height: 800 });
  await openApp(page, '/jelajahi');
  await expect(page.getByTestId('map')).toBeVisible();
  await page.setViewportSize({ width: 900, height: 800 });
  await expect(page.getByTestId('map')).toHaveCount(0);
  await expect(page.getByRole('navigation', { name: 'Navigasi utama' }).getByRole('link', { name: 'Peta' })).toBeVisible();
  await page.setViewportSize({ width: 1100, height: 500 });
  await expect(page.getByTestId('map')).toHaveCount(0);
});

test('dark mode follows the system setting', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await openApp(page, '/');
  expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe('rgb(30, 23, 20)');
  await page.emulateMedia({ colorScheme: 'light' });
  expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe('rgb(251, 247, 240)');
});

test('"Mau coba" with reduced motion: toast + badge, no confetti', async ({ page }, info) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openApp(page, '/jelajahi');
  await recordFeedback(page);
  await page.locator('article[data-venue-id]').first().getByRole('button', { name: 'Mau coba' }).click();
  await expectToast(page, /masuk daftar Mau coba/);
  await expect(page.getByTestId('tab-badge').first()).toBeVisible();
  if (isPhone(info)) await expect(page.getByTestId('tab-badge').first()).toContainText('1');
  expect((await feedback(page)).confetti).toBe(false);
});

test('"Mau coba" with normal motion: confetti + toast', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await openApp(page, '/jelajahi');
  await recordFeedback(page);
  await page.locator('article[data-venue-id]').first().getByRole('button', { name: 'Mau coba' }).click();
  await expectToast(page, /masuk daftar Mau coba/);
  await expect.poll(async () => (await feedback(page)).confetti, { message: 'confetti appeared' }).toBe(true);
});

for (const scheme of ['light', 'dark'] as const) {
  test(`colour contrast passes axe in ${scheme} mode`, async ({ page }, info) => {
    test.skip(info.project.name !== 'phone-375' && info.project.name !== 'desktop-chromium', 'axe runs on Chromium');
    await page.emulateMedia({ colorScheme: scheme });
    for (const path of ['/', '/jelajahi', '/tersimpan']) {
      await openApp(page, path);
      const results = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa'])
        .exclude('.leaflet-container')
        .analyze();
      const serious = results.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
      expect(serious.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(' | ')}`), `${path} (${scheme})`).toEqual([]);
    }
  });
}
