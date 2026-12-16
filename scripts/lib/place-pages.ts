// Static pages for the curated places, the page that lists them, and the
// sitemap, in every language the app speaks. They are plain HTML (no
// JavaScript), so any search engine or link preview can read them. Pure
// functions; scripts/build-place-pages.ts writes the files. Like the app, a
// page shows only what the record states and says "belum diketahui" otherwise.

import { LOCALE_INFO, LOCALES, localizePath, type Locale } from '../../src/i18n/locales';
import { id, type Messages } from '../../src/i18n/messages/id';
import { venueText, type VenueText, type VenueTranslations } from '../../src/i18n/venueText';
import { haversineMeters } from '../../src/lib/geo';
import { openingHoursSpec } from '../../src/lib/hours';
import { googleMapsDirectionsUrl } from '../../src/lib/maps';
import { PLACES_PATH, SITE_URL, placePath } from '../../src/lib/seo';
import { AREA, type Jenis, type Venue } from '../../src/lib/types';

export { openingHoursSpec };

export interface PageAssets {
  /** Stylesheet URL (written by the build script). */
  css: string;
}

/** The language a page is written in, with the venues' own words in that language. */
export interface PageLocale {
  locale: Locale;
  t: Messages;
  text: VenueText;
}

export function pageLocale(locale: Locale, t: Messages, translations: VenueTranslations): PageLocale {
  return { locale, t, text: venueText(locale, t, translations) };
}

const ID: PageLocale = pageLocale('id', id, {});

export interface SitemapEntry {
  path: string;
  lastmod?: string;
  /** The same page in every language, this one included. */
  alternates?: Alternate[];
}

export interface Alternate {
  hreflang: string;
  path: string;
}

/** A page's versions in every language, plus English for anyone whose language isn't offered. */
export function languageVersions(path: string): Alternate[] {
  return [
    ...LOCALES.map((l) => ({ hreflang: LOCALE_INFO[l].hreflang, path: localizePath(path, l) })),
    { hreflang: 'x-default', path: localizePath(path, 'en') },
  ];
}

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

/** JSON for a <script type="application/ld+json"> block; "<" is escaped so the data can't end the tag. */
const jsonLd = (data: unknown) => JSON.stringify(data).replace(/</g, '\\u003c');

// schema.org types; a food court, a snack stall or a dessert shop is a FoodEstablishment.
const SCHEMA_TYPE: Record<Jenis, string> = {
  kafe: 'CafeOrCoffeeShop',
  restoran: 'Restaurant',
  'fine-dining': 'Restaurant',
  warung: 'Restaurant',
  jajanan: 'FoodEstablishment',
  'kedai-hidangan-penutup': 'FoodEstablishment',
  bakery: 'Bakery',
  'food-court': 'FoodEstablishment',
};

// "…, Kota Bandung": the last part names the city or regency, which schema.org keeps apart.
function postalAddress(address: string) {
  const cut = address.lastIndexOf(', ');
  const locality = address.slice(cut + 2);
  const hasLocality = cut !== -1 && /^(Kota |Kabupaten )?Bandung$/.test(locality);
  return {
    '@type': 'PostalAddress',
    streetAddress: hasLocality ? address.slice(0, cut) : address,
    addressLocality: hasLocality ? locality : undefined,
    addressRegion: 'Jawa Barat',
    addressCountry: 'ID',
  };
}

const areaName = (v: Venue, t: Messages) => (v.area && v.area !== 'kota-lain' ? t.labels.area[v.area] : 'Bandung');
const url = (path: string) => SITE_URL + path;

function hostname(u: string): string {
  try {
    return new URL(u).hostname.replace(/^www\./, '');
  } catch {
    return u;
  }
}

export function placeTitle(v: Venue, { t }: PageLocale = ID): string {
  return t.page.title(t.page.titleName(v.name));
}

/** One or more short sentences, at most 160 characters. */
export function placeDescription(v: Venue, { t, text }: PageLocale = ID): string {
  const kind = v.jenis ? t.page.kindLabel(t.labels.jenis[v.jenis]) : t.page.placeKind;
  const masakan = v.masakan.map((m) => t.labels.masakan[m]).join(t.page.masakanJoin);
  const sentences = [t.page.lead(v.name, kind, masakan, areaName(v, t))];
  if (v.harga !== null) sentences.push(t.page.price(v.harga));
  const jam = text.jamBuka(v);
  if (jam) sentences.push(t.page.hours(jam));
  const signature = text.signature(v);
  if (signature) sentences.push(t.page.signatureSentence(signature));
  let out = sentences[0];
  for (const s of sentences.slice(1)) {
    // Chinese and Japanese sentences run on without a space.
    const sep = /[。！？]$/.test(out) ? '' : ' ';
    if (out.length + sep.length + s.length > 160) break;
    out += sep + s;
  }
  return out;
}

