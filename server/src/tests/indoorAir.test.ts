import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import app from '../app.js';
import { indoorAirService } from '../services/indoorAir.service.js';
import { firestoreService } from '../services/firestore.service.js';

describe('BreatheWise AI - Indoor Air Quality Optimizer', () => {
  const testUserId = 'user_indoor_tester_1';

  describe('CADR & Air Purifier Sizing Calculations', () => {
    it('POST /api/v1/indoor-air/cadr accurately calculates volume and required CADR for 4.8 ACH', async () => {
      const payload = {
        roomType: 'living_room',
        areaSqM: 20,
        ceilingHeightMeters: 2.7,
        hasAirPurifier: true,
        currentPurifierCadr: 300,
        filterCondition: 'good',
        dailyOperatingHours: 12,
      };

      const res = await request(app).post('/api/v1/indoor-air/cadr').send(payload);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      const data = res.body.data;

      // 20 m² * 2.7 m = 54 m³ volume
      expect(data.roomVolumeM3).toBe(54);
      // 54 m³ * 4.8 ACH = 259.2 -> 259 m³/h required CADR
      expect(data.requiredCadrM3h).toBeGreaterThanOrEqual(255);
      expect(data.requiredCadrM3h).toBeLessThanOrEqual(265);
      expect(data.requiredCadrCfm).toBeGreaterThanOrEqual(150);

      // Existing purifier evaluation
      expect(data.existingPurifierEvaluation).toBeDefined();
      expect(data.existingPurifierEvaluation.hasPurifier).toBe(true);
      expect(data.existingPurifierEvaluation.achDelivered).toBeGreaterThanOrEqual(4.5);
      expect(data.existingPurifierEvaluation.isAdequate).toBe(true);

      // Maintenance schedule
      expect(data.filterMaintenanceSchedule.preFilterWashDays).toBe(21);
      expect(data.filterMaintenanceSchedule.hepaFilterReplacementMonths).toBeGreaterThan(0);

      // Houseplant myth refutation check
      expect(data.plantMythDisclaimer).toContain('0.1 m³/h');
      expect(data.plantMythDisclaimer).toContain('NASA');
      expect(data.plantMythDisclaimer).toContain('cannot replace');
    });

    it('identifies undersized purifier when delivered ACH is below target', async () => {
      const payload = {
        roomType: 'living_room',
        areaSqM: 60, // Large room
        ceilingHeightMeters: 3.0,
        hasAirPurifier: true,
        currentPurifierCadr: 150, // Undersized purifier
        filterCondition: 'expired',
        dailyOperatingHours: 16,
      };

      const res = await request(app).post('/api/v1/indoor-air/cadr').send(payload);

      expect(res.status).toBe(200);
      const data = res.body.data;
      expect(data.existingPurifierEvaluation.isAdequate).toBe(false);
      expect(data.existingPurifierEvaluation.deficitOrSurplusM3h).toBeLessThan(0);
    });

    it('rejects invalid room area or dimensions with 400 validation error', async () => {
      const res = await request(app).post('/api/v1/indoor-air/cadr').send({
        areaSqM: -5, // Invalid area
      });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });
  });

  describe('Intelligent Ventilation Guidance', () => {
    it('GET /api/v1/indoor-air/ventilation returns strictly sealed guidance during severe outdoor smog', async () => {
      const res = await request(app).get('/api/v1/indoor-air/ventilation?latitude=28.6139&longitude=77.2090&cityName=Delhi');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      const data = res.body.data;

      expect(data.outdoorStatus).toBeDefined();
      expect(data.outdoorStatus.cityName).toBe('Delhi');
      expect(data.ventilationRecommendation).toBeDefined();

      // In severe outdoor air, windows should not be freely opened
      expect(data.ventilationRecommendation.status).toMatch(/strictly_closed|micro_aerate_only/);
      expect(data.ventilationRecommendation.optimalWindow).toContain('01:30 PM – 03:30 PM');
      expect(data.ventilationRecommendation.convectiveWindowRationale).toContain('boundary layer');

      // Honest sensory disclosure check
      expect(data.honestSensoryDisclosure).toContain('No indoor hardware sensor');
    });

    it('adapts guidance when active cooking or indoor smoke is simulated', async () => {
      const res = await request(app).get(
        '/api/v1/indoor-air/ventilation?latitude=28.6139&longitude=77.2090&hasActiveCooking=true'
      );

      expect(res.status).toBe(200);
      const data = res.body.data;
      expect(data.ventilationRecommendation.indoorPollutionMitigation).toContain('exhaust');
      expect(data.ventilationRecommendation.indoorPollutionMitigation).toContain('cooking');
    });
  });

  describe('Room-Wise AI Optimizer', () => {
    const rooms: Array<'living_room' | 'bedroom' | 'kitchen' | 'study' | 'children_room'> = [
      'living_room',
      'bedroom',
      'kitchen',
      'study',
      'children_room',
    ];

    rooms.forEach((room) => {
      it(`POST /api/v1/indoor-air/room-advice generates structured recommendations for ${room}`, async () => {
        const payload = {
          roomType: room,
          areaSqM: 18,
          ceilingHeightMeters: 2.7,
          hasAirPurifier: room === 'bedroom' || room === 'living_room',
          purifierType: 'hepa_commercial',
          windowCondition: 'standard',
          cookingFuel: room === 'kitchen' ? 'piped_gas' : 'none',
          hasExhaustFan: true,
          hasAsthmaOccupant: room === 'children_room',
          outdoorAqi: 180,
          outdoorPm25: 95,
          locationName: 'Delhi',
        };

        const res = await request(app).post('/api/v1/indoor-air/room-advice').send(payload);

        expect(res.status).toBe(200);
        expect(res.body.success).toBe(true);
        expect(res.body.data.roomType).toBe(room);
        expect(res.body.data.recommendations).toBeInstanceOf(Array);
        expect(res.body.data.recommendations.length).toBeGreaterThanOrEqual(2);

        for (const rec of res.body.data.recommendations) {
          expect(rec.title).toBeDefined();
          expect(rec.problemIdentified).toBeDefined();
          expect(rec.recommendedAction).toBeDefined();
          expect(rec.explanation).toBeDefined();
          expect(rec.expectedBenefit).toBeDefined();
          expect(rec.priority).toMatch(/high|medium|low/);
          expect(rec.estimatedEffort).toMatch(/low|medium|high/);
          expect(rec.maintenanceFrequency).toBeDefined();
        }
      });
    });

    it('rejects an invalid room type with 400', async () => {
      const res = await request(app).post('/api/v1/indoor-air/room-advice').send({
        roomType: 'invalid_attic_cellar',
      });

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });
  });

  describe('Household Checklist & Duplicate Prevention', () => {
    it('GET /api/v1/indoor-air/checklist returns daily and weekly tasks', async () => {
      const res = await request(app)
        .get('/api/v1/indoor-air/checklist')
        .set('Authorization', `Bearer ${testUserId}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.tasks).toBeInstanceOf(Array);
      expect(res.body.data.tasks.length).toBe(10);

      const dailyTasks = res.body.data.tasks.filter((t: any) => t.category === 'daily');
      const weeklyTasks = res.body.data.tasks.filter((t: any) => t.category === 'weekly');
      expect(dailyTasks.length).toBe(6);
      expect(weeklyTasks.length).toBe(4);
    });

    it('toggles task completion and strictly prevents duplicate counting', async () => {
      const taskId = 'chk_damp_mop_living';

      // 1. Mark completed
      const res1 = await request(app)
        .post('/api/v1/indoor-air/checklist/toggle')
        .set('Authorization', `Bearer ${testUserId}`)
        .send({ taskId, completed: true });

      expect(res1.status).toBe(200);
      expect(res1.body.data.completedTaskIds).toContain(taskId);
      expect(res1.body.data.completionCount).toBe(1);

      // 2. Mark completed duplicate
      const res2 = await request(app)
        .post('/api/v1/indoor-air/checklist/toggle')
        .set('Authorization', `Bearer ${testUserId}`)
        .send({ taskId, completed: true });

      expect(res2.status).toBe(200);
      // Count remains strictly 1 due to Set idempotency
      expect(res2.body.data.completionCount).toBe(1);

      // 3. Un-toggle
      const res3 = await request(app)
        .post('/api/v1/indoor-air/checklist/toggle')
        .set('Authorization', `Bearer ${testUserId}`)
        .send({ taskId, completed: false });

      expect(res3.status).toBe(200);
      expect(res3.body.data.completedTaskIds).not.toContain(taskId);
      expect(res3.body.data.completionCount).toBe(0);
    });
  });

  describe('Smart Maintenance Reminders', () => {
    it('GET /api/v1/indoor-air/reminders returns default maintenance schedule', async () => {
      const res = await request(app)
        .get('/api/v1/indoor-air/reminders')
        .set('Authorization', `Bearer ${testUserId}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.length).toBeGreaterThanOrEqual(4);
    });

    it('saves a new maintenance reminder and allows deleting it', async () => {
      const newRem = {
        title: 'Master Bedroom HEPA Core Replacement',
        reminderType: 'hepa_filter_replace',
        intervalDays: 180,
        roomType: 'bedroom',
        notes: 'Inspect filter color before installing replacement.',
      };

      const saveRes = await request(app)
        .post('/api/v1/indoor-air/reminders')
        .set('Authorization', `Bearer ${testUserId}`)
        .send(newRem);

      expect(saveRes.status).toBe(201);
      expect(saveRes.body.success).toBe(true);
      const reminderId = saveRes.body.data.id;
      expect(reminderId).toBeDefined();

      // Delete reminder
      const delRes = await request(app)
        .delete(`/api/v1/indoor-air/reminders/${reminderId}`)
        .set('Authorization', `Bearer ${testUserId}`);

      expect(delRes.status).toBe(200);
      expect(delRes.body.data.deleted).toBe(true);
    });
  });

  describe('Pollution Prevention Protocols', () => {
    it('GET /api/v1/indoor-air/protocols returns evidence-based alternatives for domestic sources', async () => {
      const res = await request(app).get('/api/v1/indoor-air/protocols');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.length).toBeGreaterThanOrEqual(5);

      const categories = res.body.data.map((p: any) => p.category);
      expect(categories.some((c: string) => c.includes('Cooking'))).toBe(true);
      expect(categories.some((c: string) => c.includes('Smoking'))).toBe(true);
      expect(categories.some((c: string) => c.includes('Incense'))).toBe(true);
      expect(categories.some((c: string) => c.includes('Dust'))).toBe(true);
    });
  });
});
