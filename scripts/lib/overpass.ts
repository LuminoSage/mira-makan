// Minimal Overpass API client with polite retries.
// Docs: https://wiki.openstreetmap.org/wiki/Overpass_API

export const OVERPASS_ENDPOINT = process.env.OVERPASS_URL ?? 'https://overpass-api.de/api/interpreter';
const USER_AGENT = 'MiraMakan-data-import/1.0 (personal non-commercial project; manual one-off imports)';

export interface Bounds {
  minlat: number;
  minlon: number;
  maxlat: number;
  maxlon: number;
}

export interface GeomPoint {
  lat: number;
  lon: number;
}

interface ElementBase {
  id: number;
  tags?: Record<string, string>;
  bounds?: Bounds;
}

export interface OverpassNode extends ElementBase {
  type: 'node';
  lat: number;
  lon: number;
}

export interface OverpassWay extends ElementBase {
  type: 'way';
  nodes?: number[];
  geometry?: Array<GeomPoint | null>;
}

export interface OverpassMember {
  type: 'node' | 'way' | 'relation';
  ref: number;
  role: string;
  lat?: number;
  lon?: number;
  geometry?: Array<GeomPoint | null>;
}

export interface OverpassRelation extends ElementBase {
  type: 'relation';
  members?: OverpassMember[];
}

export type OverpassElement = OverpassNode | OverpassWay | OverpassRelation;

export interface OverpassResponse {
  version: number;
  generator: string;
  osm3s: { timestamp_osm_base: string; copyright: string };
  elements: OverpassElement[];
  remark?: string;
}

class FatalOverpassError extends Error {}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export async function runOverpass(query: string, label: string): Promise<OverpassResponse> {
  const waits = [0, 15_000, 30_000, 60_000, 90_000, 120_000];
  let lastError: unknown;
  for (const wait of waits) {
    if (wait) {
      console.log(`  ${label}: retrying in ${wait / 1000}s (${String(lastError)})`);
      await sleep(wait);
    }
    try {
      const res = await fetch(OVERPASS_ENDPOINT, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'User-Agent': USER_AGENT,
          Accept: 'application/json',
        },
        body: new URLSearchParams({ data: query }),
        signal: AbortSignal.timeout(420_000),
      });
      if (res.status === 429 || res.status >= 500) {
        lastError = new Error(`HTTP ${res.status}`);
        continue;
      }
      if (!res.ok) {
        throw new FatalOverpassError(`${label}: HTTP ${res.status} ${(await res.text()).slice(0, 500)}`);
      }
      const json = (await res.json()) as OverpassResponse;
      // Overpass reports timeouts and memory exhaustion as a 200 with a remark
      // and a partial element list. A partial snapshot must never be saved.
      if (json.remark && /error|timed out|out of memory/i.test(json.remark)) {
        lastError = new Error(`remark: ${json.remark}`);
        continue;
      }
      if (!json.osm3s?.timestamp_osm_base || !Array.isArray(json.elements)) {
        throw new FatalOverpassError(`${label}: unexpected response shape`);
      }
      return json;
    } catch (error) {
      if (error instanceof FatalOverpassError) throw error;
      lastError = error;
    }
  }
  throw new Error(`${label}: Overpass failed after ${waits.length} attempts (${String(lastError)})`);
}

export function wayPoints(geometry: Array<GeomPoint | null> | undefined): Array<[number, number]> {
  return (geometry ?? []).filter((p): p is GeomPoint => p !== null).map((p) => [p.lat, p.lon]);
}
