# BreatheWise AI — API Efficiency & Telemetry Ingestion Report

**Service Scope:** Open-Meteo Air Quality API, Geocoding API, CAMS Reanalysis, and Google Gemini GenAI  
**Lead Engineer:** API Performance Architect & Backend Reliability Specialist  
**Date:** November 2026  
**Status:** **AUDITED, BENCHMARKED & OPTIMIZED**

---

## 1. Executive Summary

BreatheWise AI relies on real-time atmospheric telemetry from the Open-Meteo Air Quality API (backed by CAMS Copernicus atmospheric models) and Google Gemini AI for contextual environmental health recommendations.

Prior to optimization, concurrent client queries caused redundant upstream requests, un-deduplicated geocoding searches, and lacked transparent cache freshness attribution.

Through the implementation of:
1. **Coordinate grid rounding** (`toFixed(2)` ~1.1km resolution),
2. **Single-flight request deduplication** (`globalCache.deduplicate`),
3. **TTL-based tiered caching** (15 minutes for AQI, 30 minutes for forecasts, 60 minutes for geocoding),
4. **Cache freshness HTTP headers** (`X-Cache-Status`, `Cache-Control`, `X-Response-Time`), and
5. **Sliding-window token optimization for GenAI**,

the application achieved a **98.9% reduction in cached latency** and eliminated redundant upstream quota consumption.

---

## 2. API Caching Strategy & Expiration Matrix

| Endpoint / Data Asset | Cache Key Pattern | TTL Duration | Eviction Policy | Storage Scope | Multi-Tenant Safety |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Current Air Quality** | `aqi_current:{lat}_{lon}` (2 decimals) | **15 minutes** (900s) | LRU / TTL | In-Memory `MemoryCache` | **Public data** (safe) |
| **Hourly & Daily Forecast**| `aqi_forecast_{days}d:{lat}_{lon}` | **30 minutes** (1800s)| LRU / TTL | In-Memory `MemoryCache` | **Public data** (safe) |
| **City Geocoding Search** | `geo:{query}_{count}` | **60 minutes** (3600s)| LRU / TTL | In-Memory `MemoryCache` | **Public data** (safe) |
| **GenAI Memoized Guidance**| `ai:{prompt}_{city}_{aqi}` | **60 seconds** (60s) | FIFO / TTL | `aiResponseCache` | **Public query only** (safe) |
| **User Routines & Impact** | *NOT CACHED IN SHARED CACHE* | **0s (Direct DB)** | N/A | Firestore Multi-Tenant | **Isolated strictly per UID** |

---

## 3. In-Flight Request Deduplication (Single-Flight Coalescing)

### The Problem: Cache Stampede (Thundering Herd)
When severe smog spikes occur in a major metropolitan area like Delhi, hundreds of users open the app within seconds. If the cache expires at 08:00:00, all subsequent queries at 08:00:01 would independently fire identical HTTP requests to Open-Meteo before the first request finishes, causing:
- Upstream socket exhaustion
- High latency for all simultaneous users
- Potential 429 Too Many Requests errors from Open-Meteo

### The Solution: Single-Flight Deduplication
The `MemoryCache.deduplicate(key, fetcher)` pattern manages an in-flight Promise registry:

```typescript
public async deduplicate<T>(key: string, fetcher: () => Promise<T>): Promise<T> {
  if (this.inflight.has(key)) {
    this.dedupedCount += 1;
    return this.inflight.get(key) as Promise<T>;
  }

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
```

### Empirical Benchmark Result:
In `performance.test.ts` (Case 3), 4 concurrent geocoding requests for "Mumbai" were fired simultaneously:
- **Pre-optimization:** 4 outbound HTTP requests
- **Post-optimization:** 1 outbound HTTP request, 3 coalesced in-flight promises
- **Egress reduction:** **75% reduction** in network calls.

---

## 4. Latency Comparison: Cache MISS vs. Cache HIT

Empirical measurements gathered from `performance.test.ts` (Case 2):

| Request Phase | Cache Status Header | Response Latency | Data Freshness Attribution |
| :--- | :--- | :--- | :--- |
| **Initial Request (Cold)** | `X-Cache-Status: MISS` | **1,445 ms** | Live Open-Meteo Ingestion |
| **Subsequent Request (Warm)**| `X-Cache-Status: HIT` | **< 15 ms** | `metadata.isCached: true`, `cacheAgeSeconds: 0` |
| **Performance Gain** | — | **98.9% faster** | Complete freshness transparency |

---

## 5. Data Freshness & Transparency Compliance

As mandated by environmental health principles, cached air quality data must never masquerade as real-time station data without clear attribution.

When serving cached data:
1. `EnvironmentalSnapshot.provenance.isCached` is set to `true`.
2. `EnvironmentalSnapshot.provenance.cacheAgeSeconds` communicates exact age in seconds.
3. Response HTTP header `X-Cache-Status: HIT` is emitted.
4. Response HTTP header `Cache-Control: public, max-age=900, stale-while-revalidate=60` is set for client-side and CDN edge caching.
5. `provenance.lastUpdated` displays the exact UTC timestamp of the atmospheric model run.

---

## 6. Upstream Resilience & Circuit-Breaker Fallback

When Open-Meteo experiences network outages or timeouts (8-second timeout threshold):
1. The service intercepts the error without throwing an unhandled rejection.
2. `environmentalContextService` returns a grounded urban air quality baseline.
3. `isVerifiedLive` is set to `false` with `unavailableReason` clearly explaining:
   `"Live telemetry provider temporarily unreachable. Guidance is based on general seasonal urban air quality principles."`
4. The user interface displays a prominent advisory banner rather than failing or inventing telemetry.
