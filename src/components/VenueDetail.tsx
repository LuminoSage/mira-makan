// Venue detail (spec §4): description, signature, hours or "Cek jam buka di
// Maps", price or "Harga belum diketahui", only real category chips, location
// with its precision, Google Maps links, save/rate actions, and the source.

import {
  Clock,
  ExternalLink,
  Info,
  MapPin,
  MapPinned,
  Navigation,
  Pencil,
  Sparkles,
  Tag,
  Wallet,
} from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import { useShowOnMap } from '../hooks/useAppNavigation';
import { useLocalizedHref, useT, useVenueText } from '../i18n';
import { googleMapsDirectionsUrl } from '../lib/maps';
import { placePath } from '../lib/seo';
import { NOTE_MAX } from '../lib/saved';
import type { Venue } from '../lib/types';
import { usePlaces, useSaved } from '../state/AppData';
import { SourceBadge, StatusBadge } from './Badges';
import { SaveButtons } from './SaveButtons';
import { StarRating } from './StarRating';

function Row({ icon, label, children }: { icon: ReactNode; label: string; children: ReactNode }) {
  return (
    <div className="flex gap-3 py-2.5">
      <span className="mt-0.5 text-ink-2" aria-hidden="true">
        {icon}
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-xs font-semibold tracking-wide text-ink-2 uppercase">{label}</p>
        <div className="text-[15px] text-ink">{children}</div>
      </div>
    </div>
  );
}

