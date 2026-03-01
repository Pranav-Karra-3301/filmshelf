interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

// Small in-memory TTL+LRU cache for hot search paths.
export class TTLCache<T> {
  private readonly ttlMs: number;
  private readonly maxSize: number;
  private readonly map = new Map<string, CacheEntry<T>>();

  constructor(opts: { ttlMs: number; maxSize: number }) {
    this.ttlMs = opts.ttlMs;
    this.maxSize = opts.maxSize;
  }

  get(key: string): T | null {
    const entry = this.map.get(key);
    if (!entry) return null;

    if (Date.now() > entry.expiresAt) {
      this.map.delete(key);
      return null;
    }

    // LRU touch
    this.map.delete(key);
    this.map.set(key, entry);
    return entry.value;
  }

  set(key: string, value: T) {
    const now = Date.now();
    this.map.set(key, {
      value,
      expiresAt: now + this.ttlMs,
    });

    if (this.map.size <= this.maxSize) return;

    const oldestKey = this.map.keys().next().value as string | undefined;
    if (oldestKey) this.map.delete(oldestKey);
  }
}
