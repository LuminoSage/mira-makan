// Every piece of app-authored text, in Bahasa Indonesia: the original and the
// shape every other language follows (type Messages). Venue names, addresses
// and the OSM attribution are data and never pass through here.

import { formatAngka, formatTanggal, type WaktuHari } from '../../lib/format';
import type { HoursWords } from '../../lib/hours';
import {
  AREA_CHIP_LABEL,
  AREA_LABEL,
  COCOK_LABEL,
  HARGA_LABEL,
  JENIS_LABEL,
  MASAKAN_LABEL,
  MASAKAN_LABEL_PANJANG,
  OSM_CUISINE_LABEL,
  PRESISI_LABEL,
  RASA_LABEL,
} from '../../lib/labels';
import type { Harga, Rasa } from '../../lib/types';

const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const num = formatAngka;
const rupiah = (n: number) => `Rp ${formatAngka(n)}`;

const hours: HoursWords = {
  days: ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'],
  everyDay: 'Setiap hari',
  holidays: { nasional: 'libur nasional', sekolah: 'libur sekolah' },
  closed: 'tutup',
  always: 'Buka 24 jam',
  timeSep: '.',
  and: ' & ',
  list: ', ',
  capitalize: true,
};

const rasaAlasan: Record<Rasa, string> = {
  pedas: 'Ada menu pedasnya (tercatat di sumber)',
  manis: 'Ada yang manis-manis',
  gurih: 'Rasanya gurih',
  segar: 'Ada yang seger-seger',
  kopi: 'Ada kopinya',
};

const hargaKalimat: Record<Harga, string> = { 1: 'di bawah Rp 30k', 2: 'Rp 30–70k', 3: 'di atas Rp 70k' };
const hargaRange: Record<Harga, string> = {
  1: 'Di bawah Rp 30.000 per orang',
  2: 'Rp 30.000–70.000 per orang',
  3: 'Di atas Rp 70.000 per orang',
};

