# Mira Makan

A mobile-first web app that helps Miranda (Telkom University, Bandung) decide where to eat, in Bahasa Indonesia first and also in English, Basa Sunda, Chinese, Korean and Japanese: a venue database (53 curated + 2,045 from OpenStreetMap), category filters, the "Laper apa hari ini?" roulette, a wishlist with ratings, bill splitting, and a Leaflet map. React + Vite + TypeScript + Tailwind; no backend, no accounts, no analytics. Her data stays in localStorage on her device.

## Commands

| What | Command |
| --- | --- |
| Install | `npm install` |
| Dev server | `npm run dev` (http://localhost:5173) |
| Production build | `npm run build` → `dist/` (the app, then the place pages and sitemap) |
| Preview the build | `npm run preview` (http://localhost:4173) |
| Unit tests (149) | `npm test` |
| End-to-end tests | `npx playwright install chromium webkit` once, then `npm run build && npm run test:e2e` |
| Lighthouse mobile audit | `npm run build && npm run lighthouse` (5 runs per screen, reports the median; reports in `lighthouse/`) |
| Everything | `npm run test:all` |
| Validate the dataset | `npm run data:validate` |
| Spot-check sources online | `npm run data:spotcheck -- --n 15` |
| Re-import from OSM | `npm run data:import` (fetch → build → validate) |
| Rebuild data offline | `npm run data:build` (from the saved snapshot in `data/raw/`) |
| Regenerate icons | `npm run icons` |

## Data pipeline (spec §6)

- `scripts/import-osm.ts fetch` queries Overpass and saves the raw responses in `data/raw/` (snapshot 2026-10-28T17:59Z, shown in the app as 29 Oktober 2026 WIB).
- `scripts/import-osm.ts build` is offline and deterministic: `data/raw/` + `data/curated/` → `src/data/venues.json`, `manifest.json`, `areas.json`, plus review files in `data/review/` (duplicate candidates, Tier 1 overrides, area notes, every excluded record with its reason).
- `scripts/validate-data.ts` checks the schema, re-derives every OSM coordinate from the raw snapshot, checks every curated pin against its Google Maps listing URL, checks the area rule and that manifest counts match.
- The mapping rules (what is imported, how jenis/masakan/rasa are derived, opening-hours translation) are in `scripts/lib/osm-mapping.ts` and `scripts/lib/opening-hours.ts`; coverage and area rules in `scripts/lib/config.ts`. Anything not stated by a tag stays unknown.

**Decisions (29 Oct 2026):** OSM areas come from map geometry (within 300 m of the named street; Dayeuhkolot, Bojongsoang and Buahbatu by kecamatan boundary; nearest street wins). Refinement: Buah Batu also includes the Jalan Buah Batu corridor, because most of that street lies outside Kecamatan Buahbatu. "Kota lain" is the catch-all for area null/kota-lain. Places marked "Sudah pernah" are hidden by default in Roulette, Jelajahi and Peta, with one shared toggle and a visible count. Curated coordinates use OSM when the venue exists there, otherwise the pin from its Google Maps listing. Sunda and Padang chips sit after Indonesia (the spec's grouping rule needs them selectable).

**Decisions (30 Oct 2026):** when an OSM place has no usable cuisine tag, a cuisine stated in its own name counts ("Praoe Seafood" → Seafood). A new "Fine dining" jenis chip, used only when a written source calls a place fine dining. The "India" cuisine chip is labelled "India & Pakistan". When filters match nothing, the empty state offers one-tap ways out, each showing how many places it brings back. Price bands: when no written source gives a per-person range, Google Maps' "price per person" (from visitors' reports; Google shows it only when signed in) is used, and failing that the main-course prices on the place's own menu. 43 of the 53 curated places now have a band (23 above Rp 70k, up from 1); DATA.md lists the 10 still unknown and why.

**Tier 1:** 21 of the 25 Appendix A leads verified on 29 Oct 2026 (listing + written source in each record's `_verifikasi`). Not shipped: Koffie Fabriek and Kedai Kopi No. 18 (no Google Maps listing; the only source looks unreliable), Ojju K-Food (every Bandung branch permanently closed), FATBOY's Burger Bar (no Bandung branch found). Several lead claims (e.g. "24 jam", "view sawah", "romantis") could not be verified and were left out. On 30 Oct 2026, two more batches were added, bringing the total to 53:
- 4 Pujasera stalls across from campus, from the official Telkom University canteen site.
- 28 restaurants: a few personal picks (Luxury Fusion, Fong Sheng, Ali Baba, both Winglok branches, Spice Affair) plus about five per cuisine (Chinese, Middle Eastern, Korean, Japanese, seafood, fine dining), from written guides and each checked against its live Google Maps listing.

DATA.md lists every candidate that didn't qualify and why (several guide picks have closed).

## Deploy (static hosting, HTTPS)

**Live:** https://mira-makan.netlify.app (Netlify, first deployed 30 Oct 2026; the five other languages went live on 2 Nov 2026).

- **Netlify:** `npm run build`, then `npx netlify-cli deploy --prod --no-build --dir dist --site mira-makan`. `netlify.toml` sets the SPA fallback, caching, the manifest's content type and the security headers.
  - New Netlify teams put new sites behind a team login (the site's "Visitor access" setting). This site is switched to public; a new site needs the same switch.
  - On free sites Netlify injects a "Powered by Netlify" badge script. The CSP blocks its inline code, so the badge stays hidden and never covers the tab bar; the browser console shows one CSP message for it. Keep `script-src 'self'` as it is.
  - To try a build before it goes live: `npx netlify-cli deploy --no-build --dir dist --site mira-makan --alias preview` puts it at https://preview--mira-makan.netlify.app (each run replaces the last) and leaves the main site alone. Netlify doesn't mark previews `noindex`, but every page's canonical link names the main site.
- **Vercel:** import the repo or run `npx vercel --prod`. `vercel.json` does the same.
- `public/robots.txt` lets search engines index the site (same as having no file, but valid). To keep it out of search results, change `Allow: /` to `Disallow: /`.

**Install on a phone** (no app store needed):

- **iPhone:** open the link in Safari → Share → Tambahkan ke Layar Utama (Add to Home Screen) → keep "Open as Web App" on → Tambah. The app shows this hint itself on iPhone.
- **Android:** open the link in Chrome → ⋮ menu → Install app (on some phones "Add to Home screen" → Install). It then opens full screen from the home screen and the app drawer.
- Saved places live on the phone where they were saved: the installed app and the browser tab keep separate copies.

## Search engines

- **Screens:** each app screen has its own title, description and canonical link (`src/lib/seo.ts`). The build gives every screen, in every language, its own copy of `index.html` with these already in its head (`/jelajahi` → `jelajahi.html`, `/en/peta` → `en/peta.html`), so search engines and link previews see them before any JavaScript runs; inside the app, `src/hooks/usePageMeta.ts` keeps them in step. Tersimpan and the add/edit screens are `noindex`. Until 2 Nov 2026 every screen shared the home page's head, and Google listed Explore under the home page's title.
- **Place pages:** `npm run build` also writes a plain-HTML page for each curated place in every language (`/tempat/<slug>`, `/en/tempat/<slug>`, …), a list page per language (`/tempat`, `/en/tempat`, …) and `sitemap.xml`, which lists every page in every language with its `hreflang` links (342 URLs; `scripts/build-place-pages.ts`, `scripts/lib/place-pages.ts`). They show only the checked facts, with Restaurant/Cafe structured data (address and city, pin, cuisine, price band and opening hours, each only when the record has it). Add or change a curated record and the next build updates them.
- **Link previews:** `index.html` carries Open Graph tags, `public/og-image.png` (rendered from `assets/og-image.svg` by `npm run icons`) and WebSite/WebApplication structured data.
- **Google Search Console:** the URL-prefix property `https://mira-makan.netlify.app/` was verified on 30 Oct 2026 with the `google-site-verification` meta tag in `index.html`. Keep that tag, or Search Console loses access. The sitemap was submitted the same day; by 31 Oct it showed "Success" with all 57 URLs, and the live test rendered the home page with all resources loaded. "Request indexing" has a small daily quota; the sitemap does the same job, only more slowly. Since 2 Nov 2026 the sitemap lists 342 URLs (every page in six languages). Search Console re-reads it on its own schedule; resubmitting it in the Sitemaps report can speed that up. A Google `site:` search on 2 Nov 2026 found 40 pages: 37 place pages plus Explore, Map and the list page, but not yet the home page or the other languages.

## Languages

Indonesian is the original and lives at the root (`/`, `/jelajahi`); English, Basa Sunda, Chinese (simplified), Korean and Japanese each have their own prefix (`/en/`, `/su/`, `/zh/`, `/ko/`, `/ja/`), so search engines can list every version. Miranda's own touches stay in every language ("Good evening, Mira", "Mira's places").

- **Text:** `src/i18n/messages/id.ts` holds every piece of app text and is the shape every other language follows; TypeScript fails the build if a language is missing anything. Each language is its own small chunk, loaded only on its pages. Numbers and dates follow the language ("2.098" / "2,098", "29 Oktober 2026" / "2026年10月29日").
- **Places:** names and addresses never change. The curated places' descriptions, signature dishes and price notes come from `src/i18n/data/<lang>.json`, translated from the checked Indonesian; opening hours are rebuilt from their parts (`src/lib/hours.ts`). DATA.md has the rules.
- **Choosing:** the language button (home screen; side rail on a wide screen) opens the same screen in another language. A browser set to a supported language sees a one-time suggestion on the Indonesian pages; nothing ever redirects, so search engines always reach every version.
- **Search engines:** each screen sets its canonical link and `hreflang` alternates (English is `x-default`). Every screen has its own `index.html` in each language (translated title, description, canonical and link preview), and each language has its own web manifest (installing from `/en/` opens in English) and place pages. The hosting rules for all of this are in `netlify.toml` and `vercel.json`.
- **Adding a language:** add it to `src/i18n/locales.ts`, write `src/i18n/messages/<lang>.ts` and `src/i18n/data/<lang>.json`, register both in `loadI18n` and `scripts/build-place-pages.ts`, and add its rules to the hosting config and the preview plugin in `vite.config.ts`. The unit tests then check it for completeness.
- The Sundanese, Chinese, Korean and Japanese wording was written carefully but not by native speakers; a native read-through is worth doing before promoting those versions.

## Status

Verified on 2 Nov 2026 (details in [QA.md](QA.md)):

- The type-check, all 149 unit tests and dataset validation pass (2,098 venues: 53 curated, 2,045 from OSM).
- The full Playwright suite passes: 170 passed, 46 skipped by design, covering every §8 acceptance criterion on a 375 px phone, the iPhone 17 Pro WebKit profile, and desktop Chromium and WebKit, plus the search metadata (each screen's own page head included), the place pages and the six languages.
- Not live yet: each screen's own page head and the spacing fix on the place pages (both 2 Nov 2026) go out with the next deploy. Until then they are on the preview, https://preview--mira-makan.netlify.app, checked the same day.
- Google's own tools (31 Oct 2026): Search Console's live test renders the home page with every resource loaded, and the Rich Results Test finds valid Breadcrumbs, Local business and Organisation data on the place pages. The only fields it still lists are optional ones the data doesn't have (phone, photo, postal code).
- Lighthouse mobile at default settings (30 Oct 2026, before the languages were added): performance 96–97 on the three main screens; accessibility, best practices and SEO 100.
- The live site (checked 2 Nov 2026, after the languages went live): all 342 sitemap pages load in their own language, every app route and web manifest works in all six, the security headers apply, map tiles load at phone size, and the app logs no console errors.

Still to do on real hardware: installing to an iPhone Home Screen and on an Android phone, safe areas, and the Safari keyboard check. QA.md has the checklist.

## Data credits

The 2,045 OpenStreetMap places, the streets and the area boundaries are © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) and available under the [Open Database License (ODbL)](https://opendatacommons.org/licenses/odbl/). They are in `data/raw/` (the snapshot) and in the files built from it: `src/data/venues.json`, `src/data/areas.json` and `data/review/`. The app's map uses OpenStreetMap's tiles and shows the same credit.
