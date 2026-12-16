import type { Venue } from '../../src/lib/types';

let seq = 0;

/** A minimal valid Tier 2 OSM-style venue; override what the test cares about. */
export function venue(partial: Partial<Venue> = {}): Venue {
  seq++;
  const id = partial.id ?? `osm-node-${1000 + seq}`;
  const osmId = id.startsWith('osm-') ? id.replace(/^osm-/, '').replace('-', '/') : undefined;
  return {
    id,
    ...(osmId ? { osmId } : {}),
    name: `Tempat ${seq}`,
    tier: 2,
    source: 'osm',
    sourceUrl: osmId ? `https://www.openstreetmap.org/${osmId}` : 'https://contoh.example/sumber',
    lat: -6.97,
    lng: 107.63,
    locationSource: 'osm-node',
    locationPrecision: 'point',
    area: null,
    address: null,
    jenis: null,
    masakan: [],
    rasa: [],
    harga: null,
    hargaTeks: null,
    jamBuka: null,
    cocok: [],
    googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=x',
    ...partial,
  };
}
