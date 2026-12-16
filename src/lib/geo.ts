// Small, dependency-free geometry helpers. Coordinates are [lat, lng] in
// degrees (Leaflet order). Distances use a local equirectangular projection,
// which is accurate to well under a metre at city scale.

import type { LatLng } from './types';

const EARTH_RADIUS_M = 6_371_008.8;
const DEG = Math.PI / 180;

export function haversineMeters(a: LatLng, b: LatLng): number {
  const dLat = (b[0] - a[0]) * DEG;
  const dLng = (b[1] - a[1]) * DEG;
  const s =
    Math.sin(dLat / 2) ** 2 + Math.cos(a[0] * DEG) * Math.cos(b[0] * DEG) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(s)));
}

/** Projects to metres on a plane tangent at `origin`. */
function projector(origin: LatLng) {
  const kx = Math.cos(origin[0] * DEG) * DEG * EARTH_RADIUS_M;
  const ky = DEG * EARTH_RADIUS_M;
  return (p: LatLng): [number, number] => [(p[1] - origin[1]) * kx, (p[0] - origin[0]) * ky];
}

function segmentDistance(px: number, py: number, ax: number, ay: number, bx: number, by: number) {
  const dx = bx - ax;
  const dy = by - ay;
  const len2 = dx * dx + dy * dy;
  let t = len2 === 0 ? 0 : ((px - ax) * dx + (py - ay) * dy) / len2;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

/** Shortest distance in metres from `p` to a polyline. */
export function pointToPolylineMeters(p: LatLng, line: LatLng[]): number {
  if (line.length === 0) return Infinity;
  const project = projector(p);
  if (line.length === 1) {
    const [x, y] = project(line[0]);
    return Math.hypot(x, y);
  }
  let best = Infinity;
  let prev = project(line[0]);
  for (let i = 1; i < line.length; i++) {
    const cur = project(line[i]);
    best = Math.min(best, segmentDistance(0, 0, prev[0], prev[1], cur[0], cur[1]));
    prev = cur;
  }
  return best;
}

/** Ray casting; the ring may be open or closed. */
export function pointInRing(p: LatLng, ring: LatLng[]): boolean {
  const [y, x] = p;
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [yi, xi] = ring[i];
    const [yj, xj] = ring[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

/** Inside when in some outer ring and in no inner ring (holes). */
export function pointInPolygon(p: LatLng, outer: LatLng[][], inner: LatLng[][] = []): boolean {
  return outer.some((r) => pointInRing(p, r)) && !inner.some((r) => pointInRing(p, r));
}

function isClosed(ring: LatLng[]) {
  const a = ring[0];
  const b = ring[ring.length - 1];
  return ring.length >= 4 && a[0] === b[0] && a[1] === b[1];
}

/** Area-weighted centroid of a closed ring; falls back to the vertex mean. */
export function ringCentroid(ring: LatLng[]): LatLng {
  const pts = isClosed(ring) ? ring.slice(0, -1) : ring;
  const origin = pts[0];
  const project = projector(origin);
  const xy = pts.map(project);
  let area2 = 0;
  let cx = 0;
  let cy = 0;
  for (let i = 0; i < xy.length; i++) {
    const [x0, y0] = xy[i];
    const [x1, y1] = xy[(i + 1) % xy.length];
    const cross = x0 * y1 - x1 * y0;
    area2 += cross;
    cx += (x0 + x1) * cross;
    cy += (y0 + y1) * cross;
  }
  if (Math.abs(area2) < 1e-6) return vertexMean(pts);
  cx /= 3 * area2;
  cy /= 3 * area2;
  const kx = Math.cos(origin[0] * DEG) * DEG * EARTH_RADIUS_M;
  const ky = DEG * EARTH_RADIUS_M;
  return [origin[0] + cy / ky, origin[1] + cx / kx];
}

/** Absolute area in square metres of a ring. */
export function ringAreaM2(ring: LatLng[]): number {
  const pts = isClosed(ring) ? ring.slice(0, -1) : ring;
  if (pts.length < 3) return 0;
  const project = projector(pts[0]);
  const xy = pts.map(project);
  let area2 = 0;
  for (let i = 0; i < xy.length; i++) {
    const [x0, y0] = xy[i];
    const [x1, y1] = xy[(i + 1) % xy.length];
    area2 += x0 * y1 - x1 * y0;
  }
  return Math.abs(area2) / 2;
}

export function vertexMean(pts: LatLng[]): LatLng {
  let lat = 0;
  let lng = 0;
  for (const p of pts) {
    lat += p[0];
    lng += p[1];
  }
  return [lat / pts.length, lng / pts.length];
}

/** Douglas–Peucker simplification with a tolerance in metres. Keeps endpoints. */
export function simplifyLine(line: LatLng[], toleranceM: number): LatLng[] {
  if (line.length <= 2) return line.slice();
  const project = projector(line[0]);
  const xy = line.map(project);
  const keep = new Uint8Array(line.length);
  keep[0] = 1;
  keep[line.length - 1] = 1;
  const stack: Array<[number, number]> = [[0, line.length - 1]];
  while (stack.length) {
    const [start, end] = stack.pop()!;
    let maxDist = -1;
    let index = -1;
    for (let i = start + 1; i < end; i++) {
      const d = segmentDistance(xy[i][0], xy[i][1], xy[start][0], xy[start][1], xy[end][0], xy[end][1]);
      if (d > maxDist) {
        maxDist = d;
        index = i;
      }
    }
    if (index !== -1 && maxDist > toleranceM) {
      keep[index] = 1;
      stack.push([start, index], [index, end]);
    }
  }
  return line.filter((_, i) => keep[i] === 1);
}

export function roundLatLng(p: LatLng, decimals = 6): LatLng {
  const f = 10 ** decimals;
  return [Math.round(p[0] * f) / f, Math.round(p[1] * f) / f];
}
