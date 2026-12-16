// A venue's own words in the reader's language. Names and addresses stay as
// they are. The curated places' description, signature dish and price note
// come from the translation files (src/i18n/data/<lang>.json, translated from
// the checked Indonesian text); opening hours are rebuilt from their parts.
// Anything without a translation is shown in the original Indonesian.

import { formatHours, parseJamBuka } from '../lib/hours';
import type { Venue } from '../lib/types';
import type { Locale } from './locales';
import type { Messages } from './messages/id';

export interface VenueTranslation {
  deskripsi?: string;
  signature?: string;
  hargaTeks?: string;
}

/** Keyed by venue id. */
export type VenueTranslations = Record<string, VenueTranslation>;

export interface VenueText {
  deskripsi: (v: Venue) => string | null;
  signature: (v: Venue) => string | null;
  hargaTeks: (v: Venue) => string | null;
  jamBuka: (v: Venue) => string | null;
}

export function venueText(locale: Locale, t: Messages, translations: VenueTranslations): VenueText {
  const tr = (v: Venue) => translations[v.id];
  return {
    deskripsi: (v) => tr(v)?.deskripsi ?? v.deskripsi ?? null,
    signature: (v) => tr(v)?.signature ?? v.signature ?? null,
    hargaTeks: (v) => tr(v)?.hargaTeks ?? v.hargaTeks ?? null,
    jamBuka: (v) => {
      if (!v.jamBuka || locale === 'id') return v.jamBuka ?? null;
      const parsed = parseJamBuka(v.jamBuka);
      return parsed ? formatHours(parsed, t.hours) : v.jamBuka;
    },
  };
}
