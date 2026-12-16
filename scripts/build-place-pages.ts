// Runs after `vite build` (part of `npm run build`). For every language:
// a static page for each curated place (dist/<lang>/tempat/<slug>.html; no
// prefix for Indonesian), the page listing them, and a copy of the app's
// index.html for each screen (/, /jelajahi, /peta, /tersimpan) whose head
// carries that screen's title, description and canonical address in that
// language; the languages other than Indonesian also get their own web
// manifest. Then the shared stylesheet and dist/sitemap.xml with every page's
// language versions. The hosting config serves them at /tempat,
// /en/tempat/<slug>, /jelajahi, /en/peta, …

import { createHash } from 'node:crypto';
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { DEFAULT_LOCALE, LOCALE_INFO, LOCALES, localePrefix, localizePath, type Locale } from '../src/i18n/locales';
import { en } from '../src/i18n/messages/en';
import { id, type Messages } from '../src/i18n/messages/id';
import { ja } from '../src/i18n/messages/ja';
import { ko } from '../src/i18n/messages/ko';
import { su } from '../src/i18n/messages/su';
import { zh } from '../src/i18n/messages/zh';
import type { VenueTranslations } from '../src/i18n/venueText';
import { PLACES_PATH, SITE_URL, pageMetaFor, placePath, placeSlug } from '../src/lib/seo';
import type { Venue } from '../src/lib/types';
import {
  languageVersions,
  pageCss,
  pageLocale,
  renderPlacePage,
  renderPlacesIndex,
  renderSitemap,
  type SitemapEntry,
} from './lib/place-pages';

const MESSAGES: Record<Locale, Messages> = { id, en, su, zh, ko, ja };

const venues = JSON.parse(await readFile('src/data/venues.json', 'utf8')) as Venue[];
const curated = venues.filter((v) => v.source === 'kurasi');

const slugs = new Set<string>();
for (const v of curated) {
  const slug = placeSlug(v.id);
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) throw new Error(`${v.id}: slug "${slug}" is not URL-safe`);
  if (slugs.has(slug)) throw new Error(`duplicate place slug "${slug}"`);
  slugs.add(slug);
}

async function translations(locale: Locale): Promise<VenueTranslations> {
  if (locale === DEFAULT_LOCALE) return {};
  return JSON.parse(await readFile(`src/i18n/data/${locale}.json`, 'utf8')) as VenueTranslations;
}

// Same self-hosted Latin fonts as the app (hashed names from this build).
const assets = await readdir('dist/assets');
const font = (pattern: RegExp) => {
  const file = assets.find((a) => pattern.test(a));
  if (!file) throw new Error(`font ${pattern} not found in dist/assets; run vite build first`);
  return `/assets/${file}`;
};
const css = pageCss({
  sans: font(/^plus-jakarta-sans-latin-wght-normal-[\w-]+\.woff2$/),
  display: font(/^fredoka-latin-wght-normal-[\w-]+\.woff2$/),
});
// Content-hashed name, so the long cache on /assets/* stays safe.
const cssFile = `assets/tempat-${createHash('sha256').update(css).digest('hex').slice(0, 10)}.css`;
await writeFile(`dist/${cssFile}`, css);
const pageAssets = { css: `/${cssFile}` };

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Replaces exactly one match, so a changed index.html fails the build instead of shipping half-translated. */
function replaceOnce(html: string, pattern: RegExp, replacement: string): string {
  const matches = html.match(new RegExp(pattern.source, `${pattern.flags.replace('g', '')}g`));
  if (matches?.length !== 1) throw new Error(`index.html: expected one match for ${pattern}, found ${matches?.length ?? 0}`);
  return html.replace(pattern, replacement);
}

/** The app's index.html for another language: its head speaks that language; the app itself is the same. */
function localizedIndex(html: string, locale: Locale, t: Messages): string {
  const self = `${SITE_URL}${localizePath('/', locale)}`;
  const data = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        '@id': `${SITE_URL}/#website`,
        name: 'Mira Makan',
        url: `${SITE_URL}/`,
        inLanguage: LOCALES.map((l) => LOCALE_INFO[l].htmlLang),
      },
      {
        '@type': 'WebApplication',
        name: 'Mira Makan',
        url: self,
        applicationCategory: 'LifestyleApplication',
        operatingSystem: 'iOS, Android, Windows, macOS',
        browserRequirements: 'Requires JavaScript',
        inLanguage: LOCALE_INFO[locale].htmlLang,
        isAccessibleForFree: true,
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'IDR' },
        description: t.seo.appDescription,
      },
    ],
  };
  let out = html;
  out = replaceOnce(out, /<html lang="id">/, `<html lang="${LOCALE_INFO[locale].htmlLang}">`);
  out = replaceOnce(out, /<meta property="og:locale" content="[^"]*" \/>/, `<meta property="og:locale" content="${LOCALE_INFO[locale].ogLocale}" />`);
  out = replaceOnce(out, /<meta property="og:image:alt" content="[^"]*" \/>/, `<meta property="og:image:alt" content="${esc(t.seo.ogImageAlt)}" />`);
  out = replaceOnce(out, /<noscript>[^<]*<\/noscript>/, `<noscript>${esc(t.seo.noscript)}</noscript>`);
  out = replaceOnce(out, /<link rel="manifest" href="\/manifest\.webmanifest" \/>/, `<link rel="manifest" href="${localizePath('/manifest.webmanifest', locale)}" />`);
  out = replaceOnce(
    out,
    /<script type="application\/ld\+json">[\s\S]*?<\/script>/,
    `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`,
  );
  // The language's own text and place translations (the "en-….js" chunks) load
  // alongside the app instead of after it.
  const own = assets.filter((a) => new RegExp(`^${locale}-[\\w-]+\\.js$`).test(a));
  if (own.length !== 2) throw new Error(`expected two ${locale} chunks in dist/assets, found ${own.length}`);
  const preload = own.map((a) => `<link rel="modulepreload" crossorigin href="/assets/${a}">`).join('\n    ');
  return replaceOnce(out, /<\/head>/, `    ${preload}\n  </head>`);
}

