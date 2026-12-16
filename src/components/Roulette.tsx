// "Laper apa hari ini?" — the decision picker (spec F4). It respects every
// filter, never repeats the previous suggestion when 2+ places qualify, and
// says honestly when nothing (or only one place) fits.

import { Dices, ExternalLink, Eye, MapPin, RotateCcw, Shuffle } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useShowOnMap, useVenueSheet } from '../hooks/useAppNavigation';
import { usePrefersReducedMotion } from '../hooks/useMediaQuery';
import { useT, useVenueText } from '../i18n';
import { activeFilterCount, alasanCocok, applyFilters, spinRoulette } from '../lib/venues';
import { useSaved } from '../state/AppData';
import { useFilters } from '../state/Filters';
import { useUi } from '../state/Ui';
import { useVenues } from '../state/Venues';
import { SourceBadge } from './Badges';
import { FilterDisclosure, RelaxFilters } from './FilterPanel';
import { Cabe, PiringKosong } from './Illustrations';
import { metaRingkas } from './PlaceCard';
import { SaveButtons } from './SaveButtons';

function shuffleNames(names: string[], count: number): string[] {
  const out: string[] = [];
  for (let i = 0; i < count; i++) out.push(names[Math.floor(Math.random() * names.length)]);
  return out;
}