interface HeadOptions {
  title: string;
  description: string;
  path: string;
  css: string;
  data: unknown;
  locale: Locale;
}

function head(o: HeadOptions): string {
  const own = localizePath(o.path, o.locale);
  const alternates = languageVersions(o.path)
    .map((a) => `<link rel="alternate" hreflang="${a.hreflang}" href="${url(a.path)}">`)
    .join('\n');
  return `<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(o.title)}</title>
<meta name="description" content="${esc(o.description)}">
<link rel="canonical" href="${url(own)}">
${alternates}
<meta name="color-scheme" content="light dark">
<meta name="theme-color" content="#FBF7F0" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#1E1714" media="(prefers-color-scheme: dark)">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="manifest" href="${localizePath('/manifest.webmanifest', o.locale)}">
<link rel="stylesheet" href="${esc(o.css)}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Mira Makan">
<meta property="og:locale" content="${LOCALE_INFO[o.locale].ogLocale}">
<meta property="og:title" content="${esc(o.title)}">
<meta property="og:description" content="${esc(o.description)}">
<meta property="og:url" content="${url(own)}">
<meta property="og:image" content="${url('/og-image.png')}">
<meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">${jsonLd(o.data)}</script>
</head>`;
}

const topBar = ({ locale, t }: PageLocale) =>
  `<header class="top"><a class="brand" href="${localizePath('/', locale)}"><img src="/icon-192.png" alt="" width="32" height="32">Mira Makan</a> <a class="btn small" href="${localizePath('/', locale)}">${esc(t.page.openApp)}</a></header>`;

/** Links to this page in the other languages, each named in its own language. */
function languageLinks(path: string, current: Locale, t: Messages): string {
  const links = LOCALES.map((l) => {
    const info = LOCALE_INFO[l];
    return l === current
      ? `<span lang="${info.htmlLang}" aria-current="true">${esc(info.name)}</span>`
      : `<a href="${localizePath(path, l)}" hreflang="${info.hreflang}" lang="${info.htmlLang}">${esc(info.name)}</a>`;
  }).join(' · ');
  return `<nav class="langs" aria-label="${esc(t.page.languages)}">${esc(t.page.languages)}: ${links}</nav>`;
}

function footer(path: string, { locale, t }: PageLocale): string {
  const p = (to: string) => localizePath(to, locale);
  return `<footer>${esc(t.page.footer)} © <a href="https://www.openstreetmap.org/copyright" rel="noopener">OpenStreetMap contributors</a> ${esc(t.page.footerEnd)}<br><a href="${p(PLACES_PATH)}">${esc(t.page.footerAll)}</a> · <a href="${p('/jelajahi')}">${esc(t.page.footerExplore)}</a> · <a href="${p('/peta')}">${esc(t.page.footerMap)}</a>${languageLinks(path, locale, t)}</footer>`;
}

function fact(label: string, body: string): string {
  return `<div class="fact"><dt>${esc(label)}</dt><dd>${body}</dd></div>`;
}

// A note sits on its own line by CSS alone, so a space comes before it: search
// snippets and reader views read the bare text ("23.00 Dicek…", not "23.00Dicek…").
function hargaFact(v: Venue, { t, text }: PageLocale): string {
  const teks = text.hargaTeks(v);
  if (v.harga !== null) {
    const source = teks ? ` <span class="muted">${esc(t.page.sourceRange(teks))}</span>` : '';
    return `${esc(t.page.perPerson(t.labels.harga[v.harga]))}${source}`;
  }
  if (teks) return `${esc(teks)} <span class="muted">${esc(t.page.perPersonUnknown)}</span>`;
  return `<span class="unknown">${esc(t.page.unknown)}</span>`;
}

function jamFact(v: Venue, { t, text }: PageLocale): string {
  const maps = `<a href="${esc(v.googleMapsUrl)}" rel="noopener">${esc(t.page.checkInMaps)}</a>`;
  const jam = text.jamBuka(v);
  if (!jam) return `<span class="unknown">${esc(t.page.unknown)}.</span> ${maps}`;
  const dicek = v.checkedAt ? esc(t.page.checked(t.date(v.checkedAt))) : '';
  return `${esc(jam)} <span class="muted">${dicek}${maps}</span>`;
}

