// English. Venue names, addresses and dish names stay as the data has them.

import type { WaktuHari } from '../../lib/format';
import type { HoursWords } from '../../lib/hours';
import { AREA_LABEL } from '../../lib/labels';
import type { Area, Cocok, Harga, Jenis, LocationPrecision, Masakan, Rasa } from '../../lib/types';
import type { Messages } from './id';
import { groupDigits, isoParts } from './shared';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const GREETING: Record<WaktuHari, string> = { pagi: 'Good morning', siang: 'Good afternoon', sore: 'Good afternoon', malam: 'Good evening' };

const num = (n: number) => groupDigits(n, ',');
const rupiah = (n: number) => `Rp ${num(n)}`;
const plural = (n: number, one: string, many: string) => `${num(n)} ${n === 1 ? one : many}`;
const places = (n: number) => plural(n, 'place', 'places');
const date = (iso: string) => {
  const p = isoParts(iso);
  return p ? `${p[2]} ${MONTHS[p[1] - 1]} ${p[0]}` : iso;
};
/** "a" or "an" before a phrase. */
const article = (phrase: string) => (/^[aeiou]/i.test(phrase) ? 'an' : 'a');

const hours: HoursWords = {
  days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
  everyDay: 'Every day',
  holidays: { nasional: 'public holidays', sekolah: 'school holidays' },
  closed: 'closed',
  always: 'Open 24 hours',
  timeSep: ':',
  and: ' & ',
  list: ', ',
  capitalize: true,
};

const rasa: Record<Rasa, string> = { pedas: 'Spicy', manis: 'Sweet', gurih: 'Savoury', segar: 'Fresh', kopi: 'Coffee' };

const masakan: Record<Masakan, string> = {
  indonesia: 'Indonesian',
  sunda: 'Sundanese',
  padang: 'Padang',
  barat: 'Western',
  india: 'Indian & Pakistani',
  korea: 'Korean',
  jepang: 'Japanese',
  china: 'Chinese',
  'timur-tengah': 'Middle Eastern',
  seafood: 'Seafood',
};

const jenis: Record<Jenis, string> = {
  kafe: 'Café',
  restoran: 'Restaurant',
  'fine-dining': 'Fine dining',
  warung: 'Warung',
  jajanan: 'Street snacks',
  'kedai-hidangan-penutup': 'Dessert shop',
  bakery: 'Bakery',
  'food-court': 'Food court',
};

const harga: Record<Harga, string> = { 1: 'Under Rp 30k', 2: 'Rp 30–70k', 3: 'Over Rp 70k' };
const hargaKalimat: Record<Harga, string> = { 1: 'under Rp 30k', 2: 'Rp 30–70k', 3: 'over Rp 70k' };

const area: Record<Area, string> = { ...AREA_LABEL, 'kota-lain': 'Other areas' };

// Read as "Good for …".
const cocok: Record<Cocok, string> = {
  nugas: 'Studying',
  nongkrong: 'Hanging out',
  romantis: 'Dates',
  keluarga: 'Families',
  healing: 'Unwinding',
  cepat: 'A quick bite',
};

const presisi: Record<LocationPrecision, string> = {
  point: 'Exact spot of the place',
  building: 'Approximate location (middle of the building)',
  area: 'Approximate location (middle of the area)',
};

