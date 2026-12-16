// The languages the app speaks and where each one lives. Indonesian is the
// original and sits at the root ("/jelajahi"); every other language has its
// own prefix ("/en/jelajahi"), so search engines can list each version.

export const LOCALES = ['id', 'en', 'su', 'zh', 'ko', 'ja'] as const;
export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: Locale = 'id';

export interface LocaleInfo {
  /** The language's own name, shown in the language menu. */
  name: string;
  /** <html lang>. */
  htmlLang: string;
  /** hreflang in alternate links and the sitemap. */
  hreflang: string;
  /** og:locale. */
  ogLocale: string;
  /** The suggestion shown on the Indonesian pages to a browser set to this language, in this language. */
  offer: string;
  switchTo: string;
  dismiss: string;
}

export const LOCALE_INFO: Record<Locale, LocaleInfo> = {
  id: {
    name: 'Bahasa Indonesia',
    htmlLang: 'id',
    hreflang: 'id',
    ogLocale: 'id_ID',
    offer: 'Mira Makan juga ada dalam Bahasa Indonesia.',
    switchTo: 'Pakai Bahasa Indonesia',
    dismiss: 'Tutup',
  },
  en: {
    name: 'English',
    htmlLang: 'en',
    hreflang: 'en',
    ogLocale: 'en_US',
    offer: 'Mira Makan is also available in English.',
    switchTo: 'Switch to English',
    dismiss: 'Close',
  },
  su: {
    name: 'Basa Sunda',
    htmlLang: 'su',
    hreflang: 'su',
    ogLocale: 'su_ID',
    offer: 'Mira Makan ogé aya dina basa Sunda.',
    switchTo: 'Ganti ka basa Sunda',
    dismiss: 'Tutup',
  },
  zh: {
    name: '简体中文',
    htmlLang: 'zh-Hans',
    hreflang: 'zh-Hans',
    ogLocale: 'zh_CN',
    offer: 'Mira Makan 也有简体中文版。',
    switchTo: '切换到中文',
    dismiss: '关闭',
  },
  ko: {
    name: '한국어',
    htmlLang: 'ko',
    hreflang: 'ko',
    ogLocale: 'ko_KR',
    offer: 'Mira Makan을 한국어로도 볼 수 있어요.',
    switchTo: '한국어로 보기',
    dismiss: '닫기',
  },
  ja: {
    name: '日本語',
    htmlLang: 'ja',
    hreflang: 'ja',
    ogLocale: 'ja_JP',
    offer: 'Mira Makan は日本語でも使えます。',
    switchTo: '日本語で見る',
    dismiss: '閉じる',
  },
};

export function isLocale(value: string): value is Locale {
  return (LOCALES as readonly string[]).includes(value);
}

/** "" for Indonesian, "/en" for English, … */
export function localePrefix(locale: Locale): string {
  return locale === DEFAULT_LOCALE ? '' : `/${locale}`;
}

/** The language a path belongs to: "/en/peta" → "en", "/peta" → "id". */
export function localeFromPath(pathname: string): Locale {
  const first = pathname.split('/')[1] ?? '';
  return first !== DEFAULT_LOCALE && isLocale(first) ? first : DEFAULT_LOCALE;
}

/** The same path without its language prefix: "/en/peta" → "/peta", "/en" → "/". */
export function stripLocale(pathname: string): string {
  const locale = localeFromPath(pathname);
  if (locale === DEFAULT_LOCALE) return pathname || '/';
  return pathname.slice(locale.length + 1) || '/';
}

/** A root-relative path in another language: ("/peta", "en") → "/en/peta", ("/", "en") → "/en/". */
export function localizePath(path: string, locale: Locale): string {
  return localePrefix(locale) + path;
}

/**
 * The supported language a browser asks for first, if it isn't Indonesian
 * ("en-GB" → "en", "zh-TW" → "zh"). Used only to suggest a language, never to
 * redirect: search engines must always reach the Indonesian pages.
 */
export function suggestedLocale(languages: readonly string[]): Locale | null {
  for (const tag of languages) {
    const base = tag.toLowerCase().split('-')[0];
    if (base === 'id' || base === 'ms') return null; // Indonesian (and Malay readers) are already home
    if (isLocale(base)) return base;
  }
  return null;
}
