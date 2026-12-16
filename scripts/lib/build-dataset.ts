// Pure transformation from the saved Overpass snapshot (+ curated files) to the
// app dataset. No network access: given the same inputs it produces the same
// venues.json, manifest.json and areas.json byte for byte.

import { matchArea } from '../../src/lib/areas';
import { computeCounts } from '../../src/lib/counts';
import {
  haversineMeters,
  ringAreaM2,
  ringCentroid,
  roundLatLng,
  simplifyLine,
  vertexMean,
} from '../../src/lib/geo';
import { googleMapsSearchUrl, osmElementUrl } from '../../src/lib/maps';
import { normalizeName } from '../../src/lib/text';
import type {
  AreaGeometry,
  DataManifest,
  LatLng,
  LocationPrecision,
  LocationSource,
  Venue,
} from '../../src/lib/types';
import { insideBbox, validateVenue } from '../../src/lib/validate';
import { compareVenues } from '../../src/lib/venues';
import {
  CAMPUS_NAME,
  CORRIDOR_RADIUS_M,
  CORRIDOR_RULES,
  COVERAGE_CITY,
  COVERAGE_DEFINITION,
  COVERAGE_KECAMATAN,
  KECAMATAN_RULES,
  type Bbox,
} from './config';
import { translateOpeningHours } from './opening-hours';
import {
  cleanName,
  formatAddress,
  hasLifecycleClosure,
  isIncludedFeature,
  mapCocok,
  mapJenis,
  mapMasakan,
  mapRasa,
  normalizeCuisineTokens,
} from './osm-mapping';
import {
  wayPoints,
  type OverpassElement,
  type OverpassRelation,
  type OverpassResponse,
} from './overpass';

// ---------------------------------------------------------------- coverage

export interface Coverage {
  bbox: Bbox;
  boundaries: Array<{ name: string; osmId: string }>;
}

function findBoundary(resp: OverpassResponse, name: string, adminLevel: string): OverpassRelation {
  const matches = resp.elements.filter(
    (e): e is OverpassRelation =>
      e.type === 'relation' && e.tags?.name === name && e.tags?.admin_level === adminLevel,
  );
  if (matches.length !== 1) {
    throw new Error(`Expected exactly one boundary "${name}" (admin_level ${adminLevel}), found ${matches.length}`);
  }
  if (!matches[0].bounds) throw new Error(`Boundary "${name}" has no bounds in the snapshot`);
  return matches[0];
}

/** Coverage bbox = union of the city's and the corridor kecamatan's boundary boxes, rounded outward. */
export function computeCoverage(boundaries: OverpassResponse): Coverage {
  const rels = [
    findBoundary(boundaries, COVERAGE_CITY, '5'),
    ...COVERAGE_KECAMATAN.map((k) => findBoundary(boundaries, k, '6')),
  ];
  const floor5 = (x: number) => Math.floor(x * 1e5) / 1e5;
  const ceil5 = (x: number) => Math.ceil(x * 1e5) / 1e5;
  const bbox: Bbox = {
    south: floor5(Math.min(...rels.map((r) => r.bounds!.minlat))),
    west: floor5(Math.min(...rels.map((r) => r.bounds!.minlon))),
    north: ceil5(Math.max(...rels.map((r) => r.bounds!.maxlat))),
    east: ceil5(Math.max(...rels.map((r) => r.bounds!.maxlon))),
  };
  return { bbox, boundaries: rels.map((r) => ({ name: r.tags!.name, osmId: `relation/${r.id}` })) };
}

// ---------------------------------------------------------------- polygons

const samePoint = (a: LatLng, b: LatLng) => a[0] === b[0] && a[1] === b[1];

/** Joins way segments end-to-end into closed rings (standard multipolygon assembly). */
export function assembleRings(segments: LatLng[][]): LatLng[][] {
  const pool = segments.filter((s) => s.length >= 2).map((s) => s.slice());
  const rings: LatLng[][] = [];
  while (pool.length) {
    let ring = pool.shift()!;
    while (!samePoint(ring[0], ring[ring.length - 1])) {
      const end = ring[ring.length - 1];
      const index = pool.findIndex((s) => samePoint(s[0], end) || samePoint(s[s.length - 1], end));
      if (index === -1) throw new Error('Unclosed ring while assembling a multipolygon');
      const seg = pool.splice(index, 1)[0];
      ring = ring.concat(samePoint(seg[0], end) ? seg.slice(1) : seg.slice(0, -1).reverse());
    }
    if (ring.length >= 4) rings.push(ring);
  }
  return rings;
}

export function relationRings(rel: OverpassRelation): { outer: LatLng[][]; inner: LatLng[][] } {
  const byRole = (role: string) =>
    (rel.members ?? [])
      .filter((m) => m.type === 'way' && (m.role || 'outer') === role)
      .map((m) => wayPoints(m.geometry) as LatLng[]);
  return { outer: assembleRings(byRole('outer')), inner: assembleRings(byRole('inner')) };
}

