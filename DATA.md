# Data — sources, rules and verification

Everything the app shows about a place comes from `src/data/venues.json`, built by the pipeline in `scripts/`. Nothing is fetched at runtime and no API key is used. The rule throughout: **a field is filled only when a source states it**. Anything else stays `null`/`[]` and the app says "belum diketahui".

## Snapshot

| | |
| --- | --- |
| OSM data as of | 2026-10-28 17:59 UTC (shown in the app as 29 Oktober 2026, Bandung time) |
| Venues | **2,098** = 53 curated (Tier 1) + 2,045 OpenStreetMap (Tier 2) |
| Excluded | 42 without a name · 5 tagged closed (`24/7 closed …`) · 8 manual (7 school buildings mis-tagged `food_court`, 1 permanently closed) · 17 replaced by curated records |
| For review | 27 duplicate candidates · 17 Tier 1 overrides · 4 hand-set curated areas (see `data/review/`) |

The counts per jenis, masakan and area are in `src/data/manifest.json`. The validator and the unit tests check that they equal the real counts, and the app's "Tentang data" note reads them directly.

## Coverage

"Kota Bandung + the Telkom University corridor" is the union of three OSM admin boundaries' bounding boxes:

- Kota Bandung (`relation/13290062`)
- Kecamatan Dayeuhkolot (`relation/19172317`)
- Kecamatan Bojongsoang (`relation/19172316`)

That gives the box S −7.01416, W 107.54536, N −6.83685, E 107.73953. Like any box it also catches a little of the neighbouring regencies, and that's stated in the app.

The campus point (default map centre) is the centroid of OSM `way/557649490` "Telkom University": −6.973233, 107.630299. That matches the spec's rough −6.97, 107.63.

## What is imported from OSM

The Overpass query is stored in the manifest and in `data/raw/snapshot.json`:

- `amenity` = restaurant, cafe, fast_food, food_court, ice_cream (and the non-standard `amenity=bakery`)
- `shop` = bakery, pastry
- `shop=kiosk` **with** a `cuisine` tag: the local way food stalls get mapped in Bandung

Not imported: bars and pubs; `shop=coffee`, beverages, confectionery and tea, which are retail by definition. Many shops sell food but aren't places to sit and eat.

There is no `amenity=warung` in this data, as the spec warned. Warungs are mapped as restaurants (or cafes, for warkop), so they're recognised by **their own name**: "Warung …", "Waroeng", "Warteg", "Warkop", "Warmindo". That gives 90 warungs. Names starting "Angkringan" count as jajanan.

## Field rules (`scripts/lib/osm-mapping.ts`)

- **jenis**: cafe → kafe; restaurant and fast_food → restoran (OSM defines fast food as a kind of restaurant); food_court → food-court; ice_cream → kedai-hidangan-penutup; bakery/pastry → bakery; food kiosk → jajanan. A dessert first in `cuisine` (ice cream, cake, donut, …) → kedai-hidangan-penutup. The self-declared warung and angkringan names above override restoran and kafe.
  - **Fine dining** is a jenis added on 30 Oct 2026. OSM has no tag for it, so only curated records use it, and only when a written source calls the place fine dining.
- **masakan**: an explicit table from OSM `cuisine` values.
  - Sundanese → sunda; padang, minang, rendang → padang; western, burger, pizza, steak → barat; and so on.
  - `regional` → indonesia, because "the cuisine of this region" in Bandung is Indonesian. It is not specific enough to claim Sunda.
  - Generic values (chicken, noodle, asian, international, thai, …) stay unmapped.
  - **From the venue's own name** (since 30 Oct 2026): when the tag gives no masakan, a cuisine the name itself states is used. "Praoe Seafood" → seafood, "Sushi Tei" → jepang, "RM Padang Sederhana" → padang, "Sate Madura" → indonesia. The keyword list is in `MASAKAN_BY_NAME` (`scripts/lib/osm-mapping.ts`). Only words that name a cuisine or an unmistakable dish count, never brands. "Padang" needs a food word before it, because it also means "field" ("Padang Ilalang"). "Ikan" counts only as a dish ("ikan bakar"). This took the records without masakan from 1,696 to 1,479; the rest are shown honestly as unknown.
  - Raw values are kept in `osmCuisine`. Known ones are shown translated ("Info dari OpenStreetMap: ayam, mi") but never feed a filter.
