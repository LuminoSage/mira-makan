// Tersimpan (spec F5): wishlist, tried log with stars + a short note, and her
// own places, plus the add-place entry point.

import { Dices, Plus, Trash2 } from 'lucide-react';
import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { Link, useSearchParams } from 'react-router';
import { DataLoading } from '../components/DataLoading';
import { EmptyState } from '../components/EmptyState';
import { CabeNgantuk, CangkirSenang } from '../components/Illustrations';
import { PlaceCard } from '../components/PlaceCard';
import { StarRating } from '../components/StarRating';
import { useT } from '../i18n';
import { NOTE_MAX, type SavedEntry } from '../lib/saved';
import type { Venue } from '../lib/types';
import { compareVenues } from '../lib/venues';
import { usePlaces, useSaved } from '../state/AppData';
import { useVenues } from '../state/Venues';

type Tab = 'mau-coba' | 'sudah-pernah' | 'mira';
const TAB_IDS: Tab[] = ['mau-coba', 'sudah-pernah', 'mira'];

function TriedEditor({ venue, entry }: { venue: Venue; entry: SavedEntry }) {
  const t = useT();
  const { setRating, setNote } = useSaved();
  const [note, setDraft] = useState(entry.note);
  useEffect(() => setDraft(entry.note), [entry.note]);
  return (
    <div className="-mt-3 rounded-b-[20px] border border-t-0 hairline bg-surface-2/60 px-4 pt-5 pb-4">
      <StarRating value={entry.rating} onChange={(r) => setRating(venue.id, r)} />
      <label className="mt-2 block">
        <span className="sr-only">{t.saved.noteFor(venue.name)}</span>
        <textarea
          value={note}
          maxLength={NOTE_MAX}
          rows={2}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={() => note !== entry.note && setNote(venue.id, note)}
          placeholder={t.detail.notePlaceholder}
          className="w-full resize-y rounded-2xl border hairline bg-surface px-3 py-2 text-[16px] text-ink placeholder:text-ink-2/70"
        />
      </label>
    </div>
  );
}

function Orphan({ id, entry }: { id: string; entry: SavedEntry }) {
  const t = useT();
  const { remove } = useSaved();
  return (
    <div className="card flex items-center justify-between gap-3 p-4">
      <div>
        <p className="font-semibold text-ink">{entry.name}</p>
        <p className="text-sm text-ink-2">{t.saved.orphan}</p>
      </div>
      <button
        type="button"
        onClick={() => remove(id)}
        className="press inline-flex h-11 w-11 items-center justify-center rounded-full text-ink-2 hover:bg-surface-2"
        aria-label={t.saved.removeOrphan(entry.name)}
      >
        <Trash2 size={18} aria-hidden="true" />
      </button>
    </div>
  );
}