// ---------------------------------------------------------------- areas

const round6 = (line: LatLng[]) => line.map((p) => roundLatLng(p, 6));

export function buildAreaGeometry(boundaries: OverpassResponse, streets: OverpassResponse): AreaGeometry {
  const corridors: AreaGeometry['corridors'] = [];
  for (const rule of CORRIDOR_RULES) {
    for (const street of rule.streets) {
      const ways = streets.elements.filter((e) => e.type === 'way' && e.tags?.name === street);
      const lines = ways
        .map((w) => round6(simplifyLine(wayPoints(w.type === 'way' ? w.geometry : undefined) as LatLng[], 3)))
        .filter((l) => l.length >= 2);
      if (lines.length === 0 && rule.streets.indexOf(street) === 0) {
        throw new Error(`No OSM geometry found for street "${street}" (area ${rule.area})`);
      }
      if (lines.length) corridors.push({ area: rule.area, street, lines });
    }
  }
  const polygons: AreaGeometry['polygons'] = KECAMATAN_RULES.map((rule) => {
    const rel = findBoundary(boundaries, rule.name, '6');
    const { outer, inner } = relationRings(rel);
    if (outer.length === 0) throw new Error(`Boundary "${rule.name}" has no outer ring`);
    return {
      area: rule.area,
      name: rule.name,
      osmId: `relation/${rel.id}`,
      outer: outer.map((r) => round6(simplifyLine(r, 5))),
      inner: inner.map((r) => round6(simplifyLine(r, 5))),
    };
  });
  return { radiusMeters: CORRIDOR_RADIUS_M, corridors, polygons };
}

// ---------------------------------------------------------------- locations

interface Location {
  lat: number;
  lng: number;
  locationSource: LocationSource;
  locationPrecision: LocationPrecision;
}

const isBuilding = (tags: Record<string, string> | undefined) =>
  Boolean(tags && ((tags.building && tags.building !== 'no') || tags['building:part']));

/** Node → the node; way/relation → centroid of its (largest) ring, never a guess. */
export function elementLocation(el: OverpassElement): Location | null {
  if (el.type === 'node') {
    return { lat: el.lat, lng: el.lon, locationSource: 'osm-node', locationPrecision: 'point' };
  }
  const precision: LocationPrecision = isBuilding(el.tags) ? 'building' : 'area';
  if (el.type === 'way') {
    const pts = wayPoints(el.geometry) as LatLng[];
    if (pts.length === 0) return null;
    const closed = pts.length >= 4 && samePoint(pts[0], pts[pts.length - 1]);
    const [lat, lng] = closed ? ringCentroid(pts) : vertexMean(pts);
    return { lat, lng, locationSource: 'osm-way', locationPrecision: precision };
  }
  let rings: LatLng[][] = [];
  try {
    rings = relationRings(el).outer;
  } catch {
    rings = [];
  }
  if (rings.length === 0) return null;
  const largest = rings.reduce((a, b) => (ringAreaM2(b) > ringAreaM2(a) ? b : a));
  const [lat, lng] = ringCentroid(largest);
  return { lat, lng, locationSource: 'osm-relation', locationPrecision: precision };
}

export function computeCampus(resp: OverpassResponse) {
  const matches = resp.elements.filter((e) => e.tags?.name === CAMPUS_NAME && e.tags?.amenity === 'university');
  if (matches.length !== 1) throw new Error(`Expected one "${CAMPUS_NAME}" campus element, found ${matches.length}`);
  const loc = elementLocation(matches[0]);
  if (!loc) throw new Error('Campus element has no usable geometry');
  const [lat, lng] = roundLatLng([loc.lat, loc.lng], 6);
  return { name: CAMPUS_NAME, osmId: `${matches[0].type}/${matches[0].id}`, lat, lng };
}

// ---------------------------------------------------------------- venues

export type ExclusionReason =
  | 'bukan-tempat-makan'
  | 'tanpa-nama'
  | 'tutup'
  | 'tanpa-geometri'
  | 'di-luar-cakupan'
  | 'dikecualikan-manual'
  | 'diganti-kurasi';

export interface Excluded {
  osmId: string;
  name: string | null;
  reason: ExclusionReason;
  detail?: string;
}

export interface ManualExclusion {
  osmId: string;
  nama: string;
  alasan: string;
}

