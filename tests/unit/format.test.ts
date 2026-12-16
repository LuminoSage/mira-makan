import { describe, expect, it } from 'vitest';
import { formatAngka, formatRupiah, formatRupiahInput, formatTanggal, hariIni, onlyDigits, sapaan, waktuHari } from '../../src/lib/format';

describe('Indonesian number formatting', () => {
  it('uses a dot as thousands separator', () => {
    expect(formatAngka(0)).toBe('0');
    expect(formatAngka(999)).toBe('999');
    expect(formatAngka(1240)).toBe('1.240');
    expect(formatAngka(33335)).toBe('33.335');
    expect(formatAngka(1000000)).toBe('1.000.000');
    expect(formatAngka(-2074)).toBe('-2.074');
  });

  it('formats rupiah as "Rp 33.335"', () => {
    expect(formatRupiah(33335)).toBe('Rp 33.335');
    expect(formatRupiah(100003)).toBe('Rp 100.003');
  });

  it('formats what she types into the rupiah field', () => {
    expect(formatRupiahInput('100003')).toBe('100.003');
    expect(formatRupiahInput('Rp 100.003')).toBe('100.003');
    expect(formatRupiahInput('abc')).toBe('');
    expect(formatRupiahInput('007')).toBe('7');
    expect(onlyDigits('1a2b3')).toBe('123');
  });
});

describe('Indonesian dates and greetings', () => {
  it('formats ISO dates with Indonesian month names', () => {
    expect(formatTanggal('2026-10-28')).toBe('28 Oktober 2026');
    expect(formatTanggal('2026-01-05')).toBe('5 Januari 2026');
    expect(formatTanggal('bukan tanggal')).toBe('bukan tanggal');
  });

  it('names the day', () => {
    expect(hariIni(new Date(2026, 9, 29, 12))).toBe('Kamis, 29 Oktober');
  });

  it('greets by time of day', () => {
    const at = (h: number) => new Date(2026, 9, 29, h, 30);
    expect(waktuHari(at(4))).toBe('pagi');
    expect(waktuHari(at(10))).toBe('pagi');
    expect(waktuHari(at(11))).toBe('siang');
    expect(waktuHari(at(14))).toBe('siang');
    expect(waktuHari(at(15))).toBe('sore');
    expect(waktuHari(at(17))).toBe('sore');
    expect(waktuHari(at(18))).toBe('malam');
    expect(waktuHari(at(2))).toBe('malam');
    expect(sapaan(at(8))).toBe('Selamat pagi, Mira');
    expect(sapaan(at(20))).toBe('Selamat malam, Mira');
  });
});
