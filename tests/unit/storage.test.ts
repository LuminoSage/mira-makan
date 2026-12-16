import { describe, expect, it } from 'vitest';
import { sanitizePlaces } from '../../src/lib/places';
import { sanitizeSaved } from '../../src/lib/saved';
import { createStorage, LocalStorageAdapter, MemoryStorageAdapter, STORAGE_PREFIX } from '../../src/lib/storage';

class FakeStorage implements Storage {
  private data = new Map<string, string>();
  get length() {
    return this.data.size;
  }
  clear() {
    this.data.clear();
  }
  getItem(key: string) {
    return this.data.has(key) ? this.data.get(key)! : null;
  }
  key(i: number) {
    return [...this.data.keys()][i] ?? null;
  }
  removeItem(key: string) {
    this.data.delete(key);
  }
  setItem(key: string, value: string) {
    this.data.set(key, String(value));
  }
}

describe('StorageAdapter (acceptance §8.6)', () => {
  it('uses localStorage when it works, and data survives a "refresh" (new adapter, same store)', async () => {
    const store = new FakeStorage();
    const first = createStorage(() => store);
    expect(first.kind).toBe('local');
    await first.save('saved', { 'osm-node-1': { status: 'mau-coba' } });
    const afterRefresh = createStorage(() => store);
    expect(await afterRefresh.load('saved')).toEqual({ 'osm-node-1': { status: 'mau-coba' } });
    expect(store.getItem(`${STORAGE_PREFIX}saved`)).not.toBeNull();
  });

  it('falls back to memory when accessing storage throws (sandboxed iframe, private mode)', async () => {
    const adapter = createStorage(() => {
      throw new DOMException('denied', 'SecurityError');
    });
    expect(adapter).toBeInstanceOf(MemoryStorageAdapter);
    await adapter.save('x', 1);
    expect(await adapter.load('x')).toBe(1);
  });

  it('falls back to memory when writes fail (quota)', () => {
    const store = new FakeStorage();
    store.setItem = () => {
      throw new DOMException('full', 'QuotaExceededError');
    };
    expect(createStorage(() => store).kind).toBe('memory');
  });

  it('falls back to memory when there is no storage at all', () => {
    expect(createStorage(() => null).kind).toBe('memory');
  });

  it('treats a corrupted value as "nothing saved"', async () => {
    const store = new FakeStorage();
    store.setItem(`${STORAGE_PREFIX}saved`, '{not json');
    expect(await new LocalStorageAdapter(store).load('saved')).toBeNull();
  });
});

describe('sanitising what comes back from storage', () => {
  it('keeps well-formed saved entries and drops the rest', () => {
    const clean = sanitizeSaved({
      a: { status: 'mau-coba', name: 'A', rating: 9, note: 'ok' },
      b: { status: 'sudah-pernah', name: 'B', rating: 4 },
      c: { status: 'entah', name: 'C' },
      d: 'rusak',
    });
    expect(Object.keys(clean).sort()).toEqual(['a', 'b']);
    expect(clean.a.rating).toBeNull();
    expect(clean.b.rating).toBe(4);
  });

  it('drops custom places that are not valid "miranda" records', () => {
    expect(sanitizePlaces([{ venue: { id: 'x' } }, 'rusak', null])).toEqual([]);
    expect(sanitizePlaces('bukan array')).toEqual([]);
  });
});
