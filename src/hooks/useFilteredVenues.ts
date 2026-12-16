import { useDeferredValue, useMemo } from 'react';
import { applyFilters, type FilterResult } from '../lib/venues';
import { useSaved } from '../state/AppData';
import { useFilters } from '../state/Filters';
import { useVenues } from '../state/Venues';

/** Venues after the shared filters (and, unless disabled, the search text). */
export function useFilteredVenues({ withQuery = true }: { withQuery?: boolean } = {}): FilterResult {
  const { all } = useVenues();
  const { filters, options, query } = useFilters();
  const { saved } = useSaved();
  const deferredQuery = useDeferredValue(query);
  return useMemo(
    () =>
      applyFilters(
        all,
        filters,
        options,
        (id) => saved[id]?.status === 'sudah-pernah',
        withQuery ? deferredQuery.trim() : '',
      ),
    [all, filters, options, saved, deferredQuery, withQuery],
  );
}