export function transformEateries(
  eateries: OverpassResponse,
  bbox: Bbox,
  geo: AreaGeometry,
  manual: ManualExclusion[],
): { venues: Venue[]; excluded: Excluded[] } {
  const manualById = new Map(manual.map((m) => [m.osmId, m]));
  const venues: Venue[] = [];
  const excluded: Excluded[] = [];
  const seen = new Set<string>();

  for (const el of eateries.elements) {
    const osmId = `${el.type}/${el.id}`;
    if (seen.has(osmId)) continue;
    seen.add(osmId);
    const tags = el.tags ?? {};
    const name = tags.name ? cleanName(tags.name) : '';
    const skip = (reason: ExclusionReason, detail?: string) =>
      excluded.push({ osmId, name: name || null, reason, ...(detail ? { detail } : {}) });

    if (!isIncludedFeature(tags)) {
      skip('bukan-tempat-makan');
      continue;
    }
    if (!name) {
      skip('tanpa-nama');
      continue;
    }
    const hours = translateOpeningHours(tags.opening_hours);
    if (hasLifecycleClosure(tags) || hours.kind === 'closed') {
      skip('tutup', tags.opening_hours);
      continue;
    }
    const manualHit = manualById.get(osmId);
    if (manualHit) {
      skip('dikecualikan-manual', manualHit.alasan);
      continue;
    }
    const loc = elementLocation(el);
    if (!loc) {
      skip('tanpa-geometri');
      continue;
    }
    const [lat, lng] = roundLatLng([loc.lat, loc.lng], 7);
    if (!insideBbox(lat, lng, bbox)) {
      skip('di-luar-cakupan');
      continue;
    }

    const tokens = normalizeCuisineTokens(tags.cuisine);
    const address = formatAddress(tags);
    const venue: Venue = {
      id: `osm-${el.type}-${el.id}`,
      osmId,
      name,
      tier: 2,
      source: 'osm',
      sourceUrl: osmElementUrl(osmId),
      lat,
      lng,
      locationSource: loc.locationSource,
      locationPrecision: loc.locationPrecision,
      area: matchArea(lat, lng, geo)?.area ?? null,
      address,
      jenis: mapJenis(tags, tokens, name),
      masakan: mapMasakan(tokens, name),
      rasa: mapRasa(tags, tokens, name),
      harga: null,
      hargaTeks: null,
      jamBuka: hours.kind === 'ok' ? hours.text : null,
      cocok: mapCocok(tags),
      googleMapsUrl: googleMapsSearchUrl(name, address),
      ...(tokens.length ? { osmCuisine: tokens } : {}),
    };
    venues.push(venue);
  }
  return { venues, excluded };
}

// ---------------------------------------------------------------- tier 1 merge

export interface CuratedEntry extends Venue {
  /** OSM elements this curated record replaces (besides automatic name+distance matches). */
  _gantikanOsm?: string[];
  _verifikasi?: unknown;
}

export interface Override {
  kurasiId: string;
  kurasiName: string;
  osmId: string;
  osmName: string;
  distanceM: number;
  match: 'osmId' | 'eksplisit' | 'nama+jarak';
}

const OVERRIDE_RADIUS_M = 100;

function namesMatch(a: string, b: string): boolean {
  const x = normalizeName(a);
  const y = normalizeName(b);
  if (x === y) return true;
  const [short, long] = x.length <= y.length ? [x, y] : [y, x];
  return short.length >= 5 && ` ${long} `.includes(` ${short} `);
}

/** Strips curation-only keys (prefixed with "_") and validates each record. */
export function cleanCurated(entries: CuratedEntry[]): Venue[] {
  return entries.map((entry) => {
    const venue = Object.fromEntries(Object.entries(entry).filter(([k]) => !k.startsWith('_'))) as unknown as Venue;
    const errors = validateVenue(venue);
    if (errors.length) throw new Error(`Curated record ${entry.id} is invalid:\n  - ${errors.join('\n  - ')}`);
    return venue;
  });
}

export function mergeTier1(
  osm: Venue[],
  curated: CuratedEntry[],
): { venues: Venue[]; overrides: Override[] } {
  const tier1 = cleanCurated(curated);
  const overrides: Override[] = [];
  const replaced = new Set<string>();
  curated.forEach((entry, i) => {
    const t = tier1[i];
    const explicit = new Set(entry._gantikanOsm ?? []);
    for (const o of osm) {
      const distanceM = Math.round(haversineMeters([t.lat, t.lng], [o.lat, o.lng]));
      let match: Override['match'] | null = null;
      if (t.osmId && o.osmId === t.osmId) match = 'osmId';
      else if (o.osmId && explicit.has(o.osmId)) match = 'eksplisit';
      else if (distanceM <= OVERRIDE_RADIUS_M && namesMatch(t.name, o.name)) match = 'nama+jarak';
      if (match) {
        replaced.add(o.id);
        overrides.push({ kurasiId: t.id, kurasiName: t.name, osmId: o.osmId!, osmName: o.name, distanceM, match });
      }
    }
    for (const id of explicit) {
      if (!osm.some((o) => o.osmId === id)) {
        throw new Error(`Curated ${t.id} lists _gantikanOsm ${id}, which is not in the OSM snapshot`);
      }
    }
  });
  const ids = new Set<string>();
  for (const t of tier1) {
    if (ids.has(t.id)) throw new Error(`Duplicate curated id ${t.id}`);
    ids.add(t.id);
  }
  return { venues: [...tier1, ...osm.filter((o) => !replaced.has(o.id))], overrides };
}

