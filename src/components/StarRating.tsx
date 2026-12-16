import { Star } from 'lucide-react';
import { useId, useRef, type KeyboardEvent } from 'react';
import { useT } from '../i18n';
import type { Rating } from '../lib/saved';

const RATINGS: Rating[] = [1, 2, 3, 4, 5];

export function StarRating({
  value,
  onChange,
  label,
}: {
  value: Rating | null;
  onChange: (value: Rating | null) => void;
  label?: string;
}) {
  const t = useT();
  const labelId = useId();
  const refs = useRef<Array<HTMLButtonElement | null>>([]);
  const focusIndex = value ? value - 1 : 0;

  const onKeyDown = (e: KeyboardEvent, index: number) => {
    const delta = e.key === 'ArrowRight' || e.key === 'ArrowUp' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -1 : 0;
    if (!delta) return;
    e.preventDefault();
    const next = Math.min(4, Math.max(0, index + delta));
    onChange(RATINGS[next]);
    refs.current[next]?.focus();
  };

  return (
    <div>
      <p id={labelId} className="mb-1 text-[15px] font-semibold text-ink">
        {label ?? t.rating.label}
      </p>
      <div className="flex items-center gap-1">
        <div role="radiogroup" aria-labelledby={labelId} className="flex">
          {RATINGS.map((n, i) => {
            const filled = value !== null && n <= value;
            return (
              <button
                key={n}
                ref={(el) => {
                  refs.current[i] = el;
                }}
                type="button"
                role="radio"
                aria-checked={value === n}
                aria-label={t.rating.stars(n)}
                tabIndex={i === focusIndex ? 0 : -1}
                onClick={() => onChange(value === n ? null : n)}
                onKeyDown={(e) => onKeyDown(e, i)}
                className="press inline-flex h-11 w-11 items-center justify-center rounded-full text-star hover:bg-surface-2"
              >
                <Star size={26} fill={filled ? 'currentColor' : 'none'} strokeWidth={filled ? 1.5 : 2} aria-hidden="true" />
              </button>
            );
          })}
        </div>
        {value !== null && (
          <button
            type="button"
            onClick={() => onChange(null)}
            className="press ml-1 min-h-11 rounded-full px-3 text-sm font-medium text-ink-2 hover:text-ink"
          >
            {t.rating.clear}
          </button>
        )}
      </div>
    </div>
  );
}
