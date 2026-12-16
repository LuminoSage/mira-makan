// Acceptance §8.1/§8.12: no emoji anywhere in the app's source, and the
// required Indonesian strings are present verbatim.

import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = path.join(dir, name);
    if (statSync(p).isDirectory()) return name === 'data' ? [] : files(p);
    return /\.(tsx?|css)$/.test(name) ? [p] : [];
  });
}

const sources = files('src').map((p) => ({ p, text: readFileSync(p, 'utf8') }));
const html = readFileSync('index.html', 'utf8');
const all = sources.map((s) => s.text).join('\n');

describe('copy rules', () => {
  it('uses no emoji in UI source (© and arrows are text symbols, not emoji)', () => {
    const emoji = /\p{Emoji_Presentation}|️/u;
    const offenders = sources.filter((s) => emoji.test(s.text)).map((s) => s.p);
    expect(offenders).toEqual([]);
    expect(emoji.test(html)).toBe(false);
  });

  it('contains the spec strings verbatim', () => {
    for (const text of [
      'Laper apa hari ini?',
      'Putar',
      'Acak lagi',
      'Mau coba',
      'Sudah pernah',
      'Gimana rasanya?',
      'Bagi Tagihan',
      'Total berapa?',
      'Berapa orang?',
      'Yah, nggak ada yang cocok. Longgarkan filternya dikit?',
      'Hanya satu tempat yang cocok nih.',
      'Harga belum diketahui',
      'Cek jam buka di Maps',
      'Tambah tempat favoritmu',
      'Tandai lokasinya di peta',
      'Masukkan total tagihan yang valid',
      'Sertakan yang harga belum diketahui',
      'Sudah pernah juga boleh',
      'Belum ada tempat tersimpan. Yuk mulai — putar Roulette-nya!',
      'Penyimpanan tidak tersedia — data sementara ini akan hilang saat ditutup',
      'Peta butuh internet. Daftar tempat masih bisa dilihat kok.',
      "Biar gampang diakses: Share → Tambahkan ke Layar Utama → biarkan 'Open as Web App' nyala.",
      'Belum dikurasi',
      'Tempat Mira',
      'Lokasi perkiraan',
      'Lihat di peta',
      'Buka di Google Maps',
      'Cari tempat…',
      'Dekat saya',
    ]) {
      expect(all.includes(text), text).toBe(true);
    }
  });

  it('never disables zoom in the viewport meta', () => {
    expect(html).toMatch(/viewport-fit=cover/);
    expect(html).not.toMatch(/user-scalable\s*=\s*no|maximum-scale/);
  });

  it('declares the iOS home-screen essentials', () => {
    expect(html).toMatch(/rel="apple-touch-icon" href="\/apple-touch-icon.png"/);
    expect(html).toMatch(/name="apple-mobile-web-app-capable" content="yes"/);
    expect(html).toMatch(/rel="manifest"/);
    const manifest = JSON.parse(readFileSync('public/manifest.webmanifest', 'utf8'));
    expect(manifest).toMatchObject({ display: 'standalone', scope: '/', start_url: '/', lang: 'id' });
    const png = readFileSync('public/apple-touch-icon.png');
    expect(png.readUInt32BE(16)).toBe(180);
    expect(png.readUInt32BE(20)).toBe(180);
    expect(png[25]).toBe(2); // RGB, no alpha channel: opaque
  });
});
