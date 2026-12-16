// Everything the import depends on, in one place: what "coverage" means, which
// OSM features are imported, and how areas are drawn. DATA.md explains why.

import type { Area } from '../../src/lib/types';

export const RAW_DIR = 'data/raw';
export const CURATED_DIR = 'data/curated';
export const REVIEW_DIR = 'data/review';
export const OUT_DIR = 'src/data';

/** Coverage = Kota Bandung + the Telkom University corridor in Kabupaten Bandung. */
export const COVERAGE_DEFINITION =
  'Kota Bandung + Kecamatan Dayeuhkolot dan Bojongsoang (Kabupaten Bandung), sebagai satu kotak batas (bounding box).';
export const COVERAGE_CITY = 'Kota Bandung';
export const COVERAGE_KECAMATAN = ['Dayeuhkolot', 'Bojongsoang'];

/** Box used only to find the boundary relations by name (West Java around Bandung). */
const BOUNDARY_SEARCH_BOX = '(-7.3,107.3,-6.6,108.0)';

export const CORRIDOR_RADIUS_M = 300;

/** Street areas: within CORRIDOR_RADIUS_M of these OSM streets (exact `name`). */
export const CORRIDOR_RULES: Array<{ area: Area; streets: string[] }> = [
  { area: 'sukabirus', streets: ['Jalan Sukabirus'] },
  { area: 'braga', streets: ['Jalan Braga'] },
  { area: 'dago', streets: ['Jalan Ir. H. Djuanda'] },
  { area: 'riau', streets: ['Jalan L.L. RE. Martadinata', 'Jalan Laksamana Laut Raden Eddy Martadinata'] },
  { area: 'cihampelas', streets: ['Jalan Cihampelas'] },
  { area: 'setiabudhi', streets: ['Jalan Dr. Setiabudi', 'Jalan Dokter Setiabudi'] },
  { area: 'pasteur', streets: ['Jalan Pasteur', 'Jalan Dr. Djunjunan', 'Jalan Dokter Djunjunan'] },
  { area: 'buah-batu', streets: ['Jalan Buah Batu'] },
];

/** District areas: inside these kecamatan boundaries (checked after the street rule). */
export const KECAMATAN_RULES: Array<{ area: Area; name: string }> = [
  { area: 'buah-batu', name: 'Buahbatu' },
  { area: 'dayeuhkolot', name: 'Dayeuhkolot' },
  { area: 'bojongsoang', name: 'Bojongsoang' },
];

export const CAMPUS_NAME = 'Telkom University';

export interface Bbox {
  south: number;
  west: number;
  north: number;
  east: number;
}

export const bboxString = (b: Bbox) => `${b.south},${b.west},${b.north},${b.east}`;

export function boundariesQuery(): string {
  const kecamatan = [...new Set([...COVERAGE_KECAMATAN, ...KECAMATAN_RULES.map((k) => k.name)])];
  return [
    '[out:json][timeout:180];',
    `rel["boundary"="administrative"]["admin_level"="5"]["name"="${COVERAGE_CITY}"]${BOUNDARY_SEARCH_BOX}->.kota;`,
    `rel["boundary"="administrative"]["admin_level"="6"]["name"~"^(${kecamatan.join('|')})$"]${BOUNDARY_SEARCH_BOX}->.kec;`,
    '.kota out tags bb;',
    '.kec out geom;',
  ].join('\n');
}

export function eateriesQuery(bbox: Bbox): string {
  return [
    `[out:json][timeout:300][bbox:${bboxString(bbox)}];`,
    '(',
    '  nwr["amenity"~"^(restaurant|cafe|fast_food|food_court|ice_cream|bakery)$"];',
    '  nwr["shop"~"^(bakery|pastry)$"];',
    '  nwr["shop"="kiosk"]["cuisine"];',
    ');',
    'out geom;',
  ].join('\n');
}

export function streetsQuery(bbox: Bbox): string {
  const names = CORRIDOR_RULES.flatMap((r) => r.streets);
  return [
    `[out:json][timeout:180][bbox:${bboxString(bbox)}];`,
    '(',
    ...names.map((n) => `  way["highway"]["name"="${n}"];`),
    ');',
    'out geom;',
  ].join('\n');
}

export function campusQuery(bbox: Bbox): string {
  return [
    `[out:json][timeout:60][bbox:${bboxString(bbox)}];`,
    `nwr["amenity"="university"]["name"="${CAMPUS_NAME}"];`,
    'out geom;',
  ].join('\n');
}
