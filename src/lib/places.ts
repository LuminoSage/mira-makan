// Her own places (spec F5): name + a pin she drops herself are required; the
// pin IS the coordinate. Nothing is inferred from an area name.

import { id, type Messages } from '../i18n/messages/id';
import { assignArea } from './areas';
import { roundLatLng } from './geo';
import { googleMapsPinUrl } from './maps';
import { MASAKAN, RASA, type AreaGeometry, type Harga, type Jenis, type Masakan, type Rasa, type Venue } from './types';
import { validateVenue } from './validate';

export interface CustomPlace {
  venue: Venue;
  catatan: string;
  createdAt: string;
}

export interface PlaceInput {
  name: string;
  /** The pin she dropped. null until she taps the map. */
  pin: { lat: number; lng: number } | null;
  jenis: Jenis | null;
  masakan: Masakan[];
  rasa: Rasa[];
  harga: Harga | null;
  catatan: string;
}

export const NAME_MAX = 80;
export const CATATAN_MAX = 280;

export interface PlaceErrors {
  name?: string;
  pin?: string;
}

export function validatePlaceInput(input: PlaceInput, say: Messages['form']['errors'] = id.form.errors): PlaceErrors {
  const errors: PlaceErrors = {};
  const name = input.name.trim();
  if (!name) errors.name = say.nameRequired;
  else if (name.length > NAME_MAX) errors.name = say.nameTooLong(NAME_MAX);
  if (!input.pin || !Number.isFinite(input.pin.lat) || !Number.isFinite(input.pin.lng)) {
    errors.pin = say.pinRequired;
  }
  return errors;
}

function newId(now: Date): string {
  const rand = Math.random().toString(36).slice(2, 7).replace(/[^a-z0-9]/g, '') || 'x';
  return `mira-${now.getTime().toString(36)}-${rand}`;
}

function buildVenue(id: string, input: PlaceInput, geo: AreaGeometry): Venue {
  if (!input.pin) throw new Error('pin wajib');
  const [lat, lng] = roundLatLng([input.pin.lat, input.pin.lng], 6);
  return {
    id,
    name: input.name.trim().replace(/\s+/g, ' '),
    tier: 2,
    source: 'miranda',
    sourceUrl: '',
    lat,
    lng,
    locationSource: 'user-pin',
    locationPrecision: 'point',
    area: assignArea(lat, lng, geo),
    address: null,
    jenis: input.jenis,
    masakan: MASAKAN.filter((m) => input.masakan.includes(m)),
    rasa: RASA.filter((r) => input.rasa.includes(r)),
    harga: input.harga,
    hargaTeks: null,
    jamBuka: null,
    cocok: [],
    googleMapsUrl: googleMapsPinUrl(lat, lng),
  };
}

export function createPlace(input: PlaceInput, geo: AreaGeometry, now = new Date()): CustomPlace {
  return {
    venue: buildVenue(newId(now), input, geo),
    catatan: input.catatan.trim().slice(0, CATATAN_MAX),
    createdAt: now.toISOString(),
  };
}

export function updatePlace(place: CustomPlace, input: PlaceInput, geo: AreaGeometry): CustomPlace {
  return {
    ...place,
    venue: buildVenue(place.venue.id, input, geo),
    catatan: input.catatan.trim().slice(0, CATATAN_MAX),
  };
}

export function placeToInput(place: CustomPlace): PlaceInput {
  const v = place.venue;
  return {
    name: v.name,
    pin: { lat: v.lat, lng: v.lng },
    jenis: v.jenis,
    masakan: v.masakan,
    rasa: v.rasa,
    harga: v.harga,
    catatan: place.catatan,
  };
}

/** Drops anything from storage that isn't a valid "miranda" record. */
export function sanitizePlaces(raw: unknown): CustomPlace[] {
  if (!Array.isArray(raw)) return [];
  const out: CustomPlace[] = [];
  const ids = new Set<string>();
  for (const item of raw) {
    if (typeof item !== 'object' || item === null) continue;
    const p = item as Record<string, unknown>;
    const venue = p.venue as Venue | undefined;
    if (!venue || validateVenue(venue).length || venue.source !== 'miranda' || ids.has(venue.id)) continue;
    ids.add(venue.id);
    out.push({
      venue,
      catatan: typeof p.catatan === 'string' ? p.catatan.slice(0, CATATAN_MAX) : '',
      createdAt: typeof p.createdAt === 'string' ? p.createdAt : new Date(0).toISOString(),
    });
  }
  return out;
}