const osmCuisine: Record<string, string> = {
  coffee_shop: 'coffee shop',
  coffee: 'coffee',
  indonesian: 'Indonesian food',
  regional: 'regional food',
  sundanese: 'Sundanese food',
  padang: 'Padang food',
  chicken: 'chicken',
  fried_chicken: 'fried chicken',
  wings: 'chicken wings',
  noodle: 'noodles',
  noodles: 'noodles',
  noodle_shop: 'noodles',
  bakso: 'bakso (meatball soup)',
  meatball: 'bakso (meatball soup)',
  baso_aci: 'baso aci',
  soto: 'soto (soup)',
  satay: 'satay',
  nasi_goreng: 'fried rice',
  fried_rice: 'fried rice',
  martabak: 'martabak',
  tegalan: 'Tegal food',
  japanese: 'Japanese food',
  sushi: 'sushi',
  ramen: 'ramen',
  beef_bowl: 'gyudon',
  korean: 'Korean food',
  chinese: 'Chinese food',
  dimsum: 'dim sum',
  indian: 'Indian food',
  thai: 'Thai food',
  vietnamese: 'Vietnamese food',
  singaporean: 'Singaporean food',
  asian: 'Asian food',
  international: 'international food',
  western: 'Western food',
  burger: 'burgers',
  pizza: 'pizza',
  pasta: 'pasta',
  steak_house: 'steak',
  steak: 'steak',
  sandwich: 'sandwiches',
  kebab: 'kebab',
  arab: 'Arabic food',
  seafood: 'seafood',
  fish: 'fish',
  bubble_tea: 'bubble tea',
  tea: 'tea',
  juice: 'juice',
  ice_cream: 'ice cream',
  frozen_yogurt: 'frozen yoghurt',
  dessert: 'desserts',
  cake: 'cake',
  donut: 'doughnuts',
  donuts: 'doughnuts',
  bread: 'bread',
  pastry: 'pastries',
  breakfast: 'breakfast',
  barbecue: 'barbecue',
  porridge: 'porridge',
  salad: 'salad',
  curry: 'curry',
};

const kindPhrase: Record<string, string> = {
  'Fine dining': 'fine-dining restaurant',
  'Street snacks': 'street-snack stall',
  'Food court': 'food court',
};