- **rasa**: only what OSM can document.
  - kopi: coffee-shop cuisine, or "kopi/coffee" in the venue's own name.
  - manis: dessert cuisines or an ice-cream shop.
  - segar: juice or smoothie.
  - **pedas and gurih never come from OSM.** Only 4 venues are pedas, all curated, each with a source that names the spicy dish: Nasi Bancakan (sambal dadak), Ayam Gepuk Nuklir and Ayam Kremes Sambal Mangga (their sambal), Jalaseafood (spicy Padang sauce). Gurih likewise comes only from curated sources (2 venues).
- **cocok**: only `cepat`, for fast food. Every other "good for" tag needs a curated source.
- **harga**: OSM has no price data, so all OSM venues are "Harga belum diketahui".
- **jamBuka**: OSM `opening_hours` translated to short Indonesian ("Setiap hari 09.00–21.00") for the common syntax only (`scripts/lib/opening-hours.ts`).
  - Free text, sunrise/sunset, open ends, month rules and overlapping rules are rejected, and so are spans under an hour (almost always a mapping slip). The app then shows "Cek jam buka di Maps".
  - 366 venues have hours, labelled "menurut OpenStreetMap".
- **Location**:
  - A node → `point`.
  - A way → the area-weighted centroid of its outline: `building` if it's a building, otherwise `area`.
  - A relation → the centroid of its largest outer ring.
  - Anything that isn't a point shows "Lokasi perkiraan" in the detail.
- **Links**:
  - `sourceUrl` is the OSM element.
  - "Buka di Google Maps" searches name + address + "Bandung" (official Maps URLs format).
  - "Rute ke sini" uses the source-backed coordinates.

## Areas (decided on 29 Oct 2026)

OSM records don't carry area names, so area comes from the coordinates (`src/lib/areas.ts`). The same function runs for pins Mira drops herself.

1. **Street areas**: within **300 m** of the named street's OSM geometry; if two are in range, the nearest street wins.
   - Sukabirus: Jalan Sukabirus
   - Braga: Jalan Braga
   - Dago: Jalan Ir. H. Djuanda
   - Riau: Jalan L.L. RE. Martadinata
   - Cihampelas: Jalan Cihampelas
   - Setiabudhi: Jalan Dr. Setiabudi
   - Pasteur: Jalan Pasteur and Jalan Dr. Djunjunan
   - Buah Batu: Jalan Buah Batu. This refines the district rule, because most of the street people mean by "Buah Batu" lies outside Kecamatan Buahbatu.
2. **District areas**: inside the kecamatan boundary of Buahbatu, Dayeuhkolot or Bojongsoang.
3. **Otherwise** `null`. The "Kota lain" chip shows those together with curated records set to `kota-lain`.

Curated records use the same rule, with four documented exceptions set by hand to `dago`: Kopi Selasar Sunaryo, Cafe D'Pakar, Jung Chan Dining and Karbon. All four are in the Dago Pakar hills, beyond the corridor. `data/review/tier1-area-check.json` lists them. Curated records outside the named areas use `kota-lain` rather than null.

## Tier 1 (kurasi)

Each record in `data/curated/tier1.json` was checked on **29 or 30 Oct 2026** (its `checkedAt`):

- The venue's **Google Maps listing**: it exists and isn't closed; address; weekly hours; category.
- A **written source** where one could be found and actually mentioned the venue. Otherwise the listing itself (a Google place) is the source.
- **Coordinates**: from the matching OSM element when the venue is in OSM (same branch, within ~40 m of the listing), otherwise the pin from the listing. Pins are recorded as `user-pin`, like the spec's own example. The validator checks every pin against the coordinates in its listing URL.
- **Price band**: from a per-person range, using its midpoint (25–50k → band 2). An open-ended range ("Rp 250k+") counts by its lower bound. The text next to the band always names where the range came from. Sources, in this order:
  1. A written source's per-person range.
  2. Google Maps' "price per person", which Google builds from visitors' reports. Google hides it from signed-out visitors, so it was read while signed in to a Google account on 30 Oct 2026. Shown as "Rp 25–50k/orang (Google Maps)".
  3. When neither exists: the main-course prices on the place's own menu (rule added on 30 Oct 2026). That means its official site or web order, or a photo of its menu on the Maps listing taken in the last 18 months. Older photos are not used. A main course is a single-portion savoury dish. Drinks, desserts, sides, plain rice or noodles without a topping, and platters for several people don't count. Shown as "Menu utama Rp 80–270k (foto menu Okt 2026)".

  Dessert shops have no main course, so rule 3 leaves them without a band; Smulbits keeps its per-slice price as text only.
- **Description, signature dish and "cocok untuk"**: only facts the source states. Claims from Appendix A that no source confirmed ("24 jam", "view sawah", "romantis", "nugas", "cheesecake viral") were dropped.

