// Persistence behind one small interface (spec F5): LocalStorageAdapter in v1,
// so a future cloud sync is a new adapter, not a rewrite. The API is async on
// purpose — a network-backed adapter will need that.

export interface StorageAdapter {
  /** "local" survives reloads; "memory" is lost when the tab or app closes. */
  readonly kind: 'local' | 'memory';
  load<T>(key: string): Promise<T | null>;
  save<T>(key: string, value: T): Promise<void>;
  remove(key: string): Promise<void>;
}

export const STORAGE_PREFIX = 'miramakan:v1:';

export class LocalStorageAdapter implements StorageAdapter {
  readonly kind = 'local' as const;
  private readonly store: Storage;

  constructor(store: Storage) {
    this.store = store;
  }

  async load<T>(key: string): Promise<T | null> {
    const raw = this.store.getItem(STORAGE_PREFIX + key);
    if (raw === null) return null;
    try {
      return JSON.parse(raw) as T;
    } catch {
      return null; // corrupted value: behave as if nothing was saved
    }
  }

  async save<T>(key: string, value: T): Promise<void> {
    this.store.setItem(STORAGE_PREFIX + key, JSON.stringify(value));
  }

  async remove(key: string): Promise<void> {
    this.store.removeItem(STORAGE_PREFIX + key);
  }
}

export class MemoryStorageAdapter implements StorageAdapter {
  readonly kind = 'memory' as const;
  private readonly data = new Map<string, string>();

  constructor(seed: Record<string, unknown> = {}) {
    for (const [k, v] of Object.entries(seed)) this.data.set(k, JSON.stringify(v));
  }

  async load<T>(key: string): Promise<T | null> {
    const raw = this.data.get(key);
    return raw === undefined ? null : (JSON.parse(raw) as T);
  }

  async save<T>(key: string, value: T): Promise<void> {
    this.data.set(key, JSON.stringify(value));
  }

  async remove(key: string): Promise<void> {
    this.data.delete(key);
  }
}

function browserStorage(): Storage | null {
  // Reading window.localStorage itself throws in sandboxed iframes and some
  // private modes, so this must run inside the try below.
  return typeof window === 'undefined' ? null : window.localStorage;
}

/**
 * Picks localStorage when it really works (write + read-back probe) and falls
 * back to memory otherwise: Safari private mode, sandboxed iframes, disabled
 * storage, full quota.
 */
export function createStorage(getStore: () => Storage | null = browserStorage): StorageAdapter {
  try {
    const store = getStore();
    if (!store) return new MemoryStorageAdapter();
    const probe = `${STORAGE_PREFIX}__probe__`;
    store.setItem(probe, '1');
    const ok = store.getItem(probe) === '1';
    store.removeItem(probe);
    return ok ? new LocalStorageAdapter(store) : new MemoryStorageAdapter();
  } catch {
    return new MemoryStorageAdapter();
  }
}
