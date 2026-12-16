# QA notes

How each acceptance criterion (spec §8) is verified, and what is left for a real device.

**Emulated vs real.** The automated suite runs in Playwright on Windows:

- **phone-375**: Chromium at 375×812 with touch, the narrow-screen baseline.
- **iphone-17-pro-webkit**: Playwright's own iPhone 17 Pro profile (WebKit, its reported CSS viewport 402×681, iPhone user agent). This is **emulated WebKit, not Safari on an iPhone**.
- **desktop-chromium** and **desktop-webkit** at 1280×800 (WebKit standing in for Mac Safari, also emulated).

Map tiles are stubbed in tests so the suite never loads OSM's tile servers.

## Results

Latest run: 2 Nov 2026, on the production build (`npm run build`), on a Windows 11 laptop, after the five new languages were added. They went live the same day, and the live site was checked again afterwards. Later that day each screen got its own copy of the app page and the place pages' notes got a space before them; the test results below include both changes, which are not live yet (they are on the preview deploy, checked the same day). Lighthouse is from 30 Oct 2026, before the languages; the start-up code has grown by about 20 KB uncompressed since (the Indonesian text now sits in one shared chunk; each other language is its own chunk, loaded only on its pages).

| Check | Command | Result |
| --- | --- | --- |
| Type-check | `npm run typecheck` | Passes |
| Unit tests | `npm test` | 149 of 149 pass |
| Dataset | `npm run data:validate` | "Data valid ✓": 2,098 venues (53 curated, 2,045 OSM). Every OSM coordinate is re-derived from the raw snapshot, and every curated pin matches its Google Maps listing. |
| Live spot-check | `npm run data:spotcheck -- --n 15` | 15 of 15 sampled records resolve on OpenStreetMap and match |
| Curated sources | checked 30 Oct 2026 | 23 distinct written sources: 17 answer a scripted request with HTTP 200; 6 refuse scripts (HTTP 403) but were read normally (5 Telkom University canteen pages, 1 Kumparan page). The other 10 records use their Google Maps listing as the source. |
| Curated prices | read 30 Oct 2026 | 39 new bands: 31 from Google Maps' per-person range, 8 from the main courses on the place's own menu. Each record's `_verifikasi` quotes the range or menu prices and the midpoint. 43 of 53 curated places now have a band. |
| End-to-end | `npm run test:e2e` | 170 passed, 46 skipped by design, 0 failed, 0 flaky (54 tests × 4 projects = 216) |
| Screen pages | `e2e/seo.spec.ts` | With JavaScript off, every screen in every language already has its own title, description, canonical, `og:url` and seven `hreflang` links; Tersimpan and its add screen arrive `noindex`. Once the app runs, those links are replaced, not doubled, and leaving Tersimpan lifts its `noindex`. `tests/unit/i18n.test.ts` checks that no note on a place page runs into the words before it ("23.00 Dicek…"). |
| Languages | `tests/unit/i18n.test.ts`, `e2e/i18n.spec.ts` | Every text exists and reads cleanly in all six languages; every hours value in the data reads back exactly; all 53 curated places are translated field for field; each language serves its app, list page and place pages with its own `lang`, canonical and seven `hreflang` links; the language menu keeps the screen; a browser set to English is offered English once and is never redirected. |
| Lighthouse mobile | `npm run lighthouse` | All three screens ≥ 90 (table below) |
| Live site | https://mira-makan.netlify.app, 2 Nov 2026, after the languages went live | All 342 sitemap URLs return 200 in their own language; every place and list page's canonical is its own address, with seven `hreflang` links. App routes return the app in every language (deep links too; `/en` redirects to `/en/`), each linking its own manifest. All six manifests are served as `application/manifest+json` and start in their own language. CSP, Referrer-Policy, Permissions-Policy, HSTS and nosniff headers apply; hashed assets, the language chunks included, cache for a year. At 375 px: the English home, the language menu (English to Japanese), the Japanese map with tiles and markers, the unchanged Indonesian home, the one-time English suggestion for an English-language browser (no redirect), and a Korean place page. The only console message is Netlify's injected badge script, blocked by the CSP on purpose, once per page load. |
| Preview deploy | https://preview--mira-makan.netlify.app, 2 Nov 2026, the build above with both changes; the main site unchanged | All 342 sitemap URLs return 200 in their own language, each with its canonical naming the main site's address and seven `hreflang` links; no place or list page runs text together. Home, Jelajahi and Peta return their own title, canonical and `og:url` in all six languages (`/jelajahi?masakan=sunda` too); Tersimpan or its add screen, in each of the six languages, returns `noindex` with no canonical. At 375 px the app runs on Home, Jelajahi, the English map and the Japanese Tersimpan, keeps one canonical and seven `hreflang` links after start-up, and a place page's "Buka di Mira Makan" opens that place in the app. No console messages at all. Netlify sends no `X-Robots-Tag` there, so the canonical links are what keep search engines on the main site. |
| Google's view | Search Console live test of `/`; Rich Results Test of `/tempat/braga-permai` and `/tempat/karbon-dago-pakar`, 31 Oct 2026 | The home page can be indexed: Google's screenshot shows the app, every resource loads, and the only console message is the Netlify badge script blocked by the CSP. Both place pages have valid Breadcrumbs, Local business and Organisation items, and Google reads the hours as written (Karbon: Wed, Thu and Sun 17:00–01:00, Fri–Sat 17:00–02:00, closed Mon–Tue). Still listed as optional: phone, photo and postal code, which the data doesn't have, and cuisine where it is unknown. |

