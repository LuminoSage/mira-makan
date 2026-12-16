// A venue card. The name is the card's main action (opens the detail; its hit
// area stretches over the card), and the save/map actions sit above it, so
// no interactive element is nested inside another.

import { ExternalLink, MapPin } from 'lucide-react';
import { memo } from 'react';
import { useShowOnMap, useVenueSheet } from '../hooks/useAppNavigation';
import { useT, useVenueText } from '../i18n';
import { id, type Messages } from '../i18n/messages/id';
import type { SavedEntry } from '../lib/saved';
import type { Venue } from '../lib/types';
import { SourceBadge, StatusBadge } from './Badges';
import { SaveButtons } from './SaveButtons';

/** `hargaTeks` is the venue's price note in the reader's language. */
export function hargaRingkas(v: Venue, t: Messages = id, hargaTeks: string | null = v.hargaTeks): string {
  if (v.harga !== null) return hargaTeks ? `${t.labels.harga[v.harga]} · ${hargaTeks}` : t.labels.harga[v.harga];
  if (hargaTeks) return hargaTeks;
  return t.common.priceUnknown;
}

export function metaRingkas(v: Venue, t: Messages = id): string {
  const parts: string[] = [];
  if (v.jenis) parts.push(t.labels.jenis[v.jenis]);
  if (v.masakan.length) parts.push(v.masakan.map((m) => t.labels.masakan[m]).join(t.listSep));
  parts.push(v.area ? t.labels.area[v.area] : t.labels.otherArea);
  return parts.join(' · ');
}

const linkBtn =
  'press relative z-10 inline-flex min-h-11 items-center gap-1 rounded-full px-2 text-[15px] font-semibold whitespace-nowrap text-primary-ink hover:bg-primary-soft';

export const PlaceCard = memo(function PlaceCard({
  venue,
  entry,
  showMapLink = true,
}: {
  venue: Venue;
  entry: SavedEntry | undefined;
  showMapLink?: boolean;
}) {
  const t = useT();
  const text = useVenueText();
  const { open } = useVenueSheet();
  const showOnMap = useShowOnMap();
  const unknownPrice = venue.harga === null && !venue.hargaTeks;

  return (
    <article className="card relative p-4 transition-shadow hover:shadow-float" data-venue-id={venue.id}>
      <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
        <SourceBadge venue={venue} />
        <StatusBadge entry={entry} />
      </div>
      <h3 className="text-[17px] leading-snug font-semibold text-ink">
        <button
          type="button"
          data-venue-name
          onClick={() => open(venue.id)}
          className="text-left after:absolute after:inset-0 after:rounded-[20px] after:content-[''] focus-visible:outline-none focus-visible:after:outline-3 focus-visible:after:outline-offset-2 focus-visible:after:outline-[var(--c-focus)]"
        >
          {venue.name}
        </button>
      </h3>
      <p className="mt-0.5 text-sm text-ink-2">{metaRingkas(venue, t)}</p>
      <p className={`mt-1 text-sm ${unknownPrice ? 'text-ink-2 italic' : 'font-medium text-ink'}`}>
        {hargaRingkas(venue, t, text.hargaTeks(venue))}
      </p>

      <SaveButtons venue={venue} className="relative z-10 mt-3" />
      <div className="mt-1 -ml-2 flex flex-wrap items-center">
        {showMapLink && (
          <button type="button" onClick={() => showOnMap(venue.id)} className={linkBtn}>
            <MapPin size={17} aria-hidden="true" />
            {t.common.showOnMap}
          </button>
        )}
        <a href={venue.googleMapsUrl} target="_blank" rel="noopener noreferrer" className={linkBtn}>
          <ExternalLink size={17} aria-hidden="true" />
          {t.common.openInMaps}
        </a>
      </div>
    </article>
  );
});
