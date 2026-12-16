// Opening hours as the data writes them ("Sen–Jum 10.00–21.00 · Sab–Min
// 09.00–21.00", the output of scripts/lib/opening-hours.ts), read back into
// parts. The app shows them in any language from these parts, and the place
// pages describe them to search engines. Text in any other shape is never
// guessed at: parseJamBuka returns null and the original text is shown.

const HARI = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];
const SEMUA_HARI = [0, 1, 2, 3, 4, 5, 6];

export type Libur = 'nasional' | 'sekolah';

export interface HoursRule {
  /** Day ranges as written, [from, to] with 0 = Monday ("Sab–Kam" = [5, 3]). Empty for "Setiap hari" and holiday-only rules. */
  ranges: Array<[number, number]>;
  everyDay: boolean;
  holidays: Libur[];
  /** [opens, closes] as "HH:MM"; empty when closed. A closing time after midnight stays as written. */
  spans: Array<[string, string]>;
  closed: boolean;
}

export type ParsedHours = { kind: 'always' } | { kind: 'rules'; rules: HoursRule[] };

const SPANS = /^\d{2}\.\d{2}–\d{2}\.\d{2}(?:, \d{2}\.\d{2}–\d{2}\.\d{2})*$/;

function parseRange(item: string): [number, number] | null {
  const [from, to = from, ...rest] = item.split('–').map((d) => HARI.indexOf(d));
  return rest.length || from === -1 || to === -1 ? null : [from, to];
}

function parseRule(part: string): HoursRule | null {
  const m = /^(.+?) (tutup|\d.*)$/.exec(part);
  if (!m || (m[2] !== 'tutup' && !SPANS.test(m[2]))) return null;
  const rule: HoursRule = { ranges: [], everyDay: false, holidays: [], spans: [], closed: m[2] === 'tutup' };
  for (const who of m[1].split(' & ')) {
    const lower = who.toLowerCase();
    if (lower === 'setiap hari') rule.everyDay = true;
    else if (lower === 'libur nasional') rule.holidays.push('nasional');
    else if (lower === 'libur sekolah') rule.holidays.push('sekolah');
    else {
      for (const item of who.split(', ')) {
        const range = parseRange(item);
        if (!range) return null;
        rule.ranges.push(range);
      }
    }
  }
  if (!rule.closed) {
    rule.spans = m[2].split(', ').map((span) => span.split('–').map((t) => t.replace('.', ':')) as [string, string]);
  }
  return rule;
}

export function parseJamBuka(text: string | null | undefined): ParsedHours | null {
  if (!text) return null;
  if (text === 'Buka 24 jam') return { kind: 'always' };
  const rules: HoursRule[] = [];
  for (const part of text.split(' · ')) {
    const rule = parseRule(part);
    if (!rule) return null;
    rules.push(rule);
  }
  return { kind: 'rules', rules };
}

/** Days a rule covers, 0 = Monday. */
export function ruleDays(rule: HoursRule): number[] {
  if (rule.everyDay) return SEMUA_HARI;
  const days: number[] = [];
  for (const [from, to] of rule.ranges) {
    for (let i = from; ; i = (i + 1) % 7) {
      days.push(i);
      if (i === to) break;
    }
  }
  return days;
}

/** The words one language uses for hours. */
export interface HoursWords {
  /** Monday first. */
  days: readonly string[];
  everyDay: string;
  holidays: Record<Libur, string>;
  closed: string;
  always: string;
  /** Between hours and minutes: "10.00" or "10:00". */
  timeSep: string;
  /** Between the parts of who a rule is for ("Setiap hari & libur nasional"). */
  and: string;
  /** Between day ranges ("Sen–Jum, Min"). */
  list: string;
  /** Capitalise each rule, as Indonesian and English write it. */
  capitalize: boolean;
}

export function formatHours(parsed: ParsedHours, w: HoursWords): string {
  if (parsed.kind === 'always') return w.always;
  const time = (t: string) => t.replace(':', w.timeSep);
  return parsed.rules
    .map((r) => {
      const days = r.everyDay
        ? w.everyDay
        : r.ranges.map(([from, to]) => (from === to ? w.days[from] : `${w.days[from]}–${w.days[to]}`)).join(w.list);
      const who = [days, ...r.holidays.map((h) => w.holidays[h])].filter(Boolean).join(w.and);
      const when = r.closed ? w.closed : r.spans.map(([a, b]) => `${time(a)}–${time(b)}`).join(', ');
      const text = `${who} ${when}`;
      return w.capitalize ? text.charAt(0).toUpperCase() + text.slice(1) : text;
    })
    .join(' · ');
}

const DAY_OF_WEEK = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const JAM = /^([01]\d|2[0-3]):[0-5]\d$/;

const hoursSpec = (days: number[], opens: string, closes: string) => ({
  '@type': 'OpeningHoursSpecification',
  dayOfWeek: days.map((d) => DAY_OF_WEEK[d]),
  opens,
  closes,
});

/**
 * The hours as schema.org OpeningHoursSpecification, only when the text says
 * what happens on all seven days and names no holidays. Anything else gives
 * nothing, so the structured data never claims more than the page shows.
 * Days marked "tutup" are simply not listed.
 */
export function openingHoursSpec(jamBuka: string | null) {
  const parsed = parseJamBuka(jamBuka);
  if (!parsed) return undefined;
  if (parsed.kind === 'always') return [hoursSpec(SEMUA_HARI, '00:00', '23:59')]; // Google's way of saying "always open"
  const covered = new Set<number>();
  const specs: ReturnType<typeof hoursSpec>[] = [];
  for (const rule of parsed.rules) {
    if (rule.holidays.length) return undefined;
    const days = ruleDays(rule);
    for (const d of days) {
      if (covered.has(d)) return undefined;
      covered.add(d);
    }
    for (const [opens, closes] of rule.spans) {
      if (!JAM.test(opens) || !JAM.test(closes) || opens === closes) return undefined;
      specs.push(hoursSpec(days, opens, closes));
    }
  }
  return covered.size === 7 && specs.length ? specs : undefined;
}
