// Jelajahi + categories + venue detail (acceptance §8.2, §8.3, §8.9).

import { expect, test } from '@playwright/test';
import { MASAKAN_LABEL } from '../src/lib/labels';
import { applyFilters, DEFAULT_OPTIONS, EMPTY_FILTERS } from '../src/lib/venues';
import { formatAngka, isDesktop, manifest, openApp, openFilterDisclosure, pickChip, venues } from './helpers';

const none = () => false;

test('the rendered total matches the manifest, and the list loads progressively without dropping anything', async ({ page }) => {
  await openApp(page, '/jelajahi');
  await expect(page.getByTestId('jelajahi-total')).toHaveText(`${formatAngka(manifest.total)} tempat di data`);
  const count = page.getByTestId('list-count').first();
  // First batch of 12 (PAGE_SIZE in src/components/VenueList.tsx).
  await expect(count).toHaveText(`Menampilkan 12 dari ${formatAngka(manifest.total)} tempat`);
  await expect(page.getByRole('button', { name: 'Tampilkan lebih banyak' }).first()).toBeAttached();
  // Scrolling near the end renders the next batch on its own (progressive rendering).
  await page.getByText(/Masih ada .* tempat lagi/).first().scrollIntoViewIfNeeded();
  const total = formatAngka(manifest.total).replace('.', '\\.');
  const later = Array.from({ length: 11 }, (_, i) => (i + 2) * 12).join('|');
  await expect(count).toHaveText(new RegExp(`^Menampilkan (${later}) dari ${total} tempat$`));
  await expect(page.getByText(/Masih ada .* tempat lagi/).first()).toBeAttached();
});

test('search finds a venue by name', async ({ page }) => {
  await openApp(page, '/jelajahi');
  await page.getByPlaceholder('Cari tempat…').first().fill('toko djawa');
  await expect(page.locator('[data-venue-name]', { hasText: 'Kopi Toko Djawa (Braga)' }).first()).toBeVisible();
});

test('a filter with no real matches shows the honest empty state', async ({ page }) => {
  const expected = applyFilters(venues, { ...EMPTY_FILTERS, masakan: 'india', area: 'sukabirus' }, DEFAULT_OPTIONS, none).venues;
  expect(expected).toHaveLength(0);
  await openApp(page, '/jelajahi');
  await openFilterDisclosure(page);
  await pickChip(page, 'Masakan', MASAKAN_LABEL.india);
  await pickChip(page, 'Area', 'Sukabirus (dekat kampus)');
  await expect(page.getByText('Yah, nggak ada yang cocok. Longgarkan filternya dikit?').first()).toBeVisible();
  await expect(page.getByText('Filter masakan cuma menampilkan tempat yang masakannya memang tercatat di data.').first()).toBeVisible();
});

test('budget filter excludes unknown prices by default; the toggle includes them', async ({ page }) => {
  const known = venues.filter((v) => v.harga === 1).length;
  const unknown = venues.filter((v) => v.harga === null).length;
  await openApp(page, '/jelajahi');
  await openFilterDisclosure(page);
  const toggle = page.getByRole('switch', { name: /Sertakan yang harga belum diketahui/ });
  await expect(toggle).toHaveCount(0);
  await pickChip(page, 'Harga per orang', 'Di bawah Rp 30k');
  await expect(toggle.first()).toBeVisible();
  await expect(toggle.first()).toHaveAttribute('aria-checked', 'false');
  if (known === 0) await expect(page.getByText('Yah, nggak ada yang cocok. Longgarkan filternya dikit?').first()).toBeVisible();
  else await expect(page.getByTestId('list-count').first()).toHaveText(new RegExp(`dari ${formatAngka(known)} tempat$`));
  await toggle.first().click();
  await expect(page.getByTestId('list-count').first()).toHaveText(
    new RegExp(`dari ${formatAngka(known + unknown).replace('.', '\\.')} tempat$`),
  );
});

test('venue detail is honest about unknowns and links out safely', async ({ page }) => {
  const sample = venues.find((v) => v.source === 'osm' && v.jamBuka === null && v.harga === null && v.locationPrecision === 'point')!;
  await openApp(page, `/jelajahi?tempat=${sample.id}`);
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByRole('heading', { name: sample.name })).toBeVisible();
  await expect(dialog.getByText('Belum dikurasi', { exact: true })).toBeVisible();
  await expect(dialog.getByRole('link', { name: 'Cek jam buka di Maps' })).toBeVisible();
  await expect(dialog.getByText('Harga belum diketahui')).toBeVisible();
  const gmaps = dialog.getByRole('link', { name: 'Buka di Google Maps' });
  await expect(gmaps).toHaveAttribute('target', '_blank');
  await expect(gmaps).toHaveAttribute('rel', 'noopener noreferrer');
  await expect(gmaps).toHaveAttribute('href', /^https:\/\/www\.google\.com\/maps\/search\/\?api=1&query=/);
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
});

test('non-point locations are labelled "Lokasi perkiraan"', async ({ page }) => {
  const approx = venues.find((v) => v.locationPrecision === 'building')!;
  await openApp(page, `/jelajahi?tempat=${approx.id}`);
  await expect(page.getByRole('dialog').getByText('Lokasi perkiraan (titik tengah bangunan)')).toBeVisible();
});

test('curated detail shows description, checked date and source', async ({ page }) => {
  await openApp(page, '/jelajahi?tempat=kurasi-braga-permai');
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByText('Kurasi', { exact: true })).toBeVisible();
  await expect(dialog.getByText(/poffertjes/).first()).toBeVisible();
  await expect(dialog.getByText(/Dikurasi dan dicek 29 Oktober 2026/)).toBeVisible();
  await expect(dialog.getByRole('link', { name: 'liputan6.com' })).toHaveAttribute('href', /liputan6\.com/);
});

test('split view on wide windows shows list and map together', async ({ page }, info) => {
  test.skip(!isDesktop(info), 'desktop only');
  await openApp(page, '/jelajahi');
  await expect(page.getByTestId('list-count').first()).toBeVisible();
  await expect(page.getByTestId('map')).toBeVisible();
  await expect(page.getByTestId('map-count')).toHaveText(`${formatAngka(manifest.total)} tempat`);
});
