// The Jelajahi list: grouped by area, Tier 1 first within each area, rendered
// progressively. Nothing is ever silently dropped: the counter always says
// how many are shown out of how many matched, and more load as she scrolls.

import { ChevronDown } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useT } from '../i18n';
import type { Venue } from '../lib/types';
import { groupByArea } from '../lib/venues';
import { useSaved } from '../state/AppData';
import { PlaceCard } from './PlaceCard';

// Small batches keep each render light on phones (12 cards ≈ three phone
// screens); the next batch renders 600 px before she reaches the end.
export const PAGE_SIZE = 12;

export function VenueList({ venues, resetKey }: { venues: Venue[]; resetKey: string }) {
  const t = useT();
  const { saved } = useSaved();
  const [limit, setLimit] = useState(PAGE_SIZE);
  const sentinel = useRef<HTMLDivElement>(null);

  // New filters or search → start from the top again.
  useEffect(() => setLimit(PAGE_SIZE), [resetKey]);

  const groups = useMemo(() => groupByArea(venues, t.labels.areaChip), [venues, t]);
  const total = venues.length;
  const shown = Math.min(limit, total);

  useEffect(() => {
    const el = sentinel.current;
    if (!el || shown >= total || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) setLimit((l) => l + PAGE_SIZE);
      },
      { rootMargin: '600px 0px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [shown, total]);

  let remaining = shown;
  return (
    <div>
      <p className="mb-3 text-sm text-ink-2" aria-live="polite" data-testid="list-count">
        {t.list.showing(shown, total)}
      </p>
      {groups.map((g) => {
        if (remaining <= 0) return null;
        const visible = g.venues.slice(0, remaining);
        remaining -= visible.length;
        return (
          <section key={g.area} aria-labelledby={`grup-${g.area}`} className="mb-6">
            <h2
              id={`grup-${g.area}`}
              className="sticky top-[calc(env(safe-area-inset-top)+0px)] z-[5] -mx-4 mb-3 bg-canvas/90 px-4 py-2 font-display text-lg font-medium text-ink backdrop-blur-sm lg:top-0"
            >
              {g.label} <span className="text-sm font-normal text-ink-2">{t.list.groupCount(g.venues.length)}</span>
            </h2>
            <div className="grid gap-3">
              {visible.map((v) => (
                <PlaceCard key={v.id} venue={v} entry={saved[v.id]} />
              ))}
            </div>
          </section>
        );
      })}
      {shown < total && (
        <div ref={sentinel} className="flex flex-col items-center gap-2 py-4">
          <button
            type="button"
            onClick={() => setLimit((l) => l + PAGE_SIZE)}
            className="press inline-flex min-h-11 items-center gap-2 rounded-full border hairline bg-surface px-5 font-semibold text-ink hover:bg-surface-2"
          >
            <ChevronDown size={18} aria-hidden="true" />
            {t.list.more}
          </button>
          <p className="text-sm text-ink-2">{t.list.remaining(total - shown)}</p>
        </div>
      )}
    </div>
  );
}