function listItem(v: Venue, { locale, t }: PageLocale): string {
  const bits = [
    v.jenis ? t.labels.jenis[v.jenis] : null,
    v.masakan.map((m) => t.labels.masakan[m]).join(t.listSep) || null,
    v.harga ? t.labels.harga[v.harga] : null,
  ]
    .filter(Boolean)
    .join(' · ');
  return `<li><a href="${localizePath(placePath(v.id), locale)}">${esc(v.name)} <span>${esc(bits)}</span></a></li>`;
}

/** The nearest other curated places, closest first. */
export function nearby(v: Venue, all: Venue[], count = 5): Venue[] {
  return all
    .filter((o) => o.id !== v.id)
    .map((o) => ({ o, d: haversineMeters([v.lat, v.lng], [o.lat, o.lng]) }))
    .sort((a, b) => a.d - b.d || a.o.name.localeCompare(b.o.name))
    .slice(0, count)
    .map((x) => x.o);
}

export function placeJsonLd(v: Venue, { locale, t, text }: PageLocale = ID) {
  const page = url(localizePath(placePath(v.id), locale));
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': v.jenis ? SCHEMA_TYPE[v.jenis] : 'FoodEstablishment',
        '@id': `${page}#tempat`,
        name: v.name,
        url: page,
        description: text.deskripsi(v) ?? undefined,
        address: v.address ? postalAddress(v.address) : undefined,
        geo: { '@type': 'GeoCoordinates', latitude: v.lat, longitude: v.lng },
        hasMap: v.googleMapsUrl,
        servesCuisine: v.masakan.length ? v.masakan.map((m) => t.labels.masakan[m]) : undefined,
        priceRange: v.harga !== null ? t.page.priceRange[v.harga] : undefined,
        openingHoursSpecification: openingHoursSpec(v.jamBuka),
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Mira Makan', item: url(localizePath('/', locale)) },
          { '@type': 'ListItem', position: 2, name: t.page.places, item: url(localizePath(PLACES_PATH, locale)) },
          { '@type': 'ListItem', position: 3, name: v.name, item: page },
        ],
      },
    ],
  };
}

export function renderPlacePage(v: Venue, all: Venue[], assets: PageAssets, ctx: PageLocale = ID): string {
  const { locale, t, text } = ctx;
  const p = (to: string) => localizePath(to, locale);
  const kind = [v.jenis ? t.labels.jenis[v.jenis] : null, v.masakan.map((m) => t.labels.masakan[m]).join(t.listSep) || null, areaName(v, t)]
    .filter(Boolean)
    .join(' · ');
  const signature = text.signature(v);
  const deskripsi = text.deskripsi(v);
  const facts = [
    signature ? fact(t.page.facts.signature, esc(signature)) : '',
    fact(t.page.facts.price, hargaFact(v, ctx)),
    fact(t.page.facts.hours, jamFact(v, ctx)),
    fact(t.page.facts.address, v.address ? esc(v.address) : `<span class="unknown">${esc(t.page.unknown)}</span>`),
    v.rasa.length ? fact(t.page.facts.rasa, esc(v.rasa.map((r) => t.labels.rasa[r]).join(t.listSep))) : '',
    v.cocok.length ? fact(t.page.facts.cocok, esc(v.cocok.map((c) => t.labels.cocok[c]).join(t.listSep))) : '',
  ].join('');
  const near = nearby(v, all);
  const sumber = v.sourceUrl
    ? `${esc(t.page.source)} <a href="${esc(v.sourceUrl)}" rel="noopener">${esc(hostname(v.sourceUrl))}</a>. `
    : '';
  const translated = t.detail.translated ? `${esc(t.detail.translated)} ` : '';
  const path = placePath(v.id);
  return `<!doctype html>
<html lang="${LOCALE_INFO[locale].htmlLang}">
${head({ title: placeTitle(v, ctx), description: placeDescription(v, ctx), path, css: assets.css, data: placeJsonLd(v, ctx), locale })}
<body>
<div class="wrap">
${topBar(ctx)}
<nav class="crumbs" aria-label="${esc(t.page.crumbs)}"><a href="${p('/')}">${esc(t.page.home)}</a> › <a href="${p(PLACES_PATH)}">${esc(t.page.places)}</a> › <span aria-current="page">${esc(v.name)}</span></nav>
<main>
<h1>${esc(v.name)}</h1>
<p class="sub">${esc(kind)}</p>
${deskripsi ? `<p class="lead">${esc(deskripsi)}</p>` : ''}
<dl class="card">${facts}</dl>
<div class="actions">
<a class="btn primary" href="${esc(v.googleMapsUrl)}" rel="noopener">${esc(t.page.openInMaps)}</a>
<a class="btn" href="${esc(googleMapsDirectionsUrl(v.lat, v.lng))}" rel="noopener">${esc(t.page.directions)}</a>
<a class="btn" href="${p(`/jelajahi?tempat=${encodeURIComponent(v.id)}`)}">${esc(t.page.openInApp)}</a>
</div>
<p class="note">${esc(t.page.curated(v.checkedAt ? t.date(v.checkedAt) : null))}${sumber}${translated}${esc(t.page.mayChange)}</p>
${near.length ? `<section><h2>${esc(t.page.nearby)}</h2><ul class="list">${near.map((o) => listItem(o, ctx)).join('')}</ul></section>` : ''}
</main>
${footer(path, ctx)}
</div>
</body>
</html>
`;
}

