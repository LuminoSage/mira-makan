import { ReceiptText } from 'lucide-react';
import { useEffect, useState } from 'react';
import { BagiTagihan } from '../components/BagiTagihan';
import { Cabe } from '../components/Illustrations';
import { LanguageButton } from '../components/Language';
import { InstallHint } from '../components/Notices';
import { Roulette } from '../components/Roulette';
import { Sheet } from '../components/Sheet';
import { TentangData } from '../components/TentangData';
import { useSplitView } from '../hooks/useMediaQuery';
import { useT } from '../i18n';
import { waktuHari } from '../lib/format';
import { countByStatus } from '../lib/saved';
import { useSaved } from '../state/AppData';

/** Re-render when the hour changes so the greeting follows the clock. */
function useNow(): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const tick = () => setNow(new Date());
    const timer = window.setInterval(tick, 60_000);
    document.addEventListener('visibilitychange', tick);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', tick);
    };
  }, []);
  return now;
}

export default function Beranda() {
  const t = useT();
  const split = useSplitView();
  const { saved } = useSaved();
  const counts = countByStatus(saved);
  const now = useNow();
  const [billOpen, setBillOpen] = useState(false);

  return (
    <div className="space-y-5">
      <header className="flex items-center gap-3 pt-1">
        <div className="min-w-0 flex-1">
          <p className="text-[15px] font-medium text-ink-2">{t.today(now)}</p>
          <h1 className="font-display text-[32px] leading-tight font-semibold text-ink">{t.greeting(waktuHari(now), 'Mira')}</h1>
          <p className="mt-0.5 text-[15px] text-ink-2" data-testid="stats">
            {t.home.stats(counts['mau-coba'], counts['sudah-pernah'])}
          </p>
        </div>
        {/* In split view the side rail carries the language button. */}
        <div className="flex shrink-0 flex-col items-end gap-1">
          {!split && <LanguageButton />}
          <Cabe className="h-16 w-16" />
        </div>
      </header>

      <InstallHint />
      <Roulette />
      <TentangData />
      {/* Room for the floating Bagi Tagihan button so it never covers content. */}
      <div aria-hidden="true" className="h-16" />

      <button
        type="button"
        onClick={() => setBillOpen(true)}
        aria-haspopup="dialog"
        className="squishy fixed right-[max(1rem,env(safe-area-inset-right))] bottom-[calc(5rem+env(safe-area-inset-bottom))] z-40 inline-flex min-h-14 items-center gap-2 rounded-full bg-sage-ink px-5 font-bold text-surface shadow-float lg:bottom-6"
      >
        <ReceiptText size={20} aria-hidden="true" />
        {t.home.bill}
      </button>

      {billOpen && (
        <Sheet onClose={() => setBillOpen(false)} labelledBy="judul-bagi-tagihan">
          <BagiTagihan titleId="judul-bagi-tagihan" />
        </Sheet>
      )}
    </div>
  );
}
