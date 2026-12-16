import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { createPlace, placeToInput, updatePlace, validatePlaceInput, type PlaceInput } from '../../src/lib/places';
import type { AreaGeometry } from '../../src/lib/types';
import { validateVenue } from '../../src/lib/validate';
import { applyFilters, DEFAULT_OPTIONS, EMPTY_FILTERS, spinRoulette } from '../../src/lib/venues';

const geo = JSON.parse(readFileSync('src/data/areas.json', 'utf8')) as AreaGeometry;

const base: PlaceInput = { name: '', pin: null, jenis: null, masakan: [], rasa: [], harga: null, catatan: '' };

describe('her own places (acceptance §8.8)', () => {
  it('requires a name and a pin she dropped', () => {
    expect(validatePlaceInput(base)).toEqual({ name: expect.any(String), pin: expect.any(String) });
    expect(validatePlaceInput({ ...base, name: 'Warung Bu Imas' }).pin).toBeTruthy();
    expect(validatePlaceInput({ ...base, name: '  ', pin: { lat: -6.97, lng: 107.63 } }).name).toBeTruthy();
    expect(validatePlaceInput({ ...base, name: 'Warung Bu Imas', pin: { lat: -6.97, lng: 107.63 } })).toEqual({});
  });

  it('uses the pin as the coordinates (never anything inferred) and records provenance', () => {
    const p = createPlace({ ...base, name: '  Warung   Bu Imas ', pin: { lat: -6.9765432198, lng: 107.6312345678 } }, geo);
    expect(p.venue.lat).toBe(-6.976543);
    expect(p.venue.lng).toBe(107.631235);
    expect(p.venue.name).toBe('Warung Bu Imas');
    expect(p.venue).toMatchObject({
      tier: 2,
      source: 'miranda',
      sourceUrl: '',
      locationSource: 'user-pin',
      locationPrecision: 'point',
      address: null,
      jamBuka: null,
    });
    expect(validateVenue(p.venue)).toEqual([]);
  });

  it('derives the area from the pin with the same rule as the dataset', () => {
    // A pin on Jalan Braga
    const braga = createPlace({ ...base, name: 'Di Braga', pin: { lat: -6.9175, lng: 107.6094 } }, geo);
    expect(braga.venue.area).toBe('braga');
  });

  it('appears in filtered lists and can be the roulette pick', () => {
    const p = createPlace(
      { ...base, name: 'Tempat unik', pin: { lat: -6.97, lng: 107.63 }, jenis: 'food-court', masakan: ['india'], rasa: ['pedas'] },
      geo,
    );
    const eligible = applyFilters([p.venue], { ...EMPTY_FILTERS, jenis: 'food-court', masakan: 'india', rasa: 'pedas' }, DEFAULT_OPTIONS, () => false).venues;
    expect(eligible).toEqual([p.venue]);
    expect(spinRoulette(eligible, null)).toEqual({ kind: 'single', venue: p.venue });
  });

  it('keeps id and creation time when edited', () => {
    const p = createPlace({ ...base, name: 'Lama', pin: { lat: -6.97, lng: 107.63 } }, geo);
    const edited = updatePlace(p, { ...placeToInput(p), name: 'Baru', pin: { lat: -6.9, lng: 107.6 } }, geo);
    expect(edited.venue.id).toBe(p.venue.id);
    expect(edited.createdAt).toBe(p.createdAt);
    expect(edited.venue.name).toBe('Baru');
    expect(edited.venue.lat).toBe(-6.9);
  });
});
