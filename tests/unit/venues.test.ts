import { describe, expect, it } from 'vitest';
import { MASAKAN } from '../../src/lib/types';
import {
  alasanCocok,
  applyFilters,
  compareVenues,
  DEFAULT_OPTIONS,
  EMPTY_FILTERS,
  groupByArea,
  matchesFilters,
  mergeInDisplayOrder,
  relaxations,
  spinRoulette,
  type Filters,
} from '../../src/lib/venues';
import { venue } from './fixtures';

const none = () => false;
const f = (partial: Partial<Filters>): Filters => ({ ...EMPTY_FILTERS, ...partial });

describe('category filters (acceptance §8.3)', () => {
  const pedasIndo = venue({ name: 'Pedas Indonesia', masakan: ['indonesia'], rasa: ['pedas'] });
  const pedasSunda = venue({ name: 'Pedas Sunda', masakan: ['sunda'], rasa: ['pedas'] });
  const manisIndo = venue({ name: 'Manis Indonesia', masakan: ['indonesia'], rasa: ['manis'] });
  const pedasKorea = venue({ name: 'Pedas Korea', masakan: ['korea'], rasa: ['pedas'] });
  const padang = venue({ name: 'Padang', masakan: ['padang'] });
  const unknown = venue({ name: 'Tanpa info masakan', rasa: ['pedas'] });
  const all = [pedasIndo, pedasSunda, manisIndo, pedasKorea, padang, unknown];

  it('rasa=Pedas + masakan=Indonesia returns only venues documented as both', () => {
    const r = applyFilters(all, f({ rasa: 'pedas', masakan: 'indonesia' }), DEFAULT_OPTIONS, none).venues;
    expect(r.map((v) => v.name).sort()).toEqual(['Pedas Indonesia', 'Pedas Sunda']);
  });

  it('masakan=India with no Indian venues is an honest empty result', () => {
    expect(applyFilters(all, f({ masakan: 'india' }), DEFAULT_OPTIONS, none).venues).toEqual([]);
  });

  it('unknown-cuisine venues never appear under any cuisine filter', () => {
    for (const m of MASAKAN) {
      expect(matchesFilters(unknown, f({ masakan: m }), DEFAULT_OPTIONS)).toBe(false);
    }
    expect(matchesFilters(unknown, EMPTY_FILTERS, DEFAULT_OPTIONS)).toBe(true);
  });

  it('Sunda and Padang match Indonesia; Sunda alone shows only Sunda', () => {
    const indo = applyFilters(all, f({ masakan: 'indonesia' }), DEFAULT_OPTIONS, none).venues.map((v) => v.name);
    expect(indo).toEqual(expect.arrayContaining(['Pedas Sunda', 'Padang', 'Pedas Indonesia', 'Manis Indonesia']));
    const sunda = applyFilters(all, f({ masakan: 'sunda' }), DEFAULT_OPTIONS, none).venues.map((v) => v.name);
    expect(sunda).toEqual(['Pedas Sunda']);
  });

  it('filters are AND-ed across axes', () => {
    const v = venue({ jenis: 'kafe', area: 'braga', rasa: ['kopi'] });
    expect(matchesFilters(v, f({ jenis: 'kafe', area: 'braga', rasa: 'kopi' }), DEFAULT_OPTIONS)).toBe(true);
    expect(matchesFilters(v, f({ jenis: 'kafe', area: 'dago' }), DEFAULT_OPTIONS)).toBe(false);
  });
});

describe('budget filter rule', () => {
  const murah = venue({ name: 'Murah', harga: 1 });
  const sedang = venue({ name: 'Sedang', harga: 2 });
  const tanpaHarga = venue({ name: 'Tanpa harga', harga: null });
  const all = [murah, sedang, tanpaHarga];

  it('excludes unknown prices by default when a Harga filter is active', () => {
    const r = applyFilters(all, f({ harga: 1 }), DEFAULT_OPTIONS, none).venues.map((v) => v.name);
    expect(r).toEqual(['Murah']);
  });

  it('includes unknown prices only with the explicit toggle, never other bands', () => {
    const r = applyFilters(all, f({ harga: 1 }), { ...DEFAULT_OPTIONS, includeUnknownPrice: true }, none).venues.map(
      (v) => v.name,
    );
    expect(r.sort()).toEqual(['Murah', 'Tanpa harga']);
  });

  it('never presents an unknown price as meeting the budget in the roulette reasons', () => {
    const reasons = alasanCocok(tanpaHarga, f({ harga: 1 }));
    expect(reasons).toContain('Harga belum diketahui');
    expect(reasons.join(' ')).not.toMatch(/budget/i);
    expect(alasanCocok(murah, f({ harga: 1 })).join(' ')).toMatch(/Masuk budget Di bawah Rp 30k/);
  });
});

