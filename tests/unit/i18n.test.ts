// The languages: every text exists and reads cleanly in each one, addresses
// map between languages, opening hours survive the trip from text to parts
// and back, and every curated place is translated.

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { languageVersions, pageLocale, placeDescription, renderPlacePage, renderPlacesIndex } from '../../scripts/lib/place-pages';
import { LOCALE_INFO, LOCALES, localeFromPath, localizePath, stripLocale, suggestedLocale, type Locale } from '../../src/i18n/locales';
import { en } from '../../src/i18n/messages/en';
import { id, type Messages } from '../../src/i18n/messages/id';
import { ja } from '../../src/i18n/messages/ja';
import { ko } from '../../src/i18n/messages/ko';
import { su } from '../../src/i18n/messages/su';
import { zh } from '../../src/i18n/messages/zh';
import { venueText, type VenueTranslations } from '../../src/i18n/venueText';
import { formatHours, parseJamBuka } from '../../src/lib/hours';
import { pageMetaFor, SITE_URL } from '../../src/lib/seo';
import type { Venue } from '../../src/lib/types';

const MESSAGES: Record<Locale, Messages> = { id, en, su, zh, ko, ja };
const venues = JSON.parse(readFileSync('src/data/venues.json', 'utf8')) as Venue[];
const curated = venues.filter((v) => v.source === 'kurasi');
const translations = (l: Locale): VenueTranslations =>
  l === 'id' ? {} : (JSON.parse(readFileSync(`src/i18n/data/${l}.json`, 'utf8')) as VenueTranslations);

