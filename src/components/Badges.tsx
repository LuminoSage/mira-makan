// Sticker-style badges: "Kurasi", "Belum dikurasi", "Tempat Mira", and her status.

import { Check, Heart, Sparkles, Star } from 'lucide-react';
import { useT } from '../i18n';
import type { SavedEntry } from '../lib/saved';
import type { Venue } from '../lib/types';

const base =
  'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold leading-5 shadow-[0_1px_0_rgb(0_0_0/0.04)] select-none-control';

export function SourceBadge({ venue }: { venue: Venue }) {
  const t = useT();
  if (venue.source === 'kurasi') {
    return (
      <span className={`${base} -rotate-1 border-primary/30 bg-primary-soft text-primary-ink`}>
        <Sparkles size={12} aria-hidden="true" />
        {t.badges.kurasi}
      </span>
    );
  }
  if (venue.source === 'miranda') {
    return (
      <span className={`${base} rotate-1 border-sage-ink/30 bg-sage-soft text-sage-ink`}>
        <Heart size={12} aria-hidden="true" />
        {t.badges.mira}
      </span>
    );
  }
  return <span className={`${base} border-line bg-surface-2 text-ink-2`}>{t.badges.osm}</span>;
}

export function StatusBadge({ entry }: { entry: SavedEntry | undefined }) {
  const t = useT();
  if (!entry) return null;
  if (entry.status === 'mau-coba') {
    return (
      <span className={`${base} border-primary/30 bg-surface text-primary-ink`}>
        <Heart size={12} fill="currentColor" aria-hidden="true" />
        {t.save.mauCoba}
      </span>
    );
  }
  return (
    <span className={`${base} border-sage-ink/30 bg-surface text-sage-ink`}>
      <Check size={12} aria-hidden="true" />
      {t.save.sudahPernah}
      {entry.rating && (
        <span className="ml-0.5 inline-flex items-center gap-0.5 text-star" aria-label={t.badges.rating(entry.rating)}>
          <Star size={11} fill="currentColor" aria-hidden="true" />
          {entry.rating}
        </span>
      )}
    </span>
  );
}
