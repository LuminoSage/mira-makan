// "Tentang data" — the honesty note (spec §2, §5.3): counts and snapshot date
// straight from the manifest, sources, and plain words about local storage.

import { ChevronDown, Database } from 'lucide-react';
import { useId, useState } from 'react';
import { useLocalizedHref, useT } from '../i18n';
import { PLACES_PATH } from '../lib/seo';
import { JENIS } from '../lib/types';
import { manifest } from '../state/Venues';

export function TentangData() {
  const t = useT();
  const href = useLocalizedHref();
  const [open, setOpen] = useState(false);
  const id = useId();
  const kurasi = manifest.byTier['1'];
  return (
    <section aria-labelledby={`${id}-judul`} className="card p-5" data-testid="tentang-data">
      <div className="flex items-start gap-3">
        <span className="mt-0.5 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-surface-2 text-ink-2" aria-hidden="true">
          <Database size={20} />
        </span>
        <div className="min-w-0">
          <h2 id={`${id}-judul`} className="font-display text-lg font-semibold text-ink">
            {t.about.title}
          </h2>
          <p className="mt-1 text-[15px] text-ink-2" data-testid="tentang-data-ringkas">
            {t.about.summary(manifest.total, t.date(manifest.snapshotDate))}
          </p>
        </div>
      </div>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={`${id}-isi`}
        onClick={() => setOpen((o) => !o)}
        className="press mt-2 inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 font-semibold text-primary-ink hover:bg-primary-soft"
      >
        {open ? t.about.less : t.about.more}
        <ChevronDown size={18} aria-hidden="true" className={`transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      <div id={`${id}-isi`} hidden={!open} className="mt-2 space-y-3 text-[15px] leading-relaxed text-ink-2">
        <p>
          <strong className="text-ink">{t.about.coverageLabel}</strong> {t.about.coverage}
        </p>
        <p>
          <strong className="text-ink">{t.about.curatedBold(kurasi)}</strong>
          {t.about.curatedRest(manifest.byTier['2'])}{' '}
          <a href={href(PLACES_PATH)} className="font-semibold text-primary-ink underline">
            {t.about.placesLink}
          </a>
        </p>
        <p>{t.about.honesty}</p>
        {t.about.translation && <p>{t.about.translation}</p>}
        <ul className="grid grid-cols-2 gap-x-4 gap-y-1 rounded-2xl bg-surface-2/70 p-3 text-sm">
          {JENIS.map((j) => (
            <li key={j} className="flex justify-between gap-2">
              <span>{t.labels.jenis[j]}</span>
              <span className="font-semibold text-ink">{t.num(manifest.byJenis[j] ?? 0)}</span>
            </li>
          ))}
        </ul>
        <p>
          <strong className="text-ink">{t.about.storageBold}</strong>
          {t.about.storageRest}
        </p>
        <p>
          {t.about.licenseStart}{' '}
          <a
            href="https://www.openstreetmap.org/copyright"
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-primary-ink underline"
          >
            OpenStreetMap contributors
          </a>{' '}
          {t.about.licenseEnd}
        </p>
      </div>
    </section>
  );
}
