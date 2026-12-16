// Acceptance §8.2: "spot-check N random records → source resolves".
//   npm run data:spotcheck -- --n 15 --seed 42
// OSM records are checked against the live OSM API (element exists, same name,
// coordinates still close); curated records by fetching their source URL.

import { readFile } from 'node:fs/promises';
import { haversineMeters } from '../src/lib/geo';
import type { Venue } from '../src/lib/types';

const args = process.argv.slice(2);
const arg = (name: string, fallback: number) => {
  const i = args.indexOf(`--${name}`);
  return i !== -1 && args[i + 1] ? Number(args[i + 1]) : fallback;
};
const n = arg('n', 12);
const seed = arg('seed', Date.now() % 100000);
const USER_AGENT = 'MiraMakan-spotcheck/1.0 (personal non-commercial project)';

function mulberry32(a: number) {
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const venues = JSON.parse(await readFile('src/data/venues.json', 'utf8')) as Venue[];
const rand = mulberry32(seed);
const pool = [...venues];
const sample: Venue[] = [];
while (sample.length < Math.min(n, pool.length)) {
  sample.push(pool.splice(Math.floor(rand() * pool.length), 1)[0]);
}

console.log(`Spot-checking ${sample.length} random records (seed ${seed})\n`);
let failures = 0;
for (const v of sample) {
  let status = '';
  try {
    if (v.source === 'osm' && v.osmId) {
      const res = await fetch(`https://api.openstreetmap.org/api/0.6/${v.osmId}.json`, {
        headers: { 'User-Agent': USER_AGENT, Accept: 'application/json' },
      });
      if (res.status === 410) throw new Error('deleted in OSM since the snapshot');
      if (!res.ok) throw new Error(`OSM API HTTP ${res.status}`);
      const el = (await res.json()).elements[0];
      const notes: string[] = [];
      if (el.tags?.name?.replace(/\s+/g, ' ').trim() !== v.name) notes.push(`name now "${el.tags?.name}"`);
      if (el.type === 'node') {
        const moved = haversineMeters([v.lat, v.lng], [el.lat, el.lon]);
        if (moved > 10) notes.push(`moved ${Math.round(moved)} m`);
      }
      status = notes.length ? `resolves (changed since snapshot: ${notes.join(', ')})` : 'resolves, matches';
    } else {
      const res = await fetch(v.sourceUrl, { headers: { 'User-Agent': USER_AGENT }, redirect: 'follow' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      status = `resolves (HTTP ${res.status})`;
    }
    console.log(`  ✓ ${v.id} — ${v.name}: ${status}`);
  } catch (error) {
    failures++;
    console.log(`  ✗ ${v.id} — ${v.name}: ${(error as Error).message}  (${v.sourceUrl})`);
  }
  await new Promise((r) => setTimeout(r, 1000)); // OSM API etiquette
}
console.log(`\n${sample.length - failures}/${sample.length} sources resolved.`);
process.exit(failures ? 1 : 0);
