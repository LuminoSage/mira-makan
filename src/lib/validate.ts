// Strict validation of venue records against the schema of record (types.ts).
// Used by the import pipeline, scripts/validate-data.ts and the unit tests.

import {
  AREA,
  COCOK,
  HARGA,
  JENIS,
  LOCATION_PRECISIONS,
  LOCATION_SOURCES,
  MASAKAN,
  RASA,
  VENUE_SOURCES,
  type Venue,
} from './types';

const ALLOWED_KEYS = new Set([
  'id',
  'osmId',
  'name',
  'tier',
  'source',
  'sourceUrl',
  'lat',
  'lng',
  'locationSource',
  'locationPrecision',
  'area',
  'address',
  'jenis',
  'masakan',
  'rasa',
  'harga',
  'hargaTeks',
  'jamBuka',
  'cocok',
  'signature',
  'deskripsi',
  'googleMapsUrl',
  'checkedAt',
  'osmCuisine',
]);

const REQUIRED_KEYS = [
  'id',
  'name',
  'tier',
  'source',
  'sourceUrl',
  'lat',
  'lng',
  'locationSource',
  'locationPrecision',
  'area',
  'address',
  'jenis',
  'masakan',
  'rasa',
  'harga',
  'hargaTeks',
  'jamBuka',
  'cocok',
  'googleMapsUrl',
];

const ID_PATTERN: Record<string, RegExp> = {
  osm: /^osm-(node|way|relation)-\d+$/,
  kurasi: /^kurasi-[a-z0-9]+(-[a-z0-9]+)*$/,
  miranda: /^mira-[a-z0-9]+(-[a-z0-9]+)*$/,
  'google-places': /^gp-[A-Za-z0-9_-]+$/,
};

function isIsoDate(s: unknown): boolean {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}

function isHttpsUrl(s: unknown): boolean {
  if (typeof s !== 'string') return false;
  try {
    return new URL(s).protocol === 'https:';
  } catch {
    return false;
  }
}

function checkList<T>(errors: string[], field: string, value: unknown, allowed: readonly T[]) {
  if (!Array.isArray(value)) {
    errors.push(`${field}: harus array`);
    return;
  }
  const seen = new Set<unknown>();
  for (const item of value) {
    if (!allowed.includes(item as T)) errors.push(`${field}: nilai tidak dikenal "${String(item)}"`);
    if (seen.has(item)) errors.push(`${field}: nilai ganda "${String(item)}"`);
    seen.add(item);
  }
}

const nonEmptyString = (s: unknown) => typeof s === 'string' && s.trim().length > 0 && s === s.trim();

