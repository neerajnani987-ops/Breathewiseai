/**
 * In-Memory Coordinate Grid LRU Cache with TTL, Request Deduplication,
 * and Freshness Metadata Tracking.
 *
 * Coordinates are rounded to ~1.1km resolution (2 decimal places)
 * to avoid duplicate API calls for nearby atmospheric queries.
 */

export interface CacheEntry<T> {
  data: T;
  expiresAt: number;
  createdAt: number;
}

export interface CacheLookupResult<T> {
  data: T | null;
  isHit: boolean;
  ageSeconds: number;
  cachedAt?: string;
}

export interface CacheStats {
  hits: number;
  misses: number;
  dedupedCount: number;
  size: number;
  maxSize: number;
}

export class MemoryCache {
  private cache = new Map<string, CacheEntry<any>>();
  private inflight = new Map<string, Promise<any>>();
  private readonly maxSize: number;

  private hits = 0;
  private misses = 0;
  private dedupedCount = 0;

  constructor(maxSize: number = 300) {
    this.maxSize = maxSize;
  }

  public get<T>(key: string): T | null {
    const result = this.getWithMetadata<T>(key);
    return result.data;
  }

  public getWithMetadata<T>(key: string): CacheLookupResult<T> {
    const entry = this.cache.get(key);
    if (!entry) {
      this.misses += 1;
      return { data: null, isHit: false, ageSeconds: 0 };
    }

    const now = Date.now();
    if (now > entry.expiresAt) {
      this.cache.delete(key);
      this.misses += 1;
      return { data: null, isHit: false, ageSeconds: 0 };
    }

    this.hits += 1;
    const ageSeconds = Math.round((now - entry.createdAt) / 1000);
    return {
      data: entry.data as T,
      isHit: true,
      ageSeconds,
      cachedAt: new Date(entry.createdAt).toISOString(),
    };
  }

  public set<T>(key: string, data: T, ttlSeconds: number): void {
    // If cache exceeds maximum size, evict oldest entries (FIFO/LRU hybrid)
    if (this.cache.size >= this.maxSize) {
      const firstKey = this.cache.keys().next().value;
      if (firstKey) this.cache.delete(firstKey);
    }

    const now = Date.now();
    this.cache.set(key, {
      data,
      expiresAt: now + ttlSeconds * 1000,
      createdAt: now,
    });
  }

  /**
   * Request Deduplication (In-Flight Coalescing / Single-Flight Promise Memoization)
   * If multiple concurrent requests arrive for the exact same resource before the first
   * finishes, all callers share the single outbound Promise.
   */
  public async deduplicate<T>(key: string, fetcher: () => Promise<T>): Promise<T> {
    // If already in-flight, await existing promise
    if (this.inflight.has(key)) {
      this.dedupedCount += 1;
      return this.inflight.get(key) as Promise<T>;
    }

    // Launch single outbound request
    const promise = (async () => {
      try {
        return await fetcher();
      } finally {
        this.inflight.delete(key);
      }
    })();

    this.inflight.set(key, promise);
    return promise;
  }

  public has(key: string): boolean {
    const entry = this.cache.get(key);
    if (!entry) return false;
    if (Date.now() > entry.expiresAt) {
      this.cache.delete(key);
      return false;
    }
    return true;
  }

  public delete(key: string): boolean {
    return this.cache.delete(key);
  }

  public clear(): void {
    this.cache.clear();
    this.inflight.clear();
    this.hits = 0;
    this.misses = 0;
    this.dedupedCount = 0;
  }

  public getStats(): CacheStats {
    return {
      hits: this.hits,
      misses: this.misses,
      dedupedCount: this.dedupedCount,
      size: this.cache.size,
      maxSize: this.maxSize,
    };
  }

  public generateCoordKey(prefix: string, lat: number, lon: number): string {
    return `${prefix}:${lat.toFixed(2)}_${lon.toFixed(2)}`;
  }
}

export const globalCache = new MemoryCache(300);