export function placesIndexTitle(count: number, { t }: PageLocale = ID): string {
  return t.page.indexTitle(count);
}

export function renderPlacesIndex(all: Venue[], assets: PageAssets, ctx: PageLocale = ID): string {
  const { locale, t } = ctx;
  const p = (to: string) => localizePath(to, locale);
  const dates = all.map((v) => v.checkedAt).filter((d): d is string => Boolean(d)).sort();
  const groups = AREA.map((area) => ({
    area,
    items: all.filter((v) => (v.area ?? 'kota-lain') === area).sort((a, b) => a.name.localeCompare(b.name, 'id')),
  })).filter((g) => g.items.length > 0);
  const title = placesIndexTitle(all.length, ctx);
  const data = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        '@id': `${url(p(PLACES_PATH))}#halaman`,
        name: title,
        url: url(p(PLACES_PATH)),
        inLanguage: LOCALE_INFO[locale].htmlLang,
        isPartOf: { '@id': `${url('/')}#website` },
        mainEntity: {
          '@type': 'ItemList',
          numberOfItems: all.length,
          itemListElement: groups
            .flatMap((g) => g.items)
            .map((v, i) => ({ '@type': 'ListItem', position: i + 1, url: url(p(placePath(v.id))), name: v.name })),
        },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Mira Makan', item: url(p('/')) },
          { '@type': 'ListItem', position: 2, name: t.page.places, item: url(p(PLACES_PATH)) },
        ],
      },
    ],
  };
  const period =
    dates.length && dates[0] !== dates[dates.length - 1]
      ? `${t.date(dates[0])}–${t.date(dates[dates.length - 1])}`
      : dates.length
        ? t.date(dates[0])
        : '';
  const explore = `<a href="${p('/jelajahi')}">${esc(t.page.indexExplore)}</a>`;
  const roulette = `<a href="${p('/')}">${esc(t.page.indexRoulette)}</a>`;
  return `<!doctype html>
<html lang="${LOCALE_INFO[locale].htmlLang}">
${head({ title, description: t.page.indexDescription(all.length), path: PLACES_PATH, css: assets.css, data, locale })}
<body>
<div class="wrap">
${topBar(ctx)}
<nav class="crumbs" aria-label="${esc(t.page.crumbs)}"><a href="${p('/')}">${esc(t.page.home)}</a> › <span aria-current="page">${esc(t.page.places)}</span></nav>
<main>
<h1>${esc(t.page.indexHeading)}</h1>
<p class="lead">${t.page.indexLead(all.length, esc(period), explore, roulette)}</p>
${groups
  .map(
    (g) =>
      `<section><h2>${esc(g.area === 'kota-lain' ? t.page.otherAreas : t.labels.area[g.area])}</h2><ul class="list">${g.items.map((v) => listItem(v, ctx)).join('')}</ul></section>`,
  )
  .join('\n')}
</main>
${footer(PLACES_PATH, ctx)}
</div>
</body>
</html>
`;
}

