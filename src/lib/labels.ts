// Every user-facing label for the data enums, in Bahasa Indonesia.
// (Bakery, Food court, Seafood and Healing are the spec's own labels —
// everyday loanwords in Bandung, not untranslated UI.)

import type { Area, Cocok, Harga, Jenis, LocationPrecision, Masakan, Rasa } from './types';

export const RASA_LABEL: Record<Rasa, string> = {
  pedas: 'Pedas',
  manis: 'Manis',
  gurih: 'Gurih',
  segar: 'Segar',
  kopi: 'Kopi',
};

export const MASAKAN_LABEL: Record<Masakan, string> = {
  indonesia: 'Indonesia',
  sunda: 'Sunda',
  padang: 'Padang',
  barat: 'Barat',
  // Pakistani places count here too (grouped together since 30 Oct 2026).
  india: 'India & Pakistan',
  korea: 'Korea',
  jepang: 'Jepang',
  china: 'China',
  'timur-tengah': 'Timur Tengah',
  seafood: 'Seafood',
};

/** Longer form used where there is room (filter panel, detail). */
export const MASAKAN_LABEL_PANJANG: Record<Masakan, string> = {
  ...MASAKAN_LABEL,
  barat: 'Barat (Eropa/Amerika)',
};

export const JENIS_LABEL: Record<Jenis, string> = {
  kafe: 'Kafe',
  restoran: 'Restoran',
  'fine-dining': 'Fine dining',
  warung: 'Warung',
  jajanan: 'Jajanan',
  'kedai-hidangan-penutup': 'Kedai hidangan penutup',
  bakery: 'Bakery',
  'food-court': 'Food court',
};

export const HARGA_LABEL: Record<Harga, string> = {
  1: 'Di bawah Rp 30k',
  2: 'Rp 30–70k',
  3: 'Di atas Rp 70k',
};

export const AREA_LABEL: Record<Area, string> = {
  sukabirus: 'Sukabirus',
  'buah-batu': 'Buah Batu',
  dayeuhkolot: 'Dayeuhkolot',
  bojongsoang: 'Bojongsoang',
  braga: 'Braga',
  dago: 'Dago',
  riau: 'Riau',
  cihampelas: 'Cihampelas',
  setiabudhi: 'Setiabudhi',
  pasteur: 'Pasteur',
  'kota-lain': 'Kota lain',
};

/** Chip label (the spec adds a hint for Sukabirus). */
export const AREA_CHIP_LABEL: Record<Area, string> = {
  ...AREA_LABEL,
  sukabirus: 'Sukabirus (dekat kampus)',
};

export const COCOK_LABEL: Record<Cocok, string> = {
  nugas: 'Nugas',
  nongkrong: 'Nongkrong',
  romantis: 'Romantis',
  keluarga: 'Keluarga',
  healing: 'Healing',
  cepat: 'Cepat',
};

export const PRESISI_LABEL: Record<LocationPrecision, string> = {
  point: 'Titik lokasi tempatnya',
  building: 'Lokasi perkiraan (titik tengah bangunan)',
  area: 'Lokasi perkiraan (titik tengah area)',
};

/**
 * Indonesian names for raw OSM cuisine values shown as extra info on a venue.
 * Values not listed here are simply not shown (never displayed raw).
 */
export const OSM_CUISINE_LABEL: Record<string, string> = {
  coffee_shop: 'kedai kopi',
  coffee: 'kopi',
  indonesian: 'masakan Indonesia',
  regional: 'masakan daerah',
  sundanese: 'masakan Sunda',
  padang: 'masakan Padang',
  chicken: 'ayam',
  fried_chicken: 'ayam goreng',
  wings: 'sayap ayam',
  noodle: 'mi',
  noodles: 'mi',
  noodle_shop: 'mi',
  bakso: 'bakso',
  meatball: 'bakso',
  baso_aci: 'baso aci',
  soto: 'soto',
  satay: 'sate',
  nasi_goreng: 'nasi goreng',
  fried_rice: 'nasi goreng',
  martabak: 'martabak',
  tegalan: 'masakan Tegal',
  japanese: 'masakan Jepang',
  sushi: 'sushi',
  ramen: 'ramen',
  beef_bowl: 'gyudon',
  korean: 'masakan Korea',
  chinese: 'masakan China',
  dimsum: 'dimsum',
  indian: 'masakan India',
  thai: 'masakan Thailand',
  vietnamese: 'masakan Vietnam',
  singaporean: 'masakan Singapura',
  asian: 'masakan Asia',
  international: 'masakan internasional',
  western: 'masakan Barat',
  burger: 'burger',
  pizza: 'piza',
  pasta: 'pasta',
  steak_house: 'steik',
  steak: 'steik',
  sandwich: 'roti isi',
  kebab: 'kebab',
  arab: 'masakan Arab',
  seafood: 'hidangan laut',
  fish: 'ikan',
  bubble_tea: 'minuman boba',
  tea: 'teh',
  juice: 'jus',
  ice_cream: 'es krim',
  frozen_yogurt: 'yogurt beku',
  dessert: 'hidangan penutup',
  cake: 'kue',
  donut: 'donat',
  donuts: 'donat',
  bread: 'roti',
  pastry: 'pastri',
  breakfast: 'sarapan',
  barbecue: 'panggangan',
  porridge: 'bubur',
  salad: 'salad',
  curry: 'kari',
};

export const SUMBER_LABEL = {
  kurasi: 'Kurasi',
  osm: 'Belum dikurasi',
  miranda: 'Tempat Mira',
  'google-places': 'Google',
} as const;
