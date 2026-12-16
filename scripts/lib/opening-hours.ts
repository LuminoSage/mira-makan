// Translates the common subset of OSM `opening_hours` into short Indonesian
// text ("Setiap hari 09.00–21.00"). Anything outside that subset — free text,
// sunrise/sunset, open-ended "+", month or week selectors, overlapping rules,
// suspicious spans — returns "unsupported", so the app falls back to
// "Cek jam buka di Maps" instead of showing a guess.
// Reference: https://wiki.openstreetmap.org/wiki/Key:opening_hours

export type OpeningHoursResult =
  | { kind: 'ok'; text: string }
  | { kind: 'closed' }
  | { kind: 'unsupported'; reason: string };

const DAYS = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'] as const;
type Day = (typeof DAYS)[number];
const DAY_ID: Record<Day, string> = {
  Mo: 'Sen',
  Tu: 'Sel',
  We: 'Rab',
  Th: 'Kam',
  Fr: 'Jum',
  Sa: 'Sab',
  Su: 'Min',
};
const HOLIDAY_ID: Record<string, string> = { PH: 'libur nasional', SH: 'libur sekolah' };
const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6];

const unsupported = (reason: string): OpeningHoursResult => ({ kind: 'unsupported', reason });

interface ParsedRule {
  /** Day indexes (0 = Mo) named by the weekday selector; null = no weekday selector. */
  days: number[] | null;
  dayLabel: string | null;
  holidays: string[];
  /** Time spans already formatted ("09.00–21.00"), or ["24/7"]. null when the rule only closes. */
  times: string[] | null;
  closed: boolean;
}

function parseSelector(sel: string): { days: number[]; labels: string[]; holidays: string[] } | null {
  const days: number[] = [];
  const labels: string[] = [];
  const holidays: string[] = [];
  for (const raw of sel.split(',')) {
    const item = raw.trim();
    if (HOLIDAY_ID[item]) {
      holidays.push(item);
      continue;
    }
    const range = /^(Mo|Tu|We|Th|Fr|Sa|Su)(?:-(Mo|Tu|We|Th|Fr|Sa|Su))?$/.exec(item);
    if (!range) return null;
    const start = DAYS.indexOf(range[1] as Day);
    if (!range[2]) {
      days.push(start);
      labels.push(DAY_ID[DAYS[start]]);
      continue;
    }
    const end = DAYS.indexOf(range[2] as Day);
    for (let i = start; ; i = (i + 1) % 7) {
      days.push(i);
      if (i === end) break;
    }
    labels.push(`${DAY_ID[DAYS[start]]}–${DAY_ID[DAYS[end]]}`);
  }
  return { days, labels, holidays };
}

function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

function parseTimes(text: string): string[] | null {
  const spans: string[] = [];
  for (const raw of text.split(',')) {
    const m = /^([01]\d|2[0-4]):([0-5]\d)-([01]\d|2[0-4]):([0-5]\d)$/.exec(raw.trim());
    if (!m) return null;
    const from = `${m[1]}:${m[2]}`;
    const to = `${m[3]}:${m[4]}`;
    if (toMinutes(from) > 24 * 60 || toMinutes(to) > 24 * 60) return null;
    let length = toMinutes(to) - toMinutes(from);
    if (length <= 0) length += 24 * 60; // runs past midnight, e.g. 19:00-02:00
    // Spans under an hour are almost always mapping slips (09:00-09:30 meant
    // 21:30). Refuse rather than show something likely wrong.
    if (length < 60) return null;
    spans.push(`${from.replace(':', '.')}–${to.replace(':', '.')}`);
  }
  return spans;
}

function parseRule(rule: string): ParsedRule | null {
  // A trailing quoted comment is informational ("Public Holiday", "Last order").
  let text = rule.replace(/\s*"[^"]*"\s*$/, '').trim();
  if (text.includes('"')) return null;

  let closed = false;
  const modifier = /(?:^|\s)(open|off|closed)$/.exec(text);
  if (modifier) {
    closed = modifier[1] !== 'open';
    text = text.slice(0, modifier.index).trim();
  }
  if (text === '') {
    return closed ? { days: null, dayLabel: null, holidays: [], times: null, closed } : null;
  }
  if (text === '24/7') {
    return { days: ALL_DAYS, dayLabel: null, holidays: [], times: ['24/7'], closed };
  }

  // The selector is everything before the first digit; the rest is time spans.
  const firstDigit = text.search(/\d/);
  const selText = (firstDigit === -1 ? text : text.slice(0, firstDigit)).trim();
  const timeText = firstDigit === -1 ? '' : text.slice(firstDigit).trim();

  let days: number[] | null = null;
  let dayLabel: string | null = null;
  let holidays: string[] = [];
  if (selText) {
    const sel = parseSelector(selText);
    if (!sel) return null;
    if (sel.days.length) {
      days = sel.days;
      dayLabel = new Set(sel.days).size === 7 ? 'Setiap hari' : sel.labels.join(', ');
    }
    holidays = sel.holidays;
  }

  let times: string[] | null = null;
  if (timeText) {
    times = parseTimes(timeText);
    if (!times) return null;
  } else if (!closed) {
    return null; // a bare selector says nothing usable
  }
  return { days, dayLabel, holidays, times, closed };
}

function capitalize(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export function translateOpeningHours(raw: string | undefined | null): OpeningHoursResult {
  const value = (raw ?? '').trim();
  if (!value) return unsupported('kosong');
  if (value.includes('||')) return unsupported('aturan cadangan (||)');

  const rules = value
    .split(';')
    .map((r) => r.trim())
    .filter(Boolean);
  const parsed: ParsedRule[] = [];
  for (const rule of rules) {
    const r = parseRule(rule);
    if (!r) return unsupported(`aturan tidak dikenali: ${rule}`);
    parsed.push(r);
  }

  // Whole-venue closure: "24/7 closed", "closed", "off".
  if (parsed.length === 1 && parsed[0].closed && parsed[0].holidays.length === 0) {
    const only = parsed[0];
    if (only.days === null || new Set(only.days).size === 7) return { kind: 'closed' };
  }

  // In OSM semantics a later rule for the same weekday replaces the earlier
  // one, which here is usually a mapping mistake. Refuse instead of guessing.
  const seen = new Set<number>();
  for (const r of parsed) {
    const covered = r.days ?? (r.holidays.length ? [] : ALL_DAYS);
    for (const d of covered) {
      if (seen.has(d)) return unsupported('aturan hari tumpang tindih');
      seen.add(d);
    }
  }

  const parts = parsed.map((r) => {
    if (r.times?.[0] === '24/7') return r.closed ? 'Tutup' : 'Buka 24 jam';
    const who = [
      r.dayLabel ?? (r.days === null && r.holidays.length === 0 ? 'Setiap hari' : null),
      ...r.holidays.map((h) => HOLIDAY_ID[h]),
    ]
      .filter(Boolean)
      .join(' & ');
    const when = r.closed ? 'tutup' : r.times!.join(', ');
    return capitalize(`${who} ${when}`.trim());
  });
  return { kind: 'ok', text: parts.join(' · ') };
}
