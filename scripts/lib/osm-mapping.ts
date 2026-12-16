// OSM tags → venue fields. Every rule here is deliberately conservative:
// a field is filled only when a tag (or the venue's own name) states it.
// Anything else stays null / [] and the app shows "belum diketahui".
// Tagging references:
//   https://wiki.openstreetmap.org/wiki/Tag:amenity%3Drestaurant
//   https://wiki.openstreetmap.org/wiki/Key:cuisine

import { MASAKAN, RASA, type Cocok, type Jenis, type Masakan, type Rasa } from '../../src/lib/types';

export type OsmTags = Record<string, string>;

/** Which OSM features count as a place to eat (see DATA.md "Apa yang diimpor"). */
export const INCLUDED_AMENITY = ['restaurant', 'cafe', 'fast_food', 'food_court', 'ice_cream', 'bakery'];
export const INCLUDED_SHOP = ['bakery', 'pastry'];

export function isIncludedFeature(tags: OsmTags): boolean {
  if (tags.amenity && INCLUDED_AMENITY.includes(tags.amenity)) return true;
  if (tags.shop && INCLUDED_SHOP.includes(tags.shop)) return true;
  // Local convention in Bandung: food stalls mapped as kiosks with a cuisine.
  return tags.shop === 'kiosk' && Boolean(tags.cuisine);
}

/** True when an (old-style) lifecycle tag says the place no longer operates. */
export function hasLifecycleClosure(tags: OsmTags): boolean {
  return ['disused', 'abandoned', 'closed'].some((k) => tags[k] === 'yes');
}

export function normalizeCuisineTokens(raw: string | undefined): string[] {
  if (!raw) return [];
  const out: string[] = [];
  for (const piece of raw.toLowerCase().split(/[;,]/)) {
    const token = piece.trim().replace(/\s+/g, '_').replace(/^_+|_+$/g, '');
    if (token && !out.includes(token)) out.push(token);
  }
  return out;
}

/**
 * OSM cuisine value → Masakan. Only values that name a cuisine (or a dish that
 * unambiguously belongs to one) are listed. Generic values such as chicken,
 * noodle, asian, international, fried_rice stay unmapped on purpose.
 */
export const MASAKAN_BY_CUISINE: Record<string, Masakan> = {
  // Indonesia (umum dan masakan daerah selain Sunda/Padang)
  indonesian: 'indonesia',
  // "regional" = the cuisine of the region the venue is in; in Bandung that is
  // Indonesian. It is not specific enough to claim Sunda.
  regional: 'indonesia',
  daerahregional: 'indonesia',
  tegalan: 'indonesia',
  lamongan: 'indonesia',
  javanese: 'indonesia',
  balinese: 'indonesia',
  betawi: 'indonesia',
  manadonese: 'indonesia',
  minahasan: 'indonesia',
  acehnese: 'indonesia',
  batak: 'indonesia',
  batak_food: 'indonesia',
  soto: 'indonesia',
  nasi_goreng: 'indonesia',
  bakso: 'indonesia',
  baso: 'indonesia',
  baso_aci: 'indonesia',
  boci: 'indonesia',
  satay: 'indonesia',
  sate: 'indonesia',
  mie_gomak: 'indonesia',
  yamin: 'indonesia',
  lumpia: 'indonesia',
  gudeg: 'indonesia',
  pecel: 'indonesia',
  gulai: 'indonesia',
  martabak: 'indonesia',
  // Sunda
  sundanese: 'sunda',
  sunda: 'sunda',
  masakansunda: 'sunda',
  masakan_sunda: 'sunda',
  // Padang (Minang)
  padang: 'padang',
  padangan: 'padang',
  minang: 'padang',
  minangkabau: 'padang',
  nasi_padang: 'padang',
  masakan_padang: 'padang',
  kapau: 'padang',
  rendang: 'padang',
  // Barat (Eropa/Amerika)
  western: 'barat',
  american: 'barat',
  burger: 'barat',
  pizza: 'barat',
  steak_house: 'barat',
  steak: 'barat',
  italian: 'barat',
  pasta: 'barat',
  sandwich: 'barat',
  german: 'barat',
  french: 'barat',
  european: 'barat',
  british: 'barat',
  spanish: 'barat',
  greek: 'barat',
  belgian: 'barat',
  belgian_restaurant: 'barat',
  fish_and_chips: 'barat',
  hot_dog: 'barat',
  mexican: 'barat',
  mexican_restaurant: 'barat',
  'tex-mex': 'barat',
  // India
  indian: 'india',
  north_indian: 'india',
  south_indian: 'india',
  // Korea
  korean: 'korea',
  // Jepang
  japanese: 'jepang',
  japanese_restaurant: 'jepang',
  sushi: 'jepang',
  ramen: 'jepang',
  ramen_restaurant: 'jepang',
  udon: 'jepang',
  teppanyaki: 'jepang',
  yakiniku: 'jepang',
  takoyaki: 'jepang',
  // cuisine=beef_bowl is gyūdon per the OSM wiki.
  beef_bowl: 'jepang',
  // China
  chinese: 'china',
  canton: 'china',
  cantonese: 'china',
  dimsum: 'china',
  dim_sum: 'china',
  sichuan: 'china',
  szechuan: 'china',
  // Timur Tengah
  arab: 'timur-tengah',
  arabic: 'timur-tengah',
  middle_eastern: 'timur-tengah',
  lebanese: 'timur-tengah',
  turkish: 'timur-tengah',
  persian: 'timur-tengah',
  kebab: 'timur-tengah',
  shawarma: 'timur-tengah',
  yemeni: 'timur-tengah',
  // Seafood
  seafood: 'seafood',
  seafood_restaurant: 'seafood',
  fish: 'seafood',
};

