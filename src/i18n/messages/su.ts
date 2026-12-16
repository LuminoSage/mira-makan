// Basa Sunda (friendly register, "anjeun"). Venue names, addresses and dish
// names stay as the data has them. Worth a read by a native speaker.

import type { WaktuHari } from '../../lib/format';
import type { HoursWords } from '../../lib/hours';
import { AREA_LABEL } from '../../lib/labels';
import type { Area, Cocok, Harga, Jenis, LocationPrecision, Masakan, Rasa } from '../../lib/types';
import type { Messages } from './id';
import { groupDigits, isoParts } from './shared';

const BULAN = ['Januari', 'Pébruari', 'Maret', 'April', 'Méi', 'Juni', 'Juli', 'Agustus', 'Séptémber', 'Oktober', 'Nopémber', 'Désémber'];
const POE = ['Minggu', 'Senén', 'Salasa', 'Rebo', 'Kemis', 'Jumaah', 'Saptu'];
const SALAM: Record<WaktuHari, string> = { pagi: 'Wilujeng énjing', siang: 'Wilujeng siang', sore: 'Wilujeng sonten', malam: 'Wilujeng wengi' };

const num = (n: number) => groupDigits(n, '.');
const rupiah = (n: number) => `Rp ${num(n)}`;
const date = (iso: string) => {
  const p = isoParts(iso);
  return p ? `${p[2]} ${BULAN[p[1] - 1]} ${p[0]}` : iso;
};

const hours: HoursWords = {
  days: ['Senén', 'Salasa', 'Rebo', 'Kemis', 'Jumaah', 'Saptu', 'Minggu'],
  everyDay: 'Unggal poé',
  holidays: { nasional: 'libur nasional', sekolah: 'libur sakola' },
  closed: 'tutup',
  always: 'Buka 24 jam',
  timeSep: '.',
  and: ' & ',
  list: ', ',
  capitalize: true,
};

const rasa: Record<Rasa, string> = { pedas: 'Lada', manis: 'Amis', gurih: 'Gurih', segar: 'Seger', kopi: 'Kopi' };

const masakan: Record<Masakan, string> = {
  indonesia: 'Indonésia',
  sunda: 'Sunda',
  padang: 'Padang',
  barat: 'Barat',
  india: 'India & Pakistan',
  korea: 'Koréa',
  jepang: 'Jepang',
  china: 'China',
  'timur-tengah': 'Timur Tengah',
  seafood: 'Seafood',
};

const jenis: Record<Jenis, string> = {
  kafe: 'Kafé',
  restoran: 'Réstoran',
  'fine-dining': 'Fine dining',
  warung: 'Warung',
  jajanan: 'Jajanan',
  'kedai-hidangan-penutup': 'Kedai amis-amis',
  bakery: 'Bakery',
  'food-court': 'Food court',
};

const harga: Record<Harga, string> = { 1: 'Di handapeun Rp 30k', 2: 'Rp 30–70k', 3: 'Leuwih ti Rp 70k' };
const hargaKalimat: Record<Harga, string> = { 1: 'di handapeun Rp 30k', 2: 'Rp 30–70k', 3: 'leuwih ti Rp 70k' };

const area: Record<Area, string> = { ...AREA_LABEL, 'kota-lain': 'Kota séjén' };

const cocok: Record<Cocok, string> = {
  nugas: 'Nugas',
  nongkrong: 'Ngariung',
  romantis: 'Romantis',
  keluarga: 'Kulawarga',
  healing: 'Healing',
  cepat: 'Gancang',
};

const presisi: Record<LocationPrecision, string> = {
  point: 'Titik lokasi tempatna',
  building: 'Lokasi kira-kira (titik tengah wangunan)',
  area: 'Lokasi kira-kira (titik tengah wewengkon)',
};

