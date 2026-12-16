// Shell, copy and the honesty note (acceptance §8.1, §8.2, §8.12, §8.13).

import { expect, test } from '@playwright/test';
import { formatTanggal } from '../src/lib/format';
import { formatAngka, isDesktop, isPhone, manifest, openApp } from './helpers';

test('Beranda greets by time of day and shows stats, the roulette and the data note', async ({ page }) => {
  await openApp(page, '/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/^Selamat (pagi|siang|sore|malam), Mira$/);
  await expect(page.getByTestId('stats')).toHaveText('0 tempat mau dicoba · 0 sudah pernah');
  await expect(page.getByRole('heading', { name: 'Laper apa hari ini?' })).toBeVisible();
  await expect(page.getByTestId('tentang-data-ringkas')).toContainText(
    `Data tempat: ${formatAngka(manifest.total)} tempat per ${formatTanggal(manifest.snapshotDate)}, sumber OpenStreetMap + kurasi pribadi.`,
  );
  await expect(page.getByRole('button', { name: 'Bagi Tagihan' })).toBeVisible();
});

test('phones get four bottom tabs; wide windows get the side rail', async ({ page }, info) => {
  await openApp(page, '/');
  const nav = page.getByRole('navigation', { name: 'Navigasi utama' });
  if (isPhone(info)) {
    for (const tab of ['Beranda', 'Jelajahi', 'Peta', 'Tersimpan']) await expect(nav.getByRole('link', { name: tab })).toBeVisible();
  } else {
    await expect(nav.getByRole('link', { name: 'Jelajahi & Peta' })).toBeVisible();
  }
});

const ENGLISH = /\b(Save|Cancel|Delete|Loading|Error|Submit|Close|Open|Settings|Home|Explore|Saved|Search|Back|Next|Done|Edit|Remove|Add|Yes|No|Welcome|Hello|Sorry|Please|Try again|Unknown|Price|Hours|Results|Show more|Reset|Filter by|Nearby|Directions|Spin|Wishlist|Rating)\b/;

test('app-authored UI copy is Indonesian on every screen (venue names and OSM attribution excluded)', async ({ page }) => {
  for (const path of ['/', '/jelajahi', '/peta', '/tersimpan', '/tersimpan/tambah']) {
    await openApp(page, path);
    const texts = await page.evaluate(() => {
      const out: string[] = [];
      // Excluded: official venue names, the OSM attribution, toasts (they quote
      // venue names) and the install hint, whose spec-mandated text quotes iOS's
      // own English button labels ("Share", "Open as Web App").
      const skip = (el: Element) =>
        el.closest('[data-venue-name], .leaflet-control-attribution, [role="status"] .pointer-events-auto, [data-testid="install-hint"] p');
      document.querySelectorAll('h1, h2, h3, p, button, a, label, legend, summary, span, li').forEach((el) => {
        if (skip(el) || el.children.length > 0) return;
        const t = (el.textContent ?? '').trim();
        if (t) out.push(t);
      });
      document.querySelectorAll('[aria-label], [placeholder], [title]').forEach((el) => {
        if (skip(el)) return;
        for (const attr of ['aria-label', 'placeholder', 'title']) {
          const v = el.getAttribute(attr);
          if (v) out.push(v);
        }
      });
      return out;
    });
    const english = texts.filter((t) => ENGLISH.test(t));
    expect(english, `English copy on ${path}`).toEqual([]);
  }
});

test('no emoji is rendered anywhere', async ({ page }) => {
  for (const path of ['/', '/jelajahi', '/tersimpan', '/tersimpan/tambah']) {
    await openApp(page, path);
    const text = await page.evaluate(() => document.body.innerText);
    expect(/\p{Emoji_Presentation}|️/u.test(text), path).toBe(false);
  }
});

test('the iOS install hint shows once on iPhone Safari and stays dismissed', async ({ page }, info) => {
  await openApp(page, '/');
  const hint = page.getByTestId('install-hint');
  if (info.project.name !== 'iphone-17-pro-webkit') {
    await expect(hint).toHaveCount(0);
    return;
  }
  await expect(hint).toContainText("Biar gampang diakses: Share → Tambahkan ke Layar Utama → biarkan 'Open as Web App' nyala.");
  await hint.getByRole('button', { name: 'Oke, ngerti' }).click();
  await expect(hint).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Laper apa hari ini?' })).toBeVisible();
  await expect(page.getByTestId('install-hint')).toHaveCount(0);
});

test('desktop keyboard: skip link first, visible focus ring', async ({ page, browserName }, info) => {
  test.skip(!isDesktop(info), 'keyboard check runs on desktop projects');
  // Safari tabs to links only with "Press Tab to highlight each item" (or Option+Tab),
  // which Playwright's WebKit doesn't emulate; checked by hand in Safari (QA.md).
  test.skip(browserName === 'webkit', 'Safari link tabbing depends on a system setting');
  await openApp(page, '/');
  await page.keyboard.press('Tab');
  const skip = page.getByRole('link', { name: 'Langsung ke konten' });
  await expect(skip).toBeFocused();
  await page.keyboard.press('Tab');
  const outline = await page.evaluate(() => getComputedStyle(document.activeElement as Element).outlineStyle);
  expect(outline).not.toBe('none');
});