Each record's `_verifikasi` holds the listing URL, the original lead and per-field notes. The build strips it.

| Lead (Appendix A) | Outcome | Coordinates | Source |
| --- | --- | --- | --- |
| Diagram Coffee & Space | shipped | listing pin | Telkom University thesis (same address) |
| Bento Kopi | shipped as the Telkom branch | listing pin | Maps listing (lead site unreachable) |
| Pancong Balap | shipped | listing pin | Maps listing |
| Kedai Sinai Adventure | shipped | listing pin | Telkom University canteen page |
| Kopi Laka Laka | shipped as the Telkom branch | listing pin | Maps listing (lead site no longer exists) |
| Koffie Fabriek | **not shipped**: no Maps listing; the only source gives no address and looks unreliable | — | — |
| Kedai Kopi No. 18 | **not shipped**: no listing by that name; same unreliable source | — | — |
| Kopi Selasar | shipped as Kopi Selasar Sunaryo (opens 10.00, not 24 h) | OSM node | Maps listing |
| Braga Permai | shipped | OSM way (building) | Liputan6 |
| Kopi Toko Djawa | shipped (Braga) | OSM node | Grab food blog |
| Angkringan Teteh | shipped | listing pin | Liputan6 |
| Ma'Uneh | shipped as Ma' Uneh Setiabudi; the lead's "Braga" and the article's Jl. Karapitan address don't exist on Maps | OSM node | Maps listing |
| Dago Panyawangan | shipped; a second OSM node 678 m away is replaced as a misplaced duplicate | OSM node | Liputan6 |
| Nasi Bancakan | shipped; the listing is now at Jl. Diponegoro 25, not the article's Jl. Trunojoyo 62 | listing pin | Grab food blog |
| The Stone Cafe | shipped | OSM node | Maps listing |
| Cafe D'Pakar | shipped | OSM node | Liputan6 |
| FATBOY's Burger Bar | **not shipped**: listings only in Malang and Singapore | — | — |
| Ojju K-Food | **not shipped**: every Bandung branch is permanently closed (its OSM node is excluded too) | — | — |
| The Deli Bakes | shipped (Pudak branch) | listing pin | JawaPos |
| Peach of Cake | shipped | listing pin | JawaPos + IDN Times |
| Sincere Homemade | shipped as Sincere Cafe – Paskal (listing links the official Instagram) | listing pin | IDN Times |
| Smulbits | shipped | listing pin | detikTravel |
| Doroti | shipped | listing pin | What's New Indonesia |
| Latteria Gelato | shipped (the lead's article didn't mention it) | listing pin | What's New Indonesia gelato guide |
| Bakeslane | shipped; the listing shows no hours | listing pin | What's New Indonesia |

That's 21 of the 25 leads.

**Added on 30 Oct 2026** to reach the spec's "~25–50", from the official Telkom University canteen site (`canteen.telkomuniversity.ac.id`). Its pages are usable as a source only when they are specific: the "Kantin Bundaran" pages are near-identical templates, while the Pujasera pages list real menus. The Pujasera is the row of food stalls across Jl. Telekomunikasi from campus, by the roundabout and Gate 2.

| Candidate (canteen page) | Outcome | Coordinates | Notes |
| --- | --- | --- | --- |
| Chicken Katsu'Na | shipped | listing pin | Listing address "Pujasera … Kios No. 27"; 124 reviews |
| Ayam Gepuk Nuklir | shipped | listing pin | Listing address "pujasera dekat gate 2"; 98 reviews |
| Ayam Kremes Sambal Mangga | shipped | listing pin | Listing in the same row, 66 m from the Pujasera's own listing; 21 reviews |
| Joseon Korean Chicken | shipped | listing pin | Listing in the same row; only 4 reviews, noted in the record |
| Tansoe Mapan (canteen blog, Jun 2026) | **not shipped**: the only listing is permanently closed, at a different street number | — | — |
| Kedai Teras Ambu | **not shipped**: the only listing has no reviews and sits 270 m away on another street | — | — |
| Baghdad Fried Chicken | **not shipped**: the page says Pujasera, but the listing found ("Baghdad Fried Chicken Sukabirus") is about 670 m away on Jl. Sukabirus and may be another outlet | — | — |
| Warung Babeh H. Haris, Kedai Delima, Warung Bu Roh, Masakan Padang Sumatera Priangan, Lamongan 88 | **not shipped**: no Google Maps listing | — | — |

