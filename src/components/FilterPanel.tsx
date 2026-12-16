// "Lagi pengin makan apa?" — the F3 chips, plus the two required toggles.
// Same component (and the same shared state) on Beranda, Jelajahi and Peta.

import { ChevronDown, RotateCcw, SlidersHorizontal, X } from 'lucide-react';
import { useDeferredValue, useId, useMemo, useState } from 'react';
import { useT } from '../i18n';
import type { Messages } from '../i18n/messages/id';
import { AREA, COCOK, HARGA, JENIS, MASAKAN, RASA } from '../lib/types';
import { activeFilterCount, relaxations, type FilterAxis, type Filters } from '../lib/venues';
import { useSaved } from '../state/AppData';
import { useFilters } from '../state/Filters';
import { useVenues } from '../state/Venues';
import { ChipGroup, Toggle, type ChipOption } from './Chips';

const opts = <T extends string | number>(values: readonly T[], labels: Record<T, string>): ChipOption<T>[] =>
  values.map((v) => ({ value: v, label: labels[v] }));

export function FilterControls() {
  const t = useT();
  const { filters, options, setFilter, setOption, resetFilters } = useFilters();
  const set =
    <A extends FilterAxis>(axis: A) =>
    (value: Filters[A] | null) =>
      setFilter(axis, value as Filters[A]);
  // Sunda and Padang sit right after Indonesia: picking Indonesia shows all
  // three, picking Sunda shows only Sunda (spec F3 grouping rule).
  const o = useMemo(
    () => ({
      rasa: opts(RASA, t.labels.rasa),
      masakan: opts(MASAKAN, t.labels.masakanPanjang),
      jenis: opts(JENIS, t.labels.jenis),
      harga: opts(HARGA, t.labels.harga),
      area: opts(AREA, t.labels.areaChip),
      cocok: opts(COCOK, t.labels.cocok),
    }),
    [t],
  );

  return (
    <div className="space-y-4">
      <ChipGroup label={t.filters.rasa} allLabel={t.filters.all} options={o.rasa} value={filters.rasa} onChange={set('rasa')} />
      <ChipGroup label={t.filters.masakan} allLabel={t.filters.all} options={o.masakan} value={filters.masakan} onChange={set('masakan')} />
      <ChipGroup label={t.filters.jenis} allLabel={t.filters.all} options={o.jenis} value={filters.jenis} onChange={set('jenis')} />
      <div>
        <ChipGroup label={t.filters.harga} allLabel={t.filters.all} options={o.harga} value={filters.harga} onChange={set('harga')} />
        {filters.harga !== null && (
          <div className="mt-1">
            <Toggle
              label={t.filters.includeUnknownPrice}
              hint={t.filters.includeUnknownPriceHint}
              checked={options.includeUnknownPrice}
              onChange={(v) => setOption('includeUnknownPrice', v)}
            />
          </div>
        )}
      </div>
      <ChipGroup label={t.filters.area} allLabel={t.filters.all} options={o.area} value={filters.area} onChange={set('area')} />
      <ChipGroup label={t.filters.cocok} allLabel={t.filters.all} options={o.cocok} value={filters.cocok} onChange={set('cocok')} />
      <div className="border-t hairline pt-2">
        <Toggle
          label={t.filters.includeTried}
          hint={t.filters.includeTriedHint}
          checked={options.includeTried}
          onChange={(v) => setOption('includeTried', v)}
        />
      </div>
      {activeFilterCount(filters) > 0 && (
        <button
          type="button"
          onClick={resetFilters}
          className="press inline-flex min-h-11 items-center gap-2 rounded-full px-3 text-[15px] font-semibold text-primary-ink hover:bg-primary-soft"
        >
          <RotateCcw size={16} aria-hidden="true" />
          {t.common.clearAllFilters}
        </button>
      )}
    </div>
  );
}