describe('area "Kota lain" and tried places', () => {
  it('"Kota lain" collects explicit kota-lain and records outside named areas', () => {
    const a = venue({ area: 'kota-lain' });
    const b = venue({ area: null });
    const c = venue({ area: 'braga' });
    const r = applyFilters([a, b, c], f({ area: 'kota-lain' }), DEFAULT_OPTIONS, none).venues;
    expect(r).toEqual([a, b]);
  });

  it('hides "Sudah pernah" by default, counts them, and shows them with the toggle', () => {
    const a = venue();
    const b = venue();
    const tried = (id: string) => id === a.id;
    const hidden = applyFilters([a, b], EMPTY_FILTERS, DEFAULT_OPTIONS, tried);
    expect(hidden.venues).toEqual([b]);
    expect(hidden.hiddenTried).toBe(1);
    const shown = applyFilters([a, b], EMPTY_FILTERS, { ...DEFAULT_OPTIONS, includeTried: true }, tried);
    expect(shown.venues).toEqual([a, b]);
    expect(shown.hiddenTried).toBe(0);
  });

  it('searches by name words regardless of case and accents', () => {
    const v = venue({ name: 'Kopi Toko Djawa (Braga)' });
    expect(applyFilters([v], EMPTY_FILTERS, DEFAULT_OPTIONS, none, 'toko dja').venues).toEqual([v]);
    expect(applyFilters([v], EMPTY_FILTERS, DEFAULT_OPTIONS, none, 'bakso').venues).toEqual([]);
  });
});

describe('ways out of an empty result', () => {
  const list = [
    venue({ id: 'a', masakan: ['seafood'], area: null, harga: null }),
    venue({ id: 'b', masakan: ['seafood'], area: 'riau', harga: null }),
    venue({ id: 'c', masakan: ['sunda'], area: 'sukabirus', harga: 1 }),
  ];

  it('says how many places dropping each filter brings back, most first', () => {
    expect(relaxations(list, f({ masakan: 'seafood', area: 'sukabirus' }), DEFAULT_OPTIONS, () => false)).toEqual([
      { kind: 'axis', axis: 'area', count: 2 },
      { kind: 'axis', axis: 'masakan', count: 1 },
    ]);
  });

  it('offers unknown prices when the budget rule is what empties the list', () => {
    expect(relaxations(list, f({ masakan: 'seafood', harga: 2 }), DEFAULT_OPTIONS, () => false)).toEqual([
      { kind: 'axis', axis: 'harga', count: 2 },
      { kind: 'harga-unknown', count: 2 },
    ]);
  });

  it('lists nothing when no single change helps', () => {
    expect(relaxations(list, f({ masakan: 'india', area: 'braga' }), DEFAULT_OPTIONS, () => false)).toEqual([]);
  });
});

describe('roulette (acceptance §8.4)', () => {
  it('returns the no-match state for zero eligible venues', () => {
    expect(spinRoulette([], null)).toEqual({ kind: 'none' });
  });

  it('returns the single venue (flagged) when exactly one is eligible, even if it was the previous pick', () => {
    const only = venue();
    expect(spinRoulette([only], null)).toEqual({ kind: 'single', venue: only });
    expect(spinRoulette([only], only.id)).toEqual({ kind: 'single', venue: only });
  });

  it('never repeats the immediately previous suggestion when 2+ are eligible', () => {
    const a = venue();
    const b = venue();
    let previous: string | null = null;
    for (let i = 0; i < 500; i++) {
      const out = spinRoulette([a, b], previous);
      expect(out.kind).toBe('pick');
      if (out.kind !== 'pick') return;
      expect(out.venue.id).not.toBe(previous);
      previous = out.venue.id;
    }
  });

  it('only ever picks eligible venues and can reach all of them', () => {
    const pool = [venue(), venue(), venue(), venue()];
    const seen = new Set<string>();
    for (let i = 0; i < 400; i++) {
      const out = spinRoulette(pool, null);
      if (out.kind === 'pick') seen.add(out.venue.id);
    }
    expect([...seen].sort()).toEqual(pool.map((v) => v.id).sort());
  });
});

describe('grouping for Jelajahi', () => {
  it('groups by area in spec order, puts unknown areas under Kota lain, Tier 1 first', () => {
    const osmBraga = venue({ name: 'A osm', area: 'braga' });
    const kurasiBraga = venue({
      id: 'kurasi-z',
      name: 'Z kurasi',
      tier: 1,
      source: 'kurasi',
      area: 'braga',
      checkedAt: '2026-10-29',
      deskripsi: 'x',
    });
    const sukabirus = venue({ name: 'Dekat kampus', area: 'sukabirus' });
    const lain = venue({ name: 'Entah', area: null });
    const ordered = [osmBraga, lain, kurasiBraga, sukabirus].sort(compareVenues);
    const groups = groupByArea(ordered);
    expect(groups.map((g) => g.area)).toEqual(['sukabirus', 'braga', 'kota-lain']);
    expect(groups[1].venues.map((v) => v.name)).toEqual(['Z kurasi', 'A osm']);
  });

  it('slots her own places into display order without re-sorting the dataset', () => {
    const base = [venue({ name: 'Bakso' }), venue({ name: 'Kopi' }), venue({ name: 'Warung' })].sort(compareVenues);
    const mine = venue({ id: 'mira-a1', name: 'Tempat Mira', source: 'miranda', sourceUrl: '', locationSource: 'user-pin' });
    const mineToo = venue({ id: 'mira-a2', name: 'Abc', source: 'miranda', sourceUrl: '', locationSource: 'user-pin' });
    const merged = mergeInDisplayOrder(base, [mine, mineToo]);
    expect(merged).toEqual([...base, mine, mineToo].sort(compareVenues));
    expect(merged.slice(0, 2).map((v) => v.source)).toEqual(['miranda', 'miranda']); // her places right after curated (none here)
    expect(base).toHaveLength(3); // input untouched
  });
});
