// Search-engine metadata in one place: the site address, each screen's title
// and description (in every language), and the addresses of the curated
// places' own pages. The app (usePageMeta) and the place-page build script
// both read it.

import { id, type Messages } from '../i18n/messages/id';

export const SITE_URL = 'https://mira-makan.netlify.app';

export interface PageMeta {
  title: string;
  description: string;
  /** Path of the canonical URL, without a language prefix. */
  path: string;
  /** Her saved list and her own places are personal, so they stay out of search results. */
  noindex?: boolean;
}

export function pageMetaFor(pathname: string, seo: Messages['seo'] = id.seo): PageMeta {
  if (pathname === '/jelajahi') return { ...seo.jelajahi, path: '/jelajahi' };
  if (pathname === '/peta') return { ...seo.peta, path: '/peta' };
  const tersimpan: PageMeta = { ...seo.tersimpan, path: '/tersimpan', noindex: true };
  if (pathname === '/tersimpan/tambah') return { ...tersimpan, title: seo.tambah, path: pathname };
  if (pathname.startsWith('/tersimpan/ubah/')) return { ...tersimpan, title: seo.ubah, path: pathname };
  if (pathname.startsWith('/tersimpan')) return tersimpan;
  return { ...seo.home, path: '/' };
}

export const HOME_META: PageMeta = pageMetaFor('/');

/** The list of curated places (a static page built after the app). */
export const PLACES_PATH = '/tempat';

/** "kurasi-braga-permai" → "braga-permai". */
export function placeSlug(id: string): string {
  return id.replace(/^kurasi-/, '');
}

/** Address of a curated place's own page. */
export function placePath(id: string): string {
  return `${PLACES_PATH}/${placeSlug(id)}`;
}
