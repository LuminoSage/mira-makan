// Filtering, roulette and grouping (spec F3/F4). One set of rules, used by
// Jelajahi, Peta and the Roulette, so the three can never disagree.

import { id, type Messages } from '../i18n/messages/id';
import { AREA_CHIP_LABEL } from './labels';
import { matchesQuery, normalizeName } from './text';
import { AREA, type Area, type Cocok, type Harga, type Jenis, type Masakan, type Rasa, type Venue } from './types';

export const FILTER_AXES = ['rasa', 'masakan', 'jenis', 'harga', 'area', 'cocok'] as const;
export type FilterAxis = (typeof FILTER_AXES)[number];

/** Single-select per axis; null = "Semua". */
export interface Filters {
  rasa: Rasa | null;
  masakan: Masakan | null;
  jenis: Jenis | null;
  harga: Harga | null;
  area: Area | null;
  cocok: Cocok | null;
}

export interface FilterOptions {
  /** Budget rule: unknown prices are excluded while a Harga filter is on, unless this is true. */
  includeUnknownPrice: boolean;
  /** Places marked "Sudah pernah" are excluded unless this is true. */
  includeTried: boolean;
}

export const EMPTY_FILTERS: Filters = {
  rasa: null,
  masakan: null,
  jenis: null,
  harga: null,
  area: null,
  cocok: null,
};

export const DEFAULT_OPTIONS: FilterOptions = { includeUnknownPrice: false, includeTried: false };

const INDONESIA_GROUP: readonly Masakan[] = ['indonesia', 'sunda', 'padang'];

/** "Indonesia" also matches Sunda and Padang; any other choice matches only itself. Empty = unknown = no match. */
export function matchesMasakan(v: Venue, m: Masakan): boolean {
  return m === 'indonesia' ? v.masakan.some((x) => INDONESIA_GROUP.includes(x)) : v.masakan.includes(m);
}

/** "Kota lain" collects explicit kota-lain records and every record outside the named areas. */
export function matchesArea(v: Venue, a: Area): boolean {
  return a === 'kota-lain' ? v.area === 'kota-lain' || v.area === null : v.area === a;
}

export function matchesHarga(v: Venue, h: Harga, includeUnknown: boolean): boolean {
  return v.harga === null ? includeUnknown : v.harga === h;
}

export function matchesFilters(v: Venue, f: Filters, o: FilterOptions): boolean {
  if (f.rasa && !v.rasa.includes(f.rasa)) return false;
  if (f.masakan && !matchesMasakan(v, f.masakan)) return false;
  if (f.jenis && v.jenis !== f.jenis) return false;
  if (f.harga && !matchesHarga(v, f.harga, o.includeUnknownPrice)) return false;
  if (f.area && !matchesArea(v, f.area)) return false;
  if (f.cocok && !v.cocok.includes(f.cocok)) return false;
  return true;
}

export function activeFilterCount(f: Filters): number {
  return FILTER_AXES.filter((axis) => f[axis] !== null).length;
}

export interface FilterResult {
  venues: Venue[];
  /** Matched everything but were hidden because they're marked "Sudah pernah". */
  hiddenTried: number;
}

export function applyFilters(
  venues: readonly Venue[],
  f: Filters,
  o: FilterOptions,
  isTried: (id: string) => boolean,
  query = '',
): FilterResult {
  const out: Venue[] = [];
  let hiddenTried = 0;
  for (const v of venues) {
    if (!matchesFilters(v, f, o)) continue;
    if (query && !matchesQuery(`${v.name} ${v.address ?? ''}`, query)) continue;
    if (!o.includeTried && isTried(v.id)) {
      hiddenTried++;
      continue;
    }
    out.push(v);
  }
  return { venues: out, hiddenTried };
}

export type Relaxation = { kind: 'axis'; axis: FilterAxis; count: number } | { kind: 'harga-unknown'; count: number };

/**
 * For an empty result: how many places each single change would bring back
 * (dropping one filter, or including unknown prices), most first. Only the
 * changes that bring something back are listed.
 */
export function relaxations(
  venues: readonly Venue[],
  f: Filters,
  o: FilterOptions,
  isTried: (id: string) => boolean,
  query = '',
): Relaxation[] {
  const out: Relaxation[] = [];
  for (const axis of FILTER_AXES) {
    if (f[axis] === null) continue;
    const count = applyFilters(venues, { ...f, [axis]: null }, o, isTried, query).venues.length;
    if (count > 0) out.push({ kind: 'axis', axis, count });
  }
  if (f.harga !== null && !o.includeUnknownPrice) {
    const count = applyFilters(venues, f, { ...o, includeUnknownPrice: true }, isTried, query).venues.length;
    if (count > 0) out.push({ kind: 'harga-unknown', count });
  }
  return out.sort((a, b) => b.count - a.count);
}

// ---------------------------------------------------------------- roulette