export default function Tersimpan() {
  const t = useT();
  const { saved } = useSaved();
  const { places } = usePlaces();
  const { byId, status } = useVenues();
  const [params, setParams] = useSearchParams();
  const requested = params.get('tab');
  const tab: Tab = requested === 'sudah-pernah' || requested === 'mira' ? requested : 'mau-coba';
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const tabLabel: Record<Tab, string> = { 'mau-coba': t.save.mauCoba, 'sudah-pernah': t.save.sudahPernah, mira: t.saved.tabMira };

  const entries = Object.entries(saved);
  const listFor = (status: SavedEntry['status']) =>
    entries
      .filter(([, e]) => e.status === status)
      .map(([id, e]) => ({ id, entry: e, venue: byId.get(id) }))
      .sort((a, b) => (b.entry.updatedAt > a.entry.updatedAt ? 1 : -1));
  const mau = listFor('mau-coba');
  const pernah = listFor('sudah-pernah');
  const mine = places.map((p) => p.venue).sort(compareVenues);
  const counts: Record<Tab, number> = { 'mau-coba': mau.length, 'sudah-pernah': pernah.length, mira: mine.length };
  const nothing = entries.length === 0 && places.length === 0;

  const select = (next: Tab) => setParams(next === 'mau-coba' ? {} : { tab: next }, { replace: true });
  const onTabKey = (e: KeyboardEvent, index: number) => {
    const delta = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!delta) return;
    e.preventDefault();
    const next = (index + delta + TAB_IDS.length) % TAB_IDS.length;
    select(TAB_IDS[next]);
    tabRefs.current[next]?.focus();
  };

  return (
    <div>
      <header className="mb-4 flex items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-[32px] leading-tight font-semibold text-ink">{t.saved.title}</h1>
          <p className="text-[15px] text-ink-2">{t.saved.deviceOnly}</p>
        </div>
      </header>

      <Link
        to="/tersimpan/tambah"
        className="squishy mb-5 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-primary px-5 font-semibold text-on-primary shadow-card"
      >
        <Plus size={20} aria-hidden="true" />
        {t.saved.add}
      </Link>

      {nothing ? (
        <EmptyState
          art={<CangkirSenang className="w-full" />}
          title={t.saved.emptyTitle}
          action={
            <Link to="/" className="press inline-flex min-h-11 items-center gap-2 rounded-full bg-primary px-5 font-semibold text-on-primary">
              <Dices size={18} aria-hidden="true" />
              {t.saved.spinRoulette}
            </Link>
          }
        />
      ) : (
        <>
          <div role="tablist" aria-label={t.saved.tabsLabel} className="mb-4 grid grid-cols-3 gap-1 rounded-full bg-surface-2 p-1">
            {TAB_IDS.map((id, i) => (
              <button
                key={id}
                ref={(el) => {
                  tabRefs.current[i] = el;
                }}
                type="button"
                role="tab"
                id={`tab-${id}`}
                aria-selected={tab === id}
                aria-controls={`panel-${id}`}
                tabIndex={tab === id ? 0 : -1}
                onClick={() => select(id)}
                onKeyDown={(e) => onTabKey(e, i)}
                className={`press min-h-11 rounded-full px-2 text-sm font-semibold ${
                  tab === id ? 'bg-surface text-ink shadow-card' : 'text-ink-2 hover:text-ink'
                }`}
              >
                {tabLabel[id]} <span className="text-ink-2">({t.num(counts[id])})</span>
              </button>
            ))}
          </div>

          <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`} className="grid gap-3">
            {/* Until the data arrives, saved ids can't be matched to venues (they'd look like orphans). */}
            {status !== 'ready' && tab !== 'mira' && <DataLoading />}
            {status === 'ready' &&
              tab === 'mau-coba' &&
              (mau.length ? (
                mau.map(({ id, entry, venue }) =>
                  venue ? <PlaceCard key={id} venue={venue} entry={entry} /> : <Orphan key={id} id={id} entry={entry} />,
                )
              ) : (
                <EmptyState art={<CangkirSenang className="w-full" />} title={t.saved.mauEmptyTitle} body={t.saved.mauEmptyBody} />
              ))}

            {status === 'ready' &&
              tab === 'sudah-pernah' &&
              (pernah.length ? (
                pernah.map(({ id, entry, venue }) =>
                  venue ? (
                    <div key={id}>
                      <PlaceCard venue={venue} entry={entry} />
                      <TriedEditor venue={venue} entry={entry} />
                    </div>
                  ) : (
                    <Orphan key={id} id={id} entry={entry} />
                  ),
                )
              ) : (
                <EmptyState art={<CabeNgantuk className="w-full" />} title={t.saved.pernahEmptyTitle} body={t.saved.pernahEmptyBody} />
              ))}

            {tab === 'mira' &&
              (mine.length ? (
                mine.map((venue) => <PlaceCard key={venue.id} venue={venue} entry={saved[venue.id]} />)
              ) : (
                <EmptyState art={<CabeNgantuk className="w-full" />} title={t.saved.mineEmptyTitle} body={t.saved.mineEmptyBody} />
              ))}
          </div>
        </>
      )}
    </div>
  );
}
