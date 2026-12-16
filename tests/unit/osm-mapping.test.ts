import { describe, expect, it } from 'vitest';
import {
  formatAddress,
  isIncludedFeature,
  mapCocok,
  mapJenis,
  mapMasakan,
  mapRasa,
  normalizeCuisineTokens,
} from '../../scripts/lib/osm-mapping';

describe('OSM tag mapping', () => {
  it('imports only places to eat (and food kiosks with a cuisine)', () => {
    expect(isIncludedFeature({ amenity: 'restaurant' })).toBe(true);
    expect(isIncludedFeature({ amenity: 'cafe' })).toBe(true);
    expect(isIncludedFeature({ shop: 'bakery' })).toBe(true);
    expect(isIncludedFeature({ shop: 'kiosk', cuisine: 'martabak' })).toBe(true);
    expect(isIncludedFeature({ shop: 'kiosk' })).toBe(false);
    expect(isIncludedFeature({ amenity: 'bar' })).toBe(false);
    expect(isIncludedFeature({ shop: 'coffee' })).toBe(false);
  });

  it('normalises cuisine values', () => {
    expect(normalizeCuisineTokens('Indonesian; chinese ,Noodle,_bakso')).toEqual(['indonesian', 'chinese', 'noodle', 'bakso']);
    expect(normalizeCuisineTokens(undefined)).toEqual([]);
  });

  it('maps cuisine to masakan conservatively; unmappable stays empty', () => {
    expect(mapMasakan(['sundanese'])).toEqual(['sunda']);
    expect(mapMasakan(['regional'])).toEqual(['indonesia']);
    expect(mapMasakan(['padangan', 'rendang'])).toEqual(['padang']);
    expect(mapMasakan(['korean', 'japanese'])).toEqual(['korea', 'jepang']);
    expect(mapMasakan(['chicken', 'noodle', 'coffee_shop', 'asian', 'thai'])).toEqual([]);
    expect(mapMasakan([])).toEqual([]);
  });

  it('falls back to a cuisine stated in the name only when the tag gives nothing', () => {
    expect(mapMasakan([], 'Praoe Seafood')).toEqual(['seafood']);
    expect(mapMasakan(['chicken'], 'Kepiting Chef Epi')).toEqual(['seafood']);
    expect(mapMasakan(['korean'], 'Sushi Bar')).toEqual(['korea']); // the tag wins
    expect(mapMasakan([], 'Sushi Tei')).toEqual(['jepang']);
    expect(mapMasakan([], "Chicken Katsu'Na")).toEqual(['jepang']);
    expect(mapMasakan([], 'Mujigae Korean Food')).toEqual(['korea']);
    expect(mapMasakan([], 'Dimsum Ceker')).toEqual(['china']);
    expect(mapMasakan([], 'Kebab Turki Baba Rafi')).toEqual(['timur-tengah']);
    expect(mapMasakan([], 'Biryani House')).toEqual(['india']);
    expect(mapMasakan([], 'Sate Padang Ajo Ramon')).toEqual(['indonesia', 'padang']);
    expect(mapMasakan([], 'RM. Padang Sederhana')).toEqual(['padang']);
    expect(mapMasakan([], 'Warung Nasi Sunda')).toEqual(['sunda']);
    expect(mapMasakan([], 'Waroeng Steak & Shake')).toEqual(['barat']);
  });

  it('ignores names that only look like a cuisine', () => {
    expect(mapMasakan([], 'Bento Kopi Telkom')).toEqual([]); // a coffee shop, not Japanese
    expect(mapMasakan([], 'Kopi Padang Ilalang')).toEqual([]); // padang = field
    expect(mapMasakan([], 'Kolam Ikan Cafe')).toEqual([]);
    expect(mapMasakan([], 'Wing Lok')).toEqual([]);
    expect(mapMasakan([], 'Mandi Kopi')).toEqual([]);
    expect(mapMasakan([], 'Es Teh Nusantara')).toEqual([]); // a drinks brand, not a cuisine
  });

  it('derives jenis from tags, using the name only for self-declared warung/angkringan', () => {
    expect(mapJenis({ amenity: 'cafe' }, [], 'Kopi Apa')).toBe('kafe');
    expect(mapJenis({ amenity: 'restaurant' }, [], 'Warung Nasi Bu Imas')).toBe('warung');
    expect(mapJenis({ amenity: 'cafe' }, [], 'Warkop Mang Ade')).toBe('warung');
    expect(mapJenis({ amenity: 'restaurant' }, [], 'Angkringan Kita')).toBe('jajanan');
    expect(mapJenis({ amenity: 'fast_food' }, ['burger'], "McDonald's")).toBe('restoran');
    expect(mapJenis({ amenity: 'fast_food' }, ['ice_cream', 'bubble_tea'], 'Es Krim')).toBe('kedai-hidangan-penutup');
    expect(mapJenis({ amenity: 'food_court' }, [], 'Pujasera')).toBe('food-court');
    expect(mapJenis({ shop: 'kiosk', cuisine: 'kebab' }, ['kebab'], 'Kebab')).toBe('jajanan');
    expect(mapJenis({ shop: 'pastry' }, [], 'Toko Kue')).toBe('bakery');
  });

  it('derives only documentable rasa; never pedas or gurih', () => {
    expect(mapRasa({ amenity: 'cafe' }, [], 'Kopi Kenangan')).toEqual(['kopi']);
    expect(mapRasa({ amenity: 'cafe' }, ['coffee_shop'], 'Tempat Ngopi')).toEqual(['kopi']);
    expect(mapRasa({ amenity: 'ice_cream' }, [], 'Gelato')).toEqual(['manis']);
    expect(mapRasa({ amenity: 'cafe' }, ['juice'], 'Jus')).toEqual(['segar']);
    expect(mapRasa({ amenity: 'restaurant' }, ['indonesian'], 'Seblak Pedas Banget')).toEqual([]);
    expect(mapRasa({ amenity: 'cafe' }, [], 'Cafe Biasa')).toEqual([]);
  });

  it('marks fast food as cepat and nothing else', () => {
    expect(mapCocok({ amenity: 'fast_food' })).toEqual(['cepat']);
    expect(mapCocok({ amenity: 'cafe' })).toEqual([]);
  });

  it('formats addresses from addr:* tags', () => {
    expect(formatAddress({ 'addr:street': 'Jalan Braga', 'addr:housenumber': '58', 'addr:city': 'Bandung' })).toBe(
      'Jalan Braga No. 58, Bandung',
    );
    expect(formatAddress({ 'addr:street': 'Jalan Braga', 'addr:housenumber': 'No. 5' })).toBe('Jalan Braga No. 5');
    expect(formatAddress({ 'addr:full': 'Jl. Sukabirus 12' })).toBe('Jl. Sukabirus 12');
    expect(formatAddress({ 'addr:housenumber': '5' })).toBeNull();
  });
});