// Sample arguments, chosen by parameter name (counts are numbers, the rest text).
const NUMERIC = new Set(['n', 'count', 'shown', 'total', 'mau', 'pernah', 'max', 'sum', 'r']);
function sampleArgs(path: string, fn: (...a: never[]) => unknown): unknown[] {
  if (path === 'today') return [new Date(2026, 9, 29, 20, 0)];
  if (path === 'page.price') return [2];
  const params = /^(?:function[^(]*)?\(?([^)=]*?)\)?\s*(?:=>|\{)/.exec(fn.toString())?.[1] ?? '';
  return params
    .split(',')
    .map((p) => p.trim().split(/[:=\s]/)[0])
    .filter(Boolean)
    .map((name) => (NUMERIC.has(name) ? 3 : name === 'exact' ? true : name === 'part' ? 'malam' : 'Braga'));
}

/** Every leaf of a message tree, functions called with sample arguments. */
function leaves(node: unknown, path: string, out: Array<[string, string]>) {
  if (typeof node === 'string') out.push([path, node]);
  else if (typeof node === 'function') {
    const fn = node as (...a: unknown[]) => unknown;
    out.push([path, String(fn(...sampleArgs(path, fn)))]);
  } else if (Array.isArray(node)) node.forEach((x, i) => leaves(x, `${path}[${i}]`, out));
  else if (node && typeof node === 'object') for (const [k, v] of Object.entries(node)) leaves(v, path ? `${path}.${k}` : k, out);
}

describe('message files', () => {
  // Said only in the translated languages: "translated from Indonesian".
  const indonesianOnlyEmpty = new Set(['detail.translated', 'about.translation']);

  it.each(LOCALES)('%s: no text is empty, undefined or half-built', (locale) => {
    const out: Array<[string, string]> = [];
    leaves(MESSAGES[locale], '', out);
    expect(out.length).toBeGreaterThan(250);
    for (const [path, text] of out) {
      if (locale === 'id' && indonesianOnlyEmpty.has(path)) continue;
      expect(text.trim(), `${locale} ${path}`).not.toBe('');
      expect(text, `${locale} ${path}`).not.toMatch(/undefined|NaN|\[object|\$\{/);
    }
  });

  it('every translated language says the text is translated', () => {
    for (const locale of LOCALES.filter((l) => l !== 'id')) {
      expect(MESSAGES[locale].detail.translated, locale).not.toBe('');
      expect(MESSAGES[locale].about.translation, locale).not.toBe('');
    }
  });

  it('numbers, dates and greetings follow each language', () => {
    expect(id.num(2098)).toBe('2.098');
    expect(su.num(2098)).toBe('2.098');
    expect(en.num(2098)).toBe('2,098');
    expect(id.rupiah(33335)).toBe('Rp 33.335');
    expect(en.rupiah(33335)).toBe('Rp 33,335');
    expect(id.date('2026-10-29')).toBe('29 Oktober 2026');
    expect(en.date('2026-10-29')).toBe('29 October 2026');
    expect(zh.date('2026-10-29')).toBe('2026年10月29日');
    expect(ko.date('2026-10-29')).toBe('2026년 10월 29일');
    expect(ja.date('2026-10-29')).toBe('2026年10月29日');
    const thursday = new Date(2026, 9, 29, 9, 0);
    expect(id.today(thursday)).toBe('Kamis, 29 Oktober');
    expect(en.today(thursday)).toBe('Thursday, 29 October');
    expect(id.greeting('pagi', 'Mira')).toBe('Selamat pagi, Mira');
    for (const locale of LOCALES) expect(MESSAGES[locale].greeting('malam', 'Mira'), locale).toContain('Mira');
  });

  it('English counts in the singular and the plural', () => {
    expect(en.common.places(1)).toBe('1 place');
    expect(en.common.places(2098)).toBe('2,098 places');
    expect(en.roulette.countFiltered(1)).toBe('1 place matches your filters');
  });

  it.each(LOCALES)('%s: search titles and descriptions are distinct and short enough', (locale) => {
    const screens = ['/', '/jelajahi', '/peta'].map((p) => pageMetaFor(p, MESSAGES[locale].seo));
    expect(new Set(screens.map((m) => m.title)).size).toBe(3);
    for (const m of screens) expect(m.description.length, `${locale} ${m.path}`).toBeLessThanOrEqual(160);
    expect(pageMetaFor('/tersimpan', MESSAGES[locale].seo).noindex).toBe(true);
  });
});

describe('language addresses', () => {
  it('reads and writes the language prefix', () => {
    expect(localeFromPath('/en/peta')).toBe('en');
    expect(localeFromPath('/en')).toBe('en');
    expect(localeFromPath('/peta')).toBe('id');
    expect(localeFromPath('/id/peta')).toBe('id'); // Indonesian never gets a prefix
    expect(localeFromPath('/english')).toBe('id');
    expect(stripLocale('/zh/tempat/braga-permai')).toBe('/tempat/braga-permai');
    expect(stripLocale('/ko')).toBe('/');
    expect(localizePath('/', 'en')).toBe('/en/');
    expect(localizePath('/jelajahi?tempat=x', 'ja')).toBe('/ja/jelajahi?tempat=x');
    expect(localizePath('/peta', 'id')).toBe('/peta');
  });

  it('suggests a language from the browser, never for Indonesian readers', () => {
    expect(suggestedLocale(['en-GB', 'en'])).toBe('en');
    expect(suggestedLocale(['zh-TW'])).toBe('zh');
    expect(suggestedLocale(['id-ID', 'en'])).toBeNull();
    expect(suggestedLocale(['ms-MY'])).toBeNull();
    expect(suggestedLocale(['fr-FR', 'ko-KR'])).toBe('ko');
    expect(suggestedLocale(['fr-FR'])).toBeNull();
  });

  it('lists every language version plus an English default', () => {
    const versions = languageVersions('/tempat/braga-permai');
    expect(versions).toHaveLength(LOCALES.length + 1);
    expect(versions).toContainEqual({ hreflang: 'id', path: '/tempat/braga-permai' });
    expect(versions).toContainEqual({ hreflang: 'zh-Hans', path: '/zh/tempat/braga-permai' });
    expect(versions).toContainEqual({ hreflang: 'x-default', path: '/en/tempat/braga-permai' });
  });
});

describe('opening hours in every language', () => {
  const withHours = venues.filter((v) => v.jamBuka);

  it('reads back every hours text in the data exactly, or leaves it alone', () => {
    let parsed = 0;
    for (const v of withHours) {
      const p = parseJamBuka(v.jamBuka);
      if (!p) continue;
      parsed++;
      expect(formatHours(p, id.hours), v.id).toBe(v.jamBuka);
    }
    // Everything the pipeline writes follows one grammar.
    expect(parsed).toBe(withHours.length);
  });

  it('writes the same hours in another language', () => {
    const p = parseJamBuka('Sen–Jum 10.00–21.00 · Sab–Min 09.00–21.00')!;
    expect(formatHours(p, en.hours)).toBe('Mon–Fri 10:00–21:00 · Sat–Sun 09:00–21:00');
    expect(formatHours(p, zh.hours)).toBe('周一–周五 10:00–21:00 · 周六–周日 09:00–21:00');
    expect(formatHours(parseJamBuka('Setiap hari & libur nasional 10.00–22.00')!, en.hours)).toBe('Every day & public holidays 10:00–22:00');
    expect(formatHours(parseJamBuka('Buka 24 jam')!, ja.hours)).toBe('24時間営業');
  });

  it.each(LOCALES.filter((l) => l !== 'id' && l !== 'su'))('%s: no Indonesian day names are left', (locale) => {
    const text = venueText(locale, MESSAGES[locale], {});
    for (const v of withHours) expect(text.jamBuka(v), v.id).not.toMatch(/Setiap|Sen|Sel|Rab|Kam|Jum|Sab|Min|tutup|libur/);
  });
});

describe('curated places in every language', () => {
  it.each(LOCALES.filter((l) => l !== 'id'))('%s: every place is translated, field for field', (locale) => {
    const tr = translations(locale);
    expect(Object.keys(tr).sort()).toEqual(curated.map((v) => v.id).sort());
    for (const v of curated) {
      const t = tr[v.id];
      expect(t.deskripsi?.trim(), v.id).toBeTruthy();
      expect(Boolean(t.signature), `${v.id} signature`).toBe(Boolean(v.signature));
      expect(Boolean(t.hargaTeks), `${v.id} hargaTeks`).toBe(Boolean(v.hargaTeks));
    }
  });

  it.each(LOCALES.filter((l) => l !== 'id' && l !== 'su'))('%s: price notes carry no Indonesian words', (locale) => {
    for (const [venueId, t] of Object.entries(translations(locale))) {
      if (t.hargaTeks) expect(t.hargaTeks, venueId).not.toMatch(/orang|Sampai|foto menu|Menu utama|porsi|potong|seikhlas/);
    }
  });

  it.each(LOCALES)('%s: place pages speak the language and link every version', (locale) => {
    const ctx = pageLocale(locale, MESSAGES[locale], translations(locale));
    const v = curated.find((x) => x.id === 'kurasi-braga-permai')!;
    const html = renderPlacePage(v, curated, { css: '/assets/x.css' }, ctx);
    const own = localizePath('/tempat/braga-permai', locale);
    expect(html).toContain(`<html lang="${LOCALE_INFO[locale].htmlLang}">`);
    expect(html).toContain(`<link rel="canonical" href="${SITE_URL}${own}">`);
    expect(html.match(/<link rel="alternate" hreflang=/g)).toHaveLength(LOCALES.length + 1);
    expect(html).toContain(`href="${localizePath('/jelajahi?tempat=kurasi-braga-permai', locale)}"`);
    for (const bad of ['undefined', '>null<', 'NaN', '[object']) expect(html, bad).not.toContain(bad);
    const ld = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)![1]);
    expect(ld['@graph'][0].description).toBe(venueText(locale, MESSAGES[locale], translations(locale)).deskripsi(v));
    expect(renderPlacesIndex(curated, { css: '/assets/x.css' }, ctx)).toContain(`<html lang="${LOCALE_INFO[locale].htmlLang}">`);
  });

  it.each(LOCALES)('%s: every place description fits a search snippet', (locale) => {
    const ctx = pageLocale(locale, MESSAGES[locale], translations(locale));
    for (const v of curated) expect(placeDescription(v, ctx).length, `${locale} ${v.id}`).toBeLessThanOrEqual(160);
  });

  it.each(LOCALES)('%s: no note runs into the words before it, even where CSS does not apply', (locale) => {
    const ctx = pageLocale(locale, MESSAGES[locale], translations(locale));
    const assets = { css: '/assets/x.css' };
    const pages = [...curated.map((v) => renderPlacePage(v, curated, assets, ctx)), renderPlacesIndex(curated, assets, ctx)];
    for (const html of pages) {
      // Search snippets read the bare text: "07.00–23.00 Dicek…", not "07.00–23.00Dicek…".
      expect(html).not.toMatch(/\S<span class="muted">/);
      expect(html).not.toMatch(/\S<span>/);
      expect(html).not.toMatch(/<\/a><a /);
    }
  });

  it.each(LOCALES)('%s: a place open around the clock says so once', (locale) => {
    const ctx = pageLocale(locale, MESSAGES[locale], translations(locale));
    const winglok = curated.find((v) => v.id === 'kurasi-winglok-sukajadi')!;
    expect(winglok.jamBuka).toBe('Buka 24 jam');
    // An older build wrote "Buka Buka 24 jam", which Google still showed on 2 Nov 2026.
    expect(placeDescription(winglok, ctx)).not.toMatch(/(?<!\S)(\S+) \1(?!\S)/u);
  });
});