export const en: Messages = {
  num,
  rupiah,
  listSep: ', ',
  date,
  today: (d) => `${WEEKDAYS[d.getDay()]}, ${d.getDate()} ${MONTHS[d.getMonth()]}`,
  greeting: (part, name) => `${GREETING[part]}, ${name}`,
  hours,

  labels: {
    rasa,
    masakan,
    masakanPanjang: { ...masakan, barat: 'Western (European/American)' },
    jenis,
    harga,
    area,
    areaChip: { ...area, sukabirus: 'Sukabirus (near campus)' },
    cocok,
    presisi,
    osmCuisine,
    otherArea: 'Other areas',
    otherAreaLong: 'Other areas (outside the main areas)',
  },

  common: {
    loadingData: 'Getting the places ready…',
    wait: 'One moment…',
    skipToContent: 'Skip to content',
    close: 'Close',
    closeNotice: 'Close notification',
    notFoundHeading: 'Place not found',
    notFoundTitle: 'Couldn’t find this place.',
    notFoundBody: 'It may have been removed, or the data was updated.',
    loadFailedTitle: 'The data didn’t load.',
    loadFailedBody: 'Try reloading the page.',
    retry: 'Try again',
    showOnMap: 'Show on map',
    openInMaps: 'Open in Google Maps',
    directions: 'Directions',
    detail: 'Details',
    clearSearch: 'Clear search',
    clearAllFilters: 'Clear all filters',
    places,
    priceUnknown: 'Price not known yet',
    noMatch: 'Oh no, nothing matches. Loosen the filters a little?',
  },

  nav: {
    label: 'Main navigation',
    beranda: 'Home',
    jelajahi: 'Explore',
    peta: 'Map',
    tersimpan: 'Saved',
    jelajahiPeta: 'Explore & Map',
    newSaved: (n) => `${n} newly saved`,
  },

  home: {
    stats: (mau, pernah) => `${num(mau)} to try · ${num(pernah)} been there`,
    bill: 'Split the bill',
  },

  roulette: {
    title: 'What are you craving today?',
    subtitle: 'Set what you feel like, then let Cabe pick.',
    countFiltered: (n) => `${n === 1 ? '1 place matches' : `${num(n)} places match`} your filters`,
    countAll: (n) => `${places(n)} to pick from`,
    countNone: 'No place matches yet',
    hiddenTried: (n) => ` · ${num(n)} you’ve been to are left out`,
    spinning: 'Spinning…',
    spin: 'Spin',
    again: 'Spin again',
    includeTried: 'Include places I’ve been to',
    single: 'Only one place matches.',
    picked: 'Here it is!',
    pickedStill: 'The pick:',
    signature: (s) => `Signature dish: ${s}`,
  },

  reasons: {
    rasa: {
      pedas: 'Has spicy dishes (noted in the source)',
      manis: 'Has sweet treats',
      gurih: 'Savoury flavours',
      segar: 'Has something fresh',
      kopi: 'Serves coffee',
    },
    masakan: (m) => `${m} food`,
    masakanInGroup: (own, group) => `${own} food, part of ${group}`,
    jenis: (j) => `Type: ${j}`,
    budget: (h, teks) => `Within budget: ${h}/person${teks ? ` (${teks})` : ''}`,
    area: (a) => `In ${a}`,
    cocok: (c) => `Good for ${c.toLowerCase()}`,
    knownMasakan: (list) => `${list} food`,
    knownArea: (a) => `In ${a}`,
    knownHarga: (h) => `Around ${h}/person`,
  },

  filters: {
    title: 'What do you feel like eating?',
    active: (n) => `${n} on`,
    all: 'All',
    rasa: 'Taste',
    masakan: 'Cuisine',
    jenis: 'Type',
    harga: 'Price per person',
    area: 'Area',
    cocok: 'Good for',
    includeUnknownPrice: 'Include places with unknown prices',
    includeUnknownPriceHint: 'Places without price info don’t count toward a budget.',
    includeTried: 'Include places I’ve been to',
    includeTriedHint: 'Places you’ve marked are shown too.',
    clearAll: 'Clear all',
    remove: (label) => `Remove filter ${label}`,
    cocokChip: (c) => `Good for ${c.toLowerCase()}`,
    relaxUnknownPrice: (p) => `Include unknown prices · ${p}`,
    relax: (label, p) => `Remove ${label} · ${p}`,
    relaxAria: (label, p) => `Remove filter ${label}, giving ${p}`,
  },

  explore: {
    title: 'Explore',
    total: (n) => `${places(n)} in the data`,
    totalOwn: (n) => ` + ${plural(n, 'place', 'places')} of Mira’s`,
    intro:
      'Grouped by area. In each area, curated places come first, then places you added, then OpenStreetMap data that hasn’t been curated yet.',
    hiddenTried: (n) => `${plural(n, 'place', 'places')} you’ve been to hidden · Show`,
    noNameTitle: 'No place with that name.',
    noNameBody: 'Try another word, or check the spelling.',
    masakanNote: 'The cuisine filter only shows places whose cuisine is actually recorded in the data.',
    searchLabel: 'Search places',
    searchPlaceholder: 'Search places…',
  },

  list: {
    showing: (shown, total) => `Showing ${num(shown)} of ${places(total)}`,
    groupCount: (n) => `· ${places(n)}`,
    more: 'Show more',
    remaining: (n) => `${plural(n, 'more place', 'more places')} to go`,
  },

  map: {
    heading: 'Map',
    region: 'Map of places to eat',
    listRegion: 'List of places',
    filter: 'Filter',
    nearMe: 'Near me',
    noGeolocation: 'This device can’t share its location, so the map is back near Telkom University.',
    denied: 'Location access wasn’t allowed, so the map is back near Telkom University.',
    notFound: 'Couldn’t find your location, so the map is back near Telkom University.',
    clearSearchAria: (q) => `Clear search ${q}`,
    hiddenTried: (n) => `${num(n)} you’ve been to hidden · Show`,
    offline: 'The map needs internet. You can still browse the list.',
    openList: 'Open the list',
    closeCard: 'Close place card',
    showPlaces: (n) => `Show ${places(n)}`,
    zoomIn: 'Zoom in',
    zoomOut: 'Zoom out',
    you: 'You are here',
  },

  detail: {
    miraNote: 'Mira’s note: ',
    shortNote: 'Short note',
    notePlaceholder: 'the cheesecake is worth the queue!',
    signature: 'Signature dish',
    hours: 'Opening hours',
    osmHours: 'According to OpenStreetMap; may have changed.',
    checked: (d) => `Checked ${d}.`,
    checkInMaps: 'Check in Maps',
    checkHoursInMaps: 'Check opening hours in Maps',
    price: 'Price',
    perPerson: (label) => `${label} per person`,
    sourceRange: (teks) => `Range from the source: ${teks}`,
    perPersonUnknown: 'Price per person not known yet.',
    location: 'Location',
    addressUnknown: 'Address not known yet',
    category: 'Category',
    unknown: (list) => `Not known yet: ${list}.`,
    unknownField: { jenis: 'type', masakan: 'cuisine', rasa: 'taste' },
    osmInfo: (list) => `From OpenStreetMap: ${list}.`,
    curated: (d) => `Curated and checked ${d}. Source:`,
    mayChange: 'Details can change; check Google Maps before you go.',
    placePage: 'This place’s page',
    osmFrom: 'Not curated yet. Data from',
    osmRest: ', © OpenStreetMap contributors. Check Google Maps before you go.',
    own: (d) => `A place you added yourself${d ? ` on ${d}` : ''}. Its location is the pin you dropped.`,
    edit: 'Edit',
    translated: 'Description translated from Indonesian.',
  },

  save: {
    mauCoba: 'Want to try',
    sudahPernah: 'Been there',
    addedMau: (name) => `${name} added to Want to try`,
    removedMau: 'Removed from Want to try',
    addedPernah: 'Noted: you’ve been here',
    removedPernah: '“Been there” removed',
  },

  badges: {
    kurasi: 'Curated',
    mira: 'Mira’s place',
    osm: 'Not curated yet',
    rating: (r) => `rated ${r} out of 5`,
  },

  rating: {
    label: 'How was it?',
    stars: (n) => (n === 1 ? '1 star' : `${n} stars`),
    clear: 'Clear rating',
  },

  saved: {
    title: 'Saved',
    deviceOnly: 'Saved on this device only.',
    add: 'Add your favourite place',
    emptyTitle: 'Nothing saved yet. Start by spinning the roulette!',
    spinRoulette: 'Spin the roulette',
    tabsLabel: 'Saved lists',
    tabMira: 'Mira’s places',
    noteFor: (name) => `Note for ${name}`,
    orphan: 'This place is no longer in the latest data.',
    removeOrphan: (name) => `Remove ${name} from saved`,
    mauEmptyTitle: 'Your Want to try list is empty.',
    mauEmptyBody: 'Tap “Want to try” on any place and it shows up here.',
    pernahEmptyTitle: 'Nothing marked “Been there” yet.',
    pernahEmptyBody: 'After eating somewhere, mark it so you can give stars and a note.',
    mineEmptyTitle: 'No places of your own yet.',
    mineEmptyBody: 'Have a regular spot that isn’t on the list? Add it yourself: just a name and a pin on the map.',
  },

  form: {
    notFoundBody: 'It may have been deleted.',
    backToSaved: 'Back to Saved',
    back: 'Back',
    titleEdit: 'Edit place',
    titleAdd: 'Add your favourite place',
    required: 'Required: a name and a pin on the map. Everything else is optional.',
    name: 'Place name',
    namePlaceholder: 'For example: Warung Bu Imas',
    pin: 'Mark it on the map',
    centerOnMe: 'Centre on my location',
    pinHelp: 'Tap the map to drop a pin. Drag the pin if it’s a little off.',
    pinSet: (a) => `Pin dropped${a ? ` · area ${a}` : ' · outside the main areas (listed under Other areas)'}`,
    noPin: 'No pin yet.',
    extra: 'More details (optional)',
    extraHint: 'Type, cuisine, taste, price, note',
    notSure: 'Not sure',
    note: 'Note',
    notePlaceholder: 'For example: great sambal, parking is tricky',
    saveEdit: 'Save changes',
    saveNew: 'Save place',
    confirmDelete: 'Sure? Tap once more to delete',
    delete: 'Delete this place',
    toastSaved: 'Changes saved',
    toastAdded: (name) => `${name} is now one of Mira’s places`,
    toastDeleted: 'Place deleted',
    noGeolocation: 'This device can’t share its location. Move the map by hand.',
    centered: 'Map centred on your location. Tap the map to drop a pin.',
    geoFailed: 'Couldn’t get your location. The map is back near Telkom University.',
    errors: {
      nameRequired: 'Please fill in the place name',
      nameTooLong: (max) => `The name can be at most ${max} characters`,
      pinRequired: 'Please mark the location on the map',
    },
    pinTitle: 'Your place’s pin (drag to move)',
    pinAlt: 'Your place’s pin',
    pickerLabel: 'Map for dropping a pin. Tap the map to mark the location.',
  },

  bill: {
    title: 'Split the bill',
    subtitle: 'Rounded to whole rupiah, and the shares always add up to the total.',
    total: 'What’s the total?',
    people: 'How many people?',
    minus: 'One person fewer',
    plus: 'One more person',
    empty: 'Enter the total first, and each share shows up right away.',
    each: 'Each person pays',
    shares: 'The shares',
    groupPays: (n) => `${num(n)} ${n === 1 ? 'person pays' : 'people pay'}`,
    checked: (sum, exact) => `Total checked: ${rupiah(sum)} ${exact ? '(matches the bill)' : ''}`,
    errors: {
      totalInvalid: 'Enter a valid bill total',
      totalTooBig: 'That total is too big; check the number again',
      peopleMin: 'At least 1 person',
      peopleMax: (max) => `At most ${max} people`,
    },
  },

  about: {
    title: 'About the data',
    summary: (n, d) =>
      `Place data: ${places(n)} as of ${d}, from OpenStreetMap plus a personal curation. Some details can change — always check Google Maps before you go.`,
    more: 'More',
    less: 'Close',
    coverageLabel: 'Coverage:',
    coverage:
      'Bandung city plus the Dayeuhkolot and Bojongsoang districts (the Telkom University corridor), as one box on the map. Not “every place in Bandung”, but the places in this area as of the data date.',
    curatedBold: (n) => `${places(n)} are curated`,
    curatedRest: (n) =>
      ` and checked one by one against their Google Maps listing and a written source. The rest (${num(n)}) come from OpenStreetMap, marked “Not curated yet”.`,
    placesLink: 'See the list of curated places',
    honesty:
      'Anything missing says “not known yet” — nothing is guessed. The cuisine filter only shows places whose cuisine is actually recorded.',
    storageBold: 'Your saved places live only on this device.',
    storageRest:
      ' Want to try, Been there, notes and your own places don’t sync between iPhone and Mac. On iPhone, the app added to the Home Screen has its own storage, separate from Safari. Safari’s Private Browsing can stop storage from working.',
    licenseStart: 'Map and place data: ©',
    licenseEnd: '(ODbL licence). This app uses no accounts, analytics or tracking.',
    translation:
      'The app and the curated places’ descriptions were translated from Indonesian; place names, addresses and dish names stay as they are.',
  },

  notices: {
    installLabel: 'How to install the app',
    installTitle: 'Install it on your iPhone',
    installBody: "For quick access: Share → Add to Home Screen → keep 'Open as Web App' on.",
    installOk: 'OK, got it',
    storage: 'Storage isn’t available — this data will be lost when you close the app',
    closeWarning: 'Close warning',
  },

  language: {
    button: 'Language',
    menuTitle: 'Choose a language',
    current: 'current',
    closeSuggestion: 'Close language suggestion',
  },

  seo: {
    home: {
      title: 'Mira Makan — Find Places to Eat in Bandung',
      description:
        'Not sure where to eat in Bandung? Choose from 2,000+ places: filter by taste, cuisine, price and area, or let the roulette pick for you.',
    },
    jelajahi: {
      title: 'Explore Places to Eat in Bandung · Mira Makan',
      description:
        'Find places to eat in Bandung by taste, cuisine, price per person and area: Dago, Braga, Riau, Buah Batu and Sukabirus near Telkom University.',
    },
    peta: {
      title: 'Map of Places to Eat in Bandung · Mira Makan',
      description:
        'See places to eat in Bandung on a map, from Dago to Bojongsoang. Tap a pin for prices, opening hours and directions in Google Maps.',
    },
    tersimpan: {
      title: 'Saved · Mira Makan',
      description: 'Your Want to try and Been there lists, saved on this device.',
    },
    tambah: 'Add a place · Mira Makan',
    ubah: 'Edit place · Mira Makan',
    appDescription:
      'Pick a place to eat in Bandung from 2,000+ places: filters for taste, cuisine, price per person and area, the “What are you craving today?” roulette, a Want to try list and bill splitting.',
    ogImageAlt: 'Mira Makan: a little chili on a plate, an app for finding places to eat in Bandung',
    noscript: 'Mira Makan needs JavaScript to run.',
    manifestDescription: 'A little helper for deciding where to eat in Bandung.',
  },

  page: {
    title: (name) => `${name}: Prices, Opening Hours, Signature Dishes | Mira Makan`,
    titleName: (name) => (/bandung/i.test(name) ? name : `${name} Bandung`),
    placeKind: 'place to eat',
    lead: (name, kind, m, a) => {
      const phrase = `${m ? `${m} ` : ''}${kind}`;
      return `${name} is ${article(phrase)} ${phrase} in ${a}.`;
    },
    kindLabel: (j) => kindPhrase[j] ?? j.toLowerCase(),
    masakanJoin: ' & ',
    price: (h) => `Price ${hargaKalimat[h]} per person.`,
    hours: (jam) => (jam.startsWith('Open') ? `${jam}.` : `Open ${jam.replace(/^Every day/, 'every day')}.`),
    signatureSentence: (s) => `Signature dish: ${s}.`,
    priceRange: { 1: 'Under Rp 30,000 per person', 2: 'Rp 30,000–70,000 per person', 3: 'Over Rp 70,000 per person' },
    facts: { signature: 'Signature dish', price: 'Price', hours: 'Opening hours', address: 'Address', rasa: 'Taste', cocok: 'Good for' },
    unknown: 'Not known yet',
    perPerson: (label) => `${label} per person`,
    sourceRange: (teks) => `Range from the source: ${teks}`,
    perPersonUnknown: 'Price per person not known yet.',
    checked: (d) => `Checked ${d}. `,
    checkInMaps: 'Check in Google Maps',
    openInMaps: 'Open in Google Maps',
    directions: 'Directions',
    openInApp: 'Open in Mira Makan',
    openApp: 'Open the app',
    curated: (d) => `Curated and checked${d ? ` ${d}` : ''}. `,
    source: 'Source:',
    mayChange: 'Details can change; check Google Maps before you go.',
    nearby: 'Other curated places nearby',
    crumbs: 'Breadcrumb',
    home: 'Home',
    places: 'Curated places',
    footer: 'Mira Makan helps you pick a place to eat in Bandung. Locations and some data:',
    footerEnd: '(ODbL); the curated places’ details are checked one by one.',
    footerAll: 'All curated places',
    footerExplore: 'Explore 2,000+ places',
    footerMap: 'Map',
    languages: 'Language',
    indexTitle: (n) => `${n} Curated Places to Eat in Bandung | Mira Makan`,
    indexDescription: (n) =>
      `${n} places to eat in Bandung, each checked by hand: from street snacks near Telkom University to fine dining in Dago, with prices, hours and signature dishes.`,
    indexHeading: 'Curated places to eat in Bandung',
    indexLead: (n, period, explore, roulette) =>
      `These ${n} places were checked one by one against their Google Maps listing and a written source${period ? ` (${period})` : ''}: price range, opening hours and signature dishes. Want more choice? ${explore}, or let the ${roulette} pick for you.`,
    indexExplore: 'Explore 2,000+ places',
    indexRoulette: 'Mira Makan roulette',
    otherAreas: 'Other areas in Bandung',
  },
};
