// Area assignment from coordinates (the rule is documented in DATA.md):
//  1. Street areas: within `radiusMeters` of the named street's OSM geometry.
//     If several streets are in range, the nearest one wins.
//  2. District areas: inside the kecamatan boundary from OSM.
//  3. Otherwise null — the app lists those under "Kota lain".
// The same function runs in the import pipeline and for pins she drops herself,
// so a place gets the same area no matter who created it.

import { pointInPolygon, pointToPolylineMeters } from './geo';
import type { Area, AreaGeometry, LatLng } from './types';

export interface AreaMatch {
  area: Area;
  rule: 'jalan' | 'kecamatan';
  /** Street or kecamatan name that matched. */
  via: string;
  /** Distance to the street in metres (street rule only). */
  distanceM?: number;
}

export function matchArea(lat: number, lng: number, geo: AreaGeometry): AreaMatch | null {
  const p: LatLng = [lat, lng];
  let best: AreaMatch | null = null;
  for (const corridor of geo.corridors) {
    for (const line of corridor.lines) {
      const d = pointToPolylineMeters(p, line);
      if (d <= geo.radiusMeters && (best === null || d < (best.distanceM ?? Infinity))) {
        best = { area: corridor.area, rule: 'jalan', via: corridor.street, distanceM: d };
      }
    }
  }
  if (best) return best;
  for (const polygon of geo.polygons) {
    if (pointInPolygon(p, polygon.outer, polygon.inner)) {
      return { area: polygon.area, rule: 'kecamatan', via: polygon.name };
    }
  }
  return null;
}

export function assignArea(lat: number, lng: number, geo: AreaGeometry): Area | null {
  return matchArea(lat, lng, geo)?.area ?? null;
}
