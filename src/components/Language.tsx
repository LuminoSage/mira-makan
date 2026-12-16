// Picking a language. Each language lives at its own address, so a choice is
// a plain link to the same screen in that language (a full page load). The
// suggestion offers the browser's language once; nothing ever switches by itself.

import { Check, Languages, X } from 'lucide-react';
import { useId, useState } from 'react';
import { useLocation } from 'react-router';
import { useLocale, useT } from '../i18n';
import { LOCALE_INFO, LOCALES, localizePath, suggestedLocale } from '../i18n/locales';
import { usePrefs } from '../state/AppData';
import { Sheet } from './Sheet';

/** The current screen (and its open sheet, if any) without a language prefix. */
function useCurrentPath(): string {
  const { pathname, search } = useLocation();
  return pathname + search;
}

function LanguageList({ onPick }: { onPick: () => void }) {
  const locale = useLocale();
  const path = useCurrentPath();
  const { dismissLanguageHint } = usePrefs();
  return (
    <ul className="grid gap-2" data-testid="language-list">
      {LOCALES.map((l) => {
        const info = LOCALE_INFO[l];
        const current = l === locale;
        return (
          <li key={l}>
            <a
              href={localizePath(path, l)}
              hrefLang={info.hreflang}
              lang={info.htmlLang}
              aria-current={current ? 'true' : undefined}
              onClick={(e) => {
                dismissLanguageHint();
                if (current) {
                  e.preventDefault();
                  onPick();
                }
              }}
              className={`press flex min-h-12 items-center justify-between gap-3 rounded-2xl border px-4 text-[16px] font-semibold ${
                current ? 'border-primary bg-primary-soft text-primary-ink' : 'hairline bg-surface text-ink hover:bg-surface-2'
              }`}
            >
              {info.name}
              {current && <Check size={18} aria-hidden="true" />}
            </a>
          </li>
        );
      })}
    </ul>
  );
}

export function LanguageButton({ className = '', stacked = false }: { className?: string; stacked?: boolean }) {
  const t = useT();
  const locale = useLocale();
  const [open, setOpen] = useState(false);
  const titleId = useId();
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-label={`${t.language.button}: ${LOCALE_INFO[locale].name}`}
        title={t.language.menuTitle}
        data-testid="language-button"
        className={`press inline-flex items-center justify-center rounded-full font-semibold text-ink-2 hover:text-ink ${
          stacked ? 'min-h-14 flex-col gap-0.5 rounded-2xl px-2 text-xs hover:bg-surface-2' : 'min-h-11 gap-1.5 border hairline bg-surface px-3 text-sm'
        } ${className}`}
      >
        <Languages size={stacked ? 22 : 17} aria-hidden="true" />
        <span aria-hidden="true">{locale.toUpperCase()}</span>
      </button>
      {open && (
        <Sheet onClose={() => setOpen(false)} labelledBy={titleId}>
          <h2 id={titleId} className="mb-4 font-display text-[24px] font-semibold text-ink">
            {t.language.menuTitle}
          </h2>
          <LanguageList onPick={() => setOpen(false)} />
        </Sheet>
      )}
    </>
  );
}

/** On the Indonesian pages only: "also available in <your browser's language>". */
export function LanguageSuggestion() {
  const locale = useLocale();
  const path = useCurrentPath();
  const { languageHintDismissed, dismissLanguageHint } = usePrefs();
  const [target] = useState(() => suggestedLocale(navigator.languages?.length ? navigator.languages : [navigator.language]));
  if (locale !== 'id' || !target || languageHintDismissed) return null;
  const info = LOCALE_INFO[target];
  return (
    <aside lang={info.htmlLang} className="card mb-4 flex items-center gap-3 p-3 pl-4" data-testid="language-suggestion">
      <Languages size={20} className="shrink-0 text-ink-2" aria-hidden="true" />
      <p className="min-w-0 flex-1 text-[15px] text-ink">
        {info.offer}{' '}
        <a href={localizePath(path, target)} hrefLang={info.hreflang} onClick={dismissLanguageHint} className="font-semibold text-primary-ink underline">
          {info.switchTo}
        </a>
      </p>
      <button
        type="button"
        onClick={dismissLanguageHint}
        className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-ink-2 hover:bg-surface-2"
        aria-label={info.dismiss}
      >
        <X size={18} aria-hidden="true" />
      </button>
    </aside>
  );
}