The canteen pages show prices only in menu photos. Three of the four got a band from Google Maps' per-person range on 30 Oct 2026 (all "Rp 1–25.000"); Joseon Korean Chicken has none. Stalls inside the on-campus canteens (Ruang Riung, Gedung Manterawu, the dorms) were not checked one by one; they are candidates for a later round.

**Restaurants added on 30 Oct 2026**: a few personal picks, plus about five per cuisine (Chinese, Indian/Pakistani/Middle Eastern, Korean, Japanese, seafood, fine dining). Candidates came from written guides: What's New Indonesia's Bandung guides for Chinese (Jan 2026), Japanese (Aug 2026), seafood (Sep 2025), fine dining (Oct 2025), Korean (Oct 2024) and Indian (Oct 2024); Liputan6 for Middle Eastern (Feb 2025); and Kumparan's reader-written catalogue for one Korean place, labelled as such. Every candidate's Google Maps listing was opened on 30 Oct 2026, and the listing's current hours win over the guide's.

| Shipped (28) | Notes |
| --- | --- |
| Luxury Fusion Bandung | Personal pick. Its own site describes a restaurant, bar and lounge with fusion food; no source calls it fine dining, so it is Restoran |
| Fong Sheng Hongkong Bakmie (Paskal Hyper Square) | Personal pick (searched as "Fong Shen"); listing only |
| Ali Baba Restoran (Jl. Karapitan, by Buah Batu) | Personal pick; listed as a Pakistani restaurant; listing only |
| Winglok Hongkong Dimsum, Braga and Sukajadi | Personal pick; both branches, open 24 hours; Braga replaces its OSM node |
| Spice Affair | Personal pick; What's New Indonesia; replaces its OSM node |
| Santung Restaurant, 499 Restoran | Chinese (both halal per the guide) |
| Al Jazeerah Signature, Matbakhi Arabian Food | Middle Eastern |
| Korean House, Bornga, Kitchen Korea | Korean (Kitchen Korea from the Kumparan reader catalogue) |
| Nichi Izakaya, Midori, Saisan, RUI, Matsuri Jiro | Japanese |
| Parit 9 Seafood, Kepiting Chef Epi (Pasteur), HDL 293, Jalaseafood, Golden Bay | Seafood |
| Plataran Bandung, Jung Chan Dining, MMBS, Karbon, Braci | Fine dining: each called fine dining by the guide (Plataran and Jung Chan are also "Fine dining restaurant" on Google Maps) |

Eight of them were already in OSM within 40 m of their listing (Winglok Braga, Spice Affair, Bornga, Nichi Izakaya, Midori, Saisan, Parit 9, Golden Bay); they use the OSM coordinates and replace those elements.

| Not shipped | Why |
| --- | --- |
| Prabhu Curry House, SAGYE Resto & Cafe, Chung Gi Wa, Chagiya Korean BBQ | Listing says permanently closed (the guides were out of date) |
| Chingu Cafe | The guide's Sawunggaling branch is permanently closed, Buah Batu is temporarily closed, and the only open branch isn't the one described |
| Cha Yuen, Joongla | No listing of their own (inside hotels), so hours and status can't be checked |
| Kebuli Ijab Qabul | The article's Jl. Burangrang branch has no listing |

The cuisine chip "India" is now labelled "India & Pakistan", so the two are grouped together (Ali Baba is Pakistani).

That's 53 shipped: 21 Appendix A leads, 4 from the canteen site and 28 restaurants.

