// Search-engine metadata and the curated places' static pages. These are head
// tags and plain HTML, the same in every browser, so they run on desktop
// Chromium only.

import { expect, test, type TestInfo } from '@playwright/test';
import { LOCALES, localizePath, type Locale } from '../src/i18n/locales';
import { en } from '../src/i18n/messages/en';
import { id, type Messages } from '../src/i18n/messages/id';
import { ja } from '../src/i18n/messages/ja';
import { ko } from '../src/i18n/messages/ko';
import { su } from '../src/i18n/messages/su';
import { zh } from '../src/i18n/messages/zh';
import { pageMetaFor } from '../src/lib/seo';
import { openApp, stubTiles, venues } from './helpers';

const SITE = 'https://mira-makan.netlify.app';
const MESSAGES: Record<Locale, Messages> = { id, en, su, zh, ko, ja };
const curated = venues.filter((v) => v.source === 'kurasi');
const slug = (venueId: string) => venueId.replace(/^kurasi-/, '');
const onlyDesktopChromium = (info: TestInfo) => test.skip(info.project.name !== 'desktop-chromium', 'desktop Chromium only');

test('each screen has its own title and canonical link; personal screens are noindex', async ({ page }, info) => {
  onlyDesktopChromium(info);
  const screens = [
    ['/', /Cari Tempat Makan di Bandung/, '/'],
    ['/jelajahi', /^Jelajahi Tempat Makan di Bandung/, '/jelajahi'],
    ['/peta', /^Peta Tempat Makan di Bandung/, '/peta'],
  ] as const;
  for (const [path, title, canonical] of screens) {
    await openApp(page, path);
    await expect(page).toHaveTitle(title);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', SITE + canonical);
    // The links the page arrived with are replaced, never doubled.
    await expect(page.locator('link[rel="canonical"]')).toHaveCount(1);
    await expect(page.locator('link[rel="alternate"][hreflang]')).toHaveCount(LOCALES.length + 1);
    await expect(page.locator('meta[name="robots"]')).toHaveCount(0);
  }
  await openApp(page, '/tersimpan');
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex');
  await expect(page.locator('link[rel="canonical"]')).toHaveCount(0);
  // Moving on inside the app lifts the noindex Tersimpan's page arrived with.
  await page.getByRole('link', { name: /^Jelajahi/ }).first().click();
  await expect(page).toHaveURL(/\/jelajahi$/);
  await expect(page.locator('meta[name="robots"]')).toHaveCount(0);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', `${SITE}/jelajahi`);
});

test.describe('before any JavaScript runs', () => {
  test.use({ javaScriptEnabled: false });

  test("each screen's own HTML already names it, in every language", async ({ page }, info) => {
    onlyDesktopChromium(info);
    for (const locale of LOCALES) {
      for (const screen of ['/', '/jelajahi', '/peta']) {
        const path = localizePath(screen, locale);
        const meta = pageMetaFor(screen, MESSAGES[locale].seo);
        await page.goto(path);
        await expect(page, path).toHaveTitle(meta.title);
        await expect(page.locator('meta[name="description"]'), path).toHaveAttribute('content', meta.description);
        await expect(page.locator('link[rel="canonical"]'), path).toHaveAttribute('href', SITE + path);
        await expect(page.locator('link[rel="alternate"][hreflang]'), path).toHaveCount(LOCALES.length + 1);
        await expect(page.locator('meta[property="og:url"]'), path).toHaveAttribute('content', SITE + path);
        await expect(page.locator('meta[name="robots"]'), path).toHaveCount(0);
      }
      for (const screen of ['/tersimpan', '/tersimpan/tambah']) {
        const path = localizePath(screen, locale);
        await page.goto(path);
        await expect(page.locator('meta[name="robots"]'), path).toHaveAttribute('content', 'noindex');
        await expect(page.locator('link[rel="canonical"]'), path).toHaveCount(0);
      }
    }
    // A shared filter link keeps its screen's copy.
    await page.goto('/jelajahi?masakan=sunda');
    await expect(page).toHaveTitle(id.seo.jelajahi.title);
  });
});

test('the home page has link-preview tags and valid structured data', async ({ page }, info) => {
  onlyDesktopChromium(info);
  await openApp(page, '/');
  const ld = JSON.parse((await page.locator('script[type="application/ld+json"]').textContent()) ?? '');
  expect(ld['@graph'].map((g: { '@type': string }) => g['@type'])).toEqual(['WebSite', 'WebApplication']);
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content', `${SITE}/og-image.png`);
  expect((await page.request.get('/og-image.png')).status()).toBe(200);
});

test('every curated place has its own page with the checked facts', async ({ page }, info) => {
  onlyDesktopChromium(info);
  const v = curated.find((x) => x.id === 'kurasi-braga-permai')!;
  await page.goto('/tempat/braga-permai');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(v.name);
  await expect(page).toHaveTitle('Braga Permai Bandung: Harga, Jam Buka, Menu Andalan | Mira Makan');
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', `${SITE}/tempat/braga-permai`);
  await expect(page.getByText(v.signature!, { exact: true })).toBeVisible();
  const ld = JSON.parse((await page.locator('script[type="application/ld+json"]').textContent()) ?? '');
  expect(ld['@graph'][0]).toMatchObject({ '@type': 'Restaurant', name: v.name });

  for (const o of curated) {
    const res = await page.request.get(`/tempat/${slug(o.id)}`);
    expect(res.status(), o.id).toBe(200);
    expect(await res.text(), o.id).toContain(`<link rel="canonical" href="${SITE}/tempat/${slug(o.id)}">`);
  }
});

test('a place page opens the place in the app, and the app links back', async ({ page }, info) => {
  onlyDesktopChromium(info);
  await stubTiles(page);
  await page.goto('/tempat/braga-permai');
  await page.getByRole('link', { name: 'Buka di Mira Makan' }).click();
  const sheet = page.locator('dialog[open]');
  await expect(sheet.locator('[data-venue-name]')).toHaveText('Braga Permai');
  await expect(sheet.getByRole('link', { name: 'Halaman tempat ini' })).toHaveAttribute('href', '/tempat/braga-permai');
});

test('the list page, sitemap and robots.txt cover every curated place', async ({ page }, info) => {
  onlyDesktopChromium(info);
  await page.goto('/tempat');
  await expect(page.locator('main .list a')).toHaveCount(curated.length);
  const sitemap = await (await page.request.get('/sitemap.xml')).text();
  // Every page once per language.
  expect(sitemap.match(/<loc>/g)).toHaveLength((curated.length + 4) * LOCALES.length);
  for (const o of curated) expect(sitemap).toContain(`<loc>${SITE}/tempat/${slug(o.id)}</loc>`);
  expect(await (await page.request.get('/robots.txt')).text()).toContain(`Sitemap: ${SITE}/sitemap.xml`);
});
