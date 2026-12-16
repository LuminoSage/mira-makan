import { describe, expect, it } from 'vitest';
import { assembleRings, elementLocation } from '../../scripts/lib/build-dataset';
import { assignArea, matchArea } from '../../src/lib/areas';
import { haversineMeters, pointInPolygon, pointToPolylineMeters, ringCentroid, simplifyLine } from '../../src/lib/geo';
import type { AreaGeometry, LatLng } from '../../src/lib/types';

describe('geometry helpers', () => {
  it('measures distances in metres', () => {
    // 0.001° of latitude ≈ 111 m
    expect(haversineMeters([-6.97, 107.63], [-6.971, 107.63])).toBeCloseTo(111.2, 0);
    expect(pointToPolylineMeters([-6.97, 107.63], [[-6.971, 107.629], [-6.971, 107.631]])).toBeCloseTo(111.2, 0);
  });

  it('finds the centroid of a square and tests containment', () => {
    const ring: LatLng[] = [
      [0, 0],
      [0, 0.002],
      [0.002, 0.002],
      [0.002, 0],
      [0, 0],
    ];
    const [lat, lng] = ringCentroid(ring);
    expect(lat).toBeCloseTo(0.001, 6);
    expect(lng).toBeCloseTo(0.001, 6);
    expect(pointInPolygon([0.001, 0.001], [ring])).toBe(true);
    expect(pointInPolygon([0.003, 0.001], [ring])).toBe(false);
    expect(pointInPolygon([0.001, 0.001], [ring], [ring])).toBe(false); // hole
  });

  it('simplifies lines but keeps the endpoints', () => {
    const line: LatLng[] = Array.from({ length: 50 }, (_, i) => [-6.9 + i * 0.0001, 107.6 + (i % 2) * 0.000001]);
    const s = simplifyLine(line, 3);
    expect(s[0]).toEqual(line[0]);
    expect(s[s.length - 1]).toEqual(line[line.length - 1]);
    expect(s.length).toBeLessThan(line.length);
  });

  it('assembles multipolygon rings from unordered, reversed way segments', () => {
    const rings = assembleRings([
      [
        [0, 0],
        [0, 1],
      ],
      [
        [1, 1],
        [0, 1],
      ], // reversed
      [
        [1, 1],
        [1, 0],
        [0, 0],
      ],
    ]);
    expect(rings).toHaveLength(1);
    expect(rings[0][0]).toEqual(rings[0][rings[0].length - 1]);
  });

  it('takes node coordinates as points and way centroids as approximate', () => {
    expect(elementLocation({ type: 'node', id: 1, lat: -6.9, lon: 107.6 })).toEqual({
      lat: -6.9,
      lng: 107.6,
      locationSource: 'osm-node',
      locationPrecision: 'point',
    });
    const way = elementLocation({
      type: 'way',
      id: 2,
      tags: { building: 'yes' },
      geometry: [
        { lat: 0, lon: 0 },
        { lat: 0, lon: 0.002 },
        { lat: 0.002, lon: 0.002 },
        { lat: 0.002, lon: 0 },
        { lat: 0, lon: 0 },
      ],
    });
    expect(way?.locationSource).toBe('osm-way');
    expect(way?.locationPrecision).toBe('building');
    expect(way?.lat).toBeCloseTo(0.001, 6);
  });
});

describe('area rule', () => {
  const geo: AreaGeometry = {
    radiusMeters: 300,
    corridors: [
      { area: 'braga', street: 'Jalan Braga', lines: [[[0, 0], [0, 0.01]]] },
      { area: 'riau', street: 'Jalan Riau', lines: [[[0.004, 0], [0.004, 0.01]]] },
    ],
    polygons: [
      {
        area: 'dayeuhkolot',
        name: 'Dayeuhkolot',
        osmId: 'relation/1',
        outer: [
          [
            [-1, -1],
            [-1, 1],
            [1, 1],
            [1, -1],
            [-1, -1],
          ],
        ],
        inner: [],
      },
    ],
  };

  it('uses the street corridor when within the radius, nearest street winning', () => {
    expect(matchArea(0.0005, 0.005, geo)?.area).toBe('braga'); // ~55 m from Braga, ~390 m from Riau
    expect(matchArea(0.0035, 0.005, geo)?.area).toBe('riau'); // ~55 m from Riau
    expect(matchArea(0.0005, 0.005, geo)?.rule).toBe('jalan');
  });

  it('falls back to the kecamatan polygon, then to null', () => {
    const m = matchArea(0.5, 0.5, geo);
    expect(m?.area).toBe('dayeuhkolot');
    expect(m?.rule).toBe('kecamatan');
    expect(assignArea(5, 5, geo)).toBeNull();
  });
});
