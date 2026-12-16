import { Search, X } from 'lucide-react';
import { useT } from '../i18n';
import { useFilters } from '../state/Filters';

export function SearchField() {
  const t = useT();
  const { query, setQuery } = useFilters();
  return (
    <div className="relative">
      <label htmlFor="cari-tempat" className="sr-only">
        {t.explore.searchLabel}
      </label>
      <Search size={18} aria-hidden="true" className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-ink-2" />
      <input
        id="cari-tempat"
        type="search"
        inputMode="search"
        enterKeyHint="search"
        autoComplete="off"
        autoCorrect="off"
        spellCheck={false}
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder={t.explore.searchPlaceholder}
        className="h-12 w-full rounded-full border hairline bg-surface pr-12 pl-11 text-[16px] text-ink shadow-card placeholder:text-ink-2/80 [&::-webkit-search-cancel-button]:hidden"
      />
      {query && (
        <button
          type="button"
          onClick={() => setQuery('')}
          className="absolute top-1/2 right-1 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full text-ink-2 hover:bg-surface-2"
          aria-label={t.common.clearSearch}
        >
          <X size={18} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
