// Pill chips. Single-select groups are real radio groups (arrow keys move the
// choice, one tab stop); multi-select chips are toggle buttons.

import { useId, useRef, type KeyboardEvent } from 'react';

export interface ChipOption<T> {
  value: T;
  label: string;
}

const chipBase =
  'press inline-flex min-h-11 shrink-0 items-center justify-center rounded-full border px-4 text-[15px] font-medium whitespace-nowrap focus-visible:outline-offset-2';
const chipOff = 'border-line bg-surface text-ink hover:bg-surface-2';
const chipOn = 'border-primary bg-primary text-on-primary shadow-sm';

export function ChipGroup<T extends string | number>({
  label,
  options,
  value,
  onChange,
  allLabel = 'Semua',
}: {
  label: string;
  options: ChipOption<T>[];
  value: T | null;
  onChange: (value: T | null) => void;
  allLabel?: string;
}) {
  const refs = useRef<Array<HTMLButtonElement | null>>([]);
  const labelId = useId();
  const all: Array<ChipOption<T | null>> = [{ value: null, label: allLabel }, ...options];
  const selectedIndex = Math.max(
    0,
    all.findIndex((o) => o.value === value),
  );

  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const delta = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
    if (!delta) return;
    e.preventDefault();
    const next = (index + delta + all.length) % all.length;
    onChange(all[next].value);
    refs.current[next]?.focus();
  };

  return (
    <div className="min-w-0">
      <p className="mb-1.5 px-1 text-xs font-semibold tracking-wide text-ink-2 uppercase" id={labelId}>
        {label}
      </p>
      <div
        role="radiogroup"
        aria-labelledby={labelId}
        className="scroll-x -mx-4 flex gap-2 px-4 pb-1"
      >
        {all.map((o, i) => {
          const checked = i === selectedIndex;
          return (
            <button
              key={String(o.value)}
              ref={(el) => {
                refs.current[i] = el;
              }}
              type="button"
              role="radio"
              aria-checked={checked}
              tabIndex={checked ? 0 : -1}
              className={`${chipBase} ${checked ? chipOn : chipOff}`}
              onClick={() => onChange(o.value)}
              onKeyDown={(e) => onKeyDown(e, i)}
            >
              {o.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function MultiChips<T extends string>({
  label,
  options,
  values,
  onChange,
}: {
  label: string;
  options: ChipOption<T>[];
  values: T[];
  onChange: (values: T[]) => void;
}) {
  return (
    <fieldset className="min-w-0">
      <legend className="mb-1.5 px-1 text-xs font-semibold tracking-wide text-ink-2 uppercase">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => {
          const on = values.includes(o.value);
          return (
            <button
              key={o.value}
              type="button"
              aria-pressed={on}
              className={`${chipBase} ${on ? chipOn : chipOff}`}
              onClick={() => onChange(on ? values.filter((v) => v !== o.value) : [...values, o.value])}
            >
              {o.label}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

export function Toggle({
  label,
  checked,
  onChange,
  hint,
}: {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  hint?: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="press flex min-h-11 w-full items-center justify-between gap-3 rounded-2xl px-1 text-left"
    >
      <span>
        <span className="block text-[15px] font-medium text-ink">{label}</span>
        {hint && <span className="block text-[13px] text-ink-2">{hint}</span>}
      </span>
      <span
        aria-hidden="true"
        className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border transition-colors ${
          checked ? 'border-primary bg-primary' : 'border-line bg-surface-3'
        }`}
      >
        <span
          className={`absolute h-6 w-6 rounded-full bg-white shadow transition-transform duration-200 ${
            checked ? 'translate-x-[21px]' : 'translate-x-[1px]'
          }`}
        />
      </span>
    </button>
  );
}
