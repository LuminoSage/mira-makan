// Small helpers the language files share. Written by hand (not Intl) so the
// output is identical in Safari, Chrome and Node, like lib/format.ts.

/** 1240 → "1,240" (or "1.240"); integers only. */
export function groupDigits(n: number, sep: string): string {
  const sign = n < 0 ? '-' : '';
  return sign + String(Math.trunc(Math.abs(n))).replace(/\B(?=(\d{3})+(?!\d))/g, sep);
}

/** "2026-10-28…" → [2026, 10, 28]; null when it isn't a date. */
export function isoParts(iso: string): [number, number, number] | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  if (!m) return null;
  const month = Number(m[2]);
  if (month < 1 || month > 12) return null;
  return [Number(m[1]), month, Number(m[3])];
}
