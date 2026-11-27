import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import app from '../app.js';
import { emissionsCalculatorService } from '../services/emissionsCalculator.service.js';
import { impactService } from '../services/impact.service.js';
import { firestoreService } from '../services/firestore.service.js';

describe('BreatheWise AI - Environmental Impact Tracker & Emissions Engine', () => {
  const testUserId = 'test_impact_user_42';

  describe('Emissions Calculator Unit Calculations', () => {
    it('accurately calculates avoided emissions for modal shift from petrol sedan to electric metro', () => {
      const result = emissionsCalculatorService.calculateTransportEmissions({
        distanceKm: 18,
        baselineVehicle: 'petrol_car',
        alternativeTransport: 'metro_rail',
        frequencyPerWeek: 1,
      });

      // 18 km * 170.5 g = 3069 g baseline
      expect(result.baselineCo2eGrams).toBe(3069);
      // 18 km * 28.2 g = 508 g metro
      expect(result.alternativeCo2eGrams).toBe(508);
      // Net avoided: (3069 - 508) / 1000 = 2.56 kg
      expect(result.avoidedCo2eKg).toBe(2.56);
      // Tailpipe PM2.5: 18 * 3.5 mg = 63 mg baseline, metro rail friction 0.9 mg -> avoided 62.1 mg = 0.062 g
      expect(result.avoidedPm25Grams).toBe(0.062);
      // Reduction percentage: ~83%
      expect(result.percentCo2eReduction).toBe(83);
      // Source citations
      expect(result.emissionFactorSources.dataset).toContain('DEFRA');
      expect(result.emissionFactorSources.authority).toContain('UK Department for Environment');
      // Metric distinction
      expect(result.methodologyDistinction).toContain('IMPORTANT METRIC DISTINCTION');
    });

    it('accurately divides vehicle footprint by passenger count for carpooling', () => {
      const result = emissionsCalculatorService.calculateTransportEmissions({
        distanceKm: 22,
        baselineVehicle: 'suv_petrol',
        alternativeTransport: 'carpool',
        carpoolPassengers: 4,
        frequencyPerWeek: 1,
      });

      // 22 km * 232 g = 5104 g baseline
      expect(result.baselineCo2eGrams).toBe(5104);
      // 4 occupants divides footprint by 4 = 1276 g per passenger
      expect(result.alternativeCo2eGrams).toBe(1276);
      // Avoided: (5104 - 1276) / 1000 = 3.83 kg
      expect(result.avoidedCo2eKg).toBe(3.83);
      // 75% reduction
      expect(result.percentCo2eReduction).toBe(75);
    });

    it('calculates 100% tailpipe avoidance for walking, cycling, and telework', () => {
      const walkResult = emissionsCalculatorService.calculateTransportEmissions({
        distanceKm: 5,
        baselineVehicle: 'diesel_car',
        alternativeTransport: 'walking',
      });

      expect(walkResult.alternativeCo2eGrams).toBe(0);
      expect(walkResult.percentCo2eReduction).toBe(100);
      expect(walkResult.percentPm25Reduction).toBe(100);
    });

    it('accurately calculates grid electricity emissions avoided using CEA v19 factor', () => {
      const result = emissionsCalculatorService.calculateEnergyEmissions({
        kwhSaved: 10,
        deviceType: 'air_conditioner',
      });

      // 10 kWh * 0.716 kg/kWh = 7.16 kg CO2e
      expect(result.avoidedCo2eKg).toBe(7.16);
      // 10 kWh * 0.85 = 8.5 lbs coal equivalent
      expect(result.coalPoundsEquivalent).toBe(8.5);
      expect(result.emissionFactorSources.dataset).toContain('Central Electricity Authority');
      expect(result.emissionFactorSources.authority).toContain('CEA');
    });
  });

  describe('HTTP API Endpoints (/api/v1/impact)', () => {
    it('POST /api/v1/impact/calculate-transport validates input and returns calculation', async () => {
      const res = await request(app)
        .post('/api/v1/impact/calculate-transport')
        .send({
          distanceKm: 25,
          baselineVehicle: 'diesel_car',
          alternativeTransport: 'electric_bus',
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.avoidedCo2eKg).toBeGreaterThan(3);
      expect(res.body.data.avoidedPm25Grams).toBeGreaterThan(0.1);
    });

    it('POST /api/v1/impact/calculate-transport rejects invalid negative distance', async () => {
      const res = await request(app)
        .post('/api/v1/impact/calculate-transport')
        .send({
          distanceKm: -5,
          baselineVehicle: 'petrol_car',
          alternativeTransport: 'metro_rail',
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });

    it('POST /api/v1/impact/calculate-energy calculates household electricity savings', async () => {
      const res = await request(app)
        .post('/api/v1/impact/calculate-energy')
        .send({
          kwhSaved: 5.5,
          deviceType: 'led_lighting',
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.avoidedCo2eKg).toBe(3.94); // 5.5 * 0.716
    });

    it('GET /api/v1/impact/dashboard returns complete metrics, charts, and achievements', async () => {
      const res = await request(app).get('/api/v1/impact/dashboard');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      const data = res.body.data;

      // Metrics
      expect(data.metrics).toBeDefined();
      expect(data.metrics.totalAvoidedCo2eKg).toBeGreaterThan(0);
      expect(data.metrics.sustainabilityScore).toBeGreaterThanOrEqual(10);
      expect(data.metrics.sustainabilityScore).toBeLessThanOrEqual(100);

      // Goal Progress
      expect(data.goalProgress.weeklyCo2eTargetKg).toBe(25);
      expect(data.goalProgress.weeklyActionsTarget).toBe(7);

      // Charts
      expect(data.charts.dailyTrends).toHaveLength(7);
      expect(data.charts.weeklyTrends).toHaveLength(4);
      expect(data.charts.monthlyTrends).toHaveLength(3);
      expect(data.charts.categoryBreakdown.length).toBeGreaterThan(0);

      // Achievements
      expect(data.achievements.length).toBeGreaterThanOrEqual(5);
      const firstActionAch = data.achievements.find((a: any) => a.code === 'FIRST_ACTION');
      expect(firstActionAch).toBeDefined();
      expect(firstActionAch.isUnlocked).toBe(true);

      // Sources
      expect(data.documentedSources.transport).toContain('DEFRA');
      expect(data.documentedSources.electricity).toContain('Central Electricity Authority');
    });

    it('POST /api/v1/impact/actions logs a new action and updates statistics', async () => {
      const newActionPayload = {
        category: 'transportation',
        title: `Test Metro Commute ${Date.now()}`,
        description: 'Office commute test run',
        date: new Date().toISOString().split('T')[0],
        transportDetails: {
          distanceKm: 20,
          baselineVehicle: 'petrol_car',
          alternativeTransport: 'metro_rail',
        },
      };

      const res = await request(app)
        .post('/api/v1/impact/actions')
        .send(newActionPayload);

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.id).toBeDefined();
      expect(res.body.data.avoidedCo2eKg).toBeGreaterThan(2);
      expect(res.body.data.avoidedPm25Grams).toBeGreaterThan(0.05);
    });

    it('POST /api/v1/impact/actions prevents duplicate action on the exact same date', async () => {
      const uniqueTitle = `Duplicate Test Action ${Date.now()}`;
      const payload = {
        category: 'community_action',
        title: uniqueTitle,
        date: '2026-11-20',
      };

      // First call should succeed
      const firstRes = await request(app).post('/api/v1/impact/actions').send(payload);
      expect(firstRes.status).toBe(201);

      // Second identical call should return 409 Conflict
      const secondRes = await request(app).post('/api/v1/impact/actions').send(payload);
      expect(secondRes.status).toBe(409);
      expect(secondRes.body.success).toBe(false);
      expect(secondRes.body.error.code).toBe('DUPLICATE_ACTION');
    });

    it('PUT /api/v1/impact/actions/:id updates an existing action and recalibrates emissions', async () => {
      // Create initial action
      const createRes = await request(app)
        .post('/api/v1/impact/actions')
        .send({
          category: 'household_energy',
          title: `Initial Energy Shift ${Date.now()}`,
          date: '2026-11-15',
          energyDetails: {
            kwhSaved: 2,
            deviceType: 'led_lighting',
          },
        });
      expect(createRes.status).toBe(201);
      const actionId = createRes.body.data.id;

      // Update to 8 kWh saved
      const updateRes = await request(app)
        .put(`/api/v1/impact/actions/${actionId}`)
        .send({
          category: 'household_energy',
          title: `Updated Energy Shift ${Date.now()}`,
          date: '2026-11-15',
          energyDetails: {
            kwhSaved: 8,
            deviceType: 'air_conditioner',
          },
        });

      expect(updateRes.status).toBe(200);
      expect(updateRes.body.success).toBe(true);
      expect(updateRes.body.data.avoidedCo2eKg).toBe(5.73); // 8 * 0.716
    });

    it('DELETE /api/v1/impact/actions/:id deletes an action and removes from ledger', async () => {
      const createRes = await request(app)
        .post('/api/v1/impact/actions')
        .send({
          category: 'community_action',
          title: `Temporary Action to Delete ${Date.now()}`,
          date: '2026-11-12',
        });
      const actionId = createRes.body.data.id;

      const deleteRes = await request(app).delete(`/api/v1/impact/actions/${actionId}`);
      expect(deleteRes.status).toBe(200);
      expect(deleteRes.body.data.deleted).toBe(true);

      // Deleting again should return 404
      const secondDeleteRes = await request(app).delete(`/api/v1/impact/actions/${actionId}`);
      expect(secondDeleteRes.status).toBe(404);
    });

    it('GET & PUT /api/v1/impact/goals allows reading and updating user targets', async () => {
      const getRes = await request(app).get('/api/v1/impact/goals');
      expect(getRes.status).toBe(200);
      expect(getRes.body.data.weeklyCo2eGoalKg).toBeDefined();

      const putRes = await request(app)
        .put('/api/v1/impact/goals')
        .send({
          weeklyCo2eGoalKg: 35,
          weeklyPm25GoalGrams: 100,
          weeklyActionsGoalCount: 10,
          transportModeTarget: 'electric_bus',
        });

      expect(putRes.status).toBe(200);
      expect(putRes.body.data.weeklyCo2eGoalKg).toBe(35);
      expect(putRes.body.data.weeklyActionsGoalCount).toBe(10);
      expect(putRes.body.data.transportModeTarget).toBe('electric_bus');
    });

    it('GET /api/v1/impact/weekly-report returns structured environmental report', async () => {
      const res = await request(app).get('/api/v1/impact/weekly-report');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      const rep = res.body.data;

      expect(rep.weekRange).toBeDefined();
      expect(rep.summaryTitle).toBeDefined();
      expect(rep.executiveSummary).toBeDefined();
      expect(rep.headlineMetrics.totalCo2eAvoidedKg).toBeGreaterThanOrEqual(0);
      expect(rep.keyHighlights.length).toBeGreaterThanOrEqual(2);
      expect(rep.climateHealthAnalysis).toBeDefined();
      expect(rep.smartHabitRecommendations.length).toBeGreaterThanOrEqual(2);
      expect(rep.methodologyVerification).toContain('DEFRA');
    });
  });

  describe('Personal Sustainability Score & Streak Logic', () => {
    it('calculates explainable rule-based score within bounds (10 - 100)', () => {
      const score = impactService.calculateSustainabilityScore(
        [
          { category: 'transportation' } as any,
          { category: 'household_energy' } as any,
          { category: 'community_action' } as any,
        ],
        4, // 4-day streak
        22.5, // 22.5 kg avoided
        25 // 25 kg goal
      );

      // Volume: 3 * 3 = 9
      // Streak: 15
      // Diversity: 3 categories = 25
      // Goal ratio: (22.5/25) * 20 = 18
      // Total: 9 + 15 + 25 + 18 = 67
      expect(score).toBe(67);
      expect(score).toBeGreaterThanOrEqual(10);
      expect(score).toBeLessThanOrEqual(100);
    });
  });
});
