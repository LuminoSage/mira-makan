// Bagi Tagihan (acceptance §8.7).

import { expect, test } from '@playwright/test';
import { openApp } from './helpers';

test('Rp 100.003 among 3 → 33.335 + 33.334 + 33.334, with dot separators', async ({ page }) => {
  await openApp(page, '/');
  await page.getByRole('button', { name: 'Bagi Tagihan' }).click();
  const dialog = page.getByRole('dialog', { name: 'Bagi Tagihan' });
  const total = dialog.getByLabel('Total berapa?');
  await total.fill('100003');
  await expect(total).toHaveValue('100.003');
  await dialog.getByLabel('Berapa orang?').fill('3');
  const result = dialog.getByTestId('split-result');
  await expect(result.getByTestId('split-formula')).toHaveText('33.335 + 33.334 + 33.334 = 100.003');
  await expect(result).toContainText('1 orang bayar');
  await expect(result).toContainText('Rp 33.335');
  await expect(result).toContainText('2 orang bayar');
  await expect(result).toContainText('Rp 33.334');
  await expect(result).toContainText('Total dicek: Rp 100.003 (pas sama tagihannya)');
});

test('invalid input shows inline Indonesian errors and never crashes', async ({ page }) => {
  await openApp(page, '/');
  await page.getByRole('button', { name: 'Bagi Tagihan' }).click();
  const dialog = page.getByRole('dialog', { name: 'Bagi Tagihan' });
  const total = dialog.getByLabel('Total berapa?');
  await total.fill('0');
  await expect(dialog.getByText('Masukkan total tagihan yang valid')).toBeVisible();
  await total.fill('');
  await total.pressSequentially('abc');
  await expect(total).toHaveValue('');
  await expect(dialog.getByText('Masukkan total tagihan yang valid')).toBeVisible();
  await total.fill('50000');
  const orang = dialog.getByLabel('Berapa orang?');
  await orang.fill('0');
  await expect(dialog.getByText('Jumlah orang minimal 1, ya')).toBeVisible();
  await dialog.getByRole('button', { name: 'Tambah satu orang' }).click();
  await expect(orang).toHaveValue('1');
  await expect(dialog.getByText('Masing-masing bayar')).toBeVisible();
  await expect(dialog.getByTestId('split-result')).toContainText('Rp 50.000');
});
