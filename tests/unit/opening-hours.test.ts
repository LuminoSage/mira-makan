import { describe, expect, it } from 'vitest';
import { translateOpeningHours } from '../../scripts/lib/opening-hours';

const ok = (raw: string) => {
  const r = translateOpeningHours(raw);
  if (r.kind !== 'ok') throw new Error(`expected ok for "${raw}", got ${JSON.stringify(r)}`);
  return r.text;
};

describe('OSM opening_hours → Indonesian', () => {
  it('handles the common patterns in the Bandung data', () => {
    expect(ok('Mo-Su 09:00-21:00')).toBe('Setiap hari 09.00–21.00');
    expect(ok('24/7')).toBe('Buka 24 jam');
    expect(ok('09:00-22:00')).toBe('Setiap hari 09.00–22.00');
    expect(ok('Mo-Sa 08:00-20:00')).toBe('Sen–Sab 08.00–20.00');
    expect(ok('Mo-Su 10:00-22:00; PH 12:00-22:00 open "Public Holiday"')).toBe(
      'Setiap hari 10.00–22.00 · Libur nasional 12.00–22.00',
    );
    expect(ok('Mo-Su 08:00-20:30; PH closed')).toBe('Setiap hari 08.00–20.30 · Libur nasional tutup');
    expect(ok('Mo-Th 10:00-23:00; Fr-Su 11:00-24:00')).toBe('Sen–Kam 10.00–23.00 · Jum–Min 11.00–24.00');
    expect(ok('Mo-Fr, Su 07:00-21:00; Sa 07:00-22:00')).toBe('Sen–Jum, Min 07.00–21.00 · Sab 07.00–22.00');
    expect(ok('Su-Fr 07:00-23:00; Sa 07:00-00:00')).toBe('Min–Jum 07.00–23.00 · Sab 07.00–00.00');
    expect(ok('Mo-Su 19:00-02:00')).toBe('Setiap hari 19.00–02.00');
    expect(ok('PH,Mo-Su 10:00-22:00')).toBe('Setiap hari & libur nasional 10.00–22.00');
    expect(ok('Mo-Fr 08:00-12:00,13:00-17:00')).toBe('Sen–Jum 08.00–12.00, 13.00–17.00');
    expect(ok('Mo-Sa 07:00-15:00;PH off;SH off')).toBe('Sen–Sab 07.00–15.00 · Libur nasional tutup · Libur sekolah tutup');
  });

  it('recognises a closed venue', () => {
    expect(translateOpeningHours('24/7 closed "Konstruksi"')).toEqual({ kind: 'closed' });
    expect(translateOpeningHours('off')).toEqual({ kind: 'closed' });
  });

  it('refuses to guess on anything unusual', () => {
    for (const raw of [
      '"Ikut Jam Buka Alfamidi"',
      'Mon-Sat: 10 AM - 10 PM, Sun & Holiday: 08 AM - 10 PM',
      'sunrise-sunset',
      'Mo-Su,PH 10:30-18:00+',
      'Mo-Sa 09:00-09:30', // a 30-minute day is almost certainly a mapping slip
      'Mo-Su 08:00-20:29;Mo-Su 20:30-21:00 "Last Order / Closing";PH off', // overlapping rules
      'Jan-Mar Mo-Fr 08:00-17:00',
      '',
    ]) {
      expect(translateOpeningHours(raw).kind, raw).toBe('unsupported');
    }
    expect(translateOpeningHours(undefined).kind).toBe('unsupported');
  });
});
