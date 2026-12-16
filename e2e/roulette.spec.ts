// Roulette (acceptance §8.4). Filter combinations are computed from the real
// dataset, so the tests stay correct after a re-import.

import { expect, test, type Page } from '@playwright/test';
import { AREA_CHIP_LABEL, JENIS_LABEL, MASAKAN_LABEL } from '../src/lib/labels';
import { AREA, JENIS, type Area, type Jenis, type Venue } from '../src/lib/types';
import { applyFilters, DEFAULT_OPTIONS, EMPTY_FILTERS } from '../src/lib/venues';
import { openApp, openFilterDisclosure, pickChip, venues } from './helpers';

function combo(size: number): { area: Area; jenis: Jenis; matches: Venue[] } {
  for (const area of AREA) {
    for (const jenis of JENIS) {
      const matches = applyFilters(venues, { ...EMPTY_FILTERS, area, jenis }, DEFAULT_OPTIONS, () => false).venues;
      if (matches.length === size) return { area, jenis, matches };
    }
  }
  throw new Error(`no area×jenis combination with exactly ${size} venues`);
}

async function setCombo(page: Page, c: { area: Area; jenis: Jenis }) {
  await openFilterDisclosure(page);
  await pickChip(page, 'Area', AREA_CHIP_LABEL[c.area]);
  await pickChip(page, 'Jenis', JENIS_LABEL[c.jenis]);
}

async function spin(page: Page): Promise<string> {
  await page.getByRole('button', { name: /^(Putar|Acak lagi)$/ }).first().click();
  const name = page.getByTestId('roulette-name');
  await expect(name).toBeVisible({ timeout: 15_000 });
  return (await name.textContent())!.trim();
}

test.beforeEach(async ({ page }) => {
  // Instant results (no shuffle) keep these tests fast; the animated path is covered below.
  await page.emulateMedia({ reducedMotion: 'reduce' });
});

test('zero eligible venues → the no-match state', async ({ page }) => {
  const matches = applyFilters(venues, { ...EMPTY_FILTERS, masakan: 'india', area: 'sukabirus' }, DEFAULT_OPTIONS, () => false);
  expect(matches.venues).toHaveLength(0);
  await openApp(page, '/');
  await openFilterDisclosure(page);
  await pickChip(page, 'Masakan', MASAKAN_LABEL.india);
  await pickChip(page, 'Area', 'Sukabirus (dekat kampus)');
  await page.getByRole('button', { name: 'Putar' }).click();
  await expect(page.getByTestId('roulette-none')).toContainText('Yah, nggak ada yang cocok. Longgarkan filternya dikit?');
});

test('exactly one eligible venue → shows it with "Hanya satu tempat yang cocok nih."', async ({ page }) => {
  const c = combo(1);
  await openApp(page, '/');
  await setCombo(page, c);
  expect(await spin(page)).toBe(c.matches[0].name);
  await expect(page.getByTestId('roulette-single')).toHaveText('Hanya satu tempat yang cocok nih.');
});

test('two eligible venues → never the same suggestion twice in a row', async ({ page }) => {
  const c = combo(2);
  const names = new Set(c.matches.map((v) => v.name));
  await openApp(page, '/');
  await setCombo(page, c);
  let previous = '';
  for (let i = 0; i < 6; i++) {
    const name = await spin(page);
    expect(names.has(name)).toBe(true);
    expect(name).not.toBe(previous);
    previous = name;
  }
});

test('the result always respects the chips', async ({ page }) => {
  const matches = applyFilters(venues, { ...EMPTY_FILTERS, area: 'braga', jenis: 'kafe' }, DEFAULT_OPTIONS, () => false).venues;
  expect(matches.length).toBeGreaterThan(2);
  const allowed = new Set(matches.map((v) => v.name));
  await openApp(page, '/');
  await setCombo(page, { area: 'braga', jenis: 'kafe' });
  for (let i = 0; i < 5; i++) expect(allowed.has(await spin(page))).toBe(true);
});

test('places marked "Sudah pernah" are skipped by default; the toggle brings them back', async ({ page }) => {
  const c = combo(2);
  await openApp(page, '/');
  await setCombo(page, c);
  const first = await spin(page);
  await page.getByTestId('roulette-result').getByRole('button', { name: 'Sudah pernah' }).click();
  await expect(page.getByTestId('roulette-count')).toContainText('1 tempat cocok sama filtermu');
  const second = await spin(page);
  expect(second).not.toBe(first);
  await expect(page.getByTestId('roulette-single')).toBeVisible();
  await page.getByRole('switch', { name: /Sudah pernah juga boleh/ }).click();
  await expect(page.getByTestId('roulette-count')).toContainText('2 tempat cocok sama filtermu');
});

test('without reduced motion the wheel shuffles before landing', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await openApp(page, '/');
  await page.getByRole('button', { name: 'Putar' }).click();
  await expect(page.getByRole('button', { name: 'Lagi ngacak…' })).toBeVisible();
  await expect(page.getByTestId('roulette-name')).toBeVisible({ timeout: 15_000 });
});