export type RouletteOutcome =
  | { kind: 'none' }
  | { kind: 'single'; venue: Venue }
  | { kind: 'pick'; venue: Venue };

/**
 * 0 eligible → "none"; exactly 1 → that one (flagged "single", even if it was
 * the previous pick); 2+ → a random pick that is never the previous suggestion.
 */
export function spinRoulette(
  eligible: readonly Venue[],
  previousId: string | null,
  random: () => number = Math.random,
): RouletteOutcome {
  if (eligible.length === 0) return { kind: 'none' };
  if (eligible.length === 1) return { kind: 'single', venue: eligible[0] };
  const pool = previousId ? eligible.filter((v) => v.id !== previousId) : [...eligible];
  const index = Math.min(pool.length - 1, Math.floor(random() * pool.length));
  return { kind: 'pick', venue: pool[index] };
}

/**
 * Why this venue fits. Every line is backed by a field of the record; with an
 * unknown price nothing is said about the budget (spec F3 budget rule).
 * `hargaTeks` is the venue's price note in the reader's language.
 */
export function alasanCocok(v: Venue, f: Filters, t: Messages = id, hargaTeks: string | null = v.hargaTeks): string[] {
  const label = t.labels;
  const say = t.reasons;
  const lines: string[] = [];
  if (f.rasa) lines.push(say.rasa[f.rasa]);
  if (f.masakan) {
    const own = v.masakan.find((m) => (f.masakan === 'indonesia' ? INDONESIA_GROUP.includes(m) : m === f.masakan));
    if (own && own !== f.masakan) lines.push(say.masakanInGroup(label.masakan[own], label.masakan[f.masakan]));
    else lines.push(say.masakan(label.masakan[f.masakan]));
  }
  if (f.jenis && v.jenis) lines.push(say.jenis(label.jenis[v.jenis]));
  if (f.harga) lines.push(v.harga !== null ? say.budget(label.harga[v.harga], hargaTeks) : t.common.priceUnknown);
  if (f.area) lines.push(say.area(v.area === null ? label.otherAreaLong : label.area[v.area]));
  if (f.cocok) lines.push(say.cocok(label.cocok[f.cocok]));

  if (lines.length === 0) {
    // No filters: describe what is actually known instead.
    if (v.jenis) lines.push(label.jenis[v.jenis]);
    if (v.masakan.length) lines.push(say.knownMasakan(v.masakan.map((m) => label.masakan[m]).join(t.listSep)));
    if (v.area !== null) lines.push(say.knownArea(label.area[v.area]));
    if (v.harga !== null) lines.push(say.knownHarga(label.harga[v.harga]));
  }
  return lines;
}

// ---------------------------------------------------------------- grouping

const SOURCE_RANK: Record<Venue['source'], number> = { kurasi: 0, miranda: 1, 'google-places': 2, osm: 3 };

// Precomputed accent- and case-free keys: far cheaper than a locale collator
// when 2,000+ venues are sorted on a phone.
const sortKeys = new WeakMap<Venue, string>();
function sortKey(v: Venue): string {
  let key = sortKeys.get(v);
  if (key === undefined) {
    key = normalizeName(v.name);
    sortKeys.set(v, key);
  }
  return key;
}

/** Tier 1 first, then her own places, then the broad OSM data; alphabetical within each. */
export function compareVenues(a: Venue, b: Venue): number {
  const rank = SOURCE_RANK[a.source] - SOURCE_RANK[b.source];
  if (rank) return rank;
  const ka = sortKey(a);
  const kb = sortKey(b);
  return ka < kb ? -1 : ka > kb ? 1 : a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
}

/**
 * Adds a few venues (her own places) to a list already in display order,
 * by binary insertion — the big list is never re-sorted.
 */
export function mergeInDisplayOrder(sorted: readonly Venue[], extra: readonly Venue[]): Venue[] {
  const out = [...sorted];
  for (const v of extra) {
    let lo = 0;
    let hi = out.length;
    while (lo < hi) {
      const mid = (lo + hi) >>> 1;
      if (compareVenues(out[mid], v) <= 0) lo = mid + 1;
      else hi = mid;
    }
    out.splice(lo, 0, v);
  }
  return out;
}

export interface AreaGroup {
  area: Area;
  label: string;
  venues: Venue[];
}

/**
 * Groups in the spec's area order; records without an area go under "Kota lain".
 * Keeps the input order inside each group, so pass venues in display order
 * (the dataset is stored that way; see compareVenues).
 */
export function groupByArea(venues: readonly Venue[], areaLabels: Record<Area, string> = AREA_CHIP_LABEL): AreaGroup[] {
  const buckets = new Map<Area, Venue[]>();
  for (const v of venues) {
    const key: Area = v.area ?? 'kota-lain';
    const list = buckets.get(key);
    if (list) list.push(v);
    else buckets.set(key, [v]);
  }
  return AREA.filter((a) => buckets.has(a)).map((a) => ({ area: a, label: areaLabels[a], venues: buckets.get(a)! }));
}