// ---------------------------------------------------------------- review

export interface DuplicateFlag {
  name: string;
  distanceM: number;
  a: { id: string; name: string; source: string };
  b: { id: string; name: string; source: string };
}

const DUPLICATE_RADIUS_M = 50;

/** Same normalised name within ~50 m. Flagged for a human; never removed automatically. */
export function findDuplicates(venues: Venue[]): DuplicateFlag[] {
  const flags: DuplicateFlag[] = [];
  const keyed = venues.map((v) => ({ v, key: normalizeName(v.name) }));
  const latWindow = DUPLICATE_RADIUS_M / 111_000;
  const sorted = [...keyed].sort((a, b) => a.v.lat - b.v.lat);
  for (let i = 0; i < sorted.length; i++) {
    for (let j = i + 1; j < sorted.length && sorted[j].v.lat - sorted[i].v.lat <= latWindow; j++) {
      const A = sorted[i];
      const B = sorted[j];
      if (A.key !== B.key) continue;
      const d = haversineMeters([A.v.lat, A.v.lng], [B.v.lat, B.v.lng]);
      if (d <= DUPLICATE_RADIUS_M) {
        const [a, b] = A.v.id < B.v.id ? [A.v, B.v] : [B.v, A.v];
        flags.push({
          name: a.name,
          distanceM: Math.round(d),
          a: { id: a.id, name: a.name, source: a.source },
          b: { id: b.id, name: b.name, source: b.source },
        });
      }
    }
  }
  return flags.sort((x, y) => x.a.id.localeCompare(y.a.id) || x.b.id.localeCompare(y.b.id));
}

export interface AreaCheck {
  id: string;
  name: string;
  curatedArea: string | null;
  geometricArea: string | null;
  via: string | null;
}

/** Curated areas are written by hand from the verified address; list where the street rule disagrees. */
export function checkTier1Areas(venues: Venue[], geo: AreaGeometry): AreaCheck[] {
  return venues
    .filter((v) => v.tier === 1)
    .map((v) => {
      const m = matchArea(v.lat, v.lng, geo);
      return { id: v.id, name: v.name, curatedArea: v.area, geometricArea: m?.area ?? null, via: m?.via ?? null };
    })
    .filter((c) => c.curatedArea !== (c.geometricArea ?? 'kota-lain'));
}

// ---------------------------------------------------------------- output

/** Display order (curated first, then alphabetical), so the app never has to sort the dataset. */
export function sortVenues(venues: Venue[]): Venue[] {
  return [...venues].sort(compareVenues);
}

/** One record per line keeps diffs between snapshots readable. */
export function serializeVenues(venues: Venue[]): string {
  return `[\n${venues.map((v) => JSON.stringify(v)).join(',\n')}\n]\n`;
}

export function jakartaDate(iso: string): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date(iso));
}

export function buildManifest(args: {
  venues: Venue[];
  osmTimestamp: string;
  generatedAt: string;
  coverage: Coverage;
  campus: DataManifest['campus'];
  endpoint: string;
  query: string;
  excluded: Excluded[];
  duplicateFlags: number;
  tier1Overrides: number;
}): DataManifest {
  const counts = computeCounts(args.venues);
  const excluded: Record<string, number> = {};
  for (const e of args.excluded) excluded[e.reason] = (excluded[e.reason] ?? 0) + 1;
  const kurasi = args.venues.filter((v) => v.tier === 1);
  return {
    schemaVersion: 1,
    snapshotDate: jakartaDate(args.osmTimestamp),
    osmTimestamp: args.osmTimestamp,
    generatedAt: args.generatedAt,
    ...counts,
    coverage: { definition: COVERAGE_DEFINITION, bbox: args.coverage.bbox, boundaries: args.coverage.boundaries },
    campus: args.campus,
    sources: {
      osm: {
        endpoint: args.endpoint,
        attribution: '© OpenStreetMap contributors',
        license: 'ODbL 1.0',
        licenseUrl: 'https://www.openstreetmap.org/copyright',
        query: args.query,
      },
      kurasi: { count: kurasi.length, checkedAt: [...new Set(kurasi.map((v) => v.checkedAt!))].sort() },
    },
    excluded: Object.fromEntries(Object.entries(excluded).sort(([a], [b]) => a.localeCompare(b))),
    review: { duplicateFlags: args.duplicateFlags, tier1Overrides: args.tier1Overrides },
  };
}
