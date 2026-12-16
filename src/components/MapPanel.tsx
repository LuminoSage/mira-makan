// The map with its overlays, shared by Peta (phone) and the split view (Mac).

import { Crosshair, Eye, LoaderCircle, RotateCcw, Search, SlidersHorizontal, WifiOff, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { useFilteredVenues } from '../hooks/useFilteredVenues';
import { usePrefersReducedMotion } from '../hooks/useMediaQuery';
import { useT } from '../i18n';
import { activeFilterCount } from '../lib/venues';
import { useSaved } from '../state/AppData';
import { useFilters } from '../state/Filters';
import { useUi } from '../state/Ui';
import { manifest, useVenues } from '../state/Venues';
import { ActiveFilters, FilterControls, RelaxFilters } from './FilterPanel';
import { PiringKosong } from './Illustrations';
import { MapView, type MapViewHandle } from './MapView';
import { PlaceCard } from './PlaceCard';
import { Sheet } from './Sheet';

const pill =
  'pointer-events-auto press inline-flex min-h-11 items-center gap-1.5 rounded-full border hairline bg-surface/95 px-4 text-[15px] font-semibold text-ink shadow-card backdrop-blur hover:bg-surface';

export function MapPanel({ showFilterButton }: { showFilterButton: boolean }) {
  const t = useT();
  const { byId, status } = useVenues();
  const ready = status === 'ready';
  const { venues, hiddenTried } = useFilteredVenues();
  const { filters, options, setOption, query, setQuery, resetFilters } = useFilters();
  const { saved } = useSaved();
  const { toast } = useUi();
  const reduced = usePrefersReducedMotion();
  const [params] = useSearchParams();
  const fokus = params.get('fokus');
  const mapRef = useRef<MapViewHandle>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [filterOpen, setFilterOpen] = useState(false);
  const [locating, setLocating] = useState(false);
  const [offline, setOffline] = useState(() => navigator.onLine === false);
  const tileErrors = useRef(0);

  // "Lihat di peta" must work even when current filters hide that venue.
  const mapVenues = useMemo(() => {
    if (!fokus || venues.some((v) => v.id === fokus)) return venues;
    const focused = byId.get(fokus);
    return focused ? [...venues, focused] : venues;
  }, [venues, fokus, byId]);

  useEffect(() => {
    if (!fokus || !byId.has(fokus)) return;
    const timer = window.setTimeout(() => mapRef.current?.focusVenue(fokus), 60);
    return () => window.clearTimeout(timer);
  }, [fokus, byId]);

  useEffect(() => {
    const goOffline = () => setOffline(true);
    const goOnline = () => {
      tileErrors.current = 0;
      setOffline(false);
    };
    window.addEventListener('offline', goOffline);
    window.addEventListener('online', goOnline);
    // The connection may have dropped between the first render and now.
    if (navigator.onLine === false) setOffline(true);
    return () => {
      window.removeEventListener('offline', goOffline);
      window.removeEventListener('online', goOnline);
    };
  }, []);

  const campus: [number, number] = [manifest.campus.lat, manifest.campus.lng];

  const locate = () => {
    const fallback = (message: string) => {
      mapRef.current?.flyTo(campus[0], campus[1], 15);
      toast(message, 'info');
    };
    if (!('geolocation' in navigator)) {
      fallback(t.map.noGeolocation);
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        mapRef.current?.showUser(pos.coords.latitude, pos.coords.longitude);
      },
      (err) => {
        setLocating(false);
        fallback(err.code === err.PERMISSION_DENIED ? t.map.denied : t.map.notFound);
      },
      { enableHighAccuracy: true, timeout: 10_000, maximumAge: 60_000 },
    );
  };

  const selected = selectedId ? byId.get(selectedId) : undefined;
  const filterCount = activeFilterCount(filters);

  return (
    <div className="relative isolate h-full w-full">
      <MapView
        ref={mapRef}
        venues={mapVenues}
        selectedId={selectedId}
        onSelect={setSelectedId}
        initialCenter={campus}
        reducedMotion={reduced}
        labels={{ region: t.map.region, zoomIn: t.map.zoomIn, zoomOut: t.map.zoomOut, you: t.map.you }}
        onTileError={() => {
          tileErrors.current += 1;
          if (tileErrors.current >= 4) setOffline(true);
        }}
        onTileLoad={() => {
          tileErrors.current = 0;
          if (navigator.onLine !== false) setOffline(false);
        }}
        className="absolute inset-0"
      />

      <div className="pointer-events-none absolute inset-x-3 top-[calc(env(safe-area-inset-top)+0.75rem)] z-10 flex flex-col gap-2 lg:top-3">
        <div className="flex items-center gap-2">
          {showFilterButton && (
            <button type="button" className={pill} onClick={() => setFilterOpen(true)} aria-haspopup="dialog">
              <SlidersHorizontal size={17} aria-hidden="true" />
              {t.map.filter}
              {filterCount > 0 && (
                <span className="rounded-full bg-primary px-1.5 text-xs leading-5 font-bold text-on-primary">{filterCount}</span>
              )}
            </button>
          )}
          <span className={`${pill} pointer-events-none`} aria-live="polite" data-testid="map-count">
            {ready ? t.common.places(venues.length) : t.common.loadingData}
          </span>
          <span className="flex-1" />
          <button
            type="button"
            onClick={locate}
            disabled={locating}
            className="pointer-events-auto press inline-flex h-12 w-12 items-center justify-center rounded-full border hairline bg-surface/95 text-ink shadow-card backdrop-blur hover:bg-surface"
            aria-label={t.map.nearMe}
            title={t.map.nearMe}
          >
            {locating ? <LoaderCircle size={20} className="animate-spin" aria-hidden="true" /> : <Crosshair size={20} aria-hidden="true" />}
          </button>
        </div>
        {showFilterButton && <ActiveFilters className="pointer-events-auto" />}
        <div className={`flex flex-wrap gap-2 ${ready ? '' : 'hidden'}`}>
          {query.trim() && (
            <button type="button" className={pill} onClick={() => setQuery('')} aria-label={t.map.clearSearchAria(query)}>
              <Search size={15} aria-hidden="true" />
              “{query.trim()}”
              <X size={15} aria-hidden="true" />
            </button>
          )}
          {hiddenTried > 0 && !options.includeTried && (
            <button type="button" className={pill} onClick={() => setOption('includeTried', true)}>
              <Eye size={15} aria-hidden="true" />
              {t.map.hiddenTried(hiddenTried)}
            </button>
          )}
        </div>
      </div>

      {offline && (
        <div className="absolute inset-x-3 top-1/3 z-10 mx-auto flex max-w-sm items-start gap-3 rounded-2xl border hairline bg-surface p-4 shadow-float" role="status">
          <WifiOff size={20} className="mt-0.5 shrink-0 text-ink-2" aria-hidden="true" />
          <div>
            <p className="text-[15px] font-semibold text-ink">{t.map.offline}</p>
            <Link to="/jelajahi" className="mt-1 inline-flex min-h-11 items-center font-semibold text-primary-ink underline">
              {t.map.openList}
            </Link>
          </div>
        </div>
      )}

      {ready && venues.length === 0 && !fokus && (
        <div className="absolute inset-x-3 top-1/2 z-10 mx-auto max-w-sm -translate-y-1/2 rounded-3xl border hairline bg-surface p-5 text-center shadow-float" data-testid="map-empty">
          <PiringKosong className="mx-auto mb-2 w-24" />
          <p className="font-display text-lg font-medium text-ink">{t.common.noMatch}</p>
          <div className="mt-3 flex flex-wrap justify-center gap-2">
            <RelaxFilters />
            {filterCount > 0 && (
              <button type="button" onClick={resetFilters} className="press inline-flex min-h-11 items-center gap-2 rounded-full bg-primary px-4 font-semibold text-on-primary">
                <RotateCcw size={16} aria-hidden="true" />
                {t.common.clearAllFilters}
              </button>
            )}
            {query.trim() && (
              <button type="button" onClick={() => setQuery('')} className="press inline-flex min-h-11 items-center rounded-full border hairline px-4 font-semibold text-ink">
                {t.common.clearSearch}
              </button>
            )}
          </div>
        </div>
      )}

      {selected && (
        <div className="absolute inset-x-3 bottom-3 z-10 mx-auto max-w-md lg:right-auto lg:left-3 lg:w-[380px]" data-testid="map-card">
          <div className="relative">
            <PlaceCard venue={selected} entry={saved[selected.id]} showMapLink={false} />
            <button
              type="button"
              onClick={() => setSelectedId(null)}
              className="press absolute top-2 right-2 z-20 inline-flex h-11 w-11 items-center justify-center rounded-full bg-surface-2 text-ink hover:bg-surface-3"
              aria-label={t.map.closeCard}
            >
              <X size={18} aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {filterOpen && (
        <Sheet onClose={() => setFilterOpen(false)} labelledBy="judul-filter-peta">
          <h2 id="judul-filter-peta" className="mb-4 font-display text-[24px] font-semibold text-ink">
            {t.filters.title}
          </h2>
          <FilterControls />
          <button
            type="button"
            onClick={() => setFilterOpen(false)}
            className="press mt-5 inline-flex min-h-12 w-full items-center justify-center rounded-full bg-primary font-semibold text-on-primary"
          >
            {t.map.showPlaces(venues.length)}
          </button>
        </Sheet>
      )}
    </div>
  );
}
