// Reproducible data pipeline (build spec §6).
//
//   npm run data:fetch   → queries Overpass and saves the raw responses in data/raw/
//   npm run data:build   → turns data/raw + data/curated into src/data/*.json (offline, deterministic)
//   npm run data:import  → fetch + build + validate
//
// The app only ever reads the bundled src/data files; nothing here runs at runtime.

import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { DataManifest } from '../src/lib/types';
import {
  buildAreaGeometry,
  buildManifest,
  checkTier1Areas,
  computeCampus,
  computeCoverage,
  findDuplicates,
  mergeTier1,
  serializeVenues,
  sortVenues,
  transformEateries,
  type CuratedEntry,
  type ManualExclusion,
} from './lib/build-dataset';
import {
  boundariesQuery,
  campusQuery,
  CURATED_DIR,
  eateriesQuery,
  OUT_DIR,
  RAW_DIR,
  REVIEW_DIR,
  streetsQuery,
  type Bbox,
} from './lib/config';
import { OVERPASS_ENDPOINT, runOverpass, type OverpassResponse } from './lib/overpass';

interface SnapshotMeta {
  fetchedAt: string;
  endpoint: string;
  bbox: Bbox;
  files: Record<string, { query: string; osmTimestamp: string; elements: number }>;
}

const RAW_FILES = ['boundaries', 'eateries', 'streets', 'campus'] as const;
type RawName = (typeof RAW_FILES)[number];

async function readJson<T>(file: string): Promise<T> {
  return JSON.parse(await readFile(file, 'utf8')) as T;
}

async function writeText(file: string, text: string) {
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, text, 'utf8');
}

const pretty = (value: unknown) => `${JSON.stringify(value, null, 2)}\n`;
const pause = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function fetchAll() {
  console.log(`Fetching from ${OVERPASS_ENDPOINT}`);
  const files: SnapshotMeta['files'] = {};
  const save = async (name: RawName, query: string, resp: OverpassResponse) => {
    await writeText(path.join(RAW_DIR, `${name}.json`), `${JSON.stringify(resp)}\n`);
    files[name] = { query, osmTimestamp: resp.osm3s.timestamp_osm_base, elements: resp.elements.length };
    console.log(`  ${name}: ${resp.elements.length} elements (OSM data as of ${resp.osm3s.timestamp_osm_base})`);
  };

  const bq = boundariesQuery();
  const boundaries = await runOverpass(bq, 'boundaries');
  await save('boundaries', bq, boundaries);
  const { bbox } = computeCoverage(boundaries);
  console.log(`  coverage bbox: ${JSON.stringify(bbox)}`);

  for (const [name, query] of [
    ['eateries', eateriesQuery(bbox)],
    ['streets', streetsQuery(bbox)],
    ['campus', campusQuery(bbox)],
  ] as Array<[RawName, string]>) {
    await pause(5000); // be gentle with the shared public instance
    await save(name, query, await runOverpass(query, name));
  }

  const meta: SnapshotMeta = { fetchedAt: new Date().toISOString(), endpoint: OVERPASS_ENDPOINT, bbox, files };
  await writeText(path.join(RAW_DIR, 'snapshot.json'), pretty(meta));
  console.log('Raw snapshot saved in data/raw/. Next: npm run data:build');
}

async function buildAll() {
  const meta = await readJson<SnapshotMeta>(path.join(RAW_DIR, 'snapshot.json'));
  const raw = {} as Record<RawName, OverpassResponse>;
  for (const name of RAW_FILES) raw[name] = await readJson<OverpassResponse>(path.join(RAW_DIR, `${name}.json`));

  const coverage = computeCoverage(raw.boundaries);
  if (JSON.stringify(coverage.bbox) !== JSON.stringify(meta.bbox)) {
    throw new Error('The bbox in data/raw/snapshot.json does not match the saved boundaries. Re-run data:fetch.');
  }

  const areas = buildAreaGeometry(raw.boundaries, raw.streets);
  const campus = computeCampus(raw.campus);

  const { exclusions } = await readJson<{ exclusions: ManualExclusion[] }>(
    path.join(CURATED_DIR, 'osm-exclusions.json'),
  );
  const { venues: curated } = await readJson<{ venues: CuratedEntry[] }>(path.join(CURATED_DIR, 'tier1.json'));

  const { venues: osmVenues, excluded } = transformEateries(raw.eateries, coverage.bbox, areas, exclusions);
  const { venues: merged, overrides } = mergeTier1(osmVenues, curated);
  for (const o of overrides) {
    excluded.push({ osmId: o.osmId, name: o.osmName, reason: 'diganti-kurasi', detail: o.kurasiId });
  }
  const venues = sortVenues(merged);
  const duplicates = findDuplicates(venues);
  const areaCheck = checkTier1Areas(venues, areas);

  const manifest: DataManifest = buildManifest({
    venues,
    osmTimestamp: meta.files.eateries.osmTimestamp,
    generatedAt: meta.fetchedAt,
    coverage,
    campus,
    endpoint: meta.endpoint,
    query: meta.files.eateries.query,
    excluded,
    duplicateFlags: duplicates.length,
    tier1Overrides: overrides.length,
  });

  await writeText(path.join(OUT_DIR, 'venues.json'), serializeVenues(venues));
  await writeText(path.join(OUT_DIR, 'manifest.json'), pretty(manifest));
  await writeText(path.join(OUT_DIR, 'areas.json'), `${JSON.stringify(areas)}\n`);
  await writeText(path.join(REVIEW_DIR, 'duplicates.json'), pretty(duplicates));
  await writeText(path.join(REVIEW_DIR, 'tier1-overrides.json'), pretty(overrides));
  await writeText(path.join(REVIEW_DIR, 'tier1-area-check.json'), pretty(areaCheck));
  await writeText(
    path.join(REVIEW_DIR, 'excluded.json'),
    pretty([...excluded].sort((a, b) => a.reason.localeCompare(b.reason) || a.osmId.localeCompare(b.osmId))),
  );

  console.log(`Built ${venues.length} venues (tier 1: ${manifest.byTier['1']}, tier 2: ${manifest.byTier['2']}).`);
  console.log(`Snapshot date: ${manifest.snapshotDate} (OSM ${manifest.osmTimestamp})`);
  console.log(`Excluded: ${JSON.stringify(manifest.excluded)}`);
  console.log(`Review: ${duplicates.length} duplicate flags, ${overrides.length} tier-1 overrides, ${areaCheck.length} area notes.`);
}

const command = process.argv[2];
if (command === 'fetch') await fetchAll();
else if (command === 'build') await buildAll();
else {
  console.error('Usage: tsx scripts/import-osm.ts <fetch|build>');
  process.exit(2);
}