export function Roulette() {
  const t = useT();
  const text = useVenueText();
  const { all, byId, status } = useVenues();
  const ready = status === 'ready';
  const { filters, options, resetFilters, setOption } = useFilters();
  const { saved } = useSaved();
  const { roulette, setRoulette } = useUi();
  const reduced = usePrefersReducedMotion();
  const { open } = useVenueSheet();
  const showOnMap = useShowOnMap();
  const [spinning, setSpinning] = useState(false);
  const [flash, setFlash] = useState<string | null>(null);
  const [landKey, setLandKey] = useState(0);
  const timers = useRef<number[]>([]);

  const { venues: eligible, hiddenTried } = useMemo(
    () => applyFilters(all, filters, options, (id) => saved[id]?.status === 'sudah-pernah'),
    [all, filters, options, saved],
  );

  useEffect(() => () => timers.current.forEach((timer) => window.clearTimeout(timer)), []);

  // A result picked under other filters would be misleading: clear it when filters change.
  const seenFilters = useRef({ filters, options });
  useEffect(() => {
    if (seenFilters.current.filters === filters && seenFilters.current.options === options) return;
    seenFilters.current = { filters, options };
    setRoulette({ previousId: roulette.previousId, result: null });
  }, [filters, options, roulette.previousId, setRoulette]);

  const spin = () => {
    if (spinning) return;
    const outcome = spinRoulette(eligible, roulette.previousId);
    if (outcome.kind === 'none') {
      setRoulette({ previousId: roulette.previousId, result: { none: true } });
      return;
    }
    const land = () => {
      setSpinning(false);
      setFlash(null);
      setLandKey((k) => k + 1);
      setRoulette({
        previousId: outcome.venue.id,
        result: { venueId: outcome.venue.id, single: outcome.kind === 'single' },
      });
    };
    if (reduced || eligible.length === 1) {
      land();
      return;
    }
    setSpinning(true);
    const names = [...shuffleNames(eligible.map((v) => v.name), 13), outcome.venue.name];
    let at = 0;
    names.forEach((name, i) => {
      at += 55 + i * i * 1.6; // starts fast, slows down like a wheel
      timers.current.push(window.setTimeout(() => setFlash(name), at));
    });
    timers.current.push(window.setTimeout(land, at + 260));
  };

  const result = roulette.result;
  const venue = result && 'venueId' in result ? byId.get(result.venueId) : undefined;
  const count = eligible.length;
  const filtersOn = activeFilterCount(filters) > 0;
  const signature = venue ? text.signature(venue) : null;

  return (
    <section aria-labelledby="judul-roulette" className="card overflow-hidden p-5">
      <div className="flex items-center gap-3">
        <Cabe className="h-14 w-14 shrink-0" />
        <div>
          <h2 id="judul-roulette" className="font-display text-2xl font-semibold text-ink">
            {t.roulette.title}
          </h2>
          <p className="text-[15px] text-ink-2">{t.roulette.subtitle}</p>
        </div>
      </div>

      <div className="mt-4">
        <FilterDisclosure />
      </div>

      <p className="mt-3 text-sm text-ink-2" data-testid="roulette-count">
        {!ready
          ? t.common.loadingData
          : count > 0
            ? filtersOn
              ? t.roulette.countFiltered(count)
              : t.roulette.countAll(count)
            : t.roulette.countNone}
        {ready && hiddenTried > 0 && !options.includeTried && t.roulette.hiddenTried(hiddenTried)}
      </p>

      <button
        type="button"
        onClick={spin}
        disabled={spinning || !ready}
        className="squishy mt-3 inline-flex min-h-14 w-full items-center justify-center gap-2 rounded-full bg-primary px-6 text-lg font-bold text-on-primary shadow-float disabled:opacity-80"
      >
        <Dices size={22} aria-hidden="true" />
        {spinning ? t.roulette.spinning : result && 'venueId' in result ? t.roulette.again : t.roulette.spin}
      </button>

      <div className="mt-4" aria-live="polite" aria-busy={spinning}>
        {spinning && flash && (
          <div className="flex h-28 items-center justify-center overflow-hidden rounded-2xl bg-surface-2 px-4 text-center" aria-hidden="true">
            <p key={flash} className="shuffle-flick font-display text-2xl font-semibold text-ink">
              {flash}
            </p>
          </div>
        )}

        {!spinning && result && 'none' in result && (
          <div className="rounded-2xl bg-surface-2/70">
            <div className="flex flex-col items-center px-4 py-6 text-center" data-testid="roulette-none">
              <PiringKosong className="mb-3 w-28" />
              <p className="font-display text-xl font-medium text-ink">{t.common.noMatch}</p>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                <RelaxFilters withQuery={false} />
                {filtersOn && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="press inline-flex min-h-11 items-center gap-2 rounded-full bg-primary px-4 font-semibold text-on-primary"
                  >
                    <RotateCcw size={16} aria-hidden="true" />
                    {t.common.clearAllFilters}
                  </button>
                )}
                {hiddenTried > 0 && !options.includeTried && (
                  <button
                    type="button"
                    onClick={() => setOption('includeTried', true)}
                    className="press inline-flex min-h-11 items-center gap-2 rounded-full border hairline bg-surface px-4 font-semibold text-ink"
                  >
                    {t.roulette.includeTried}
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {!spinning && venue && result && 'venueId' in result && (
          <article
            key={landKey}
            className={`rounded-2xl border border-primary/25 bg-primary-soft/50 p-4 ${reduced ? '' : 'land-bounce'}`}
            data-testid="roulette-result"
          >
            {result.single && (
              <p className="mb-2 inline-flex rounded-full bg-surface px-3 py-1 text-sm font-semibold text-primary-ink" data-testid="roulette-single">
                {t.roulette.single}
              </p>
            )}
            <p className="text-sm font-semibold text-ink-2">{reduced ? t.roulette.pickedStill : t.roulette.picked}</p>
            <div className="mt-1 flex flex-wrap items-center gap-1.5">
              <SourceBadge venue={venue} />
            </div>
            <h3 data-venue-name data-testid="roulette-name" className="mt-1.5 font-display text-[26px] leading-tight font-semibold text-ink">
              {venue.name}
            </h3>
            <p className="mt-0.5 text-[15px] text-ink-2">{metaRingkas(venue, t)}</p>
            <ul className="mt-3 space-y-1">
              {alasanCocok(venue, filters, t, text.hargaTeks(venue)).map((line) => (
                <li key={line} className="flex gap-2 text-[15px] text-ink">
                  <span aria-hidden="true" className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                  {line}
                </li>
              ))}
              {signature && (
                <li className="flex gap-2 text-[15px] text-ink">
                  <span aria-hidden="true" className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-sage-ink" />
                  {t.roulette.signature(signature)}
                </li>
              )}
            </ul>
            <SaveButtons venue={venue} className="mt-4" />
            <div className="mt-2 -ml-3 flex flex-wrap">
              <button
                type="button"
                onClick={spin}
                className="press inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 font-semibold text-primary-ink hover:bg-surface"
              >
                <Shuffle size={17} aria-hidden="true" />
                {t.roulette.again}
              </button>
              <button
                type="button"
                onClick={() => showOnMap(venue.id)}
                className="press inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 font-semibold text-primary-ink hover:bg-surface"
              >
                <MapPin size={17} aria-hidden="true" />
                {t.common.showOnMap}
              </button>
              <a
                href={venue.googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="press inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 font-semibold text-primary-ink hover:bg-surface"
              >
                <ExternalLink size={17} aria-hidden="true" />
                {t.common.openInMaps}
              </a>
              <button
                type="button"
                onClick={() => open(venue.id)}
                className="press inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 font-semibold text-primary-ink hover:bg-surface"
              >
                <Eye size={17} aria-hidden="true" />
                {t.common.detail}
              </button>
            </div>
          </article>
        )}
      </div>
    </section>
  );
}
