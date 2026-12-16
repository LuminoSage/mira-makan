import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  nearby,
  openingHoursSpec,
  placeDescription,
  placeJsonLd,
  renderPlacePage,
  renderPlacesIndex,
  renderSitemap,
} from '../../scripts/lib/place-pages';
import { pageMetaFor, placePath, placeSlug, SITE_URL } from '../../src/lib/seo';
import type { Venue } from '../../src/lib/types';
import { venue } from './fixtures';

const venues = JSON.parse(readFileSync('src/data/venues.json', 'utf8')) as Venue[];
const curated = venues.filter((v) => v.source === 'kurasi');
const assets = { css: '/assets/tempat-test.css' };

describe('screen metadata', () => {
  it('gives each public screen its own title and canonical path', () => {
    const screens = ['/', '/jelajahi', '/peta'].map((p) => pageMetaFor(p));
    expect(new Set(screens.map((m) => m.title)).size).toBe(3);
    expect(screens.map((m) => m.path)).toEqual(['/', '/jelajahi', '/peta']);
    for (const m of screens) {
      expect(m.noindex).toBeFalsy();
      expect(m.description.length).toBeLessThanOrEqual(160);
    }
  });

  it('keeps her personal screens out of search results', () => {
    for (const path of ['/tersimpan', '/tersimpan/tambah', '/tersimpan/ubah/mira-1']) {
      expect(pageMetaFor(path).noindex, path).toBe(true);
    }
  });

  it('falls back to the home page for unknown paths', () => {
    expect(pageMetaFor('/nggak-ada').path).toBe('/');
  });
});

describe('curated place pages', () => {
  it('every curated place gets a unique, URL-safe address', () => {
    const slugs = curated.map((v) => placeSlug(v.id));
    expect(curated.length).toBeGreaterThan(0);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const s of slugs) expect(s).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
    expect(placePath('kurasi-braga-permai')).toBe('/tempat/braga-permai');
  });

  it('escapes text that comes from the data', () => {
    const v = venue({ id: 'kurasi-uji', source: 'kurasi', tier: 1, name: 'Kedai <b>"Asik"</b> & Co', deskripsi: '</script><script>x()</script>' });
    const html = renderPlacePage(v, [v], assets);
    expect(html).not.toContain('<b>');
    expect(html).not.toContain('<script>x()');
    expect(html).toContain('Kedai &lt;b&gt;&quot;Asik&quot;&lt;/b&gt; &amp; Co');
    // The JSON-LD block can't be closed early by the data.
    const ld = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)![1];
    expect(ld).not.toContain('</script');
    expect(JSON.parse(ld)['@graph'][0].description).toBe('</script><script>x()</script>');
  });

  it('says "belum diketahui" for unknown price and hours instead of guessing', () => {
    const v = venue({ id: 'kurasi-uji-2', source: 'kurasi', tier: 1, name: 'Warung Uji' });
    const html = renderPlacePage(v, [v], assets);
    expect(html.match(/Belum diketahui/g)?.length).toBeGreaterThanOrEqual(3); // harga, jam buka, alamat
    const ld = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)![1]);
    expect(ld['@graph'][0]).not.toHaveProperty('priceRange');
    expect(ld['@graph'][0]).not.toHaveProperty('address');
  });

  it('writes no empty or broken values on any real page', () => {
    for (const v of curated) {
      const html = renderPlacePage(v, curated, assets);
      for (const bad of ['undefined', '>null<', 'NaN', '[object']) expect(html, `${v.id}: ${bad}`).not.toContain(bad);
      expect(html).toContain(`<link rel="canonical" href="${SITE_URL}${placePath(v.id)}">`);
      expect(placeDescription(v).length, v.id).toBeLessThanOrEqual(160);
    }
  });

  it('structured data matches the record', () => {
    const v = curated.find((x) => x.id === 'kurasi-braga-permai')!;
    const [place, crumbs] = placeJsonLd(v)['@graph'];
    expect(place).toMatchObject({ '@type': 'Restaurant', name: 'Braga Permai', priceRange: 'Di atas Rp 70.000 per orang' });
    expect(place.address).toMatchObject({ streetAddress: 'Jl. Braga No. 58, Braga, Sumur Bandung', addressLocality: 'Kota Bandung' });
    expect(place.geo).toEqual({ '@type': 'GeoCoordinates', latitude: v.lat, longitude: v.lng });
    expect(place.openingHoursSpecification).toEqual(openingHoursSpec(v.jamBuka));
    expect(crumbs.itemListElement).toHaveLength(3);
    // An address that doesn't end in a city stays whole.
    const pakar = curated.find((x) => x.id === 'kurasi-cafe-dpakar')!;
    const [pakarPlace] = placeJsonLd(pakar)['@graph'];
    expect(pakarPlace.address).toMatchObject({ streetAddress: pakar.address });
    expect(pakarPlace.address?.addressLocality).toBeUndefined();
  });

  it('nearby places exclude the place itself', () => {
    for (const v of curated) expect(nearby(v, curated).map((o) => o.id)).not.toContain(v.id);
  });

  it('the list page links every curated place once', () => {
    const html = renderPlacesIndex(curated, assets);
    const links = [...html.matchAll(/<li><a href="(\/tempat\/[^"]+)"/g)].map((m) => m[1]);
    expect(links.sort()).toEqual(curated.map((v) => placePath(v.id)).sort());
  });

  it('turns opening hours into structured data', () => {
    const rows = (text: string) => openingHoursSpec(text)?.map((s) => [s.dayOfWeek.join(' '), s.opens, s.closes]);
    const week = 'Monday Tuesday Wednesday Thursday Friday Saturday Sunday';
    expect(rows('Setiap hari 10.00–22.00')).toEqual([[week, '10:00', '22:00']]);
    expect(rows('Buka 24 jam')).toEqual([[week, '00:00', '23:59']]);
    expect(rows('Setiap hari 13.00–03.00')).toEqual([[week, '13:00', '03:00']]);
    // Day ranges wrap past Sunday; "tutup" days are left out.
    expect(rows('Sab–Kam 11.00–20.00 · Jum 14.00–20.00')).toEqual([
      ['Saturday Sunday Monday Tuesday Wednesday Thursday', '11:00', '20:00'],
      ['Friday', '14:00', '20:00'],
    ]);
    expect(rows('Sen, Rab–Min 07.00–21.00 · Sel tutup')).toEqual([['Monday Wednesday Thursday Friday Saturday Sunday', '07:00', '21:00']]);
  });

  it('leaves opening hours out when the text skips a day or is in another format', () => {
    const texts = [null, '', 'Sen–Jum 10.00–21.00', 'Setiap hari 10.00–22.00 · Min tutup', 'Libur nasional tutup', 'Setiap hari 10.00–10.00', 'Senin 10.00–22.00'];
    for (const text of texts) expect(openingHoursSpec(text), String(text)).toBeUndefined();
  });

  it('every curated place with known hours gets them in its structured data', () => {
    for (const v of curated.filter((x) => x.jamBuka)) expect(openingHoursSpec(v.jamBuka), `${v.id}: ${v.jamBuka}`).toBeDefined();
  });

  it('the sitemap lists absolute URLs with their dates', () => {
    const xml = renderSitemap([{ path: '/' }, { path: '/tempat/braga-permai', lastmod: '2026-10-29' }]);
    expect(xml).toContain(`<loc>${SITE_URL}/</loc>`);
    expect(xml).toContain(`<loc>${SITE_URL}/tempat/braga-permai</loc><lastmod>2026-10-29</lastmod>`);
  });
});
