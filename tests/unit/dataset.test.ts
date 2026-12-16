// Acceptance §8.2/§8.3 against the real bundled dataset.

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { computeCounts } from '../../src/lib/counts';
import { MASAKAN, type DataManifest, type Venue } from '../../src/lib/types';
import { insideBbox, validateVenue } from '../../src/lib/validate';
import { applyFilters, DEFAULT_OPTIONS, EMPTY_FILTERS, matchesMasakan } from '../../src/lib/venues';

const venues = JSON.parse(readFileSync('src/data/venues.json', 'utf8')) as Venue[];
const manifest = JSON.parse(readFileSync('src/data/manifest.json', 'utf8')) as DataManifest;
const none = () => false;

describe('bundled dataset', () => {
  it('has only valid records with unique ids', () => {
    const problems = venues.flatMap((v) => validateVenue(v).map((e) => `${v.id}: ${e}`));
    expect(problems).toEqual([]);
    expect(new Set(venues.map((v) => v.id)).size).toBe(venues.length);
  });

  it('every record traces to a source', () => {
    for (const v of venues) {
      if (v.source === 'osm') expect(v.sourceUrl).toBe(`https://www.openstreetmap.org/${v.osmId}`);
      else expect(v.sourceUrl).toMatch(/^https:\/\//);
    }
  });

  it('keeps every coordinate inside the coverage box', () => {
    expect(venues.filter((v) => !insideBbox(v.lat, v.lng, manifest.coverage.bbox))).toEqual([]);
  });

  it('matches the manifest counts exactly', () => {
    const c = computeCounts(venues);
    expect(c.total).toBe(manifest.total);
    expect(c.byTier).toEqual(manifest.byTier);
    expect(c.byJenis).toEqual(manifest.byJenis);
    expect(c.byMasakan).toEqual(manifest.byMasakan);
    expect(c.byArea).toEqual(manifest.byArea);
  });

  it('curated (Tier 1) records carry checkedAt, a description and a real source', () => {
    const tier1 = venues.filter((v) => v.tier === 1);
    expect(tier1.length).toBe(manifest.byTier['1']);
    for (const v of tier1) {
      expect(v.checkedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(v.deskripsi?.length).toBeGreaterThan(10);
      expect(v.sourceUrl).toMatch(/^https:\/\//);
    }
  });

  it('a cuisine filter only ever returns venues documented with that cuisine', () => {
    for (const m of MASAKAN) {
      const r = applyFilters(venues, { ...EMPTY_FILTERS, masakan: m }, DEFAULT_OPTIONS, none).venues;
      expect(r.every((v) => matchesMasakan(v, m))).toBe(true);
      expect(r.some((v) => v.masakan.length === 0)).toBe(false);
    }
  });

  it('rasa=Pedas + masakan=Indonesia returns only venues documented as both', () => {
    const r = applyFilters(venues, { ...EMPTY_FILTERS, rasa: 'pedas', masakan: 'indonesia' }, DEFAULT_OPTIONS, none).venues;
    for (const v of r) {
      expect(v.rasa).toContain('pedas');
      expect(v.masakan.some((m) => m === 'indonesia' || m === 'sunda' || m === 'padang')).toBe(true);
    }
  });

  it('never claims pedas without a curated or personal source', () => {
    // OSM gives no evidence for spiciness, so only curated records may say pedas.
    expect(venues.filter((v) => v.rasa.includes('pedas') && v.source === 'osm')).toEqual([]);
  });

  it('OSM records never carry a price band (OSM has no price data)', () => {
    expect(venues.filter((v) => v.source === 'osm' && v.harga !== null)).toEqual([]);
  });
});
