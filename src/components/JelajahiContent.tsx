// Jelajahi: search, the F3 chips, and the grouped list. Used on its own on
// phones and as the left pane of the split view.

import { Eye, RotateCcw } from 'lucide-react';
import { useMemo } from 'react';
import { useFilteredVenues } from '../hooks/useFilteredVenues';
import { useT } from '../i18n';
import { activeFilterCount } from '../lib/venues';
import { useFilters } from '../state/Filters';
import { manifest, useVenues } from '../state/Venues';
import { DataLoading } from './DataLoading';
import { EmptyState } from './EmptyState';
import { FilterDisclosure, RelaxFilters } from './FilterPanel';
import { CabeNgantuk, PiringKosong } from './Illustrations';
import { SearchField } from './SearchField';
import { VenueList } from './VenueList';

export function JelajahiContent({ filtersOpen = false }: { filtersOpen?: boolean }) {
  const t = useT();
  const { venues, hiddenTried } = useFilteredVenues();
  const { all, status } = useVenues();
  const ready = status === 'ready';
  const { filters, options, query, setOption, setQuery, resetFilters } = useFilters();
  const resetKey = useMemo(() => JSON.stringify([filters, options, query.trim()]), [filters, options, query]);
  const filtersOn = activeFilterCount(filters) > 0;
  const own = ready ? all.length - manifest.total : 0;

  return (
    <div>
      <header className="mb-4">
        <h1 className="font-display text-[32px] leading-tight font-semibold text-ink">{t.explore.title}</h1>
        <p className="text-[15px] text-ink-2" data-testid="jelajahi-total">
          {t.explore.total(manifest.total)}
          {own > 0 ? t.explore.totalOwn(own) : ''}
        </p>
        <p className="mt-2 text-[15px] leading-relaxed text-ink-2">{t.explore.intro}</p>
      </header>

      <div className="space-y-3">
        <SearchField />
        <FilterDisclosure defaultOpen={filtersOpen} />
        {ready && hiddenTried > 0 && !options.includeTried && (
          <button
            type="button"
            onClick={() => setOption('includeTried', true)}
            className="press inline-flex min-h-11 items-center gap-2 rounded-full bg-surface-2 px-4 text-sm font-semibold text-ink hover:bg-surface-3"
          >
            <Eye size={16} aria-hidden="true" />
            {t.explore.hiddenTried(hiddenTried)}
          </button>
        )}
      </div>

      <div className="mt-5">
        {!ready ? (
          <DataLoading />
        ) : venues.length > 0 ? (
          <VenueList venues={venues} resetKey={resetKey} />
        ) : query.trim() && !filtersOn ? (
          <EmptyState
            art={<CabeNgantuk className="w-full" />}
            title={t.explore.noNameTitle}
            body={t.explore.noNameBody}
            action={
              <button type="button" onClick={() => setQuery('')} className="press inline-flex min-h-11 items-center rounded-full bg-primary px-5 font-semibold text-on-primary">
                {t.common.clearSearch}
              </button>
            }
          />
        ) : (
          <EmptyState
            art={<PiringKosong className="w-full" />}
            title={t.common.noMatch}
            body={filters.masakan ? t.explore.masakanNote : undefined}
            action={
              <div className="flex flex-wrap justify-center gap-2">
                <RelaxFilters />
                {filtersOn && (
                  <button type="button" onClick={resetFilters} className="press inline-flex min-h-11 items-center gap-2 rounded-full bg-primary px-5 font-semibold text-on-primary">
                    <RotateCcw size={16} aria-hidden="true" />
                    {t.common.clearAllFilters}
                  </button>
                )}
                {query.trim() && (
                  <button type="button" onClick={() => setQuery('')} className="press inline-flex min-h-11 items-center rounded-full border hairline bg-surface px-5 font-semibold text-ink">
                    {t.common.clearSearch}
                  </button>
                )}
              </div>
            }
          />
        )}
      </div>
    </div>
  );
}
