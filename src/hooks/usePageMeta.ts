// Keeps the tab title, meta description, canonical link, language alternates
// and robots tag in step with the current screen. Each screen's HTML already
// arrives with its own (scripts/build-place-pages.ts); this keeps them right
// on every move between screens, so each screen can be listed on its own, in
// each language.

import { useEffect } from 'react';
import { LOCALE_INFO, LOCALES, localizePath, type Locale } from '../i18n/locales';
import { SITE_URL, type PageMeta } from '../lib/seo';

function headElement<T extends HTMLElement>(selector: string, create: () => T): T {
  const found = document.head.querySelector<T>(selector);
  if (found) return found;
  const el = create();
  document.head.append(el);
  return el;
}

function newMeta(name: string): HTMLMetaElement {
  const m = document.createElement('meta');
  m.name = name;
  return m;
}

function alternate(hreflang: string, href: string): HTMLLinkElement {
  const l = document.createElement('link');
  l.rel = 'alternate';
  l.hreflang = hreflang;
  l.href = href;
  return l;
}

export function usePageMeta({ title, description, path, noindex = false }: PageMeta, locale: Locale) {
  useEffect(() => {
    document.title = title;
    headElement('meta[name="description"]', () => newMeta('description')).content = description;

    const robots = document.head.querySelector<HTMLMetaElement>('meta[name="robots"]');
    const canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    document.head.querySelectorAll('link[rel="alternate"][hreflang]').forEach((l) => l.remove());
    if (noindex) {
      headElement('meta[name="robots"]', () => newMeta('robots')).content = 'noindex';
      canonical?.remove();
    } else {
      robots?.remove();
      headElement('link[rel="canonical"]', () => {
        const l = document.createElement('link');
        l.rel = 'canonical';
        return l;
      }).href = SITE_URL + localizePath(path, locale);
      // The same screen in every language; English for anyone whose language isn't offered.
      document.head.append(
        ...LOCALES.map((l) => alternate(LOCALE_INFO[l].hreflang, SITE_URL + localizePath(path, l))),
        alternate('x-default', SITE_URL + localizePath(path, 'en')),
      );
    }
  }, [title, description, path, noindex, locale]);
}
