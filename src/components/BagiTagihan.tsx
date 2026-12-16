// Bagi Tagihan (spec F6): stateless. Whole rupiah, always summing exactly to
// the total; inline errors; never crashes on odd input.

import { Minus, Plus } from 'lucide-react';
import { useState } from 'react';
import { useT } from '../i18n';
import { formatRupiahInput, onlyDigits } from '../lib/format';
import { computeSplit, groupShares, MAX_ORANG } from '../lib/split';

export function BagiTagihan({ titleId }: { titleId: string }) {
  const t = useT();
  const [total, setTotal] = useState('');
  const [orang, setOrang] = useState('2');
  const [touched, setTouched] = useState({ total: false, orang: false });
  const result = computeSplit({ total, orang }, t.bill.errors);

  const showTotalError = touched.total && result.errors.total;
  const showOrangError = touched.orang && result.errors.orang;
  const step = (delta: number) => {
    const n = Number(onlyDigits(orang)) || 0;
    setOrang(String(Math.min(MAX_ORANG, Math.max(1, n + delta))));
    setTouched((s) => ({ ...s, orang: true }));
  };

  return (
    <div>
      <h2 id={titleId} className="font-display text-[26px] font-semibold text-ink">
        {t.bill.title}
      </h2>
      <p className="mt-1 text-[15px] text-ink-2">{t.bill.subtitle}</p>

      <label className="mt-5 block" htmlFor="total-tagihan">
        <span className="text-[15px] font-semibold text-ink">{t.bill.total}</span>
      </label>
      <div className="relative mt-1">
        <span className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 font-semibold text-ink-2" aria-hidden="true">
          Rp
        </span>
        <input
          id="total-tagihan"
          type="text"
          inputMode="numeric"
          autoComplete="off"
          enterKeyHint="next"
          value={total}
          onChange={(e) => {
            // Once she has typed anything, keep validating — even if she clears the field.
            setTotal(formatRupiahInput(e.target.value, t.num));
            setTouched((s) => ({ ...s, total: true }));
          }}
          onBlur={() => setTouched((s) => ({ ...s, total: true }))}
          placeholder="0"
          aria-invalid={Boolean(showTotalError)}
          aria-describedby={showTotalError ? 'total-error' : undefined}
          className={`h-14 w-full rounded-2xl border bg-surface pr-4 pl-12 text-[20px] font-semibold text-ink ${
            showTotalError ? 'border-danger' : 'hairline'
          }`}
        />
      </div>
      {showTotalError && (
        <p id="total-error" className="mt-1.5 text-sm font-medium text-danger">
          {result.errors.total}
        </p>
      )}

      <label className="mt-4 block" htmlFor="jumlah-orang">
        <span className="text-[15px] font-semibold text-ink">{t.bill.people}</span>
      </label>
      <div className="mt-1 flex items-center gap-2">
        <button
          type="button"
          onClick={() => step(-1)}
          className="press inline-flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border hairline bg-surface text-ink hover:bg-surface-2"
          aria-label={t.bill.minus}
        >
          <Minus size={20} aria-hidden="true" />
        </button>
        <input
          id="jumlah-orang"
          type="text"
          inputMode="numeric"
          autoComplete="off"
          value={orang}
          onChange={(e) => {
            setOrang(onlyDigits(e.target.value).slice(0, 3));
            setTouched((s) => ({ ...s, orang: true }));
          }}
          onBlur={() => setTouched((s) => ({ ...s, orang: true }))}
          aria-invalid={Boolean(showOrangError)}
          aria-describedby={showOrangError ? 'orang-error' : undefined}
          className={`h-14 w-full min-w-0 rounded-2xl border bg-surface px-4 text-center text-[20px] font-semibold text-ink ${
            showOrangError ? 'border-danger' : 'hairline'
          }`}
        />
        <button
          type="button"
          onClick={() => step(1)}
          className="press inline-flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border hairline bg-surface text-ink hover:bg-surface-2"
          aria-label={t.bill.plus}
        >
          <Plus size={20} aria-hidden="true" />
        </button>
      </div>
      {showOrangError && (
        <p id="orang-error" className="mt-1.5 text-sm font-medium text-danger">
          {result.errors.orang}
        </p>
      )}

      <div className="mt-6 rounded-2xl bg-primary-soft/60 p-4" aria-live="polite" data-testid="split-result">
        {result.shares && result.total !== null ? (
          <SplitResult shares={result.shares} total={result.total} />
        ) : (
          <p className="text-[15px] text-ink-2">{t.bill.empty}</p>
        )}
      </div>
    </div>
  );
}

function SplitResult({ shares, total }: { shares: number[]; total: number }) {
  const t = useT();
  const groups = groupShares(shares);
  const sum = shares.reduce((a, b) => a + b, 0);
  return (
    <div>
      {groups.length === 1 ? (
        <>
          <p className="text-sm font-semibold text-ink-2">{t.bill.each}</p>
          <p className="font-display text-[32px] leading-tight font-semibold text-ink">{t.rupiah(groups[0].amount)}</p>
        </>
      ) : (
        <>
          <p className="text-sm font-semibold text-ink-2">{t.bill.shares}</p>
          <ul className="mt-1 space-y-1">
            {groups.map((g) => (
              <li key={g.amount} className="flex items-baseline justify-between gap-3">
                <span className="text-[15px] text-ink">{t.bill.groupPays(g.count)}</span>
                <span className="font-display text-2xl font-semibold text-ink">{t.rupiah(g.amount)}</span>
              </li>
            ))}
          </ul>
        </>
      )}
      {shares.length <= 6 && shares.length > 1 && (
        <p className="mt-2 text-sm text-ink-2" data-testid="split-formula">
          {shares.map((s) => t.num(s)).join(' + ')} = {t.num(sum)}
        </p>
      )}
      <p className="mt-2 text-sm font-medium text-sage-ink">{t.bill.checked(sum, sum === total)}</p>
    </div>
  );
}
