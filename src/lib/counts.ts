import { AREA, JENIS, MASAKAN, type CountMap, type Venue } from './types';

export interface DatasetCounts {
  total: number;
  byTier: { '1': number; '2': number };
  bySource: CountMap;
  byJenis: CountMap;
  byMasakan: CountMap;
  byArea: CountMap;
}

/** Counts in a fixed key order so the manifest diff stays stable between imports. */
export function computeCounts(venues: Venue[]): DatasetCounts {
  const byJenis: CountMap = Object.fromEntries([...JENIS, 'belum-diketahui'].map((k) => [k, 0]));
  const byMasakan: CountMap = Object.fromEntries([...MASAKAN, 'belum-diketahui'].map((k) => [k, 0]));
  const byArea: CountMap = Object.fromEntries([...AREA, 'tanpa-area'].map((k) => [k, 0]));
  const bySource: CountMap = {};
  const byTier = { '1': 0, '2': 0 };
  for (const v of venues) {
    byTier[v.tier === 1 ? '1' : '2']++;
    bySource[v.source] = (bySource[v.source] ?? 0) + 1;
    byJenis[v.jenis ?? 'belum-diketahui']++;
    if (v.masakan.length === 0) byMasakan['belum-diketahui']++;
    for (const m of v.masakan) byMasakan[m]++;
    byArea[v.area ?? 'tanpa-area']++;
  }
  return { total: venues.length, byTier, bySource, byJenis, byMasakan, byArea };
}
