// The app's language: decided once from the address (main.tsx), loaded before
// the first render, and read by every component through useT(). Indonesian
// ships in the main bundle; each other language is its own small chunk.

import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { DEFAULT_LOCALE, localizePath, type Locale } from './locales';
import { id, type Messages } from './messages/id';
import { venueText, type VenueText, type VenueTranslations } from './venueText';

export interface I18n {
  locale: Locale;
  t: Messages;
  translations: VenueTranslations;
}

const I18nContext = createContext<I18n>({ locale: DEFAULT_LOCALE, t: id, translations: {} });

export function I18nProvider({ value, children }: { value: I18n; children: ReactNode }) {
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export const useI18n = () => useContext(I18nContext);
export const useT = () => useContext(I18nContext).t;
export const useLocale = () => useContext(I18nContext).locale;

/** A root-relative link outside the app's router (static pages) in the current language. */
export function useLocalizedHref() {
  const locale = useLocale();
  return (path: string) => localizePath(path, locale);
}

export function useVenueText(): VenueText {
  const { locale, t, translations } = useI18n();
  return useMemo(() => venueText(locale, t, translations), [locale, t, translations]);
}

export async function loadI18n(locale: Locale): Promise<I18n> {
  const load = async (messages: Promise<Messages>, data: Promise<{ default: VenueTranslations }>) => {
    const [t, translations] = await Promise.all([messages, data]);
    return { locale, t, translations: translations.default };
  };
  switch (locale) {
    case 'en':
      return load(import('./messages/en').then((m) => m.en), import('./data/en.json'));
    case 'su':
      return load(import('./messages/su').then((m) => m.su), import('./data/su.json'));
    case 'zh':
      return load(import('./messages/zh').then((m) => m.zh), import('./data/zh.json'));
    case 'ko':
      return load(import('./messages/ko').then((m) => m.ko), import('./data/ko.json'));
    case 'ja':
      return load(import('./messages/ja').then((m) => m.ja), import('./data/ja.json'));
    default:
      return { locale: DEFAULT_LOCALE, t: id, translations: {} };
  }
}