/**
 * Cuisine stated in the venue's own name ("Praoe Seafood", "Sushi Tei",
 * "RM Padang Sederhana"), used only when the cuisine tag gives nothing
 * (rule added on 30 Oct 2026). Only words that name a cuisine or an
 * unmistakable dish count; brands don't. Two guards: "padang" also means
 * "field" ("Padang Ilalang"), so it needs a food word before it, and "ikan"
 * counts only as a dish ("ikan bakar"), not on its own ("Kolam Ikan").
 */
const MASAKAN_BY_NAME: ReadonlyArray<readonly [Masakan, RegExp]> = [
  ['indonesia', /\b(soto|sate|satay|bakso|baso|gudeg|pecel|penyet|gepuk|geprek|rawon|lontong|ketoprak|gado[- ]gado|martabak|nasi (goreng|uduk|kuning)|lamongan|betawi|madura|manado)\b/i],
  ['sunda', /\b(sunda|sundanese|timbel)\b/i],
  ['padang', /\b((rm|r\.m|rumah makan|restoran|resto|warung|nasi|masakan|sate|soto)\.? padang|minang|minangkabau|kapau)\b/i],
  ['barat', /\b(pizza|pizzeria|burgers?|steaks?|steakhouse|pasta|spaghetti|western|italian|italiano|mexican)\b/i],
  ['india', /\b(india|indian|biryani|briyani|tandoor|tandoori|pakistan|pakistani|punjab|punjabi)\b/i],
  ['korea', /\b(korea|korean|bulgogi|kimchi|tteokbokki|topokki|toppoki|bibimbap|samgyeopsal|kimbap|gimbap)\b/i],
  ['jepang', /\b(sushi|ramen|udon|yakiniku|yakitori|shabu|teppanyaki|takoyaki|okonomiyaki|izakaya|donburi|katsu|gyudon|tempura|japanese|jepang)\b/i],
  ['china', /\b(chinese|dimsum|dim sum|hong ?kong|szechuan|sichuan|cantonese|kanton|hainan|hainanese|peking)\b/i],
  ['timur-tengah', /\b(arab|arabian|kebab|kebuli|mandhi|kabsah|shawarma|syawarma|turki|turkish|lebanese|yaman|yemen|persian|timur tengah|middle east(ern)?)\b/i],
  ['seafood', /\b(seafood|sea food|kepiting|kerang|lobster|udang|cumi|fish|ikan (bakar|goreng)|sop ikan|pindang ikan)\b/i],
];

export function mapMasakanFromName(name: string): Masakan[] {
  return MASAKAN.filter((m) => MASAKAN_BY_NAME.some(([masakan, re]) => masakan === m && re.test(name)));
}

