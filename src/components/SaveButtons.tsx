// "Mau coba" / "Sudah pernah" — one tap from any card (spec F5).

import { Check, Heart } from 'lucide-react';
import { useState } from 'react';
import { usePrefersReducedMotion } from '../hooks/useMediaQuery';
import { useT } from '../i18n';
import type { Venue } from '../lib/types';
import { useSaved } from '../state/AppData';
import { useUi } from '../state/Ui';
import { ConfettiBurst } from './ConfettiBurst';

const btn =
  'press relative inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full border px-4 text-[15px] font-semibold';

export function SaveButtons({ venue, className = '' }: { venue: Venue; className?: string }) {
  const t = useT();
  const { saved, toggleMauCoba, toggleSudahPernah } = useSaved();
  const { toast, bumpUnseenSaved } = useUi();
  const reduced = usePrefersReducedMotion();
  const [burst, setBurst] = useState(0);
  const entry = saved[venue.id];
  const mau = entry?.status === 'mau-coba';
  const pernah = entry?.status === 'sudah-pernah';

  return (
    <div className={`flex flex-wrap gap-2 ${className}`}>
      <button
        type="button"
        aria-pressed={mau}
        onClick={() => {
          if (toggleMauCoba(venue)) {
            bumpUnseenSaved();
            setBurst((n) => n + 1);
            toast(t.save.addedMau(venue.name));
          } else {
            toast(t.save.removedMau, 'info');
          }
        }}
        className={`${btn} ${
          mau ? 'border-primary bg-primary text-on-primary' : 'border-line bg-surface text-ink hover:bg-surface-2'
        }`}
      >
        <Heart
          key={burst}
          size={18}
          fill={mau ? 'currentColor' : 'none'}
          aria-hidden="true"
          className={burst > 0 && !reduced ? 'heart-pop' : ''}
        />
        {t.save.mauCoba}
        <ConfettiBurst burst={burst} />
      </button>
      <button
        type="button"
        aria-pressed={pernah}
        onClick={() => {
          if (toggleSudahPernah(venue)) {
            bumpUnseenSaved();
            toast(t.save.addedPernah);
          } else {
            toast(t.save.removedPernah, 'info');
          }
        }}
        className={`${btn} ${
          pernah ? 'border-sage-ink bg-sage-ink text-surface' : 'border-line bg-surface text-ink hover:bg-surface-2'
        }`}
      >
        <Check size={18} aria-hidden="true" />
        {t.save.sudahPernah}
      </button>
    </div>
  );
}
