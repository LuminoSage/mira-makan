// Indonesian number and date formatting. Implemented by hand (not Intl) so the
// output is identical in Safari, Chrome and Node: dot as thousands separator,
// "Rp 33.335", "28 Oktober 2026".

const BULAN = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

/** 1240 → "1.240"; negative numbers keep their sign. Integers only. */
export function formatAngka(n: number): string {
  const sign = n < 0 ? '-' : '';
  const digits = String(Math.trunc(Math.abs(n)));
  return sign + digits.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

export function formatRupiah(n: number): string {
  return `Rp ${formatAngka(n)}`;
}

/** "2026-10-28" → "28 Oktober 2026". Invalid input is returned unchanged. */
export function formatTanggal(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  if (!m) return iso;
  const month = Number(m[2]);
  if (month < 1 || month > 12) return iso;
  return `${Number(m[3])} ${BULAN[month - 1]} ${m[1]}`;
}

/** Keeps only digits: "Rp 100.003" → "100003". */
export function onlyDigits(input: string): string {
  return input.replace(/\D/g, '');
}

/** Formats what she types in a rupiah field: "100003" → "100.003" (or the reader's own grouping). */
export function formatRupiahInput(input: string, num: (n: number) => string = formatAngka): string {
  const digits = onlyDigits(input).replace(/^0+(?=\d)/, '');
  return digits ? num(Number(digits)) : '';
}

const HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

/** "Kamis, 29 Oktober" in the device's local time. */
export function hariIni(date: Date): string {
  return `${HARI[date.getDay()]}, ${date.getDate()} ${BULAN[date.getMonth()]}`;
}

export type WaktuHari = 'pagi' | 'siang' | 'sore' | 'malam';

/** Indonesian day parts: pagi 04–10, siang 11–14, sore 15–17, malam 18–03. */
export function waktuHari(date: Date): WaktuHari {
  const h = date.getHours();
  if (h >= 4 && h < 11) return 'pagi';
  if (h >= 11 && h < 15) return 'siang';
  if (h >= 15 && h < 18) return 'sore';
  return 'malam';
}

export function sapaan(date: Date, nama = 'Mira'): string {
  return `Selamat ${waktuHari(date)}, ${nama}`;
}