/** Masakan from the cuisine tag; if that gives nothing, from the venue's own name. */
export function mapMasakan(tokens: string[], name = ''): Masakan[] {
  const found = new Set<Masakan>();
  for (const t of tokens) {
    const m = MASAKAN_BY_CUISINE[t];
    if (m) found.add(m);
  }
  if (found.size === 0 && name) return mapMasakanFromName(name);
  return MASAKAN.filter((m) => found.has(m));
}

const KOPI_CUISINE = new Set(['coffee_shop', 'coffee', 'coffee_bean_shop']);
const KOPI_NAME = /\b(kopi|kopie|coffee|coffe|koffie|caffe|caffè|espresso)\b/i;
const MANIS_CUISINE = new Set([
  'ice_cream',
  'dessert',
  'cake',
  'cake_shop',
  'donut',
  'donuts',
  'chocolate',
  'frozen_yogurt',
  'pudding',
  'cookies',
  'gelato',
  'patisserie',
]);
const SEGAR_CUISINE = new Set(['juice', 'smoothie', 'es_teh']);

/**
 * Rasa that OSM can document: kopi (coffee-shop cuisine or "kopi/coffee" in the
 * venue's own name), manis (dessert cuisines, ice-cream shops) and segar
 * (juice/smoothie). Pedas and gurih are never derived from OSM.
 */
export function mapRasa(tags: OsmTags, tokens: string[], name: string): Rasa[] {
  const found = new Set<Rasa>();
  if (tokens.some((t) => KOPI_CUISINE.has(t)) || KOPI_NAME.test(name)) found.add('kopi');
  if (tags.amenity === 'ice_cream' || tokens.some((t) => MANIS_CUISINE.has(t))) found.add('manis');
  if (tokens.some((t) => SEGAR_CUISINE.has(t))) found.add('segar');
  return RASA.filter((r) => found.has(r));
}

const DESSERT_PRIMARY = new Set([
  'ice_cream',
  'dessert',
  'cake',
  'cake_shop',
  'donut',
  'donuts',
  'frozen_yogurt',
  'pudding',
  'gelato',
  'patisserie',
]);
const WARUNG_NAME = /\b(warung|waroeng|warteg|warkop|warmindo)\b/i;
const ANGKRINGAN_NAME = /\bangkringan\b/i;

export function mapJenis(tags: OsmTags, tokens: string[], name: string): Jenis | null {
  const { amenity, shop } = tags;
  if (amenity === 'food_court') return 'food-court';
  if (amenity === 'ice_cream') return 'kedai-hidangan-penutup';
  if (shop === 'bakery' || shop === 'pastry' || amenity === 'bakery') return 'bakery';
  if (shop === 'kiosk') return 'jajanan';
  if (amenity === 'restaurant' || amenity === 'cafe' || amenity === 'fast_food') {
    // The venue's own name declares the type: "Warung …", "Warteg …", "Angkringan …".
    if (WARUNG_NAME.test(name)) return 'warung';
    if (ANGKRINGAN_NAME.test(name)) return 'jajanan';
    if (tokens.length && DESSERT_PRIMARY.has(tokens[0])) return 'kedai-hidangan-penutup';
    // OSM defines fast_food as a kind of restaurant (counter service).
    return amenity === 'cafe' ? 'kafe' : 'restoran';
  }
  return null;
}

export function mapCocok(tags: OsmTags): Cocok[] {
  // amenity=fast_food is, by definition, quick counter service.
  return tags.amenity === 'fast_food' ? ['cepat'] : [];
}

/** "Jalan Braga No. 81, Bandung" from addr:* tags, or null. */
export function formatAddress(tags: OsmTags): string | null {
  const full = tags['addr:full']?.trim();
  if (full) return full;
  const street = tags['addr:street']?.trim();
  if (!street) return null;
  const number = tags['addr:housenumber']?.trim();
  let line = street;
  if (number) line += /^no\b\.?/i.test(number) ? ` ${number}` : ` No. ${number}`;
  const city = tags['addr:city']?.trim();
  if (city && !line.toLowerCase().includes(city.toLowerCase())) line += `, ${city}`;
  return line;
}

export function cleanName(raw: string): string {
  return raw.replace(/\s+/g, ' ').trim();
}