The 46 skips are tests that only apply to some projects: the 320–1920 px width sweep runs once (desktop Chromium); the 44 px touch-target check runs on the phones and the two split-view checks on the desktops; axe colour contrast runs on the two Chromium projects; the keyboard check runs on desktop Chromium, because Safari only tabs to links with a system setting (manual step below); the six search-metadata and place-page checks (`e2e/seo.spec.ts`) and four of the five language checks (`e2e/i18n.spec.ts`) run on desktop Chromium, since they test head tags and plain HTML; the language-menu check runs on all four.

**Lighthouse mobile**, default settings (simulated slow 4G, 4× CPU slowdown), median of 5 runs per screen:

| Screen | Performance | Accessibility | Best practices | SEO |
| --- | --- | --- | --- | --- |
| Beranda `/` | 97 (runs 94–99) | 100 | 100 | 100 |
| Jelajahi `/jelajahi` | 96 (runs 92–99) | 100 | 100 | 100 |
| Tersimpan `/tersimpan` | 97 (runs 91–100) | 100 | 100 | 100 |

Two caveats when reading these:

- Lighthouse warns that this laptop's CPU is slower than it expects (benchmarkIndex 881–1,263 in these runs). Its [throttling guide](https://github.com/GoogleChrome/lighthouse/blob/main/docs/throttling.md#cpu-throttling) calibrates the default 4× slowdown for a 1,500–2,000 desktop, so on this machine the scores are on the strict side. `LH_CPU=2 npm run lighthouse` applies the guide's suggestion for a machine like this one.
- OneDrive was syncing the project folder throughout (about a fifth of the CPU), so single runs swing by 10–20 points. That is why each screen runs five times. For an independent number, run [PageSpeed Insights](https://pagespeed.web.dev/) on the deployed HTTPS URL.

What keeps it fast, for whoever changes the app next: the dataset is a static asset fetched once the app has rendered, already sorted by the pipeline, so nothing big is sorted on the phone; React renders the first screen as a transition (short tasks instead of one long one); the list renders 12 places at a time; the map, venue detail and add-place form load on demand; the two fonts are self-hosted and preloaded.

## Acceptance matrix

| § | Criterion | How it's checked |
| --- | --- | --- |
| 8.1 | Indonesian UI copy; venue names and OSM attribution untouched | Indonesian is still the default at the root; the five other languages (added 2 Nov 2026) are opt-in at their own addresses, with names, addresses and attribution untouched (`e2e/i18n.spec.ts`). `e2e/app.spec.ts`: every visible text, label, placeholder and title on all Indonesian screens is scanned for English UI words. Venue names, the attribution, toasts and the spec-mandated install hint (which quotes iOS's "Share" / "Open as Web App") are excluded. `tests/unit/copy.test.ts`: every spec string is present verbatim. |
| 8.2 | Every venue traceable; no invented coordinates; manifest = rendered totals | `npm run data:validate` re-derives each OSM coordinate from the raw snapshot and checks each curated pin against its listing URL. `npm run data:spotcheck` checks random records live. `tests/unit/dataset.test.ts` checks counts against the manifest. `e2e/jelajahi.spec.ts` checks the rendered total. `e2e/peta.spec.ts` checks markers sit exactly at the record's lat/lng. |
| 8.3 | Pedas+Indonesia, India empty state, unknown cuisine never under a cuisine filter, Sunda/Padang ⊂ Indonesia, budget rule + toggle | `tests/unit/venues.test.ts` (fixtures) and `tests/unit/dataset.test.ts` (real data). `e2e/jelajahi.spec.ts` covers the empty state and the budget toggle counts. |
| 8.4 | Roulette: chips, zero, one ("Hanya satu tempat yang cocok nih."), no repeat with ≥2, tried excluded + toggle | `tests/unit/venues.test.ts` (500 spins, no repeat). `e2e/roulette.spec.ts` uses filter combinations computed from the real data. |
| 8.5 | Markers at source lat/lng, tap → card, filters synced, denied geolocation → campus, Google Maps link, attribution | `e2e/peta.spec.ts` (denied and granted geolocation, offline notice). Google Maps opening on a real phone: **manual**. |
| 8.6 | Persistence works; storage unavailable → memory + one-time notice, no crash | `e2e/persistence.spec.ts`: refresh, ratings/notes, `localStorage` throwing, and a real sandboxed iframe. `tests/unit/storage.test.ts`. |
| 8.7 | 100.003/3 → 33.335 + 33.334 + 33.334; inline errors; dot separators | `tests/unit/split.test.ts` (plus 2,000 random splits) and `e2e/bagi-tagihan.spec.ts`. |
| 8.8 | Add place: name + pin required; pin = coordinates; appears in Jelajahi and Roulette | `tests/unit/places.test.ts` and `e2e/add-place.spec.ts`. |
| 8.9 | Large lists render progressively, no silent truncation | `e2e/jelajahi.spec.ts` checks the counter ("Menampilkan N dari 2.098") and that more load on scroll. |
| 8.10 | 375–402 px: no horizontal scroll, 44 pt targets, safe areas; inputs ≥16 px; Lighthouse ≥ 90; reduced motion; dark mode | `e2e/responsive.spec.ts` sweeps 320–1920 px, checks touch targets, input sizes, reduced motion, dark/light and axe contrast. `npm run lighthouse`. Safe-area insets can't be emulated: **manual**. |
| 8.11 | Mac: split view only when both panes fit, no horizontal scroll, hover/keyboard | `e2e/responsive.spec.ts` (split at 1280, tabs at 900 and at 500 px tall) and `e2e/app.spec.ts` (skip link, focus ring in Chromium). Safari keyboard: **manual**. |
| 8.12 | "Mau coba" always confirmed (confetti, or toast + badge with reduced motion); illustrated empty states; no emoji | `e2e/responsive.spec.ts` covers both motion modes. `e2e/app.spec.ts` and `tests/unit/copy.test.ts` check for emoji. |
| 8.13 | Install flow on a real iPhone; in-app hint | Hint: `e2e/app.spec.ts` (iPhone profile only; dismissal persists). Install itself: **manual**. |

## Real-device checklist (to do on her phone / Mac)

Deploy first (see README). Home-screen apps need HTTPS.

**iPhone (Safari, iOS 26)**
1. Open the site. The "Pasang di iPhone-mu" hint shows; tap "Oke, ngerti" and it stays gone.
2. Share → Tambahkan ke Layar Utama, keep "Open as Web App" on. The icon is Cabe on a plate, named "Mira Makan".
3. Launch from the Home Screen. It opens full screen with no Safari bars. The clock and battery are readable: on terracotta in light mode, on espresso in dark mode. The bottom tabs sit clear of the home indicator, and nothing hides behind the notch in landscape.
4. Peta → "Dekat saya": allow once (blue dot appears), then deny in Settings (falls back to campus with a message).
5. "Buka di Google Maps" opens the Google Maps app (or Maps website) at the right place. "Rute ke sini" starts directions.
6. Tap into the search and Bagi Tagihan fields: no zoom-in on focus. Pinch-zoom still works.
7. Settings → Accessibility → Motion → Reduce Motion on: the roulette lands without shuffling, "Mau coba" shows the toast and tab badge, no confetti.
8. Languages: on Beranda, tap the language button (top right) → English. The same screen opens at /en/ in English; Japanese and Chinese text use the phone's own fonts. Add /en/ to the Home Screen: the app opens in English.
9. Save something in the Home Screen app, then open the site in a Safari tab. It is **not** there, because storage is separate, exactly as the "Tentang data" note says. In a Private tab, the "Penyimpanan tidak tersedia" notice may appear and the app still works.

**Android (Chrome)**
1. Open the site → ⋮ menu → Install app. The icon is Cabe on a plate, named "Mira Makan".
2. Launch it from the home screen. It opens full screen with no address bar, and the bottom tabs sit clear of the gesture bar.
3. Peta → "Dekat saya": allow location (blue dot), then deny it in the site settings (falls back to campus with a message).
4. "Buka di Google Maps" opens the Google Maps app at the right place.

**Mac (Safari first, then Chrome)**
1. Wide window: list and map side by side. Narrow the window below ~1024 px: phone layout with tabs, never a horizontal scrollbar.
2. Keyboard: in Safari, turn on Settings → Advanced → "Press Tab to highlight each item" (or use Option+Tab). Tab reaches "Langsung ke konten" first, then the navigation, with a visible focus ring.
3. Hover states on cards and buttons.
