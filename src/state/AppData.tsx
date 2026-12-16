// Her data (wishlist, tried log, own places, small prefs), persisted through
// the StorageAdapter. If storage is unavailable at start — or a save fails
// later — everything keeps working in memory and a one-time notice says so.

import { createContext, startTransition, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { sanitizePlaces, type CustomPlace } from '../lib/places';
import { NOTE_MAX, sanitizeSaved, type Rating, type SavedEntry, type SavedMap } from '../lib/saved';
import { MemoryStorageAdapter, STORAGE_PREFIX, type StorageAdapter } from '../lib/storage';

const KEY_SAVED = 'saved';
const KEY_PLACES = 'places';
const KEY_HINT = 'install-hint-dismissed';
const KEY_LANGUAGE_HINT = 'language-hint-dismissed';

interface StorageStatus {
  persistent: boolean;
  noticeVisible: boolean;
  dismissNotice: () => void;
}

interface SavedApi {
  saved: SavedMap;
  isTried: (id: string) => boolean;
  /** Returns true when the place is now on the "Mau coba" list. */
  toggleMauCoba: (venue: { id: string; name: string }) => boolean;
  /** Returns true when the place is now marked "Sudah pernah". */
  toggleSudahPernah: (venue: { id: string; name: string }) => boolean;
  setRating: (id: string, rating: Rating | null) => void;
  setNote: (id: string, note: string) => void;
  remove: (id: string) => void;
}

interface PlacesApi {
  places: CustomPlace[];
  add: (place: CustomPlace) => void;
  update: (place: CustomPlace) => void;
  remove: (id: string) => void;
}

interface PrefsApi {
  installHintDismissed: boolean;
  dismissInstallHint: () => void;
  /** The "also available in your language" suggestion was closed, or a language was picked. */
  languageHintDismissed: boolean;
  dismissLanguageHint: () => void;
}

const StorageStatusContext = createContext<StorageStatus | null>(null);
const SavedContext = createContext<SavedApi | null>(null);
const PlacesContext = createContext<PlacesApi | null>(null);
const PrefsContext = createContext<PrefsApi | null>(null);

function need<T>(value: T | null, name: string): T {
  if (value === null) throw new Error(`${name} dipakai di luar AppDataProvider`);
  return value;
}

export const useStorageStatus = () => need(useContext(StorageStatusContext), 'useStorageStatus');
export const useSaved = () => need(useContext(SavedContext), 'useSaved');
export const usePlaces = () => need(useContext(PlacesContext), 'usePlaces');
export const usePrefs = () => need(useContext(PrefsContext), 'usePrefs');

export function AppDataProvider({ storage, children }: { storage: StorageAdapter; children: ReactNode }) {
  const adapterRef = useRef<StorageAdapter>(storage);
  const [persistent, setPersistent] = useState(storage.kind === 'local');
  const [noticeDismissed, setNoticeDismissed] = useState(false);
  const [ready, setReady] = useState(false);
  const [saved, setSaved] = useState<SavedMap>({});
  const [places, setPlaces] = useState<CustomPlace[]>([]);
  const [installHintDismissed, setInstallHintDismissed] = useState(false);
  const [languageHintDismissed, setLanguageHintDismissed] = useState(false);

  // Refs mirror the latest state so actions can compute their result synchronously.
  const savedRef = useRef(saved);
  const placesRef = useRef(places);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const adapter = adapterRef.current;
      const [s, p, h, lh] = await Promise.all([
        adapter.load<unknown>(KEY_SAVED).catch(() => null),
        adapter.load<unknown>(KEY_PLACES).catch(() => null),
        adapter.load<unknown>(KEY_HINT).catch(() => null),
        adapter.load<unknown>(KEY_LANGUAGE_HINT).catch(() => null),
      ]);
      if (cancelled) return;
      savedRef.current = sanitizeSaved(s);
      placesRef.current = sanitizePlaces(p);
      // The whole app renders for the first time here; a transition lets
      // React do it in short slices (see main.tsx).
      startTransition(() => {
        setSaved(savedRef.current);
        setPlaces(placesRef.current);
        setInstallHintDismissed(h === true);
        setLanguageHintDismissed(lh === true);
        setReady(true);
      });
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const persist = useCallback((key: string, value: unknown) => {
    adapterRef.current.save(key, value).catch(() => {
      // Quota or a revoked permission: keep going in memory and tell her once.
      adapterRef.current = new MemoryStorageAdapter({
        [KEY_SAVED]: savedRef.current,
        [KEY_PLACES]: placesRef.current,
      });
      setPersistent(false);
    });
  }, []);

  // Another tab (Mac) changed her data: pick it up.
  useEffect(() => {
    if (storage.kind !== 'local') return;
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_PREFIX + KEY_SAVED) {
        savedRef.current = sanitizeSaved(e.newValue ? safeParse(e.newValue) : null);
        setSaved(savedRef.current);
      } else if (e.key === STORAGE_PREFIX + KEY_PLACES) {
        placesRef.current = sanitizePlaces(e.newValue ? safeParse(e.newValue) : null);
        setPlaces(placesRef.current);
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [storage.kind]);

  const commitSaved = useCallback(
    (next: SavedMap) => {
      savedRef.current = next;
      setSaved(next);
      persist(KEY_SAVED, next);
    },
    [persist],
  );

  const commitPlaces = useCallback(
    (next: CustomPlace[]) => {
      placesRef.current = next;
      setPlaces(next);
      persist(KEY_PLACES, next);
    },
    [persist],
  );

  const savedApi = useMemo<SavedApi>(() => {
    const now = () => new Date().toISOString();
    const setStatus = (venue: { id: string; name: string }, status: SavedEntry['status']): boolean => {
      const current = savedRef.current[venue.id];
      const next = { ...savedRef.current };
      if (current?.status === status) {
        delete next[venue.id];
        commitSaved(next);
        return false;
      }
      next[venue.id] = current
        ? { ...current, status, name: venue.name, updatedAt: now() }
        : { status, rating: null, note: '', name: venue.name, savedAt: now(), updatedAt: now() };
      commitSaved(next);
      return true;
    };
    const patch = (id: string, change: Partial<SavedEntry>) => {
      const current = savedRef.current[id];
      if (!current) return;
      commitSaved({ ...savedRef.current, [id]: { ...current, ...change, updatedAt: now() } });
    };
    return {
      saved,
      isTried: (id) => savedRef.current[id]?.status === 'sudah-pernah',
      toggleMauCoba: (venue) => setStatus(venue, 'mau-coba'),
      toggleSudahPernah: (venue) => setStatus(venue, 'sudah-pernah'),
      setRating: (id, rating) => patch(id, { rating }),
      setNote: (id, note) => patch(id, { note: note.slice(0, NOTE_MAX) }),
      remove: (id) => {
        if (!savedRef.current[id]) return;
        const next = { ...savedRef.current };
        delete next[id];
        commitSaved(next);
      },
    };
  }, [saved, commitSaved]);

  const placesApi = useMemo<PlacesApi>(
    () => ({
      places,
      add: (place) => commitPlaces([...placesRef.current, place]),
      update: (place) => commitPlaces(placesRef.current.map((p) => (p.venue.id === place.venue.id ? place : p))),
      remove: (id) => {
        commitPlaces(placesRef.current.filter((p) => p.venue.id !== id));
        if (savedRef.current[id]) {
          const next = { ...savedRef.current };
          delete next[id];
          commitSaved(next);
        }
      },
    }),
    [places, commitPlaces, commitSaved],
  );

  const prefsApi = useMemo<PrefsApi>(
    () => ({
      installHintDismissed,
      dismissInstallHint: () => {
        setInstallHintDismissed(true);
        persist(KEY_HINT, true);
      },
      languageHintDismissed,
      dismissLanguageHint: () => {
        setLanguageHintDismissed(true);
        persist(KEY_LANGUAGE_HINT, true);
      },
    }),
    [installHintDismissed, languageHintDismissed, persist],
  );

  const status = useMemo<StorageStatus>(
    () => ({
      persistent,
      noticeVisible: !persistent && !noticeDismissed,
      dismissNotice: () => setNoticeDismissed(true),
    }),
    [persistent, noticeDismissed],
  );

  if (!ready) return null;
  return (
    <StorageStatusContext.Provider value={status}>
      <PrefsContext.Provider value={prefsApi}>
        <PlacesContext.Provider value={placesApi}>
          <SavedContext.Provider value={savedApi}>{children}</SavedContext.Provider>
        </PlacesContext.Provider>
      </PrefsContext.Provider>
    </StorageStatusContext.Provider>
  );
}

function safeParse(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}
