// Peta (acceptance §8.5).

import { expect, test } from '@playwright/test';
import { expectToast, formatAngka, isPhone, manifest, openApp, openFilterDisclosure, pickChip, recordFeedback, venues } from './helpers';

test('every venue is on the map, the count matches, and OSM attribution is visible', async ({ page }) => {
  await openApp(page, '/peta');
  await expect(page.getByTestId('map-count')).toHaveText(`${formatAngka(manifest.total)} tempat`);
  await expect(page.locator('.mm-cluster, .mm-pin').first()).toBeVisible();
  const attribution = page.locator('.leaflet-control-attribution');
  await expect(attribution).toBeVisible();
  await expect(attribution).toContainText('© OpenStreetMap contributors');
});

test('markers sit at their source-backed coordinates and a tap opens the venue card', async ({ page }) => {
  const target = venues.find((v) => v.id === 'kurasi-braga-permai')!;
  await openApp(page, `/peta?fokus=${target.id}`);
  const card = page.getByTestId('map-card');
  await expect(card).toContainText(target.name);
  await card.getByRole('button', { name: 'Tutup kartu tempat' }).click();
  await expect(card).toHaveCount(0);
  const marker = page.locator(`.mm-pin[data-venue-id="${target.id}"]`);
  await expect(marker).toBeVisible();
  // The marker is placed exactly at the record's (source-backed) coordinates.
  await expect(marker).toHaveAttribute('data-lat', String(target.lat));
  await expect(marker).toHaveAttribute('data-lng', String(target.lng));
  await marker.click();
  await expect(page.getByTestId('map-card')).toContainText(target.name);
});

test('filters set in Jelajahi apply on the map', async ({ page }, info) => {
  const bakeries = venues.filter((v) => v.jenis === 'bakery').length;
  await openApp(page, '/jelajahi');
  await openFilterDisclosure(page);
  await pickChip(page, 'Jenis', 'Bakery');
  if (isPhone(info)) {
    await page.getByRole('navigation', { name: 'Navigasi utama' }).getByRole('link', { name: 'Peta' }).click();
    await expect(page.getByRole('button', { name: /^Filter/ })).toContainText('1');
  }
  await expect(page.getByTestId('map-count')).toHaveText(`${formatAngka(bakeries)} tempat`);
});

test('denied geolocation falls back to the campus without crashing', async ({ page, context }) => {
  await context.clearPermissions();
  await openApp(page, '/peta');
  await recordFeedback(page);
  await page.getByRole('button', { name: 'Dekat saya' }).click();
  await expectToast(page, /peta balik ke sekitar kampus Telkom/);
  await expect(page.getByTestId('map')).toBeVisible();
});

test('granted geolocation shows "Kamu di sini"', async ({ page, context }) => {
  await context.grantPermissions(['geolocation']);
  await context.setGeolocation({ latitude: -6.9175, longitude: 107.6094 });
  await openApp(page, '/peta');
  await page.getByRole('button', { name: 'Dekat saya' }).click();
  await expect(page.locator('.mm-user')).toHaveCount(1);
});

test('"Lihat di peta" from a card centres the map on that venue', async ({ page }, info) => {
  await openApp(page, '/jelajahi');
  const firstCard = page.locator('article[data-venue-id]').first();
  const id = await firstCard.getAttribute('data-venue-id');
  const name = venues.find((v) => v.id === id)!.name;
  await firstCard.getByRole('button', { name: 'Lihat di peta' }).click();
  await expect(page).toHaveURL(new RegExp(`/peta\\?fokus=${id}`));
  await expect(page.getByTestId('map-card')).toContainText(name);
  if (isPhone(info)) await expect(page.getByTestId('map')).toBeVisible();
});

test('the map tells her when it needs the internet', async ({ page, context }) => {
  await openApp(page, '/peta');
  await expect(page.getByTestId('map')).toBeVisible();
  await context.setOffline(true);
  await page.evaluate(() => window.dispatchEvent(new Event('offline')));
  await expect(page.getByText('Peta butuh internet. Daftar tempat masih bisa dilihat kok.')).toBeVisible();
  await context.setOffline(false);
});
