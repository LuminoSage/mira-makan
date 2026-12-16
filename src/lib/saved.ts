// Her wishlist / tried log (spec F5). Stored per device through the StorageAdapter.

export type SavedStatus = 'mau-coba' | 'sudah-pernah';
export type Rating = 1 | 2 | 3 | 4 | 5;

export interface SavedEntry {
  status: SavedStatus;
  /** Only meaningful for "sudah-pernah". */
  rating: Rating | null;
  note: string;
  /** Snapshot of the name, so the entry still reads well if a later dataset drops the venue. */
  name: string;
  savedAt: string;
  updatedAt: string;
}

export type SavedMap = Record<string, SavedEntry>;

export const NOTE_MAX = 280;

const isRating = (x: unknown): x is Rating => x === 1 || x === 2 || x === 3 || x === 4 || x === 5;

/** Keeps only well-formed entries; anything else from storage is dropped silently. */
export function sanitizeSaved(raw: unknown): SavedMap {
  const out: SavedMap = {};
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return out;
  for (const [id, value] of Object.entries(raw as Record<string, unknown>)) {
    if (typeof value !== 'object' || value === null) continue;
    const e = value as Record<string, unknown>;
    if (e.status !== 'mau-coba' && e.status !== 'sudah-pernah') continue;
    if (typeof e.name !== 'string' || !e.name.trim()) continue;
    out[id] = {
      status: e.status,
      rating: isRating(e.rating) ? e.rating : null,
      note: typeof e.note === 'string' ? e.note.slice(0, NOTE_MAX) : '',
      name: e.name,
      savedAt: typeof e.savedAt === 'string' ? e.savedAt : new Date(0).toISOString(),
      updatedAt: typeof e.updatedAt === 'string' ? e.updatedAt : new Date(0).toISOString(),
    };
  }
  return out;
}

export function countByStatus(saved: SavedMap): Record<SavedStatus, number> {
  const counts: Record<SavedStatus, number> = { 'mau-coba': 0, 'sudah-pernah': 0 };
  for (const e of Object.values(saved)) counts[e.status]++;
  return counts;
}