/** The screens that get their own copy of index.html; the add and edit screens share Tersimpan's. */
const SCREENS = ['/', '/jelajahi', '/peta', '/tersimpan'];

/**
 * One screen's copy of a language's index.html. Its head names the screen
 * (title, description, canonical address, the same screen in every language),
 * or keeps a personal screen out of search results, before any JavaScript
 * runs; from then on the app's usePageMeta keeps it in step.
 */
function screenIndex(html: string, screen: string, locale: Locale, t: Messages): string {
  const meta = pageMetaFor(screen, t.seo);
  const self = `${SITE_URL}${localizePath(meta.path, locale)}`;
  const links = meta.noindex
    ? ['<meta name="robots" content="noindex" />']
    : [
        `<link rel="canonical" href="${self}" />`,
        ...languageVersions(meta.path).map((a) => `<link rel="alternate" hreflang="${a.hreflang}" href="${SITE_URL}${a.path}" />`),
      ];
  let out = html;
  out = replaceOnce(out, /<title>[^<]*<\/title>/, `<title>${esc(meta.title)}</title>`);
  out = replaceOnce(
    out,
    /<meta name="description" content="[^"]*" \/>/,
    [`<meta name="description" content="${esc(meta.description)}" />`, ...links].join('\n    '),
  );
  out = replaceOnce(out, /<meta property="og:title" content="[^"]*" \/>/, `<meta property="og:title" content="${esc(meta.title)}" />`);
  out = replaceOnce(out, /<meta property="og:description" content="[^"]*" \/>/, `<meta property="og:description" content="${esc(meta.description)}" />`);
  return replaceOnce(out, /<meta property="og:url" content="[^"]*" \/>/, `<meta property="og:url" content="${self}" />`);
}

const indexHtml = await readFile('dist/index.html', 'utf8');
// The Indonesian home page is rewritten in place below, so a second run would stack its links.
if (indexHtml.includes('rel="canonical"')) throw new Error('dist/index.html already has its links; run vite build first');
const manifest = JSON.parse(await readFile('dist/manifest.webmanifest', 'utf8')) as Record<string, unknown>;

for (const locale of LOCALES) {
  const t = MESSAGES[locale];
  const ctx = pageLocale(locale, t, await translations(locale));
  const dir = `dist${localePrefix(locale)}`;
  await mkdir(`${dir}/tempat`, { recursive: true });
  for (const v of curated) {
    await writeFile(`${dir}/tempat/${placeSlug(v.id)}.html`, renderPlacePage(v, curated, pageAssets, ctx));
  }
  await writeFile(`${dir}${PLACES_PATH}.html`, renderPlacesIndex(curated, pageAssets, ctx));

  const appIndex = locale === DEFAULT_LOCALE ? indexHtml : localizedIndex(indexHtml, locale, t);
  for (const screen of SCREENS) {
    await writeFile(`${dir}/${screen === '/' ? 'index' : screen.slice(1)}.html`, screenIndex(appIndex, screen, locale, t));
  }

  if (locale !== DEFAULT_LOCALE) {
    // Installed from /en/, the app opens at /en/ (same app: the id stays "/").
    const own = { ...manifest, lang: LOCALE_INFO[locale].htmlLang, description: t.seo.manifestDescription, start_url: `${localePrefix(locale)}/` };
    await writeFile(`${dir}/manifest.webmanifest`, `${JSON.stringify(own, null, 2)}\n`);
  }
}

const newest = curated.map((v) => v.checkedAt ?? '').sort().at(-1);
const pages: Array<{ path: string; lastmod?: string }> = [
  { path: '/' },
  { path: '/jelajahi' },
  { path: '/peta' },
  { path: PLACES_PATH, lastmod: newest || undefined },
  ...curated.map((v) => ({ path: placePath(v.id), lastmod: v.checkedAt })),
];
const entries: SitemapEntry[] = pages.flatMap((page) =>
  LOCALES.map((l) => ({ path: localizePath(page.path, l), lastmod: page.lastmod, alternates: languageVersions(page.path) })),
);
await writeFile('dist/sitemap.xml', renderSitemap(entries));

console.log(
  `Place pages: ${curated.length} + list page and ${SCREENS.length} app screens in ${LOCALES.length} languages, ${cssFile}, sitemap with ${entries.length} URLs.`,
);