/** Collapsible version with a summary of what's active. */
export function FilterDisclosure({ defaultOpen = false, title }: { defaultOpen?: boolean; title?: string }) {
  const t = useT();
  const [open, setOpen] = useState(defaultOpen);
  const { filters } = useFilters();
  const count = activeFilterCount(filters);
  const panelId = useId();
  return (
    <div>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((o) => !o)}
        className="press flex min-h-11 w-full items-center justify-between gap-3 rounded-2xl border hairline bg-surface px-4 py-2 text-left hover:bg-surface-2"
      >
        <span className="flex items-center gap-2 font-semibold text-ink">
          <SlidersHorizontal size={18} aria-hidden="true" />
          {title ?? t.filters.title}
          {count > 0 && (
            <span className="rounded-full bg-primary px-2 text-xs leading-5 font-bold text-on-primary">
              {t.filters.active(count)}
            </span>
          )}
        </span>
        <ChevronDown
          size={20}
          aria-hidden="true"
          className={`text-ink-2 transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
        />
      </button>
      {!open && <ActiveFilters className="mt-2" />}
      <div id={panelId} hidden={!open} className="mt-3">
        {open && <FilterControls />}
      </div>
    </div>
  );
}

function axisLabel(axis: FilterAxis, f: Filters, t: Messages): string {
  switch (axis) {
    case 'rasa':
      return t.labels.rasa[f.rasa!];
    case 'masakan':
      return t.labels.masakanPanjang[f.masakan!];
    case 'jenis':
      return t.labels.jenis[f.jenis!];
    case 'harga':
      return t.labels.harga[f.harga!];
    case 'area':
      return t.labels.areaChip[f.area!];
    case 'cocok':
      return t.filters.cocokChip(t.labels.cocok[f.cocok!]);
  }
}

const AXES: FilterAxis[] = ['rasa', 'masakan', 'jenis', 'harga', 'area', 'cocok'];

/**
 * In an empty state: one-tap ways out, each saying how many places it brings
 * back ("Hapus Sukabirus (dekat kampus) · 7 tempat"). Renders nothing when no
 * single change helps. The roulette ignores the search text, so it passes
 * withQuery={false}.
 */
export function RelaxFilters({ withQuery = true }: { withQuery?: boolean }) {
  const t = useT();
  const { all } = useVenues();
  const { saved } = useSaved();
  const { filters, options, query, setFilter, setOption } = useFilters();
  const deferredQuery = useDeferredValue(query);
  const list = useMemo(
    () =>
      relaxations(all, filters, options, (id) => saved[id]?.status === 'sudah-pernah', withQuery ? deferredQuery.trim() : ''),
    [all, filters, options, saved, deferredQuery, withQuery],
  );
  const pill =
    'press inline-flex min-h-11 items-center rounded-full border border-primary/40 bg-primary-soft px-4 text-sm font-semibold text-primary-ink';
  return list.slice(0, 3).map((r) => {
    const n = t.common.places(r.count);
    if (r.kind === 'harga-unknown') {
      return (
        <button key="harga-unknown" type="button" onClick={() => setOption('includeUnknownPrice', true)} className={pill}>
          {t.filters.relaxUnknownPrice(n)}
        </button>
      );
    }
    // The short area name keeps the pill on one line ("Sukabirus", not "Sukabirus (dekat kampus)").
    const label = r.axis === 'area' && filters.area ? t.labels.area[filters.area] : axisLabel(r.axis, filters, t);
    return (
      <button key={r.axis} type="button" onClick={() => setFilter(r.axis, null)} className={pill} aria-label={t.filters.relaxAria(label, n)}>
        {t.filters.relax(label, n)}
      </button>
    );
  });
}

/** Removable pills for the active filters (renders nothing when none are on). */
export function ActiveFilters({ className = '' }: { className?: string }) {
  const t = useT();
  const { filters, setFilter, resetFilters } = useFilters();
  const active = AXES.filter((axis) => filters[axis] !== null);
  if (active.length === 0) return null;
  return (
    <div className={`scroll-x -mx-4 flex items-center gap-2 px-4 ${className}`}>
      {active.map((axis) => (
        <button
          key={axis}
          type="button"
          onClick={() => setFilter(axis, null)}
          className="press inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border border-primary/40 bg-primary-soft px-3 text-sm font-semibold text-primary-ink"
          aria-label={t.filters.remove(axisLabel(axis, filters, t))}
        >
          {axisLabel(axis, filters, t)}
          <X size={14} aria-hidden="true" />
        </button>
      ))}
      {active.length > 1 && (
        <button
          type="button"
          onClick={resetFilters}
          className="press inline-flex min-h-11 shrink-0 items-center rounded-full px-3 text-sm font-semibold text-ink-2 hover:text-ink"
        >
          {t.filters.clearAll}
        </button>
      )}
    </div>
  );
}
