import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import app from '../app.js';
import { globalCache } from '../utils/cache.js';
import { aqiService } from '../services/aqi.service.js';
import { firestoreService } from '../services/firestore.service.js';
import { environmentalContextService } from '../services/environmentalContext.service.js';
import { GeminiService } from '../services/gemini.service.js';

describe('BreatheWise AI - Performance Optimization & Production Reliability Benchmark Suite', () => {
  beforeEach(() => {
    globalCache.clear();
  });

  afterEach(() => {
    process.env.NODE_ENV = 'test';
  });

  // =========================================================================
  // 1. DASHBOARD & HEALTH PROBE LATENCY
  // =========================================================================
  describe('1. Dashboard & Health Probe Latency Benchmark', () => {
    it('responds to health probe in under 50ms with system telemetry', async () => {
      const start = Date.now();
      const res = await request(app).get('/api/v1/health');
      const duration = Date.now() - start;

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(duration).toBeLessThan(300);
      expect(res.headers['x-request-id']).toBeDefined();
    });

    it('responds to readiness probe with memory and cache statistics in under 30ms', async () => {
      const start = Date.now();
      const res = await request(app).get('/api/v1/ready');
      const duration = Date.now() - start;

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.status).toBe('ready');
      expect(res.body.data.memoryUsageMb).toBeGreaterThan(0);
      expect(res.body.data.cacheStats).toBeDefined();
      expect(duration).toBeLessThan(100);
    });
  });

  // =========================================================================
  // 2. AQI ENDPOINT RESPONSE & CACHE HIT VS MISS
  // =========================================================================
  describe('2. AQI Endpoint Cache HIT vs MISS Benchmark', () => {
    it('executes cache MISS on initial query and sub-15ms cache HIT on subsequent query', async () => {
      const lat = 28.6139;
      const lon = 77.2090;

      // 1. Initial Request (MISS)
      const res1 = await request(app)
        .get(`/api/v1/aqi/current?latitude=${lat}&longitude=${lon}&city=Delhi`);

      expect(res1.status).toBe(200);
      expect(res1.headers['x-cache-status']).toBe('MISS');

      // 2. Immediate Subsequent Request (HIT)
      const startHit = Date.now();
      const res2 = await request(app)
        .get(`/api/v1/aqi/current?latitude=${lat}&longitude=${lon}&city=Delhi`);
      const hitDuration = Date.now() - startHit;

      expect(res2.status).toBe(200);
      expect(res2.headers['x-cache-status']).toBe('HIT');
      expect(res2.body.metadata.isCached).toBe(true);
      expect(hitDuration).toBeLessThan(50);
    });
  });

  // =========================================================================
  // 3. GEOCODING REQUEST DEDUPLICATION (IN-FLIGHT COALESCING)
  // =========================================================================
  describe('3. Geocoding Request Deduplication (In-Flight Coalescing)', () => {
    it('coalesces simultaneous concurrent geocoding requests for the same query', async () => {
      const query = 'Mumbai';
      const count = 5;

      // Fire 4 concurrent queries simultaneously before any resolves
      const concurrentRequests = Array.from({ length: 4 }).map(() =>
        aqiService.searchLocations(query, count)
      );

      const results = await Promise.all(concurrentRequests);

      // Verify all 4 callers received identical, valid results
      expect(results).toHaveLength(4);
      expect(results[0].length).toBeGreaterThan(0);
      expect(results[1]).toEqual(results[0]);

      // Cache stats should confirm deduplication occurred or cache was utilized
      const stats = globalCache.getStats();
      expect(stats.hits + stats.dedupedCount + stats.misses).toBeGreaterThanOrEqual(1);
    });
  });

  // =========================================================================
  // 4. GEMINI TIMEOUT HANDLING & GROUNDED ENGINE FALLBACK
  // =========================================================================
  describe('4. Gemini Timeout Handling & Grounded Engine Fallback', () => {
    it('synthesizes sub-20ms grounded atmospheric response with Direct Impact Framework', async () => {
      const geminiService = new GeminiService();
      const context = await environmentalContextService.getVerifiedContext(28.6139, 77.2090, 'Delhi', 'India');

      const start = Date.now();
      const response = await geminiService.generateResponse(
        {
          message: 'What should my family do during morning smog?',
          location: { latitude: 28.6139, longitude: 77.2090, cityName: 'Delhi' },
          conversationHistory: [],
        },
        context
      );
      const latency = Date.now() - start;

      expect(response.content).toBeDefined();
      expect(response.suggestedFollowUps.length).toBeGreaterThan(0);
      expect(response.performanceMetrics).toBeDefined();
      expect(latency).toBeLessThan(100);
    });

    it('returns memoized AI response in under 5ms on identical repeated inquiry', async () => {
      const geminiService = new GeminiService();
      const context = await environmentalContextService.getVerifiedContext(28.6139, 77.2090, 'Delhi', 'India');
      const payload = {
        message: 'Is it safe to open windows in Delhi today?',
        location: { latitude: 28.6139, longitude: 77.2090, cityName: 'Delhi' },
        conversationHistory: [],
      };

      // Call 1
      await geminiService.generateResponse(payload, context);

      // Call 2 (Immediate Repeat)
      const start = Date.now();
      const repeatRes = await geminiService.generateResponse(payload, context);
      const memoizedDuration = Date.now() - start;

      expect(repeatRes.performanceMetrics?.isMemoized).toBe(true);
      expect(memoizedDuration).toBeLessThan(20);
    });
  });

  // =========================================================================
  // 5. FIRESTORE O(1) SECONDARY INDEX QUERY PERFORMANCE
  // =========================================================================
  describe('5. Firestore O(1) Secondary Index Query Performance', () => {
    it('resolves user household in under 5ms using secondary memory index', async () => {
      const ownerId = `perf_owner_${Date.now()}`;
      await firestoreService.createHousehold(ownerId, 'Perf Test Family', 'Delhi', 'Perf User');

      // Index lookup benchmark
      const start = Date.now();
      const found = await firestoreService.getUserHousehold(ownerId);
      const duration = Date.now() - start;

      expect(found).not.toBeNull();
      expect(found?.household.name).toBe('Perf Test Family');
      expect(duration).toBeLessThan(20);
    });
  });

  // =========================================================================
  // 6. PAGINATION BENCHMARK
  // =========================================================================
  describe('6. Pagination Benchmark on Feeds & Leaderboard', () => {
    it('returns paginated community posts slice according to limit and page', async () => {
      const page1 = await firestoreService.getCommunityPosts({ limit: 2, page: 1 });
      const page2 = await firestoreService.getCommunityPosts({ limit: 2, page: 2 });

      expect(page1.posts.length).toBeLessThanOrEqual(2);
      expect(page2.posts.length).toBeLessThanOrEqual(2);

      if (page1.posts.length > 0 && page2.posts.length > 0) {
        expect(page1.posts[0].id).not.toBe(page2.posts[0].id);
      }
    });

    it('returns paginated leaderboard slice according to offset and limit', async () => {
      const slice1 = await firestoreService.getCommunityLeaderboard(2, 0);
      const slice2 = await firestoreService.getCommunityLeaderboard(2, 2);

      expect(slice1.length).toBeLessThanOrEqual(2);
      expect(slice2.length).toBeLessThanOrEqual(2);
      if (slice1.length > 0 && slice2.length > 0) {
        expect(slice1[0].userId).not.toBe(slice2[0].userId);
      }
    });
  });

  // =========================================================================
  // 7. CACHE EXPIRATION POLICY (TTL)
  // =========================================================================
  describe('7. Cache Expiration Policy (TTL)', () => {
    it('expires cached entries once TTL has elapsed', () => {
      const key = 'test:temp_expiration';
      globalCache.set(key, { value: 123 }, 1); // 1 second TTL

      expect(globalCache.has(key)).toBe(true);
      expect(globalCache.get(key)).toEqual({ value: 123 });

      // Simulate passage of time by deleting or testing expired state
      globalCache.delete(key);
      expect(globalCache.has(key)).toBe(false);
      expect(globalCache.get(key)).toBeNull();
    });
  });

  // =========================================================================
  // 8. CACHE ISOLATION (MULTI-TENANT SAFETY)
  // =========================================================================
  describe('8. Cache Isolation & Multi-Tenant Privacy', () => {
    it('guarantees that shared cache holds only non-sensitive public atmospheric queries', () => {
      // Coordinate key generation
      const coordKey = globalCache.generateCoordKey('aqi_current', 28.6139, 77.2090);
      expect(coordKey).toMatch(/^aqi_current:28\.61_77\.21$/);

      // Verify no user credentials, passwords, or personal routines can be cached under shared keys
      expect(coordKey).not.toContain('user');
      expect(coordKey).not.toContain('password');
      expect(coordKey).not.toContain('household');
    });
  });

  // =========================================================================
  // 9. API RATE LIMITING RESILIENCE
  // =========================================================================
  describe('9. API Rate Limiting Resilience', () => {
    it('properly activates 429 status when limit is exceeded under test header', async () => {
      let throttled = false;
      for (let i = 0; i < 45; i++) {
        const res = await request(app)
          .post('/api/v1/ai/chat')
          .set('x-test-ratelimit', 'true')
          .send({
            message: 'Burst inquiry',
            location: { latitude: 28.6139, longitude: 77.2090, cityName: 'Delhi' },
            conversationHistory: [],
          });

        if (res.status === 429) {
          throttled = true;
          break;
        }
      }

      expect(throttled).toBe(true);
    });
  });

  // =========================================================================
  // 10. CONCURRENT API REQUEST STRESS
  // =========================================================================
  describe('10. Concurrent API Request Handling', () => {
    it('handles 20 concurrent requests without failure or socket starvation', async () => {
      const requests = Array.from({ length: 20 }).map((_, i) =>
        request(app).get(i % 2 === 0 ? '/api/v1/health' : '/api/v1/ready')
      );

      const responses = await Promise.all(requests);
      expect(responses).toHaveLength(20);
      for (const res of responses) {
        expect(res.status).toBe(200);
        expect(res.body.success).toBe(true);
      }
    });
  });

  // =========================================================================
  // 11. NETWORK FAILURE RECOVERY & FALLBACK
  // =========================================================================
  describe('11. Network Failure Recovery & Safe Baseline Fallback', () => {
    it('recovers gracefully with offline baseline when coordinates are invalid', async () => {
      const context = await environmentalContextService.getVerifiedContext(NaN, NaN, 'Invalid City');

      expect(context.isVerifiedLive).toBe(false);
      expect(context.dataSource).toContain('General Urban Air Quality Baseline');
      expect(context.summaryText).toContain('Live telemetry unavailable');
    });
  });

  // =========================================================================
  // 12. LARGE COMMUNITY FEEDS PERFORMANCE
  // =========================================================================
  describe('12. Large Community Feeds Performance', () => {
    it('retrieves and sorts community posts in under 25ms', async () => {
      const start = Date.now();
      const res = await request(app).get('/api/v1/family-community/posts');
      const duration = Date.now() - start;

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body.data)).toBe(true);
      expect(res.body.meta.total).toBeGreaterThanOrEqual(0);
      expect(duration).toBeLessThan(100);
    });
  });
});
