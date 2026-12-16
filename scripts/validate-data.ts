// Validates the bundled dataset (build spec §6, acceptance §8.2):
//   - every record matches the schema of record
//   - every coordinate traces back to its source (raw OSM snapshot or the
//     curated Google Maps listing it was pinned from)
//   - areas follow the documented rule
//   - manifest counts equal the real counts
//   - duplicate candidates are reported for a human (not removed)
// Exits with code 1 when anything is wrong.

import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { matchArea } from '../src/lib/areas';
import { computeCounts } from '../src/lib/counts';
import { roundLatLng } from '../src/lib/geo';
import { insideBbox, validateVenue } from '../src/lib/validate';
import type { AreaGeometry, DataManifest, Venue } from '../src/lib/types';
import { elementLocation, findDuplicates, type CuratedEntry } from './lib/build-dataset';
import { CURATED_DIR, OUT_DIR, RAW_DIR } from './lib/config';
import { cleanName } from './lib/osm-mapping';
import type { OverpassResponse } from './lib/overpass';

const readJson = async <T>(file: string) => JSON.parse(await readFile(file, 'utf8')) as T;

const venues = await readJson<Venue[]>(path.join(OUT_DIR, 'venues.json'));
const manifest = await readJson<DataManifest>(path.join(OUT_DIR, 'manifest.json'));
const areas = await readJson<AreaGeometry>(path.join(OUT_DIR, 'areas.json'));
const eateries = await readJson<OverpassResponse>(path.join(RAW_DIR, 'eateries.json'));
const { venues: curated } = await readJson<{ venues: CuratedEntry[] }>(path.join(CURATED_DIR, 'tier1.json'));

const errors: string[] = [];
const fail = (id: string, msg: string) => errors.push(`${id}: ${msg}`);

// 1. Schema + unique ids
const ids = new Set<string>();
venues.forEach((v, i) => {
  const id = typeof v?.id === 'string' ? v.id : `#${i}`;
  for (const e of validateVenue(v)) fail(id, e);
  if (ids.has(id)) fail(id, 'id ganda');
  ids.add(id);
});

// 2. Provenance of coordinates
const rawById = new Map(eateries.elements.map((e) => [`${e.type}/${e.id}`, e]));
const curatedById = new Map(curated.map((c) => [c.id, c]));
const same7 = (a: number, b: number) => Math.abs(a - b) < 5e-8;
for (const v of venues) {
  if (!insideBbox(v.lat, v.lng, manifest.coverage.bbox)) fail(v.id, 'koordinat di luar kotak cakupan');
  if (v.locationSource.startsWith('osm-')) {
    const el = v.osmId ? rawById.get(v.osmId) : undefined;
    if (!el) {
      fail(v.id, `elemen ${v.osmId} tidak ada di snapshot mentah`);
      continue;
    }
    const loc = elementLocation(el);
    if (!loc) {
      fail(v.id, 'elemen OSM tanpa geometri');
      continue;
    }
    const [lat, lng] = roundLatLng([loc.lat, loc.lng], 7);
    if (!same7(lat, v.lat) || !same7(lng, v.lng)) fail(v.id, 'koordinat tidak sama dengan elemen OSM');
    if (v.source === 'osm' && v.name !== cleanName(el.tags?.name ?? '')) fail(v.id, 'nama berbeda dari tag OSM');
  } else if (v.source === 'kurasi') {
    // Pinned from the venue's Google Maps listing: the listing URL carries the
    // place coordinates as !3d<lat>!4d<lng>.
    const entry = curatedById.get(v.id);
    const listing = (entry?._verifikasi as { googleMapsListing?: string } | undefined)?.googleMapsListing ?? '';
    const m = /!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/.exec(listing);
    if (!m) fail(v.id, 'pin kurasi tanpa _verifikasi.googleMapsListing yang memuat koordinat');
    else if (Math.abs(Number(m[1]) - v.lat) > 1e-6 || Math.abs(Number(m[2]) - v.lng) > 1e-6) {
      fail(v.id, 'koordinat tidak sama dengan pin listing Google Maps');
    }
  } else {
    fail(v.id, `source ${v.source} tidak boleh ada di dataset bawaan`);
  }
}

// 3. Area rule for OSM records (curated areas are hand-written; see data/review/tier1-area-check.json)
for (const v of venues) {
  if (v.source !== 'osm') continue;
  const expected = matchArea(v.lat, v.lng, areas)?.area ?? null;
  if (expected !== v.area) fail(v.id, `area ${v.area} seharusnya ${expected}`);
}

// 4. Manifest counts
const counts = computeCounts(venues);
const compare = (label: string, a: unknown, b: unknown) => {
  if (JSON.stringify(a) !== JSON.stringify(b)) errors.push(`manifest.${label} tidak cocok: ${JSON.stringify(a)} ≠ ${JSON.stringify(b)}`);
};
compare('total', manifest.total, counts.total);
compare('byTier', manifest.byTier, counts.byTier);
compare('bySource', manifest.bySource, counts.bySource);
compare('byJenis', manifest.byJenis, counts.byJenis);
compare('byMasakan', manifest.byMasakan, counts.byMasakan);
compare('byArea', manifest.byArea, counts.byArea);
const kurasi = venues.filter((v) => v.tier === 1);
compare('sources.kurasi.count', manifest.sources.kurasi.count, kurasi.length);
if (!/^\d{4}-\d{2}-\d{2}$/.test(manifest.snapshotDate)) errors.push('manifest.snapshotDate bukan tanggal ISO');
if (!insideBbox(manifest.campus.lat, manifest.campus.lng, manifest.coverage.bbox)) errors.push('kampus di luar cakupan');

// 5. Duplicate candidates (reported, never removed)
const duplicates = findDuplicates(venues);
compare('review.duplicateFlags', manifest.review.duplicateFlags, duplicates.length);

// ---- report
const top = (m: Record<string, number>) =>
  Object.entries(m)
    .map(([k, n]) => `${k} ${n}`)
    .join(' · ');
console.log(`Venues: ${counts.total} (tier 1: ${counts.byTier['1']}, tier 2: ${counts.byTier['2']}) — snapshot ${manifest.snapshotDate}`);
console.log(`Jenis:   ${top(counts.byJenis)}`);
console.log(`Masakan: ${top(counts.byMasakan)}`);
console.log(`Area:    ${top(counts.byArea)}`);
console.log(`Duplicate candidates for review: ${duplicates.length} (data/review/duplicates.json)`);
for (const d of duplicates.slice(0, 10)) console.log(`  - "${d.name}" ${d.a.id} ↔ ${d.b.id} (${d.distanceM} m)`);
if (duplicates.length > 10) console.log(`  … and ${duplicates.length - 10} more`);

if (errors.length) {
  console.error(`\n${errors.length} problem(s):`);
  for (const e of errors.slice(0, 100)) console.error(`  ✗ ${e}`);
  if (errors.length > 100) console.error(`  … and ${errors.length - 100} more`);
  process.exit(1);
}
console.log('\nData valid ✓');
