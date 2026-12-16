// The app in other languages: each language at its own address, a language
// menu that keeps you on the same screen, translated places, and a browser
// language that is only ever suggested, never forced.

import { expect, test, type Page, type TestInfo } from '@playwright/test';
import { stubTiles, venues } from './helpers';

const SITE = 'https://mira-makan.netlify.app';
const onlyDesktopChromium = (info: TestInfo) => test.skip(info.project.name !== 'desktop-chromium', 'desktop Chromium only');
const braga = venues.find((v) => v.id === 'kurasi-braga-permai')!;

/** Opens a route in any language and waits for its screen and the dataset. */
async function openIn(page: Page, path: string, navLabel: RegExp) {
  await stubTiles(page);
  await page.goto(path);
  await expect(page.getByRole('navigation', { name: navLabel }).first()).toBeVisible({ timeout: 30_000 });
  await expect(page.locator('[role="status"] .animate-spin')).toHaveCount(0, { timeout: 30_000 });
}

test('English lives at /en with its own words, title and language tags', async ({ page }, info) => {
  onlyDesktopChromium(info);
  await openIn(page, '/en/', /Main navigation/);
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page).toHaveTitle('Mira Makan — Find Places to Eat in Bandung');
  await expect(page.getByRole('heading', { name: 'What are you craving today?' })).toBeVisible();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Mira');
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', `${SITE}/en/`);
  await expect(page.locator('link[rel="alternate"][hreflang="id"]')).toHaveAttribute('href', `${SITE}/`);
  await expect(page.locator('link[rel="alternate"][hreflang="ja"]')).toHaveAttribute('href', `${SITE}/ja/`);
  await expect(page.locator('link[rel="alternate"][hreflang="x-default"]')).toHaveAttribute('href', `${SITE}/en/`);

  // Inside the app the links keep the language.
  await page.getByRole('link', { name: /^Explore/ }).first().click(); // "Explore & Map" in the side rail
  await expect(page).toHaveURL(/\/en\/jelajahi$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Explore' })).toBeVisible();
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', `${SITE}/en/jelajahi`);
});

test('the language menu opens the same screen in another language, and back', async ({ page }) => {
  await openIn(page, '/', /Navigasi utama/);
  await page.getByTestId('language-button').first().click();
  const menu = page.getByTestId('language-list');
  await expect(menu.getByRole('link')).toHaveCount(6);
  await expect(menu.getByRole('link', { name: 'Bahasa Indonesia' })).toHaveAttribute('aria-current', 'true');
  await menu.getByRole('link', { name: '한국어' }).click();
  await expect(page).toHaveURL(/\/ko\/$/);
  await expect(page.locator('html')).toHaveAttribute('lang', 'ko');
  await expect(page.getByRole('heading', { name: '오늘 뭐 먹지?' })).toBeVisible({ timeout: 30_000 });

  await page.getByTestId('language-button').first().click();
  await page.getByTestId('language-list').getByRole('link', { name: 'Bahasa Indonesia' }).click();
  await expect(page).toHaveURL(/localhost:\d+\/$/);
  await expect(page.getByRole('heading', { name: 'Laper apa hari ini?' })).toBeVisible({ timeout: 30_000 });
});

test('a curated place reads in Japanese, in the app and on its own page', async ({ page }, info) => {
  onlyDesktopChromium(info);
  await openIn(page, '/ja/jelajahi?tempat=kurasi-braga-permai', /メインナビゲーション/);
  const sheet = page.locator('dialog[open]');
  await expect(sheet.locator('[data-venue-name]')).toHaveText(braga.name);
  await expect(sheet).toContainText('古き良き時代の雰囲気');
  await expect(sheet).toContainText('毎日 08:00–00:00');
  await expect(sheet).toContainText('紹介文はインドネシア語から翻訳しました。');
  await expect(sheet.getByRole('link', { name: 'このお店のページ' })).toHaveAttribute('href', '/ja/tempat/braga-permai');

  await page.goto('/ja/tempat/braga-permai');
  await expect(page.locator('html')).toHaveAttribute('lang', 'ja');
  await expect(page).toHaveTitle('Braga Permai バンドン：価格・営業時間・看板メニュー | Mira Makan');
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', `${SITE}/ja/tempat/braga-permai`);
  await expect(page.locator('link[rel="alternate"][hreflang]')).toHaveCount(7);
  await expect(page.getByRole('link', { name: 'Mira Makan で開く' })).toHaveAttribute('href', '/ja/jelajahi?tempat=kurasi-braga-permai');
  // The same place in the other languages, each named in its own.
  await expect(page.getByRole('link', { name: 'English', exact: true })).toHaveAttribute('href', '/en/tempat/braga-permai');
});

test('every language serves its app, list page and place pages', async ({ page }, info) => {
  onlyDesktopChromium(info);
  const lang = { en: 'en', su: 'su', zh: 'zh-Hans', ko: 'ko', ja: 'ja' };
  for (const [prefix, htmlLang] of Object.entries(lang)) {
    for (const path of ['/', '/jelajahi', '/peta', '/tempat', '/tempat/braga-permai']) {
      const res = await page.request.get(`/${prefix}${path === '/' ? '/' : path}`);
      expect(res.status(), `/${prefix}${path}`).toBe(200);
      expect(await res.text(), `/${prefix}${path}`).toContain(`<html lang="${htmlLang}">`);
    }
    const manifest = await (await page.request.get(`/${prefix}/manifest.webmanifest`)).json();
    expect(manifest).toMatchObject({ lang: htmlLang, start_url: `/${prefix}/`, id: '/' });
  }
});

test.describe('with a browser set to English', () => {
  test.use({ locale: 'en-GB' });

  test('Indonesian pages offer English once and never redirect', async ({ page }, info) => {
    onlyDesktopChromium(info);
    await openIn(page, '/', /Navigasi utama/);
    await expect(page.locator('html')).toHaveAttribute('lang', 'id');
    const offer = page.getByTestId('language-suggestion');
    await expect(offer).toContainText('Mira Makan is also available in English.');
    await expect(offer.getByRole('link', { name: 'Switch to English' })).toHaveAttribute('href', '/en/');
    await offer.getByRole('button', { name: 'Close' }).click();
    await expect(offer).toHaveCount(0);
    await page.reload();
    await expect(page.getByRole('heading', { name: 'Laper apa hari ini?' })).toBeVisible({ timeout: 30_000 });
    await expect(page.getByTestId('language-suggestion')).toHaveCount(0);
  });
});