**Prices, 30 Oct 2026.** Only 4 curated places had a band, so "Di atas Rp 70k" showed The Deli Bakes alone. Instagram needs a login and TikTok's search didn't load, so prices were read from Google Maps while signed in to a Google account. Each of the 49 places without a band was checked (each record's `_verifikasi` notes the exact range or menu prices and the band arithmetic):

| Result | Places |
| --- | --- |
| Google Maps per-person range (31) | Diagram, Bento Kopi, Pancong Balap, Kopi Selasar Sunaryo, Angkringan Teteh, Dago Panyawangan, Cafe D'Pakar, Sincere Paskal, Doroti, Bakeslane, Chicken Katsu'Na, Ayam Gepuk Nuklir, Ayam Kremes Sambal Mangga, Luxury Fusion, Ali Baba, Winglok Braga, Spice Affair, Santung, 499, Kitchen Korea, Nichi Izakaya, Midori, RUI, Matsuri Jiro, Parit 9, Kepiting Chef Epi, Jalaseafood, Plataran, Jung Chan Dining, MMBS, Karbon |
| Own menu, main courses (8) | Matbakhi (official web order), Bornga (menu photo May 2025), Fong Sheng (Jul 2025), Winglok Sukajadi (Aug 2026), Braga Permai (Oct 2026), Braci (Jun 2026, prices before tax and service), Al Jazeerah (May 2026, only the maqlubah page is legible), The Stone Cafe (Jan 2026) |
| Still unknown (10) | Kedai Sinai, Joseon and Ma' Uneh: newest menu photo from 2024. Saisan and HDL 293: newest menu photos from Jul and Dec 2024; Saisan's own menu link is a Google Drive folder that couldn't be opened. Korean House: menu on Google Drive; its only recent photo is a placemat. Latteria Gelato: recent photos show drinks and toast, not gelato prices; its site lists none. Golden Bay: live seafood is priced by weight. Kopi Laka Laka: no menu on its listing. Smulbits: per-slice text only (see above). |

MMBS works on a pay-as-you-wish basis, so its text says so next to the range visitors report. Not used: GoFood (blocks scripted visitors), Matbakhi's ESB order page (bot check), Al Jazeerah's own menu link (404 and a certificate error), and guide articles that give only a "starting from" price.

**Merge rule:** a curated record replaces its OSM element (`osmId`), any element listed in `_gantikanOsm`, and any OSM record with a matching name within 100 m. Every replacement is logged in `data/review/tier1-overrides.json`.

## Translations (added 2 Nov 2026)

The app also speaks English, Basa Sunda, Chinese (simplified), Korean and Japanese. The data itself is never changed for them:

- **Names, addresses and the OSM attribution** stay exactly as recorded, in every language.
- **Curated text** (description, signature dish, price note) is translated from the checked Indonesian, one file per language: `src/i18n/data/<lang>.json`, keyed by venue id. A translation says what the Indonesian says and nothing more; a dish name keeps its original name, with a short explanation where it helps ("Poffertjes (mini Dutch pancakes)"). Price notes are translated by rule from their fixed shapes ("Rp 50–100k/orang (Google Maps)" → "Rp 50–100k/person (Google Maps)"); a note in any other shape stops the generator instead of being guessed.
- **Opening hours** are not translated as text: `src/lib/hours.ts` reads the Indonesian hours back into days and times and writes them in the reader's language. Every hours value in the dataset reads back exactly (unit test); anything that didn't would be shown in Indonesian rather than guessed.
- Each translated place says "translated from Indonesian" next to its source, and "Tentang data" says so too.
- A unit test fails when a curated place is missing a translation, has one for a field it doesn't have, or a price note still contains Indonesian words. When a new curated place is added, add its entry to each language file.
- The Sundanese, Chinese, Korean and Japanese wording was written carefully but not by native speakers; a native read-through is worth doing.

## Review files (`data/review/`)

- `duplicates.json`: same normalised name within 50 m, usually a node plus a building, or a building drawn in parts. **Flagged, never deleted**, as the spec requires. If one is a true duplicate, add it to `data/curated/osm-exclusions.json` with a reason, or fix it in OpenStreetMap.
- `tier1-overrides.json`, `tier1-area-check.json`, `excluded.json`: every override, hand-set area and exclusion, each with its reason.

## Checking and refreshing

- `npm run data:validate` checks the schema, re-derives **every OSM coordinate from the raw snapshot**, compares every curated pin with its listing URL, checks the area rule and the manifest counts, and lists duplicates. It exits with code 1 on any problem.
- `npm run data:spotcheck -- --n 15` checks random records against the live OSM API, or fetches the source URL for curated records.
- `npm run data:import` makes a new snapshot: fetch, build, validate. Re-check the review files afterwards. Curated records keep their `checkedAt` until someone re-verifies them.
- The Google Places API is not used. The spec allows it only with an API key and a check of Google's terms.

## Known gaps (stated honestly in the app)

- OSM is thin right around campus: Sukabirus has 16 places (7 of them curated), Dayeuhkolot 9 (2 curated), Bojongsoang 9. Her own places ("Tambah tempat favoritmu") are the intended way to fill this gap.
- Most OSM venues have no cuisine, price or hours, so cuisine and budget filters lean on the curated set. 43 of the 53 curated places have a price band (5 below Rp 30k, 15 at Rp 30–70k, 23 above Rp 70k); no OSM place has one. "Sertakan yang harga belum diketahui" brings the rest back.
- Google Maps' per-person ranges are visitors' estimates and menu prices change, so bands are a guide. Each card names the source, and menu-based prices also give the photo's month.
- "India & Pakistan" has 2 venues, both curated (Spice Affair and Ali Baba). Every restaurant in Bandung can't be checked by hand; places outside the curated set come from OSM, and Mira can add her own.
