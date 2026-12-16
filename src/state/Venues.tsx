// The bundled dataset (fetched once as a static asset of the build — no API)
// merged at runtime with her own places.

import { createContext, startTransition, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import manifestJson from '../data/manifest.json';
import venuesUrl from '../data/venues.json?url';
import type { DataManifest, Venue } from '../lib/types';
import { mergeInDisplayOrder } from '../lib/venues';
import { usePlaces } from './AppData';

export const manifest = manifestJson as unknown as DataManifest;

interface VenuesApi {
  status: 'loading' | 'ready' | 'error';
  /** Bundled venues only (what the manifest counts). */
  dataset: Venue[];
  /** Dataset + her own places. */
  all: Venue[];
  byId: Map<string, Venue>;
  retry: () => void;
}

const VenuesContext = createContext<VenuesApi | null>(null);

export function VenuesProvider({ children }: { children: ReactNode }) {
  const { places } = usePlaces();
  const [dataset, setDataset] = useState<Venue[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setFailed(false);
    fetch(venuesUrl)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json() as Promise<Venue[]>;
      })
      .then((data) => {
        // A transition lets React render the big first update in small slices
        // instead of one long main-thread task.
        if (!cancelled) startTransition(() => setDataset(data));
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);

  const api = useMemo<VenuesApi>(() => {
    // venues.json is stored in display order by the pipeline; her places are
    // slotted in by binary insertion, so nothing big is sorted on the phone.
    const base = dataset ?? [];
    const all = places.length ? mergeInDisplayOrder(base, places.map((p) => p.venue)) : base;
    return {
      status: dataset ? 'ready' : failed ? 'error' : 'loading',
      dataset: base,
      all,
      byId: new Map(all.map((v) => [v.id, v])),
      retry,
    };
  }, [dataset, failed, places, retry]);

  return <VenuesContext.Provider value={api}>{children}</VenuesContext.Provider>;
}

export function useVenues(): VenuesApi {
  const ctx = useContext(VenuesContext);
  if (!ctx) throw new Error('useVenues dipakai di luar VenuesProvider');
  return ctx;
}