/** Returns a list of problems; an empty list means the record is valid. */
export function validateVenue(input: unknown): string[] {
  const errors: string[] = [];
  if (typeof input !== 'object' || input === null || Array.isArray(input)) return ['bukan objek'];
  const v = input as Record<string, unknown>;

  for (const key of Object.keys(v)) if (!ALLOWED_KEYS.has(key)) errors.push(`kunci tidak dikenal "${key}"`);
  for (const key of REQUIRED_KEYS) if (!(key in v)) errors.push(`${key}: wajib ada`);
  if (errors.length) return errors;

  if (!VENUE_SOURCES.includes(v.source as never)) errors.push(`source: nilai tidak dikenal "${String(v.source)}"`);
  const source = v.source as Venue['source'];

  if (!nonEmptyString(v.id)) errors.push('id: wajib string tidak kosong');
  else if (ID_PATTERN[source] && !ID_PATTERN[source].test(v.id as string)) errors.push(`id: format tidak cocok untuk source ${source}`);

  if (!nonEmptyString(v.name)) errors.push('name: wajib string tidak kosong');
  else if ((v.name as string).length > 120) errors.push('name: terlalu panjang');

  if (v.tier !== 1 && v.tier !== 2) errors.push('tier: harus 1 atau 2');
  if (source === 'kurasi' && v.tier !== 1) errors.push('tier: kurasi harus tier 1');
  if (source !== 'kurasi' && v.tier === 1) errors.push('tier: hanya kurasi yang tier 1');

  if (typeof v.lat !== 'number' || !Number.isFinite(v.lat) || v.lat < -90 || v.lat > 90) errors.push('lat: tidak valid');
  if (typeof v.lng !== 'number' || !Number.isFinite(v.lng) || v.lng < -180 || v.lng > 180) errors.push('lng: tidak valid');

  if (!LOCATION_SOURCES.includes(v.locationSource as never)) errors.push('locationSource: nilai tidak dikenal');
  if (!LOCATION_PRECISIONS.includes(v.locationPrecision as never)) errors.push('locationPrecision: nilai tidak dikenal');
  const ls = typeof v.locationSource === 'string' ? v.locationSource : '';
  const lp = typeof v.locationPrecision === 'string' ? v.locationPrecision : '';
  if ((ls === 'osm-node' || ls === 'user-pin' || ls === 'google-places') && lp !== 'point') {
    errors.push(`locationPrecision: ${ls} harus "point"`);
  }
  if ((ls === 'osm-way' || ls === 'osm-relation') && lp === 'point') {
    errors.push(`locationPrecision: ${ls} tidak boleh "point"`);
  }

  // OSM provenance must be self-consistent.
  if (v.osmId !== undefined) {
    if (typeof v.osmId !== 'string' || !/^(node|way|relation)\/\d+$/.test(v.osmId)) errors.push('osmId: format salah');
  }
  if (ls.startsWith('osm-')) {
    const type = ls.slice(4);
    if (typeof v.osmId !== 'string' || !v.osmId.startsWith(`${type}/`)) {
      errors.push('osmId: wajib dan harus cocok dengan locationSource');
    }
  }
  if (source === 'osm') {
    if (typeof v.osmId !== 'string') errors.push('osmId: wajib untuk source osm');
    else {
      if (v.id !== `osm-${v.osmId.replace('/', '-')}`) errors.push('id: harus diturunkan dari osmId');
      if (v.sourceUrl !== `https://www.openstreetmap.org/${v.osmId}`) errors.push('sourceUrl: harus URL elemen OSM');
    }
    if (!ls.startsWith('osm-')) errors.push('locationSource: source osm harus osm-*');
    if (v.area === 'kota-lain') errors.push('area: record OSM di luar area bernama memakai null');
  } else if (source === 'miranda') {
    if (v.sourceUrl !== '') errors.push('sourceUrl: tempat Mira tidak punya sumber luar (string kosong)');
    if (ls !== 'user-pin') errors.push('locationSource: tempat Mira harus user-pin');
  } else if (!isHttpsUrl(v.sourceUrl)) {
    errors.push('sourceUrl: wajib URL https');
  }

  if (v.area !== null && !AREA.includes(v.area as never)) errors.push(`area: nilai tidak dikenal "${String(v.area)}"`);
  if (source === 'kurasi' && v.area === null) errors.push('area: kurasi wajib punya area (pakai "kota-lain" bila di luar)');

  if (v.address !== null && !nonEmptyString(v.address)) errors.push('address: string tidak kosong atau null');
  if (v.jenis !== null && !JENIS.includes(v.jenis as never)) errors.push(`jenis: nilai tidak dikenal "${String(v.jenis)}"`);
  checkList(errors, 'masakan', v.masakan, MASAKAN);
  checkList(errors, 'rasa', v.rasa, RASA);
  checkList(errors, 'cocok', v.cocok, COCOK);
  if (v.harga !== null && !HARGA.includes(v.harga as never)) errors.push('harga: harus 1, 2, 3 atau null');
  if (v.hargaTeks !== null && !nonEmptyString(v.hargaTeks)) errors.push('hargaTeks: string tidak kosong atau null');
  if (v.jamBuka !== null && !nonEmptyString(v.jamBuka)) errors.push('jamBuka: string tidak kosong atau null');

  if (typeof v.googleMapsUrl !== 'string' || !v.googleMapsUrl.startsWith('https://www.google.com/maps/')) {
    errors.push('googleMapsUrl: harus tautan https://www.google.com/maps/…');
  }

  if (v.tier === 1) {
    if (!isIsoDate(v.checkedAt)) errors.push('checkedAt: wajib tanggal ISO untuk tier 1');
    if (!nonEmptyString(v.deskripsi)) errors.push('deskripsi: wajib untuk tier 1');
    if (v.signature !== undefined && !nonEmptyString(v.signature)) errors.push('signature: string tidak kosong');
  } else {
    for (const key of ['checkedAt', 'deskripsi', 'signature']) {
      if (key in v) errors.push(`${key}: hanya untuk tier 1`);
    }
  }

  if (v.osmCuisine !== undefined) {
    if (!Array.isArray(v.osmCuisine) || v.osmCuisine.length === 0 || !v.osmCuisine.every(nonEmptyString)) {
      errors.push('osmCuisine: array string tidak kosong bila ada');
    }
  }
  return errors;
}

export interface Bbox {
  south: number;
  west: number;
  north: number;
  east: number;
}

export function insideBbox(lat: number, lng: number, b: Bbox): boolean {
  return lat >= b.south && lat <= b.north && lng >= b.west && lng <= b.east;
}
