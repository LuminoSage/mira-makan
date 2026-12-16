import { readFileSync } from 'node:fs';
import { expect, type Page, type TestInfo } from '@playwright/test';
import { formatAngka } from '../src/lib/format';
import type { DataManifest, Venue } from '../src/lib/types';

export const venues = JSON.parse(readFileSync('src/data/venues.json', 'utf8')) as Venue[];
export const manifest = JSON.parse(readFileSync('src/data/manifest.json', 'utf8')) as DataManifest;
export { formatAngka };

// A 1×1 PNG: tests never hit the OSM tile servers (their usage policy asks
// for no automated bulk traffic).
const TILE = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
);

export async function stubTiles(page: Page) {
  await page.route('https://tile.openstreetmap.org/**', (route) =>
    route.fulfill({ status: 200, contentType: 'image/png', body: TILE }),
  );
}

/** Opens a route and waits until its screen and the dataset have loaded. */
export async function openApp(page: Page, path = '/') {
  await stubTiles(page);
  await page.goto(path);
  // React renders the app as a transition, which can finish after the load
  // event, so wait for the shell first. Then wait out both loading states:
  // "Sebentar…" while a lazy screen's code loads, "Lagi nyiapin datanya…"
  // while the dataset loads.
  await expect(page.getByRole('navigation', { name: 'Navigasi utama' }).first()).toBeVisible({ timeout: 30_000 });
  await expect(page.getByText(/Sebentar…|Lagi nyiapin datanya…/)).toHaveCount(0, { timeout: 30_000 });
}

export const isPhone = (info: TestInfo) => info.project.name.startsWith('phone') || info.project.name.startsWith('iphone');
export const isDesktop = (info: TestInfo) => info.project.name.startsWith('desktop');

interface Feedback {
  toasts: string[];
  confetti: boolean;
}

/**
 * From now on, remembers every toast message and whether confetti appeared.
 * Both are short-lived (confetti < 1 s, toasts 4 s), so on a busy machine a
 * test could otherwise miss the moment they are on screen.
 */
export async function recordFeedback(page: Page) {
  await page.evaluate(() => {
    const seen = { toasts: [] as string[], confetti: false };
    (window as unknown as { feedback: typeof seen }).feedback = seen;
    new MutationObserver(() => {
      if (document.querySelector('[data-testid="confetti"]')) seen.confetti = true;
      for (const el of document.querySelectorAll('[role="status"] > *')) {
        const text = el.textContent?.trim();
        if (text && !seen.toasts.includes(text)) seen.toasts.push(text);
      }
    }).observe(document.body, { childList: true, subtree: true, characterData: true });
  });
}

export const feedback = (page: Page) => page.evaluate(() => (window as unknown as { feedback: Feedback }).feedback);

/** Waits until a toast matching `text` has appeared since recordFeedback(). */
export async function expectToast(page: Page, text: RegExp) {
  await expect
    .poll(async () => (await feedback(page)).toasts.some((t) => text.test(t)), { message: `a toast matching ${text}` })
    .toBe(true);
}

/** Expands a "Lagi pengin makan apa?" disclosure if it is collapsed. */
export async function openFilterDisclosure(page: Page) {
  const toggle = page.getByRole('button', { name: /Lagi pengin makan apa\?/ }).first();
  if ((await toggle.getAttribute('aria-expanded')) === 'false') await toggle.click();
}

export async function pickChip(page: Page, group: string, chip: string) {
  await page.getByRole('radiogroup', { name: group }).first().getByRole('radio', { name: chip, exact: true }).click();
}
