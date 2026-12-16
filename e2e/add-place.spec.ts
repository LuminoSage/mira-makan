// Add her own place (acceptance §8.8): name + dropped pin are required; the
// pin becomes the coordinates; the place shows up in Jelajahi and the Roulette.

import { expect, test } from '@playwright/test';
import { MASAKAN_LABEL } from '../src/lib/labels';
import { applyFilters, DEFAULT_OPTIONS, EMPTY_FILTERS } from '../src/lib/venues';
import { openApp, openFilterDisclosure, pickChip, venues } from './helpers';

test('name + pin are required, and the saved place appears in Jelajahi and the Roulette', async ({ page }) => {
  // A combination nobody in the dataset has, so the Roulette must land on her place.
  const unique = { ...EMPTY_FILTERS, jenis: 'food-court' as const, masakan: 'india' as const, rasa: 'pedas' as const };
  expect(applyFilters(venues, unique, DEFAULT_OPTIONS, () => false).venues).toHaveLength(0);

  await openApp(page, '/tersimpan/tambah');
  await expect(page.getByRole('heading', { name: 'Tambah tempat favoritmu' })).toBeVisible();
  await page.getByRole('button', { name: 'Simpan tempat' }).click();
  await expect(page.getByText('Nama tempatnya diisi dulu, ya')).toBeVisible();

  await page.getByLabel('Nama tempat').fill('Warung Uji Coba Mira');
  await page.getByRole('button', { name: 'Simpan tempat' }).click();
  await expect(page.getByTestId('pin-status')).toHaveText(/Tandai lokasinya di peta dulu, ya/);

  const picker = page.getByTestId('pin-picker');
  await expect(picker).toHaveClass(/leaflet-container/); // Leaflet has initialised
  const box = (await picker.boundingBox())!;
  await picker.click({ position: { x: box.width / 2, y: box.height / 2 } });
  await expect(page.getByTestId('pin-status')).toHaveText(/Pin sudah ditaruh/);

  await page.getByText('Detail tambahan (opsional)').click();
  await pickChip(page, 'Jenis', 'Food court');
  await page.getByRole('group', { name: 'Masakan' }).getByRole('button', { name: MASAKAN_LABEL.india, exact: true }).click();
  await page.getByRole('group', { name: 'Rasa' }).getByRole('button', { name: 'Pedas' }).click();
  await page.getByRole('button', { name: 'Simpan tempat' }).click();

  await expect(page).toHaveURL(/\/tersimpan\?tab=mira/);
  await expect(page.locator('[data-venue-name]', { hasText: 'Warung Uji Coba Mira' })).toBeVisible();
  await expect(page.getByText('Tempat Mira', { exact: true }).first()).toBeVisible();

  // Jelajahi
  await openApp(page, '/jelajahi');
  await page.getByPlaceholder('Cari tempat…').first().fill('uji coba mira');
  await expect(page.locator('[data-venue-name]', { hasText: 'Warung Uji Coba Mira' }).first()).toBeVisible();
  await page.getByRole('button', { name: 'Hapus pencarian' }).first().click();

  // Roulette
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openApp(page, '/');
  await openFilterDisclosure(page);
  await pickChip(page, 'Jenis', 'Food court');
  await pickChip(page, 'Masakan', MASAKAN_LABEL.india);
  await pickChip(page, 'Rasa', 'Pedas');
  await page.getByRole('button', { name: 'Putar' }).click();
  await expect(page.getByTestId('roulette-name')).toHaveText('Warung Uji Coba Mira');
  await expect(page.getByTestId('roulette-single')).toBeVisible();

  // Detail: the pin is the location, and it says so.
  await page.getByTestId('roulette-result').getByRole('button', { name: 'Detail' }).click();
  await expect(page.getByRole('dialog').getByText(/Lokasinya dari pin yang kamu taruh/)).toBeVisible();
});