export function renderSitemap(entries: SitemapEntry[]): string {
  const rows = entries
    .map((e) => {
      const links = (e.alternates ?? [])
        .map((a) => `<xhtml:link rel="alternate" hreflang="${a.hreflang}" href="${esc(url(a.path))}"/>`)
        .join('');
      return `  <url><loc>${esc(url(e.path))}</loc>${e.lastmod ? `<lastmod>${e.lastmod}</lastmod>` : ''}${links}</url>`;
    })
    .join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${rows}
</urlset>
`;
}

/** Stylesheet for the static pages: the app's colours and fonts, light and dark. */
export function pageCss(fonts: { sans: string; display: string }): string {
  return `@font-face{font-family:'Plus Jakarta Sans Variable';font-style:normal;font-display:swap;font-weight:200 800;src:url(${fonts.sans}) format('woff2')}
@font-face{font-family:'Fredoka Variable';font-style:normal;font-display:swap;font-weight:300 700;src:url(${fonts.display}) format('woff2')}
:root{color-scheme:light dark;--canvas:#fbf7f0;--surface:#fff;--surface-2:#f3ebdf;--ink:#3a2820;--ink-2:#6b5548;--primary:#c2502b;--primary-ink:#a8421f;--on-primary:#fff;--line:rgb(58 40 32/.12);--focus:#2f6fdb}
@media (prefers-color-scheme:dark){:root{--canvas:#1e1714;--surface:#2a201c;--surface-2:#362a25;--ink:#f6eee4;--ink-2:#cdbbab;--primary:#e8774f;--primary-ink:#ef8a62;--on-primary:#1e1714;--line:rgb(246 238 228/.13);--focus:#8ab4ff}}
*{box-sizing:border-box}
html{-webkit-text-size-adjust:100%}
body{margin:0;background:var(--canvas);color:var(--ink);font:16px/1.6 'Plus Jakarta Sans Variable',ui-sans-serif,system-ui,-apple-system,'Segoe UI',sans-serif}
.wrap{max-width:42rem;margin:0 auto;padding:calc(env(safe-area-inset-top) + .75rem) max(1rem,env(safe-area-inset-right)) calc(env(safe-area-inset-bottom) + 2.5rem) max(1rem,env(safe-area-inset-left))}
a{color:var(--primary-ink);text-underline-offset:2px}
a:focus-visible{outline:3px solid var(--focus);outline-offset:2px;border-radius:6px}
.top{display:flex;align-items:center;justify-content:space-between;gap:1rem;margin-bottom:.75rem}
.brand{display:inline-flex;align-items:center;gap:.5rem;min-height:44px;font-family:'Fredoka Variable','Plus Jakarta Sans Variable',system-ui,sans-serif;font-size:1.25rem;font-weight:600;color:var(--ink);text-decoration:none}
.brand img{border-radius:8px}
.crumbs{font-size:.875rem;color:var(--ink-2)}
h1,h2{font-family:'Fredoka Variable','Plus Jakarta Sans Variable',system-ui,sans-serif;font-weight:600;line-height:1.15}
h1{font-size:2rem;margin:.75rem 0 .25rem}
h2{font-size:1.3rem;margin:2rem 0 .75rem}
.sub{margin:0 0 1rem;color:var(--ink-2)}
.lead{font-size:1.0625rem}
.card{margin:1.25rem 0;padding:0 1.25rem;background:var(--surface);border:1px solid var(--line);border-radius:20px}
.fact{display:grid;grid-template-columns:8.5rem 1fr;gap:.75rem;padding:.8rem 0;border-top:1px solid var(--line)}
.fact:first-child{border-top:0}
dt{padding-top:.15rem;font-size:.75rem;font-weight:600;letter-spacing:.04em;text-transform:uppercase;color:var(--ink-2)}
dd{margin:0}
.muted{display:block;font-size:.875rem;color:var(--ink-2)}
.unknown{font-style:italic;color:var(--ink-2)}
.actions{display:flex;flex-wrap:wrap;gap:.5rem;margin:1.25rem 0}
.btn{display:inline-flex;align-items:center;justify-content:center;min-height:48px;padding:0 1.1rem;border:1px solid var(--line);border-radius:999px;background:var(--surface);color:var(--ink);font-weight:600;text-decoration:none}
.btn.primary{background:var(--primary);border-color:transparent;color:var(--on-primary)}
.btn.small{min-height:44px;font-size:.9375rem}
.note{padding:.75rem 1rem;border-radius:16px;background:var(--surface-2);font-size:.875rem;color:var(--ink-2)}
.list{display:grid;gap:.5rem;margin:0;padding:0;list-style:none}
.list a{display:block;min-height:44px;padding:.7rem 1rem;border:1px solid var(--line);border-radius:16px;background:var(--surface);color:var(--ink);font-weight:600;text-decoration:none}
.list a span{display:block;font-size:.875rem;font-weight:400;color:var(--ink-2)}
footer{margin-top:2.5rem;font-size:.8125rem;color:var(--ink-2)}
footer a{display:inline-block;padding:.35rem 0}
.langs{margin-top:.75rem}
.langs [aria-current]{font-weight:600;color:var(--ink)}
@media (max-width:30rem){.fact{grid-template-columns:1fr;gap:.1rem}h1{font-size:1.75rem}}
`;
}