export const id = {
  num,
  rupiah,
  /** Between the items of a list ("Sunda, Padang"). */
  listSep: ', ',
  /** "2026-10-28" → "28 Oktober 2026". */
  date: formatTanggal,
  /** "Kamis, 29 Oktober". */
  today: (d: Date) => `${HARI[d.getDay()]}, ${d.getDate()} ${BULAN[d.getMonth()]}`,
  greeting: (part: WaktuHari, name: string) => `Selamat ${part}, ${name}`,
  hours,

  labels: {
    rasa: RASA_LABEL,
    masakan: MASAKAN_LABEL,
    masakanPanjang: MASAKAN_LABEL_PANJANG,
    jenis: JENIS_LABEL,
    harga: HARGA_LABEL,
    area: AREA_LABEL,
    areaChip: AREA_CHIP_LABEL,
    cocok: COCOK_LABEL,
    presisi: PRESISI_LABEL,
    osmCuisine: OSM_CUISINE_LABEL,
    otherArea: 'Kota lain',
    otherAreaLong: 'Kota lain (di luar area utama)',
  },

  common: {
    loadingData: 'Lagi nyiapin datanya…',
    wait: 'Sebentar…',
    skipToContent: 'Langsung ke konten',
    close: 'Tutup',
    closeNotice: 'Tutup pemberitahuan',
    notFoundHeading: 'Tempat tidak ditemukan',
    notFoundTitle: 'Tempat ini nggak ketemu.',
    notFoundBody: 'Mungkin sudah dihapus atau datanya diperbarui.',
    loadFailedTitle: 'Datanya gagal dimuat.',
    loadFailedBody: 'Coba muat ulang, ya.',
    retry: 'Coba lagi',
    showOnMap: 'Lihat di peta',
    openInMaps: 'Buka di Google Maps',
    directions: 'Rute ke sini',
    detail: 'Detail',
    clearSearch: 'Hapus pencarian',
    clearAllFilters: 'Hapus semua filter',
    places: (n: number) => `${num(n)} tempat`,
    priceUnknown: 'Harga belum diketahui',
    noMatch: 'Yah, nggak ada yang cocok. Longgarkan filternya dikit?',
  },

  nav: {
    label: 'Navigasi utama',
    beranda: 'Beranda',
    jelajahi: 'Jelajahi',
    peta: 'Peta',
    tersimpan: 'Tersimpan',
    jelajahiPeta: 'Jelajahi & Peta',
    newSaved: (n: number) => `${n} simpanan baru`,
  },

  home: {
    stats: (mau: number, pernah: number) => `${num(mau)} tempat mau dicoba · ${num(pernah)} sudah pernah`,
    bill: 'Bagi Tagihan',
  },

  roulette: {
    title: 'Laper apa hari ini?',
    subtitle: 'Atur maunya, terus biar Cabe yang milihin.',
    countFiltered: (n: number) => `${num(n)} tempat cocok sama filtermu`,
    countAll: (n: number) => `${num(n)} tempat bisa kepilih`,
    countNone: 'Belum ada tempat yang cocok',
    hiddenTried: (n: number) => ` · ${num(n)} yang sudah pernah nggak ikut`,
    spinning: 'Lagi ngacak…',
    spin: 'Putar',
    again: 'Acak lagi',
    includeTried: 'Ikutkan yang sudah pernah',
    single: 'Hanya satu tempat yang cocok nih.',
    picked: 'Ini dia!',
    pickedStill: 'Pilihannya:',
    signature: (s: string) => `Menu andalan: ${s}`,
  },

  /** Why a roulette pick fits; every line is backed by a field of the record. */
  reasons: {
    rasa: rasaAlasan,
    masakan: (m: string) => `Masakan ${m}`,
    masakanInGroup: (own: string, group: string) => `Masakan ${own}, masuk kategori ${group}`,
    jenis: (j: string) => `Jenisnya ${j.toLowerCase()}`,
    budget: (h: string, teks: string | null) => `Masuk budget ${h}/orang${teks ? ` (${teks})` : ''}`,
    area: (a: string) => `Ada di area ${a}`,
    cocok: (c: string) => `Cocok buat ${c.toLowerCase()}`,
    knownMasakan: (list: string) => `Masakan ${list}`,
    knownArea: (a: string) => `Di area ${a}`,
    knownHarga: (h: string) => `Kisaran ${h}/orang`,
  },

  filters: {
    title: 'Lagi pengin makan apa?',
    active: (n: number) => `${n} aktif`,
    all: 'Semua',
    rasa: 'Rasa',
    masakan: 'Masakan',
    jenis: 'Jenis',
    harga: 'Harga per orang',
    area: 'Area',
    cocok: 'Cocok untuk',
    includeUnknownPrice: 'Sertakan yang harga belum diketahui',
    includeUnknownPriceHint: 'Tempat tanpa info harga nggak dihitung masuk budget.',
    includeTried: 'Sudah pernah juga boleh',
    includeTriedHint: 'Tempat yang sudah kamu tandai ikut ditampilkan.',
    clearAll: 'Hapus semua',
    remove: (label: string) => `Hapus filter ${label}`,
    cocokChip: (c: string) => `Cocok ${c.toLowerCase()}`,
    relaxUnknownPrice: (places: string) => `Sertakan harga belum diketahui · ${places}`,
    relax: (label: string, places: string) => `Hapus ${label} · ${places}`,
    relaxAria: (label: string, places: string) => `Hapus filter ${label}, jadi ${places}`,
  },

  explore: {
    title: 'Jelajahi',
    total: (n: number) => `${num(n)} tempat di data`,
    totalOwn: (n: number) => ` + ${num(n)} tempat Mira`,
    intro:
      'Dikelompokkan per area. Di tiap area, tempat yang sudah dikurasi muncul duluan, lalu tempat buatanmu, lalu data OpenStreetMap yang belum dikurasi.',
    hiddenTried: (n: number) => `${num(n)} tempat yang sudah pernah disembunyikan · Tampilkan`,
    noNameTitle: 'Nggak ketemu tempat dengan nama itu.',
    noNameBody: 'Coba kata lain, atau cek ejaannya.',
    masakanNote: 'Filter masakan cuma menampilkan tempat yang masakannya memang tercatat di data.',
    searchLabel: 'Cari tempat',
    searchPlaceholder: 'Cari tempat…',
  },

  list: {
    showing: (shown: number, total: number) => `Menampilkan ${num(shown)} dari ${num(total)} tempat`,
    groupCount: (n: number) => `· ${num(n)} tempat`,
    more: 'Tampilkan lebih banyak',
    remaining: (n: number) => `Masih ada ${num(n)} tempat lagi`,
  },

  map: {
    heading: 'Peta',
    region: 'Peta tempat makan',
    listRegion: 'Daftar tempat',
    filter: 'Filter',
    nearMe: 'Dekat saya',
    noGeolocation: 'Perangkat ini nggak bisa kasih lokasi, jadi peta balik ke sekitar kampus Telkom.',
    denied: 'Izin lokasi nggak dikasih, jadi peta balik ke sekitar kampus Telkom.',
    notFound: 'Lokasimu belum ketemu, jadi peta balik ke sekitar kampus Telkom.',
    clearSearchAria: (q: string) => `Hapus pencarian ${q}`,
    hiddenTried: (n: number) => `${num(n)} yang sudah pernah disembunyikan · Tampilkan`,
    offline: 'Peta butuh internet. Daftar tempat masih bisa dilihat kok.',
    openList: 'Buka daftar tempat',
    closeCard: 'Tutup kartu tempat',
    showPlaces: (n: number) => `Lihat ${num(n)} tempat`,
    zoomIn: 'Perbesar',
    zoomOut: 'Perkecil',
    you: 'Kamu di sini',
  },

  detail: {
    miraNote: 'Catatan Mira: ',
    shortNote: 'Catatan singkat',
    notePlaceholder: 'cheesecake-nya worth antre!',
    signature: 'Menu andalan',
    hours: 'Jam buka',
    osmHours: 'Menurut OpenStreetMap, bisa saja sudah berubah.',
    checked: (date: string) => `Dicek ${date}.`,
    checkInMaps: 'Cek di Maps',
    checkHoursInMaps: 'Cek jam buka di Maps',
    price: 'Harga',
    perPerson: (label: string) => `${label} per orang`,
    sourceRange: (teks: string) => `Kisaran dari sumber: ${teks}`,
    perPersonUnknown: 'Kisaran per orang belum diketahui.',
    location: 'Lokasi',
    addressUnknown: 'Alamat belum diketahui',
    category: 'Kategori',
    unknown: (list: string) => `Belum diketahui: ${list}.`,
    unknownField: { jenis: 'jenis', masakan: 'masakan', rasa: 'rasa' },
    osmInfo: (list: string) => `Info dari OpenStreetMap: ${list}.`,
    curated: (date: string) => `Dikurasi dan dicek ${date}. Sumber:`,
    mayChange: 'Info bisa berubah, cek Google Maps sebelum berangkat.',
    placePage: 'Halaman tempat ini',
    osmFrom: 'Belum dikurasi. Data dari',
    osmRest: ', © OpenStreetMap contributors. Cek Google Maps sebelum berangkat.',
    own: (date: string | null) =>
      `Tempat yang kamu tambahkan sendiri${date ? ` pada ${date}` : ''}. Lokasinya dari pin yang kamu taruh.`,
    edit: 'Ubah',
    translated: '',
  },

  save: {
    mauCoba: 'Mau coba',
    sudahPernah: 'Sudah pernah',
    addedMau: (name: string) => `${name} masuk daftar Mau coba`,
    removedMau: 'Dihapus dari Mau coba',
    addedPernah: 'Dicatat: sudah pernah ke sini',
    removedPernah: 'Tanda "Sudah pernah" dihapus',
  },

  badges: {
    kurasi: 'Kurasi',
    mira: 'Tempat Mira',
    osm: 'Belum dikurasi',
    rating: (r: number) => `nilai ${r} dari 5`,
  },

  rating: {
    label: 'Gimana rasanya?',
    stars: (n: number) => `${n} bintang`,
    clear: 'Hapus nilai',
  },

  saved: {
    title: 'Tersimpan',
    deviceOnly: 'Cuma tersimpan di perangkat ini.',
    add: 'Tambah tempat favoritmu',
    emptyTitle: 'Belum ada tempat tersimpan. Yuk mulai — putar Roulette-nya!',
    spinRoulette: 'Putar Roulette',
    tabsLabel: 'Jenis simpanan',
    tabMira: 'Tempat Mira',
    noteFor: (name: string) => `Catatan untuk ${name}`,
    orphan: 'Tempat ini sudah tidak ada di data terbaru.',
    removeOrphan: (name: string) => `Hapus ${name} dari simpanan`,
    mauEmptyTitle: 'Daftar Mau coba masih kosong.',
    mauEmptyBody: 'Ketuk “Mau coba” di tempat mana pun, nanti muncul di sini.',
    pernahEmptyTitle: 'Belum ada yang ditandai “Sudah pernah”.',
    pernahEmptyBody: 'Habis makan di suatu tempat, tandai biar bisa kasih bintang dan catatan.',
    mineEmptyTitle: 'Belum ada tempat buatanmu.',
    mineEmptyBody: 'Punya tempat langganan yang belum ada di daftar? Tambahkan sendiri, cukup nama dan pin di peta.',
  },

  form: {
    notFoundBody: 'Mungkin sudah dihapus.',
    backToSaved: 'Kembali ke Tersimpan',
    back: 'Kembali',
    titleEdit: 'Ubah tempat',
    titleAdd: 'Tambah tempat favoritmu',
    required: 'Wajib: nama dan pin di peta. Sisanya boleh dikosongkan.',
    name: 'Nama tempat',
    namePlaceholder: 'Misalnya: Warung Bu Imas',
    pin: 'Tandai lokasinya di peta',
    centerOnMe: 'Pusatkan ke lokasiku',
    pinHelp: 'Ketuk peta untuk menaruh pin. Geser pinnya kalau kurang pas.',
    pinSet: (area: string | null) => `Pin sudah ditaruh${area ? ` · area ${area}` : ' · di luar area utama (masuk Kota lain)'}`,
    noPin: 'Belum ada pin.',
    extra: 'Detail tambahan (opsional)',
    extraHint: 'Jenis, masakan, rasa, harga, catatan',
    notSure: 'Belum tahu',
    note: 'Catatan',
    notePlaceholder: 'Misalnya: sambalnya juara, parkir agak susah',
    saveEdit: 'Simpan perubahan',
    saveNew: 'Simpan tempat',
    confirmDelete: 'Yakin? Ketuk sekali lagi untuk menghapus',
    delete: 'Hapus tempat ini',
    toastSaved: 'Perubahan tersimpan',
    toastAdded: (name: string) => `${name} jadi Tempat Mira`,
    toastDeleted: 'Tempat dihapus',
    noGeolocation: 'Perangkat ini nggak bisa kasih lokasi. Geser petanya manual, ya.',
    centered: 'Peta dipusatkan ke lokasimu. Ketuk peta untuk menaruh pin.',
    geoFailed: 'Lokasimu nggak bisa diakses. Peta balik ke sekitar kampus Telkom.',
    errors: {
      nameRequired: 'Nama tempatnya diisi dulu, ya',
      nameTooLong: (max: number) => `Nama maksimal ${max} karakter`,
      pinRequired: 'Tandai lokasinya di peta dulu, ya',
    },
    pinTitle: 'Pin tempatmu (bisa digeser)',
    pinAlt: 'Pin tempatmu',
    pickerLabel: 'Peta untuk menaruh pin. Ketuk peta untuk menandai lokasi.',
  },

  bill: {
    title: 'Bagi Tagihan',
    subtitle: 'Dibulatkan ke rupiah utuh, jumlahnya selalu pas sama totalnya.',
    total: 'Total berapa?',
    people: 'Berapa orang?',
    minus: 'Kurangi satu orang',
    plus: 'Tambah satu orang',
    empty: 'Isi totalnya dulu, nanti langsung kelihatan bagiannya masing-masing.',
    each: 'Masing-masing bayar',
    shares: 'Bagiannya',
    groupPays: (n: number) => `${num(n)} orang bayar`,
    checked: (sum: number, exact: boolean) => `Total dicek: ${rupiah(sum)} ${exact ? '(pas sama tagihannya)' : ''}`,
    errors: {
      totalInvalid: 'Masukkan total tagihan yang valid',
      totalTooBig: 'Totalnya kebesaran, coba cek lagi angkanya',
      peopleMin: 'Jumlah orang minimal 1, ya',
      peopleMax: (max: number) => `Maksimal ${max} orang, ya`,
    },
  },

  about: {
    title: 'Tentang data',
    summary: (n: number, date: string) =>
      `Data tempat: ${num(n)} tempat per ${date}, sumber OpenStreetMap + kurasi pribadi. Beberapa info bisa berubah — selalu cek Google Maps sebelum berangkat.`,
    more: 'Selengkapnya',
    less: 'Tutup',
    coverageLabel: 'Cakupan:',
    coverage:
      'Kota Bandung plus Kecamatan Dayeuhkolot dan Bojongsoang (koridor kampus Telkom), sebagai satu kotak batas di peta. Bukan "semua tempat di Bandung", tapi tempat di area ini per tanggal data.',
    curatedBold: (n: number) => `${num(n)} tempat dikurasi`,
    curatedRest: (n: number) =>
      ` dan dicek satu per satu ke listing Google Maps dan sumber tertulis. Sisanya (${num(n)}) dari OpenStreetMap, ditandai "Belum dikurasi".`,
    placesLink: 'Lihat daftar tempat pilihan',
    honesty:
      'Info yang belum ada ditulis "belum diketahui" — tidak ada yang ditebak. Filter masakan hanya menampilkan tempat yang masakannya memang tercatat.',
    storageBold: 'Simpananmu cuma ada di perangkat ini.',
    storageRest:
      ' Daftar Mau coba, Sudah pernah, catatan, dan tempat buatanmu tidak tersinkron antara iPhone dan Mac. Di iPhone, aplikasi yang dipasang di Layar Utama punya penyimpanan sendiri, terpisah dari Safari biasa. Mode Penjelajahan Pribadi di Safari bisa membuat penyimpanan tidak berfungsi.',
    licenseStart: 'Peta dan data tempat: ©',
    licenseEnd: '(lisensi ODbL). Aplikasi ini tidak memakai akun, analitik, atau pelacakan.',
    /** Said in every language but Indonesian. */
    translation: '',
  },

  notices: {
    installLabel: 'Petunjuk pasang aplikasi',
    installTitle: 'Pasang di iPhone-mu',
    installBody: "Biar gampang diakses: Share → Tambahkan ke Layar Utama → biarkan 'Open as Web App' nyala.",
    installOk: 'Oke, ngerti',
    storage: 'Penyimpanan tidak tersedia — data sementara ini akan hilang saat ditutup',
    closeWarning: 'Tutup peringatan',
  },

  language: {
    button: 'Bahasa',
    menuTitle: 'Pilih bahasa',
    current: 'dipakai sekarang',
    closeSuggestion: 'Tutup saran bahasa',
  },

  seo: {
    home: {
      title: 'Mira Makan — Cari Tempat Makan di Bandung',
      description:
        'Bingung mau makan di mana di Bandung? Pilih dari 2.000+ tempat makan: filter rasa, masakan, harga dan area, atau biar roulette yang milihin.',
    },
    jelajahi: {
      title: 'Jelajahi Tempat Makan di Bandung · Mira Makan',
      description:
        'Cari tempat makan di Bandung menurut rasa, masakan, harga per orang dan area: Dago, Braga, Riau, Buah Batu, sampai Sukabirus dekat Telkom University.',
    },
    peta: {
      title: 'Peta Tempat Makan di Bandung · Mira Makan',
      description:
        'Lihat tempat makan di Bandung di peta, dari Dago sampai Bojongsoang. Tap satu titik untuk harga, jam buka, dan rute di Google Maps.',
    },
    tersimpan: {
      title: 'Tersimpan · Mira Makan',
      description: 'Daftar Mau coba dan Sudah pernah, tersimpan di perangkat ini.',
    },
    tambah: 'Tambah tempat · Mira Makan',
    ubah: 'Ubah tempat · Mira Makan',
    appDescription:
      'Pilih tempat makan di Bandung dari 2.000+ tempat: filter rasa, masakan, harga per orang dan area, roulette "Laper apa hari ini?", daftar Mau coba, dan bagi tagihan.',
    ogImageAlt: 'Mira Makan: cabai kecil di atas piring, aplikasi cari tempat makan di Bandung',
    noscript: 'Mira Makan butuh JavaScript supaya bisa jalan.',
    manifestDescription: 'Teman kecil buat mutusin mau makan di mana di Bandung.',
  },

  /** The static pages for the curated places (scripts/lib/place-pages.ts). */
  page: {
    title: (name: string) => `${name}: Harga, Jam Buka, Menu Andalan | Mira Makan`,
    /** "Braga" → "Braga Bandung"; a name that already says Bandung stays as it is. */
    titleName: (name: string) => (/bandung/i.test(name) ? name : `${name} Bandung`),
    placeKind: 'tempat makan',
    lead: (name: string, kind: string, masakan: string, area: string) => `${name}, ${kind}${masakan ? ` ${masakan}` : ''} di ${area}.`,
    kindLabel: (jenis: string) => jenis.toLowerCase(),
    masakanJoin: ' & ',
    price: (h: Harga) => `Harga ${hargaKalimat[h]} per orang.`,
    hours: (jam: string) => (jam.startsWith('Buka') ? `${jam}.` : `Buka ${jam.replace(/^Setiap/, 'setiap')}.`),
    signatureSentence: (s: string) => `Menu andalan: ${s}.`,
    priceRange: hargaRange,
    facts: { signature: 'Menu andalan', price: 'Harga', hours: 'Jam buka', address: 'Alamat', rasa: 'Rasa', cocok: 'Cocok untuk' },
    unknown: 'Belum diketahui',
    perPerson: (label: string) => `${label} per orang`,
    sourceRange: (teks: string) => `Kisaran dari sumber: ${teks}`,
    perPersonUnknown: 'Kisaran per orang belum diketahui.',
    checked: (date: string) => `Dicek ${date}. `,
    checkInMaps: 'Cek di Google Maps',
    openInMaps: 'Buka di Google Maps',
    directions: 'Rute ke sini',
    openInApp: 'Buka di Mira Makan',
    openApp: 'Buka aplikasinya',
    curated: (date: string | null) => `Dikurasi dan dicek${date ? ` ${date}` : ''}. `,
    source: 'Sumber:',
    mayChange: 'Info bisa berubah, cek Google Maps sebelum berangkat.',
    nearby: 'Tempat pilihan lain di dekatnya',
    crumbs: 'Lokasi halaman',
    home: 'Beranda',
    places: 'Tempat pilihan',
    footer: 'Mira Makan bantu memilih tempat makan di Bandung. Lokasi dan sebagian data:',
    footerEnd: '(ODbL); detail tempat pilihan dicek satu per satu.',
    footerAll: 'Semua tempat pilihan',
    footerExplore: 'Jelajahi 2.000+ tempat',
    footerMap: 'Peta',
    languages: 'Bahasa',
    indexTitle: (n: number) => `${n} Tempat Makan Pilihan di Bandung | Mira Makan`,
    indexDescription: (n: number) =>
      `${n} tempat makan di Bandung yang dicek satu per satu, dari jajanan dekat Telkom University sampai fine dining di Dago. Lengkap dengan kisaran harga, jam buka, dan menu andalan.`,
    indexHeading: 'Tempat makan pilihan di Bandung',
    /** The links arrive as finished HTML. */
    indexLead: (n: number, period: string, explore: string, roulette: string) =>
      `${n} tempat ini dicek satu per satu ke listing Google Maps dan sumber tertulis${period ? ` (${period})` : ''}: kisaran harga, jam buka, dan menu andalannya. Mau lebih banyak pilihan? ${explore} atau biar ${roulette} yang milihin.`,
    indexExplore: 'Jelajahi 2.000+ tempat',
    indexRoulette: 'roulette Mira Makan',
    otherAreas: 'Area lain di Bandung',
  },
};

export type Messages = typeof id;
