/** Lowercase, accent-free, punctuation-free form used for search and duplicate checks. */
export function normalizeName(s: string): string {
  return s
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/&/g, ' dan ')
    .replace(/['’`]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

/** True when every word of the query appears at the start of some word in the text. */
export function matchesQuery(text: string, query: string): boolean {
  const q = normalizeName(query);
  if (!q) return true;
  const words = normalizeName(text).split(' ');
  return q.split(' ').every((part) => words.some((w) => w.startsWith(part)));
}
