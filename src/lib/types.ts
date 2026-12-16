// Schema of record for venue data (build spec §3 F1).
// The data pipeline, the validator and the app all import these types, so a
// change here is a change to the dataset contract.

export const JENIS = [
  'kafe',
  'restoran',
  // Added 30 Oct 2026 (not in the original spec list).
  'fine-dining',
  'warung',
  'jajanan',
  'kedai-hidangan-penutup',
  'bakery',
  'food-court',
] as const;
export type Jenis = (typeof JENIS)[number];

export const MASAKAN = [
  'indonesia',
  'sunda',
  'padang',
  'barat',
  'india',
  'korea',
  'jepang',
  'china',
  'timur-tengah',
  'seafood',
] as const;
export type Masakan = (typeof MASAKAN)[number];

export const RASA = ['pedas', 'manis', 'gurih', 'segar', 'kopi'] as const;
export type Rasa = (typeof RASA)[number];

export const AREA = [
  'sukabirus',
  'buah-batu',
  'dayeuhkolot',
  'bojongsoang',
  'braga',
  'dago',
  'riau',
  'cihampelas',
  'setiabudhi',
  'pasteur',
  'kota-lain',
] as const;
export type Area = (typeof AREA)[number];

/** 1 = di bawah Rp 30k/orang, 2 = Rp 30–70k, 3 = di atas Rp 70k. */
export const HARGA = [1, 2, 3] as const;
export type Harga = (typeof HARGA)[number];

export const COCOK = ['nugas', 'nongkrong', 'romantis', 'keluarga', 'healing', 'cepat'] as const;
export type Cocok = (typeof COCOK)[number];

export const VENUE_SOURCES = ['kurasi', 'osm', 'google-places', 'miranda'] as const;
export type VenueSource = (typeof VENUE_SOURCES)[number];

export const LOCATION_SOURCES = [
  'osm-node',
  'osm-way',
  'osm-relation',
  'google-places',
  'user-pin',
] as const;
export type LocationSource = (typeof LOCATION_SOURCES)[number];

export const LOCATION_PRECISIONS = ['point', 'building', 'area'] as const;
export type LocationPrecision = (typeof LOCATION_PRECISIONS)[number];

export type VenueTier = 1 | 2;

export interface Venue {
  /** Stable id: "osm-node-123", "kurasi-braga-permai", "mira-…". */
  id: string;
  /** OSM element when the record (or its coordinates) came from OSM, e.g. "node/123". */
  osmId?: string;
  name: string;
  tier: VenueTier;
  source: VenueSource;
  /** Where the record can be checked. Empty only for Miranda's own places. */
  sourceUrl: string;
  lat: number;
  lng: number;
  locationSource: LocationSource;
  locationPrecision: LocationPrecision;
  /** null = Tier 2 record outside every named area (shown under "Kota lain"). */
  area: Area | null;
  address: string | null;
  jenis: Jenis | null;
  /** Empty = unknown. Never "lainnya". */
  masakan: Masakan[];
  /** Empty = unknown. "pedas" needs a documented spicy item. */
  rasa: Rasa[];
  /** null = unknown (budget filter excludes it unless she opts in). */
  harga: Harga | null;
  hargaTeks: string | null;
  /** null → the app shows "Cek jam buka di Maps". */
  jamBuka: string | null;
  cocok: Cocok[];
  /** Tier 1 only. */
  signature?: string;
  /** Tier 1 only. */
  deskripsi?: string;
  /** Deep link to Google Maps (search by name + address/city when there is no place id). */
  googleMapsUrl: string;
  /** ISO date the curated details were checked. Tier 1 only. */
  checkedAt?: string;
  /**
   * Extension to the spec schema: the raw OSM `cuisine` values, kept for
   * transparency. Values that don't map to a Masakan stay here and never
   * feed a filter.
   */
  osmCuisine?: string[];
}

export type LatLng = [lat: number, lng: number];

/** Geometry used to give a venue its area (pipeline + her own pins). */
export interface AreaGeometry {
  radiusMeters: number;
  corridors: Array<{ area: Area; street: string; lines: LatLng[][] }>;
  polygons: Array<{
    area: Area;
    name: string;
    osmId: string;
    outer: LatLng[][];
    inner: LatLng[][];
  }>;
}

export interface CountMap {
  [key: string]: number;
}

export interface DataManifest {
  schemaVersion: 1;
  /** Calendar date of the OSM snapshot in Bandung time (Asia/Jakarta), YYYY-MM-DD. */
  snapshotDate: string;
  /** Overpass `timestamp_osm_base` of the eatery query (UTC). */
  osmTimestamp: string;
  generatedAt: string;
  total: number;
  byTier: { '1': number; '2': number };
  bySource: CountMap;
  /** Venues per jenis; "belum-diketahui" counts jenis = null. */
  byJenis: CountMap;
  /** Venues listing each masakan (a venue can count more than once); "belum-diketahui" counts masakan = []. */
  byMasakan: CountMap;
  /** Venues per area; "tanpa-area" counts area = null. */
  byArea: CountMap;
  coverage: {
    definition: string;
    bbox: { south: number; west: number; north: number; east: number };
    boundaries: Array<{ name: string; osmId: string }>;
  };
  campus: { name: string; osmId: string; lat: number; lng: number };
  sources: {
    osm: {
      endpoint: string;
      attribution: string;
      license: string;
      licenseUrl: string;
      query: string;
    };
    kurasi: { count: number; checkedAt: string[] };
  };
  excluded: CountMap;
  review: { duplicateFlags: number; tier1Overrides: number };
}