const osmCuisine: Record<string, string> = {
  coffee_shop: 'kedai kopi',
  coffee: 'kopi',
  indonesian: 'masakan Indonésia',
  regional: 'masakan daérah',
  sundanese: 'masakan Sunda',
  padang: 'masakan Padang',
  chicken: 'hayam',
  fried_chicken: 'hayam goréng',
  wings: 'jangjang hayam',
  noodle: 'mi',
  noodles: 'mi',
  noodle_shop: 'mi',
  bakso: 'baso',
  meatball: 'baso',
  baso_aci: 'baso aci',
  soto: 'soto',
  satay: 'saté',
  nasi_goreng: 'nasi goréng',
  fried_rice: 'nasi goréng',
  martabak: 'martabak',
  tegalan: 'masakan Tegal',
  japanese: 'masakan Jepang',
  sushi: 'sushi',
  ramen: 'ramen',
  beef_bowl: 'gyudon',
  korean: 'masakan Koréa',
  chinese: 'masakan China',
  dimsum: 'dimsum',
  indian: 'masakan India',
  thai: 'masakan Thailand',
  vietnamese: 'masakan Viétnam',
  singaporean: 'masakan Singapura',
  asian: 'masakan Asia',
  international: 'masakan internasional',
  western: 'masakan Barat',
  burger: 'burger',
  pizza: 'piza',
  pasta: 'pasta',
  steak_house: 'stéak',
  steak: 'stéak',
  sandwich: 'roti eusi',
  kebab: 'kebab',
  arab: 'masakan Arab',
  seafood: 'kadaharan laut',
  fish: 'lauk',
  bubble_tea: 'inuman boba',
  tea: 'entéh',
  juice: 'jus',
  ice_cream: 'és krim',
  frozen_yogurt: 'yogurt beku',
  dessert: 'amis-amis',
  cake: 'kuéh',
  donut: 'donat',
  donuts: 'donat',
  bread: 'roti',
  pastry: 'pastri',
  breakfast: 'sasarap',
  barbecue: 'bakar-bakaran',
  porridge: 'bubur',
  salad: 'salad',
  curry: 'kari',
};