function hostname(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

export function VenueDetail({ venue, titleId }: { venue: Venue; titleId: string }) {
  const t = useT();
  const text = useVenueText();
  const href = useLocalizedHref();
  const { saved, setRating, setNote } = useSaved();
  const { places } = usePlaces();
  const showOnMap = useShowOnMap();
  const entry = saved[venue.id];
  const custom = venue.source === 'miranda' ? places.find((p) => p.venue.id === venue.id) : undefined;

  const [note, setNoteDraft] = useState(entry?.note ?? '');
  useEffect(() => setNoteDraft(entry?.note ?? ''), [entry?.note, venue.id]);

  const L = t.labels;
  const unknown: string[] = [];
  if (!venue.jenis) unknown.push(t.detail.unknownField.jenis);
  if (venue.masakan.length === 0) unknown.push(t.detail.unknownField.masakan);
  if (venue.rasa.length === 0) unknown.push(t.detail.unknownField.rasa);
  const osmExtra = (venue.osmCuisine ?? []).map((c) => L.osmCuisine[c]).filter((x): x is string => Boolean(x));
  const chips = [
    ...(venue.jenis ? [L.jenis[venue.jenis]] : []),
    ...venue.masakan.map((m) => L.masakanPanjang[m]),
    ...venue.rasa.map((r) => L.rasa[r]),
    ...venue.cocok.map((c) => t.filters.cocokChip(L.cocok[c])),
  ];
  const deskripsi = text.deskripsi(venue);
  const signature = text.signature(venue);
  const jamBuka = text.jamBuka(venue);
  const hargaTeks = text.hargaTeks(venue);
  const translated = Boolean(t.detail.translated) && venue.source === 'kurasi';

  return (
    <div>
      <div className="mb-2 flex flex-wrap items-center gap-1.5 pr-12">
        <SourceBadge venue={venue} />
        <StatusBadge entry={entry} />
      </div>
      <h2 id={titleId} data-venue-name className="pr-10 font-display text-[26px] leading-tight font-semibold text-ink">
        {venue.name}
      </h2>
      <p className="mt-1 text-[15px] text-ink-2">
        {venue.area ? L.area[venue.area] : L.otherArea}
        {venue.jenis ? ` · ${L.jenis[venue.jenis]}` : ''}
      </p>

      {deskripsi && <p className="mt-4 text-[16px] leading-relaxed text-ink">{deskripsi}</p>}
      {custom?.catatan && (
        <p className="mt-4 rounded-2xl bg-sage-soft px-4 py-3 text-[15px] text-ink">
          <span className="font-semibold text-sage-ink">{t.detail.miraNote}</span>
          {custom.catatan}
        </p>
      )}

      <SaveButtons venue={venue} className="mt-5" />
      {entry?.status === 'sudah-pernah' && (
        <div className="mt-4 rounded-2xl border hairline bg-surface-2/60 p-4">
          <StarRating value={entry.rating} onChange={(r) => setRating(venue.id, r)} />
          <label className="mt-3 block">
            <span className="text-[15px] font-semibold text-ink">{t.detail.shortNote}</span>
            <textarea
              value={note}
              maxLength={NOTE_MAX}
              rows={2}
              onChange={(e) => setNoteDraft(e.target.value)}
              onBlur={() => note !== entry.note && setNote(venue.id, note)}
              placeholder={t.detail.notePlaceholder}
              className="mt-1 w-full resize-y rounded-2xl border hairline bg-surface px-3 py-2 text-[16px] text-ink placeholder:text-ink-2/70"
            />
          </label>
        </div>
      )}

      <div className="mt-5 divide-y divide-[var(--c-line)] border-y hairline">
        {signature && (
          <Row icon={<Sparkles size={18} />} label={t.detail.signature}>
            {signature}
          </Row>
        )}
        <Row icon={<Clock size={18} />} label={t.detail.hours}>
          {jamBuka ? (
            <>
              <span>{jamBuka}</span>
              <span className="block text-[13px] text-ink-2">
                {venue.source === 'osm'
                  ? t.detail.osmHours
                  : venue.checkedAt
                    ? t.detail.checked(t.date(venue.checkedAt))
                    : null}{' '}
                <a href={venue.googleMapsUrl} target="_blank" rel="noopener noreferrer" className="font-semibold text-primary-ink underline-offset-2 hover:underline">
                  {t.detail.checkInMaps}
                </a>
              </span>
            </>
          ) : (
            <a
              href={venue.googleMapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center gap-1 font-semibold text-primary-ink underline-offset-2 hover:underline"
            >
              {t.detail.checkHoursInMaps}
              <ExternalLink size={15} aria-hidden="true" />
            </a>
          )}
        </Row>
        <Row icon={<Wallet size={18} />} label={t.detail.price}>
          {venue.harga !== null ? (
            <>
              {t.detail.perPerson(L.harga[venue.harga])}
              {hargaTeks && <span className="block text-[13px] text-ink-2">{t.detail.sourceRange(hargaTeks)}</span>}
            </>
          ) : hargaTeks ? (
            <>
              {hargaTeks}
              <span className="block text-[13px] text-ink-2">{t.detail.perPersonUnknown}</span>
            </>
          ) : (
            <span className="text-ink-2 italic">{t.common.priceUnknown}</span>
          )}
        </Row>
        <Row icon={<MapPin size={18} />} label={t.detail.location}>
          <span>{venue.address ?? t.detail.addressUnknown}</span>
          <span className={`block text-[13px] ${venue.locationPrecision === 'point' ? 'text-ink-2' : 'font-semibold text-primary-ink'}`}>
            {L.presisi[venue.locationPrecision]}
          </span>
        </Row>
        <Row icon={<Tag size={18} />} label={t.detail.category}>
          {chips.length > 0 ? (
            <span className="mt-1 flex flex-wrap gap-1.5">
              {chips.map((c) => (
                <span key={c} className="rounded-full border hairline bg-surface-2 px-2.5 py-0.5 text-sm text-ink">
                  {c}
                </span>
              ))}
            </span>
          ) : null}
          {unknown.length > 0 && <span className="mt-1 block text-[13px] text-ink-2">{t.detail.unknown(unknown.join(t.listSep))}</span>}
          {venue.masakan.length === 0 && osmExtra.length > 0 && (
            <span className="block text-[13px] text-ink-2">{t.detail.osmInfo(osmExtra.join(t.listSep))}</span>
          )}
        </Row>
      </div>

      <div className="mt-4 grid gap-2 sm:grid-cols-3">
        <button
          type="button"
          onClick={() => showOnMap(venue.id)}
          className="press inline-flex min-h-12 items-center justify-center gap-2 rounded-full border hairline bg-surface px-4 font-semibold text-ink hover:bg-surface-2"
        >
          <MapPinned size={18} aria-hidden="true" />
          {t.common.showOnMap}
        </button>
        <a
          href={venue.googleMapsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="press inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-primary px-4 font-semibold text-on-primary hover:brightness-105"
        >
          <ExternalLink size={18} aria-hidden="true" />
          {t.common.openInMaps}
        </a>
        <a
          href={googleMapsDirectionsUrl(venue.lat, venue.lng)}
          target="_blank"
          rel="noopener noreferrer"
          className="press inline-flex min-h-12 items-center justify-center gap-2 rounded-full border hairline bg-surface px-4 font-semibold text-ink hover:bg-surface-2"
        >
          <Navigation size={18} aria-hidden="true" />
          {t.common.directions}
        </a>
      </div>

      <div className="mt-5 flex gap-2 rounded-2xl bg-surface-2/70 p-3 text-[13px] text-ink-2">
        <Info size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
        <div>
          {venue.source === 'kurasi' && (
            <>
              {t.detail.curated(venue.checkedAt ? t.date(venue.checkedAt) : '')}{' '}
              <a href={venue.sourceUrl} target="_blank" rel="noopener noreferrer" className="font-semibold text-primary-ink underline">
                {hostname(venue.sourceUrl)}
              </a>
              . {translated ? `${t.detail.translated} ` : ''}
              {t.detail.mayChange}{' '}
              <a href={href(placePath(venue.id))} className="font-semibold text-primary-ink underline">
                {t.detail.placePage}
              </a>
            </>
          )}
          {venue.source === 'osm' && (
            <>
              {t.detail.osmFrom}{' '}
              <a href={venue.sourceUrl} target="_blank" rel="noopener noreferrer" className="font-semibold text-primary-ink underline">
                OpenStreetMap ({venue.osmId})
              </a>
              {t.detail.osmRest}
            </>
          )}
          {venue.source === 'miranda' && (
            <>
              {t.detail.own(custom ? t.date(custom.createdAt) : null)}{' '}
              <Link
                to={`/tersimpan/ubah/${encodeURIComponent(venue.id)}`}
                className="inline-flex items-center gap-1 font-semibold text-primary-ink underline"
              >
                <Pencil size={13} aria-hidden="true" />
                {t.detail.edit}
              </Link>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
