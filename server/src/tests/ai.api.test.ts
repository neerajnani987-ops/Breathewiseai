import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import app from '../app.js';
import { firestoreService } from '../services/firestore.service.js';

describe('BreatheWise AI REST API Endpoints', () => {
  beforeEach(async () => {
    // Reset test user chat history and saved recommendations
    await firestoreService.clearChatHistory('user_test_123');
    await firestoreService.clearChatHistory('user_attacker');
  });

  describe('GET /api/v1/health', () => {
    it('returns 200 with operational health status and engine info', async () => {
      const res = await request(app).get('/api/v1/health');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.status).toBe('operational');
      expect(res.body.data.provider).toContain('Open-Meteo');
      expect(res.body.data.aiEngine).toBeDefined();
    });
  });

  describe('POST /api/v1/ai/chat', () => {
    it('handles a valid chat request and grounds response with environmental telemetry', async () => {
      const payload = {
        message: 'How should my family handle air quality today in Delhi?',
        location: {
          latitude: 28.6139,
          longitude: 77.209,
          name: 'Delhi',
          country: 'India',
        },
        userProfile: {
          household: {
            infants: 0,
            children: 2,
            adults: 2,
            seniors: 1,
            hasAsthma: true,
            hasCardiovascular: false,
            isPregnant: false,
          },
          residence: {
            type: 'apartment',
            cookingFuel: 'piped_gas',
            hasPurifier: true,
            windowQuality: 'standard',
          },
          commute: {
            mode: 'metro',
            distanceKm: 12,
          },
          sustainabilityGoals: ['public_transit', 'anti_idling'],
        },
      };

      const res = await request(app)
        .post('/api/v1/ai/chat')
        .set('Authorization', 'Bearer user_test_123')
        .send(payload);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toBeDefined();
      expect(res.body.data.content).toBeDefined();
      expect(typeof res.body.data.content).toBe('string');
      expect(res.body.data.suggestedFollowUps).toBeInstanceOf(Array);
      expect(res.body.data.groundingContext).toBeDefined();
      expect(res.body.metadata).toBeDefined();
      expect(res.body.metadata.dataSource).toMatch(/Open-Meteo|Fallback Baseline/);

      // Verify chat turn was persisted in firestore service
      const history = await firestoreService.getChatHistory('user_test_123');
      expect(history.length).toBeGreaterThanOrEqual(2); // 1 user msg + 1 assistant msg
      expect(history[0].role).toBe('user');
      expect(history[1].role).toBe('assistant');
    });

    it('rejects an invalid chat payload with missing required fields (Zod validation 400)', async () => {
      const invalidPayload = {
        // Missing "message" field
        location: {
          latitude: 28.6139,
          longitude: 77.209,
          name: 'Delhi',
        },
      };

      const res = await request(app).post('/api/v1/ai/chat').send(invalidPayload);

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
      expect(res.body.error.issues).toBeDefined();
    });

    it('rejects out-of-range geographical coordinates (latitude > 90)', async () => {
      const badCoordsPayload = {
        message: 'What is the air quality here?',
        location: {
          latitude: 145.0, // Invalid latitude
          longitude: 77.209,
          name: 'Invalid Lat Land',
        },
      };

      const res = await request(app).post('/api/v1/ai/chat').send(badCoordsPayload);

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });
  });

  describe('POST /api/v1/ai/recommendations', () => {
    it('returns structured recommendations adhering to the Direct Impact Framework', async () => {
      const payload = {
        latitude: 28.6139,
        longitude: 77.209,
        cityName: 'Delhi',
        country: 'India',
        userProfile: {
          household: {
            infants: 1,
            children: 0,
            adults: 2,
            seniors: 0,
            hasAsthma: true,
          },
          commute: {
            mode: 'car_solo',
            distanceKm: 15,
          },
        },
      };

      const res = await request(app).post('/api/v1/ai/recommendations').send(payload);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.recommendations).toBeInstanceOf(Array);
      expect(res.body.data.recommendations.length).toBeGreaterThan(0);

      // Verify Direct Impact Framework fields on every item
      for (const rec of res.body.data.recommendations) {
        expect(rec.title).toBeDefined();
        expect(rec.currentProblem).toBeDefined();
        expect(rec.suggestedAction).toBeDefined();
        expect(rec.whyItMatters).toBeDefined();
        expect(rec.practicalImplementationSteps).toBeInstanceOf(Array);
        expect(rec.practicalImplementationSteps.length).toBeGreaterThan(0);
        expect(rec.expectedBenefit).toBeDefined();
        expect(rec.confidenceLevel).toMatch(/High|Moderate|Estimated/);
        expect(rec.relevantTimePeriod).toBeDefined();
      }
    });
  });

  describe('GET & DELETE /api/v1/ai/history/:userId (Auth & Authorization Guard)', () => {
    it('returns 401 UNAUTHORIZED when no authorization header is provided', async () => {
      const res = await request(app).get('/api/v1/ai/history/user_test_123');

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('UNAUTHORIZED');
    });

    it('returns 403 FORBIDDEN when user_A attempts to access user_B history', async () => {
      const res = await request(app)
        .get('/api/v1/ai/history/user_test_123')
        .set('Authorization', 'Bearer user_attacker');

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('FORBIDDEN');
    });

    it('returns 200 with chat history when authorized user accesses their own history', async () => {
      // Seed a message first
      await firestoreService.saveChatMessage('user_test_123', {
        role: 'user',
        content: 'Seed message for test',
      });

      const res = await request(app)
        .get('/api/v1/ai/history/user_test_123')
        .set('Authorization', 'Bearer user_test_123');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.userId).toBe('user_test_123');
      expect(res.body.data.messages.length).toBeGreaterThanOrEqual(1);
      expect(res.body.data.messages[0].content).toBe('Seed message for test');
    });

    it('clears chat history when authorized user calls DELETE', async () => {
      const res = await request(app)
        .delete('/api/v1/ai/history/user_test_123')
        .set('Authorization', 'Bearer user_test_123');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.cleared).toBe(true);

      const history = await firestoreService.getChatHistory('user_test_123');
      expect(history.length).toBe(0);
    });
  });

  describe('Saved Recommendations Endpoints', () => {
    const sampleRec = {
      title: 'Damp-Seal Window Sashes & Midday Micro-Aeration',
      category: 'indoor_air',
      currentProblem: 'Fine PM2.5 infiltration through window micro-crevices.',
      suggestedAction: 'Damp-sponge window sashes and aerate only between 1:30 PM - 3:30 PM.',
      whyItMatters: 'Prevents aerosolized soot deposition in bedrooms.',
      practicalImplementationSteps: ['Wipe frame with damp microfiber cloth', 'Open 15 mins during midday'],
      expectedBenefit: 'Reduces indoor soot build-up by 40%.',
      estimatedImpact: '-40% fine particulate load',
      confidenceLevel: 'High',
      relevantTimePeriod: '1:30 PM - 3:30 PM',
    };

    it('returns 401 when unauthenticated user attempts to save a recommendation', async () => {
      const res = await request(app)
        .post('/api/v1/ai/recommendations/save')
        .send({ recommendation: sampleRec });

      expect(res.status).toBe(401);
    });

    it('returns 400 when recommendation payload is missing or empty', async () => {
      const res = await request(app)
        .post('/api/v1/ai/recommendations/save')
        .set('Authorization', 'Bearer user_test_123')
        .send({});

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });

    it('saves recommendation and allows retrieving saved recommendations for user', async () => {
      const saveRes = await request(app)
        .post('/api/v1/ai/recommendations/save')
        .set('Authorization', 'Bearer user_test_123')
        .send({ recommendation: sampleRec });

      expect(saveRes.status).toBe(201);
      expect(saveRes.body.success).toBe(true);
      expect(saveRes.body.data.id).toBeDefined();

      const getRes = await request(app)
        .get('/api/v1/ai/recommendations/saved/user_test_123')
        .set('Authorization', 'Bearer user_test_123');

      expect(getRes.status).toBe(200);
      expect(getRes.body.success).toBe(true);
      expect(getRes.body.data.length).toBeGreaterThanOrEqual(1);
      expect(getRes.body.data[0].title).toBe(sampleRec.title);
    });
  });
});
