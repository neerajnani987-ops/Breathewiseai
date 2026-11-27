import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import app from '../app.js';
import { firestoreService } from '../services/firestore.service.js';
import { routineService } from '../services/routine.service.js';

describe('BreatheWise AI - Personalized Daily Routine Planner', () => {
  const testUserId = 'user_routine_tester_1';

  beforeEach(async () => {
    // Reset test user progress and plans
    await firestoreService.saveRoutinePreferences(testUserId, {
      location: {
        cityName: 'Delhi',
        latitude: 28.6139,
        longitude: 77.209,
        country: 'India',
      },
      workSchedule: { startTime: '09:00', endTime: '17:30', isWorkFromHome: false },
      wakeTime: '06:30',
      sleepTime: '22:30',
      commuteMethod: 'car_solo',
      commuteDistanceKm: 14,
      outdoorPreferences: ['morning_run'],
      householdActivities: ['gas_cooking', 'ventilation'],
      familyProfile: {
        infants: 1,
        children: 1,
        adults: 2,
        seniors: 0,
        hasAsthma: true,
        hasCardiovascular: false,
        isPregnant: false,
      },
      sustainabilityGoals: ['anti_idling', 'public_transit'],
    });
  });

  describe('User Preferences Endpoints', () => {
    it('GET /api/v1/routines/preferences returns user preferences', async () => {
      const res = await request(app)
        .get('/api/v1/routines/preferences')
        .set('Authorization', `Bearer ${testUserId}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.location.cityName).toBe('Delhi');
      expect(res.body.data.familyProfile.hasAsthma).toBe(true);
      expect(res.body.data.wakeTime).toBe('06:30');
    });

    it('PUT /api/v1/routines/preferences updates schedule and commute choices', async () => {
      const updates = {
        commuteMethod: 'public_transit',
        commuteDistanceKm: 18,
        wakeTime: '07:00',
      };

      const res = await request(app)
        .put('/api/v1/routines/preferences')
        .set('Authorization', `Bearer ${testUserId}`)
        .send(updates);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.commuteMethod).toBe('public_transit');
      expect(res.body.data.commuteDistanceKm).toBe(18);
      expect(res.body.data.wakeTime).toBe('07:00');
    });

    it('PUT /api/v1/routines/preferences rejects invalid time format with 400', async () => {
      const invalid = {
        wakeTime: 'invalid_time_format',
      };

      const res = await request(app)
        .put('/api/v1/routines/preferences')
        .set('Authorization', `Bearer ${testUserId}`)
        .send(invalid);

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });
  });

  describe('Daily Plan Generation & Telemetry Grounding', () => {
    it('POST /api/v1/routines/generate synthesizes a 5-section daily plan', async () => {
      const res = await request(app)
        .post('/api/v1/routines/generate')
        .set('Authorization', `Bearer ${testUserId}`)
        .send({
          location: {
            latitude: 28.6139,
            longitude: 77.209,
            cityName: 'Delhi',
            country: 'India',
          },
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      const plan = res.body.data;

      expect(plan.id).toBeDefined();
      expect(plan.cityName).toBe('Delhi');
      expect(plan.activities).toBeInstanceOf(Array);
      expect(plan.activities.length).toBe(5);

      // Verify each section exists
      const sections = plan.activities.map((a: any) => a.section);
      expect(sections).toContain('morning');
      expect(sections).toContain('commute');
      expect(sections).toContain('afternoon');
      expect(sections).toContain('evening');
      expect(sections).toContain('night');

      // Verify activity fields
      for (const act of plan.activities) {
        expect(act.title).toBeDefined();
        expect(act.recommendedTime).toBeDefined();
        expect(act.description).toBeDefined();
        expect(act.pollutionReason).toBeDefined();
        expect(act.recommendedAction).toBeDefined();
        expect(act.expectedBenefit).toBeDefined();
        expect(act.alternativeActivity).toBeDefined();
        expect(act.estimatedImpact).toBeDefined();
        expect(act.priority).toMatch(/high|medium|low/);
      }

      // Verify smart comparison
      expect(plan.smartComparison).toBeDefined();
      expect(plan.smartComparison.originalRoutineSummary).toBeDefined();
      expect(plan.smartComparison.cleanerRoutineSummary).toBeDefined();
      expect(typeof plan.smartComparison.exposureReductionPct).toBe('number');
      expect(typeof plan.smartComparison.emissionsAvoidedGrams).toBe('number');
      expect(plan.smartComparison.assumptions.length).toBeGreaterThan(0);
      expect(plan.smartComparison.methodologyNote).toContain('DISTINCTION');
    });

    it('handles missing or remote coordinates honestly without fabricating data', async () => {
      const plan = await routineService.generateDailyPlan(
        testUserId,
        { latitude: NaN, longitude: NaN, cityName: 'Remote Station' }
      );

      expect(plan.isVerifiedTelemetry).toBe(false);
      expect(plan.activities.length).toBe(5);
    });

    it('GET /api/v1/routines/today retrieves or creates current day plan', async () => {
      const res = await request(app)
        .get('/api/v1/routines/today')
        .set('Authorization', `Bearer ${testUserId}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.activities.length).toBe(5);
    });
  });

  describe('Activity Regeneration & Section Customization', () => {
    it('POST /api/v1/routines/regenerate-activity swaps single activity cleanly', async () => {
      // 1. Generate plan first
      const genRes = await request(app)
        .post('/api/v1/routines/generate')
        .set('Authorization', `Bearer ${testUserId}`)
        .send({});

      const plan = genRes.body.data;
      const morningAct = plan.activities.find((a: any) => a.section === 'morning');

      // 2. Regenerate morning activity
      const regenRes = await request(app)
        .post('/api/v1/routines/regenerate-activity')
        .set('Authorization', `Bearer ${testUserId}`)
        .send({
          planId: plan.id,
          activityId: morningAct.id,
          section: 'morning',
          reason: 'Prefer lower intensity mobility',
        });

      expect(regenRes.status).toBe(200);
      expect(regenRes.body.success).toBe(true);
      const updatedPlan = regenRes.body.data;

      const newMorningAct = updatedPlan.activities.find((a: any) => a.section === 'morning');
      expect(newMorningAct).toBeDefined();
      // Should have regenerated with updated title
      expect(newMorningAct.title).toBeDefined();
      // Total count remains 5
      expect(updatedPlan.activities.length).toBe(5);
    });

    it('returns 404 when attempting to regenerate in a non-existent plan', async () => {
      const res = await request(app)
        .post('/api/v1/routines/regenerate-activity')
        .set('Authorization', `Bearer ${testUserId}`)
        .send({
          planId: 'plan_non_existent_9999',
          activityId: 'act_123',
          section: 'morning',
        });

      expect(res.status).toBe(404);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('PLAN_NOT_FOUND');
    });
  });

  describe('Completion Tracking & Duplicate Prevention', () => {
    it('marks activity completed and updates progress rate', async () => {
      const genRes = await request(app)
        .post('/api/v1/routines/generate')
        .set('Authorization', `Bearer ${testUserId}`)
        .send({});

      const plan = genRes.body.data;
      const targetAct = plan.activities[0];

      const compRes = await request(app)
        .post('/api/v1/routines/complete')
        .set('Authorization', `Bearer ${testUserId}`)
        .send({
          planId: plan.id,
          activityId: targetAct.id,
          completed: true,
        });

      expect(compRes.status).toBe(200);
      expect(compRes.body.success).toBe(true);
      expect(compRes.body.data.progress.completedActivityIds).toContain(targetAct.id);
      expect(compRes.body.data.progress.completionRatePct).toBeGreaterThan(0);
    });

    it('strictly prevents duplicate completion counting when triggered multiple times', async () => {
      const genRes = await request(app)
        .post('/api/v1/routines/generate')
        .set('Authorization', `Bearer ${testUserId}`)
        .send({});

      const plan = genRes.body.data;
      const targetAct = plan.activities[0];

      // Mark completed first time
      await request(app)
        .post('/api/v1/routines/complete')
        .set('Authorization', `Bearer ${testUserId}`)
        .send({ planId: plan.id, activityId: targetAct.id, completed: true });

      // Mark completed second time (duplicate request)
      const duplicateRes = await request(app)
        .post('/api/v1/routines/complete')
        .set('Authorization', `Bearer ${testUserId}`)
        .send({ planId: plan.id, activityId: targetAct.id, completed: true });

      expect(duplicateRes.status).toBe(200);
      const completedList = duplicateRes.body.data.progress.completedActivityIds;
      // Filter occurrences of this activity ID
      const occurrences = completedList.filter((id: string) => id === targetAct.id);
      expect(occurrences.length).toBe(1); // Set prevents duplicate entry
    });

    it('allows skipping and un-skipping activities', async () => {
      const genRes = await request(app)
        .post('/api/v1/routines/generate')
        .set('Authorization', `Bearer ${testUserId}`)
        .send({});

      const plan = genRes.body.data;
      const targetAct = plan.activities[1];

      const skipRes = await request(app)
        .post('/api/v1/routines/skip')
        .set('Authorization', `Bearer ${testUserId}`)
        .send({
          planId: plan.id,
          activityId: targetAct.id,
          skipped: true,
        });

      expect(skipRes.status).toBe(200);
      expect(skipRes.body.data.progress.skippedActivityIds).toContain(targetAct.id);
    });
  });

  describe('Saved Activities & Progress Aggregation', () => {
    it('saves a favorite activity and retrieves it', async () => {
      const sampleActivity = {
        id: 'act_fav_test',
        section: 'afternoon',
        title: 'Midday Micro-Aeration Hack',
        recommendedTime: '01:45 PM',
        description: '15-minute cross draft during boundary layer expansion.',
        pollutionReason: 'Diurnal convective expansion cuts surface PM2.5.',
        recommendedAction: 'Open high windows for 15 mins then reseal.',
        expectedBenefit: 'Flushes CO2 without soot saturation.',
        alternativeActivity: 'Secondary air cleaner',
        estimatedImpact: '-60% PM2.5',
        priority: 'medium',
        isCompleted: false,
        isSkipped: false,
        isSaved: true,
      };

      const saveRes = await request(app)
        .post('/api/v1/routines/save-activity')
        .set('Authorization', `Bearer ${testUserId}`)
        .send({ activity: sampleActivity });

      expect(saveRes.status).toBe(201);
      expect(saveRes.body.success).toBe(true);

      const getRes = await request(app)
        .get('/api/v1/routines/saved-activities')
        .set('Authorization', `Bearer ${testUserId}`);

      expect(getRes.status).toBe(200);
      expect(getRes.body.data.length).toBeGreaterThanOrEqual(1);
      expect(getRes.body.data[0].title).toBe(sampleActivity.title);
    });

    it('GET /api/v1/routines/progress returns today stats and 7-day weekly history', async () => {
      const res = await request(app)
        .get('/api/v1/routines/progress')
        .set('Authorization', `Bearer ${testUserId}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.today).toBeDefined();
      expect(res.body.data.weekly).toBeDefined();
      expect(res.body.data.weekly.dailyHistory.length).toBe(7);
      expect(typeof res.body.data.weekly.weeklyAverageCompletionPct).toBe('number');
    });
  });
});
