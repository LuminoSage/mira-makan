// Renders the app icons from assets/*.svg (npm run icons). The PNGs are
// committed, so this only needs re-running when the artwork changes.
// Icons are written as RGB PNGs with no alpha channel: iOS wants an opaque
// apple-touch-icon (spec §5.3), and maskable icons must be full-bleed anyway.

import { copyFile, readFile, writeFile } from 'node:fs/promises';
import { crc32, deflateSync } from 'node:zlib';
import { Resvg } from '@resvg/resvg-js';

const targets: Array<{ src: string; out: string; size: number }> = [
  { src: 'assets/icon.svg', out: 'public/apple-touch-icon.png', size: 180 },
  { src: 'assets/icon.svg', out: 'public/icon-192.png', size: 192 },
  { src: 'assets/icon.svg', out: 'public/icon-512.png', size: 512 },
  { src: 'assets/icon.svg', out: 'public/favicon-32.png', size: 32 },
  { src: 'assets/icon-maskable.svg', out: 'public/icon-maskable-512.png', size: 512 },
  // Link-preview image (og:image), 1200×630. Its text uses the system's fonts.
  { src: 'assets/og-image.svg', out: 'public/og-image.png', size: 1200 },
];

function chunk(type: string, data: Buffer): Buffer {
  const typeAndData = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const out = Buffer.alloc(8 + data.length + 4);
  out.writeUInt32BE(data.length, 0);
  typeAndData.copy(out, 4);
  out.writeUInt32BE(crc32(typeAndData) >>> 0, 8 + data.length);
  return out;
}

/** Encodes RGBA pixels (alpha assumed opaque) as an 8-bit RGB PNG. */
function encodeRgbPng(rgba: Uint8Array, width: number, height: number): Buffer {
  const raw = Buffer.alloc(height * (1 + width * 3));
  for (let y = 0; y < height; y++) {
    const row = y * (1 + width * 3);
    raw[row] = 0; // filter: none
    for (let x = 0; x < width; x++) {
      const s = (y * width + x) * 4;
      const d = row + 1 + x * 3;
      raw[d] = rgba[s];
      raw[d + 1] = rgba[s + 1];
      raw[d + 2] = rgba[s + 2];
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // colour type: truecolour, no alpha
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

for (const t of targets) {
  const svg = await readFile(t.src, 'utf8');
  const image = new Resvg(svg, { fitTo: { mode: 'width', value: t.size }, background: '#FBF7F0' }).render();
  await writeFile(t.out, encodeRgbPng(image.pixels, image.width, image.height));
  console.log(`${t.out} (${image.width}×${image.height}, RGB)`);
}
await copyFile('assets/icon.svg', 'public/favicon.svg');
console.log('public/favicon.svg');
