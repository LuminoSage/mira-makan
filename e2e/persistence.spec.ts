// Persistence (acceptance §8.6) — two distinct tests: storage works, and storage is unavailable.

import { expect, test } from '@playwright/test';
import { openApp, stubTiles } from './helpers';

test('the wishlist survives a refresh when storage works', async ({ page }) => {
  await openApp(page, '/jelajahi');
  const card = page.locator('article[data-venue-id]').first();
  const id = await card.getAttribute('data-venue-id');
  await card.getByRole('button', { name: 'Mau coba' }).click();
  await expect(card.getByRole('button', { name: 'Mau coba' })).toHaveAttribute('aria-pressed', 'true');
  await page.reload();
  await expect(page.locator(`article[data-venue-id="${id}"]`).getByRole('button', { name: 'Mau coba' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await openApp(page, '/');
  await expect(page.getByTestId('stats')).toHaveText('1 tempat mau dicoba · 0 sudah pernah');
});

test('rating and note on a tried place persist', async ({ page }) => {
  await openApp(page, '/jelajahi');
  const card = page.locator('article[data-venue-id]').first();
  const id = await card.getAttribute('data-venue-id');
  await card.getByRole('button', { name: 'Sudah pernah' }).click();
  await openApp(page, '/tersimpan?tab=sudah-pernah');
  await page.getByRole('radio', { name: '4 bintang' }).click();
  const note = page.getByPlaceholder('cheesecake-nya worth antre!');
  await note.fill('enak, balik lagi');
  await note.blur();
  await page.reload();
  await expect(page.getByRole('radio', { name: '4 bintang' })).toHaveAttribute('aria-checked', 'true');
  await expect(page.getByPlaceholder('cheesecake-nya worth antre!')).toHaveValue('enak, balik lagi');
  expect(id).toBeTruthy();
});

test('when storage is unavailable the app runs in memory and says so once', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      configurable: true,
      get() {
        throw new DOMException('Penyimpanan diblokir', 'SecurityError');
      },
    });
  });
  await openApp(page, '/jelajahi');
  const notice = page.getByTestId('storage-notice');
  await expect(notice).toHaveText(/Penyimpanan tidak tersedia — data sementara ini akan hilang saat ditutup/);
  await notice.getByRole('button', { name: 'Tutup peringatan' }).click();
  await expect(notice).toHaveCount(0);
  // Saving still works for this session.
  const card = page.locator('article[data-venue-id]').first();
  await card.getByRole('button', { name: 'Mau coba' }).click();
  await expect(card.getByRole('button', { name: 'Mau coba' })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('navigation', { name: 'Navigasi utama' }).getByRole('link', { name: 'Beranda' }).click();
  await expect(page.getByTestId('stats')).toHaveText('1 tempat mau dicoba · 0 sudah pernah');
  await expect(page.getByTestId('storage-notice')).toHaveCount(0); // one-time
});

test('inside a sandboxed iframe (no storage) the app still loads without crashing', async ({ page }) => {
  await stubTiles(page);
  await page.route('**/__sandbox.html', (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: '<!doctype html><title>sandbox</title><iframe sandbox="allow-scripts" src="/" style="border:0;width:100%;height:100vh"></iframe>',
    }),
  );
  await page.goto('/__sandbox.html');
  const frame = page.frameLocator('iframe');
  await expect(frame.getByTestId('storage-notice')).toBeVisible({ timeout: 20_000 });
  await expect(frame.getByRole('heading', { name: 'Laper apa hari ini?' })).toBeVisible();
});
