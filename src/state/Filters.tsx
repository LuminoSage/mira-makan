// One filter state shared by Jelajahi, Peta and the Roulette (spec F3: the
// same rules everywhere; acceptance §8.5: filters sync across list and map).

import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import { DEFAULT_OPTIONS, EMPTY_FILTERS, type FilterAxis, type FilterOptions, type Filters } from '../lib/venues';

interface FiltersApi {
  filters: Filters;
  options: FilterOptions;
  /** Search text from Jelajahi; applies to the list and the map, not the Roulette. */
  query: string;
  setFilter: <A extends FilterAxis>(axis: A, value: Filters[A]) => void;
  setOption: (key: keyof FilterOptions, value: boolean) => void;
  setQuery: (q: string) => void;
  resetFilters: () => void;
}

const FiltersContext = createContext<FiltersApi | null>(null);

export function FiltersProvider({ children }: { children: ReactNode }) {
  const [filters, setFilters] = useState<Filters>(EMPTY_FILTERS);
  const [options, setOptions] = useState<FilterOptions>(DEFAULT_OPTIONS);
  const [query, setQuery] = useState('');

  const api = useMemo<FiltersApi>(
    () => ({
      filters,
      options,
      query,
      setFilter: (axis, value) => setFilters((f) => ({ ...f, [axis]: value })),
      setOption: (key, value) => setOptions((o) => ({ ...o, [key]: value })),
      setQuery,
      resetFilters: () => {
        setFilters(EMPTY_FILTERS);
        setOptions((o) => ({ ...o, includeUnknownPrice: false }));
      },
    }),
    [filters, options, query],
  );
  return <FiltersContext.Provider value={api}>{children}</FiltersContext.Provider>;
}

export function useFilters(): FiltersApi {
  const ctx = useContext(FiltersContext);
  if (!ctx) throw new Error('useFilters dipakai di luar FiltersProvider');
  return ctx;
}