export const su: Messages = {
  num,
  rupiah,
  listSep: ', ',
  date,
  today: (d) => `${POE[d.getDay()]}, ${d.getDate()} ${BULAN[d.getMonth()]}`,
  greeting: (part, name) => `${SALAM[part]}, ${name}`,
  hours,

  labels: {
    rasa,
    masakan,
    masakanPanjang: { ...masakan, barat: 'Barat (Éropa/Amérika)' },
    jenis,
    harga,
    area,
    areaChip: { ...area, sukabirus: 'Sukabirus (deukeut kampus)' },
    cocok,
    presisi,
    osmCuisine,
    otherArea: 'Kota séjén',
    otherAreaLong: 'Kota séjén (di luar daérah utama)',
  },

  common: {
    loadingData: 'Keur nyiapkeun datana…',
    wait: 'Antosan sakedap…',
    skipToContent: 'Langsung ka eusi',
    close: 'Tutup',
    closeNotice: 'Tutup béja',
    notFoundHeading: 'Tempat teu kapanggih',
    notFoundTitle: 'Tempat ieu teu kapanggih.',
    notFoundBody: 'Bisa jadi geus dihapus atawa datana geus diropéa.',
    loadFailedTitle: 'Datana gagal dimuat.',
    loadFailedBody: 'Cobian muat deui.',
    retry: 'Cobian deui',
    showOnMap: 'Tingali dina peta',
    openInMaps: 'Buka di Google Maps',
    directions: 'Jalan ka dieu',
    detail: 'Rinciana',
    clearSearch: 'Hapus pamilarian',
    clearAllFilters: 'Hapus sakabéh saringan',
    places: (n) => `${num(n)} tempat`,
    priceUnknown: 'Harga can kanyahoan',
    noMatch: 'Duh, euweuh nu cocog. Longgarkeun saeutik saringanana?',
  },

  nav: {
    label: 'Navigasi utama',
    beranda: 'Tepas',
    jelajahi: 'Ngalanglang',
    peta: 'Peta',
    tersimpan: 'Disimpen',
    jelajahiPeta: 'Ngalanglang & Peta',
    newSaved: (n) => `${n} simpenan anyar`,
  },

  home: {
    stats: (mau, pernah) => `${num(mau)} tempat hayang dicobaan · ${num(pernah)} geus kungsi`,
    bill: 'Bagi Tagihan',
  },

  roulette: {
    title: 'Hayang dahar naon poé ieu?',
    subtitle: 'Atur kahayang anjeun, tuluy antep Cabe nu milihkeun.',
    countFiltered: (n) => `${num(n)} tempat cocog jeung saringan anjeun`,
    countAll: (n) => `${num(n)} tempat bisa kapilih`,
    countNone: 'Can aya tempat nu cocog',
    hiddenTried: (n) => ` · ${num(n)} nu geus kungsi teu diilukeun`,
    spinning: 'Keur ngacak…',
    spin: 'Puter',
    again: 'Acak deui',
    includeTried: 'Ilukeun nu geus kungsi',
    single: 'Ngan hiji tempat nu cocog.',
    picked: 'Ieu tah!',
    pickedStill: 'Pilihanana:',
    signature: (s) => `Menu andalan: ${s}`,
  },

  reasons: {
    rasa: {
      pedas: 'Aya menu nu lada (kacatet dina sumber)',
      manis: 'Aya nu amis-amis',
      gurih: 'Rasana gurih',
      segar: 'Aya nu seger-seger',
      kopi: 'Aya kopina',
    },
    masakan: (m) => `Masakan ${m}`,
    masakanInGroup: (own, group) => `Masakan ${own}, kaasup golongan ${group}`,
    jenis: (j) => `Jenisna ${j.toLowerCase()}`,
    budget: (h, teks) => `Asup kana anggaran ${h}/jalma${teks ? ` (${teks})` : ''}`,
    area: (a) => `Aya di daérah ${a}`,
    cocok: (c) => `Cocog keur ${c.toLowerCase()}`,
    knownMasakan: (list) => `Masakan ${list}`,
    knownArea: (a) => `Di daérah ${a}`,
    knownHarga: (h) => `Kira-kira ${h}/jalma`,
  },

  filters: {
    title: 'Keur hayang dahar naon?',
    active: (n) => `${n} aktip`,
    all: 'Kabéh',
    rasa: 'Rasa',
    masakan: 'Masakan',
    jenis: 'Jenis',
    harga: 'Harga per jalma',
    area: 'Daérah',
    cocok: 'Cocog keur',
    includeUnknownPrice: 'Ilukeun nu hargana can kanyahoan',
    includeUnknownPriceHint: 'Tempat nu euweuh info hargana teu diitung asup anggaran.',
    includeTried: 'Nu geus kungsi ogé meunang',
    includeTriedHint: 'Tempat nu geus ditandaan ku anjeun ogé dipintonkeun.',
    clearAll: 'Hapus kabéh',
    remove: (label) => `Hapus saringan ${label}`,
    cocokChip: (c) => `Cocog keur ${c.toLowerCase()}`,
    relaxUnknownPrice: (p) => `Ilukeun harga nu can kanyahoan · ${p}`,
    relax: (label, p) => `Hapus ${label} · ${p}`,
    relaxAria: (label, p) => `Hapus saringan ${label}, jadi ${p}`,
  },

  explore: {
    title: 'Ngalanglang',
    total: (n) => `${num(n)} tempat dina data`,
    totalOwn: (n) => ` + ${num(n)} tempat Mira`,
    intro:
      'Dikelompokkeun per daérah. Di unggal daérah, tempat nu geus dikurasi muncul heula, tuluy tempat jieunan anjeun, tuluy data OpenStreetMap nu can dikurasi.',
    hiddenTried: (n) => `${num(n)} tempat nu geus kungsi disumputkeun · Témbongkeun`,
    noNameTitle: 'Teu kapanggih tempat nu ngaranna kitu.',
    noNameBody: 'Cobian kecap séjén, atawa pariksa éjahanana.',
    masakanNote: 'Saringan masakan ngan mintonkeun tempat nu masakanana memang kacatet dina data.',
    searchLabel: 'Paluruh tempat',
    searchPlaceholder: 'Paluruh tempat…',
  },

  list: {
    showing: (shown, total) => `Mintonkeun ${num(shown)} tina ${num(total)} tempat`,
    groupCount: (n) => `· ${num(n)} tempat`,
    more: 'Témbongkeun deui',
    remaining: (n) => `Masih aya ${num(n)} tempat deui`,
  },

  map: {
    heading: 'Peta',
    region: 'Peta tempat dahar',
    listRegion: 'Daptar tempat',
    filter: 'Saringan',
    nearMe: 'Deukeut kuring',
    noGeolocation: 'Alat ieu teu bisa méré lokasi, jadi peta balik ka sabudeureun kampus Telkom.',
    denied: 'Idin lokasi teu dibikeun, jadi peta balik ka sabudeureun kampus Telkom.',
    notFound: 'Lokasi anjeun can kapanggih, jadi peta balik ka sabudeureun kampus Telkom.',
    clearSearchAria: (q) => `Hapus pamilarian ${q}`,
    hiddenTried: (n) => `${num(n)} nu geus kungsi disumputkeun · Témbongkeun`,
    offline: 'Peta butuh internét. Daptar tempat masih bisa ditingali.',
    openList: 'Buka daptar tempat',
    closeCard: 'Tutup kartu tempat',
    showPlaces: (n) => `Tingali ${num(n)} tempat`,
    zoomIn: 'Gedéan',
    zoomOut: 'Leutikan',
    you: 'Anjeun di dieu',
  },

  detail: {
    miraNote: 'Catetan Mira: ',
    shortNote: 'Catetan pondok',
    notePlaceholder: 'cheesecake-na pantes diantrian!',
    signature: 'Menu andalan',
    hours: 'Jam buka',
    osmHours: 'Numutkeun OpenStreetMap, bisa jadi geus robah.',
    checked: (d) => `Dipariksa ${d}.`,
    checkInMaps: 'Pariksa di Maps',
    checkHoursInMaps: 'Pariksa jam buka di Maps',
    price: 'Harga',
    perPerson: (label) => `${label} per jalma`,
    sourceRange: (teks) => `Kisaran tina sumber: ${teks}`,
    perPersonUnknown: 'Kisaran per jalma can kanyahoan.',
    location: 'Lokasi',
    addressUnknown: 'Alamat can kanyahoan',
    category: 'Kategori',
    unknown: (list) => `Can kanyahoan: ${list}.`,
    unknownField: { jenis: 'jenis', masakan: 'masakan', rasa: 'rasa' },
    osmInfo: (list) => `Info ti OpenStreetMap: ${list}.`,
    curated: (d) => `Dikurasi jeung dipariksa ${d}. Sumber:`,
    mayChange: 'Info bisa robah, pariksa Google Maps saméméh indit.',
    placePage: 'Kaca tempat ieu',
    osmFrom: 'Can dikurasi. Data ti',
    osmRest: ', © OpenStreetMap contributors. Pariksa Google Maps saméméh indit.',
    own: (d) => `Tempat nu ditambahkeun ku anjeun sorangan${d ? ` dina ${d}` : ''}. Lokasina tina pin nu ditempatkeun ku anjeun.`,
    edit: 'Robah',
    translated: 'Pedaran ditarjamahkeun tina basa Indonésia.',
  },

  save: {
    mauCoba: 'Hayang nyobaan',
    sudahPernah: 'Geus kungsi',
    addedMau: (name) => `${name} asup daptar Hayang nyobaan`,
    removedMau: 'Dihapus tina Hayang nyobaan',
    addedPernah: 'Dicatet: geus kungsi ka dieu',
    removedPernah: 'Tanda "Geus kungsi" dihapus',
  },

  badges: {
    kurasi: 'Kurasi',
    mira: 'Tempat Mira',
    osm: 'Can dikurasi',
    rating: (r) => `peunteun ${r} tina 5`,
  },

  rating: {
    label: 'Kumaha rasana?',
    stars: (n) => `${n} béntang`,
    clear: 'Hapus peunteun',
  },

  saved: {
    title: 'Disimpen',
    deviceOnly: 'Ngan disimpen dina alat ieu.',
    add: 'Tambahkeun tempat karesep anjeun',
    emptyTitle: 'Can aya tempat nu disimpen. Hayu mimitian — puter Roulette-na!',
    spinRoulette: 'Puter Roulette',
    tabsLabel: 'Jenis simpenan',
    tabMira: 'Tempat Mira',
    noteFor: (name) => `Catetan keur ${name}`,
    orphan: 'Tempat ieu geus euweuh dina data panganyarna.',
    removeOrphan: (name) => `Hapus ${name} tina simpenan`,
    mauEmptyTitle: 'Daptar Hayang nyobaan masih kosong.',
    mauEmptyBody: 'Toél “Hayang nyobaan” di tempat mana waé, engké muncul di dieu.',
    pernahEmptyTitle: 'Can aya nu ditandaan “Geus kungsi”.',
    pernahEmptyBody: 'Bérés dahar di hiji tempat, tandaan sangkan bisa méré béntang jeung catetan.',
    mineEmptyTitle: 'Can aya tempat jieunan anjeun.',
    mineEmptyBody: 'Boga tempat langganan nu can aya dina daptar? Tambahkeun sorangan, cukup ngaran jeung pin dina peta.',
  },

  form: {
    notFoundBody: 'Bisa jadi geus dihapus.',
    backToSaved: 'Balik ka Disimpen',
    back: 'Balik',
    titleEdit: 'Robah tempat',
    titleAdd: 'Tambahkeun tempat karesep anjeun',
    required: 'Wajib: ngaran jeung pin dina peta. Sésana meunang dikosongkeun.',
    name: 'Ngaran tempat',
    namePlaceholder: 'Contona: Warung Bu Imas',
    pin: 'Tandaan lokasina dina peta',
    centerOnMe: 'Puseurkeun ka lokasi kuring',
    pinHelp: 'Toél peta pikeun nempatkeun pin. Geser pinna lamun kurang pas.',
    pinSet: (a) => `Pin geus ditempatkeun${a ? ` · daérah ${a}` : ' · di luar daérah utama (asup Kota séjén)'}`,
    noPin: 'Can aya pin.',
    extra: 'Rinci tambahan (pilihan)',
    extraHint: 'Jenis, masakan, rasa, harga, catetan',
    notSure: 'Can nyaho',
    note: 'Catetan',
    notePlaceholder: 'Contona: sambelna juara, parkirna rada hésé',
    saveEdit: 'Simpen parobahan',
    saveNew: 'Simpen tempat',
    confirmDelete: 'Yakin? Toél sakali deui pikeun ngahapus',
    delete: 'Hapus tempat ieu',
    toastSaved: 'Parobahan disimpen',
    toastAdded: (name) => `${name} jadi Tempat Mira`,
    toastDeleted: 'Tempat dihapus',
    noGeolocation: 'Alat ieu teu bisa méré lokasi. Geser petana ku leungeun, nya.',
    centered: 'Peta dipuseurkeun ka lokasi anjeun. Toél peta pikeun nempatkeun pin.',
    geoFailed: 'Lokasi anjeun teu bisa dicandak. Peta balik ka sabudeureun kampus Telkom.',
    errors: {
      nameRequired: 'Eusian heula ngaran tempatna, nya',
      nameTooLong: (max) => `Ngaran pangpanjangna ${max} karakter`,
      pinRequired: 'Tandaan heula lokasina dina peta, nya',
    },
    pinTitle: 'Pin tempat anjeun (bisa digeser)',
    pinAlt: 'Pin tempat anjeun',
    pickerLabel: 'Peta pikeun nempatkeun pin. Toél peta pikeun nandaan lokasi.',
  },

  bill: {
    title: 'Bagi Tagihan',
    subtitle: 'Dibuleudkeun ka rupia gembleng, jumlahna salawasna pas jeung totalna.',
    total: 'Totalna sabaraha?',
    people: 'Sabaraha jalma?',
    minus: 'Kurangan hiji jalma',
    plus: 'Tambahan hiji jalma',
    empty: 'Eusian heula totalna, engké langsung katingali bagéan masing-masing.',
    each: 'Masing-masing mayar',
    shares: 'Bagéanana',
    groupPays: (n) => `${num(n)} jalma mayar`,
    checked: (sum, exact) => `Total dipariksa: ${rupiah(sum)} ${exact ? '(pas jeung tagihanana)' : ''}`,
    errors: {
      totalInvalid: 'Asupkeun total tagihan nu bener',
      totalTooBig: 'Totalna kagedéan, cobian pariksa deui angkana',
      peopleMin: 'Jumlah jalma sahenteuna 1, nya',
      peopleMax: (max) => `Pangloba ${max} jalma, nya`,
    },
  },

  about: {
    title: 'Ngeunaan data',
    summary: (n, d) =>
      `Data tempat: ${num(n)} tempat per ${d}, sumber OpenStreetMap + kurasi pribadi. Sababaraha info bisa robah — salawasna pariksa Google Maps saméméh indit.`,
    more: 'Leuwih lengkep',
    less: 'Tutup',
    coverageLabel: 'Cakupan:',
    coverage:
      'Kota Bandung ditambah Kacamatan Dayeuhkolot jeung Bojongsoang (koridor kampus Telkom), salaku hiji kotak wates dina peta. Lain "sakabéh tempat di Bandung", tapi tempat di wewengkon ieu per tanggal data.',
    curatedBold: (n) => `${num(n)} tempat dikurasi`,
    curatedRest: (n) =>
      ` jeung dipariksa hiji-hiji kana listing Google Maps jeung sumber tinulis. Sésana (${num(n)}) ti OpenStreetMap, ditandaan "Can dikurasi".`,
    placesLink: 'Tingali daptar tempat pilihan',
    honesty:
      'Info nu can aya ditulis "can kanyahoan" — euweuh nu ditebak. Saringan masakan ngan mintonkeun tempat nu masakanana memang kacatet.',
    storageBold: 'Simpenan anjeun ngan aya dina alat ieu.',
    storageRest:
      ' Daptar Hayang nyobaan, Geus kungsi, catetan, jeung tempat jieunan anjeun teu sinkron antara iPhone jeung Mac. Di iPhone, aplikasi nu dipasang di Layar Utama boga panyimpenan sorangan, misah ti Safari biasa. Mode Private Browsing di Safari bisa nyieun panyimpenan teu jalan.',
    licenseStart: 'Peta jeung data tempat: ©',
    licenseEnd: '(lisénsi ODbL). Aplikasi ieu henteu maké akun, analitik, atawa palacakan.',
    translation:
      'Téks aplikasi jeung pedaran tempat pilihan ditarjamahkeun tina basa Indonésia; ngaran tempat, alamat, jeung ngaran kadaharan tetep saperti asalna.',
  },

  notices: {
    installLabel: 'Pituduh masang aplikasi',
    installTitle: 'Pasang di iPhone anjeun',
    installBody: "Sangkan gampang dibuka: Share → Tambahkan ke Layar Utama → antep 'Open as Web App' tetep hurung.",
    installOk: 'Muhun, ngartos',
    storage: 'Panyimpenan teu sayogi — data samentawis ieu bakal leungit lamun ditutup',
    closeWarning: 'Tutup peringetan',
  },

  language: {
    button: 'Basa',
    menuTitle: 'Pilih basa',
    current: 'nu dipaké ayeuna',
    closeSuggestion: 'Tutup saran basa',
  },

  seo: {
    home: {
      title: 'Mira Makan — Paluruh Tempat Dahar di Bandung',
      description:
        'Bingung rék dahar di mana di Bandung? Pilih tina 2.000+ tempat dahar: saring rasa, masakan, harga jeung daérah, atawa antep roulette nu milihkeun.',
    },
    jelajahi: {
      title: 'Ngalanglang Tempat Dahar di Bandung · Mira Makan',
      description:
        'Paluruh tempat dahar di Bandung dumasar rasa, masakan, harga per jalma jeung daérah: Dago, Braga, Riau, Buah Batu, nepi ka Sukabirus deukeut Telkom University.',
    },
    peta: {
      title: 'Peta Tempat Dahar di Bandung · Mira Makan',
      description:
        'Tingali tempat dahar di Bandung dina peta, ti Dago nepi ka Bojongsoang. Toél hiji titik pikeun harga, jam buka, jeung rute di Google Maps.',
    },
    tersimpan: {
      title: 'Disimpen · Mira Makan',
      description: 'Daptar Hayang nyobaan jeung Geus kungsi, disimpen dina alat ieu.',
    },
    tambah: 'Tambahkeun tempat · Mira Makan',
    ubah: 'Robah tempat · Mira Makan',
    appDescription:
      'Pilih tempat dahar di Bandung tina 2.000+ tempat: saringan rasa, masakan, harga per jalma jeung daérah, roulette "Hayang dahar naon poé ieu?", daptar Hayang nyobaan, jeung bagi tagihan.',
    ogImageAlt: 'Mira Makan: cabé leutik dina piring, aplikasi paluruh tempat dahar di Bandung',
    noscript: 'Mira Makan butuh JavaScript sangkan bisa jalan.',
    manifestDescription: 'Batur leutik pikeun mutuskeun rék dahar di mana di Bandung.',
  },

  page: {
    title: (name) => `${name}: Harga, Jam Buka, Menu Andalan | Mira Makan`,
    titleName: (name) => (/bandung/i.test(name) ? name : `${name} Bandung`),
    placeKind: 'tempat dahar',
    lead: (name, kind, m, a) => `${name}, ${kind}${m ? ` ${m}` : ''} di ${a}.`,
    kindLabel: (j) => j.toLowerCase(),
    masakanJoin: ' & ',
    price: (h) => `Harga ${hargaKalimat[h]} per jalma.`,
    hours: (jam) => (jam.startsWith('Buka') ? `${jam}.` : `Buka ${jam.replace(/^Unggal/, 'unggal')}.`),
    signatureSentence: (s) => `Menu andalan: ${s}.`,
    priceRange: { 1: 'Di handapeun Rp 30.000 per jalma', 2: 'Rp 30.000–70.000 per jalma', 3: 'Leuwih ti Rp 70.000 per jalma' },
    facts: { signature: 'Menu andalan', price: 'Harga', hours: 'Jam buka', address: 'Alamat', rasa: 'Rasa', cocok: 'Cocog keur' },
    unknown: 'Can kanyahoan',
    perPerson: (label) => `${label} per jalma`,
    sourceRange: (teks) => `Kisaran tina sumber: ${teks}`,
    perPersonUnknown: 'Kisaran per jalma can kanyahoan.',
    checked: (d) => `Dipariksa ${d}. `,
    checkInMaps: 'Pariksa di Google Maps',
    openInMaps: 'Buka di Google Maps',
    directions: 'Jalan ka dieu',
    openInApp: 'Buka di Mira Makan',
    openApp: 'Buka aplikasina',
    curated: (d) => `Dikurasi jeung dipariksa${d ? ` ${d}` : ''}. `,
    source: 'Sumber:',
    mayChange: 'Info bisa robah, pariksa Google Maps saméméh indit.',
    nearby: 'Tempat pilihan séjén di deukeutna',
    crumbs: 'Lokasi kaca',
    home: 'Tepas',
    places: 'Tempat pilihan',
    footer: 'Mira Makan ngabantu milih tempat dahar di Bandung. Lokasi jeung sabagian data:',
    footerEnd: '(ODbL); rinci tempat pilihan dipariksa hiji-hiji.',
    footerAll: 'Sakabéh tempat pilihan',
    footerExplore: 'Ngalanglang 2.000+ tempat',
    footerMap: 'Peta',
    languages: 'Basa',
    indexTitle: (n) => `${n} Tempat Dahar Pilihan di Bandung | Mira Makan`,
    indexDescription: (n) =>
      `${n} tempat dahar di Bandung nu dipariksa hiji-hiji, ti jajanan deukeut Telkom University nepi ka fine dining di Dago, lengkep jeung harga, jam buka, jeung menu andalan.`,
    indexHeading: 'Tempat dahar pilihan di Bandung',
    indexLead: (n, period, explore, roulette) =>
      `${n} tempat ieu dipariksa hiji-hiji kana listing Google Maps jeung sumber tinulis${period ? ` (${period})` : ''}: kisaran harga, jam buka, jeung menu andalanana. Hayang leuwih loba pilihan? ${explore} atawa antep ${roulette} nu milihkeun.`,
    indexExplore: 'Ngalanglang 2.000+ tempat',
    indexRoulette: 'roulette Mira Makan',
    otherAreas: 'Daérah séjén di Bandung',
  },
};
