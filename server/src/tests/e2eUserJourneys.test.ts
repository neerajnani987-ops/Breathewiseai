import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import app from '../app.js';
import { revokeToken, clearRevokedTokens } from '../middleware/auth.middleware.js';

describe('BreatheWise AI - End-to-End (E2E) User Journeys (A through G)', () => {
  const journeyUser = 'user_e2e_journey_prime';
  const journeyFamilyMember = 'user_e2e_family_member';
  const authToken = journeyUser;
  const familyAuthToken = journeyFamilyMember;

  beforeAll(() => {
    clearRevokedTokens();
  });

  afterAll(() => {
    clearRevokedTokens();
  });

  // =========================================================================
  // JOURNEY A: NEW USER ONBOARDING & SETUP
  // =========================================================================
  describe('Journey A: New User Onboarding & Profile Configuration', () => {
    it('executes full onboarding flow: saves preferences, verifies state, and initializes dashboard', async () => {
      // Step 1: User saves profile & environmental routine preferences
      const prefPayload = {
        location: {
          cityName: 'Salt Lake City',
          latitude: 40.7608,
          longitude: -111.8910,
          country: 'United States',
        },
        workSchedule: {
          startTime: '08:30',
          endTime: '17:00',
          isWorkFromHome: false,
        },
        wakeTime: '06:00',
        sleepTime: '22:00',
        commuteMethod: 'public_transit',
        commuteDistanceKm: 16,
        outdoorPreferences: ['morning_walk'],
        familyProfile: {
          infants: 1,
          children: 0,
          adults: 2,
          seniors: 0,
          hasAsthma: true,
          hasCardiovascular: false,
          isPregnant: false,
        },
        sustainabilityGoals: ['public_transit', 'energy_efficiency'],
      };

      const savePrefRes = await request(app)
        .put('/api/v1/routines/preferences')
        .set('Authorization', `Bearer ${authToken}`)
        .send(prefPayload);

      expect(savePrefRes.status).toBe(200);
      expect(savePrefRes.body.success).toBe(true);
      expect(savePrefRes.body.data.location.cityName).toBe('Salt Lake City');

      // Step 2: User verifies saved preferences
      const getPrefRes = await request(app)
        .get('/api/v1/routines/preferences')
        .set('Authorization', `Bearer ${authToken}`);

      expect(getPrefRes.status).toBe(200);
      expect(getPrefRes.body.data.familyProfile.infants).toBe(1);
      expect(getPrefRes.body.data.familyProfile.hasAsthma).toBe(true);

      // Step 3: First dashboard load fetches live telemetry for the user's city
      const aqiRes = await request(app)
        .get('/api/v1/aqi/current')
        .query({
          city: 'Salt Lake City',
          lat: 40.7608,
          lon: -111.8910,
        });

      expect(aqiRes.status).toBe(200);
      expect(aqiRes.body.success).toBe(true);
      expect(aqiRes.body.data.indices.usAqi.value).toBeDefined();
      expect(aqiRes.body.data.pollutants.pm2_5.value).toBeDefined();
      expect(aqiRes.body.data.provenance.providerName).toBeDefined();
    });
  });

  // =========================================================================
  // JOURNEY B: REAL-TIME AQI & GROUNDED AI ADVISOR
  // =========================================================================
  describe('Journey B: Real-Time AQI Telemetry & AI Grounded Guidance', () => {
    let capturedRecommendation: any;

    it('searches location, queries atmospheric telemetry, consults AI advisor, and saves advice', async () => {
      // Step 1: Geocoding location search
      const searchRes = await request(app)
        .get('/api/v1/aqi/search')
        .query({ q: 'New Delhi' });

      expect(searchRes.status).toBe(200);
      expect(searchRes.body.success).toBe(true);
      expect(Array.isArray(searchRes.body.data.results)).toBe(true);
      expect(searchRes.body.data.results.length).toBeGreaterThan(0);

      // Step 2: Fetch detailed atmospheric telemetry for Delhi
      const telemetryRes = await request(app)
        .get('/api/v1/aqi/current')
        .query({
          city: 'New Delhi',
          lat: 28.6139,
          lon: 77.2090,
        });

      expect(telemetryRes.status).toBe(200);
      const snapshot = telemetryRes.body.data;
      expect(snapshot.location).toBeDefined();
      expect(snapshot.location.cityName).toBeDefined();

      // Step 3: User queries AI advisor with infant health concern
      const chatRes = await request(app)
        .post('/api/v1/ai/chat')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          message: 'My 8-month-old infant has mild asthma. Can we go outside this afternoon?',
          location: {
            name: 'New Delhi',
            latitude: 28.6139,
            longitude: 77.2090,
            country: 'India',
          },
          userProfile: {
            household: {
              infants: 1,
              hasAsthma: true,
            },
          },
        });

      expect(chatRes.status).toBe(200);
      expect(chatRes.body.success).toBe(true);
      expect(chatRes.body.data.content).toBeDefined();
      expect(chatRes.body.data.groundingContext).toBeDefined();

      // Step 4: User saves tailored recommendation
      capturedRecommendation = {
        title: 'Infant Smog Advisory - Keep Indoors',
        category: 'outdoor_safety',
        action: 'Avoid outdoor stroller walks; maintain nursery air filtration at 4.8 ACH.',
        urgency: 'high',
        rationale: 'Thermal inversion and elevated PM2.5 pose acute risk to developing infant bronchioles.',
      };

      const saveRecRes = await request(app)
        .post('/api/v1/ai/recommendations/save')
        .set('Authorization', `Bearer ${authToken}`)
        .send({ recommendation: capturedRecommendation });

      expect(saveRecRes.status).toBe(201);
      expect(saveRecRes.body.success).toBe(true);
      expect(saveRecRes.body.data.id).toBeDefined();

      // Step 5: User verifies saved recommendations library
      const libraryRes = await request(app)
        .get(`/api/v1/ai/recommendations/saved/${journeyUser}`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(libraryRes.status).toBe(200);
      expect(libraryRes.body.data.some((r: any) => r.title === capturedRecommendation.title)).toBe(true);
    });
  });

  // =========================================================================
  // JOURNEY C: PERSONALIZED DAILY ROUTINE PLANNER
  // =========================================================================
  describe('Journey C: Daily Routine Planner Workflow', () => {
    it('generates plan, toggles activity completion, and calculates routine progress', async () => {
      // Step 1: Generate customized daily plan
      const planRes = await request(app)
        .post('/api/v1/routines/generate')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          city: 'New Delhi',
          lat: 28.6139,
          lon: 77.2090,
          wakeTime: '06:30',
          sleepTime: '22:30',
        });

      expect(planRes.status).toBe(200);
      expect(planRes.body.success).toBe(true);
      const plan = planRes.body.data;
      expect(plan.id).toBeDefined();
      expect(plan.activities.length).toBeGreaterThanOrEqual(3);

      const targetActivity = plan.activities[0];
      expect(targetActivity.isCompleted).toBe(false);

      // Step 2: Complete the first scheduled activity
      const completeRes = await request(app)
        .post('/api/v1/routines/complete')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          planId: plan.id,
          activityId: targetActivity.id,
          completed: true,
        });

      expect(completeRes.status).toBe(200);
      expect(completeRes.body.success).toBe(true);

      // Step 3: Fetch updated routine progress
      const progressRes = await request(app)
        .get('/api/v1/routines/progress')
        .set('Authorization', `Bearer ${authToken}`);

      expect(progressRes.status).toBe(200);
      expect(progressRes.body.success).toBe(true);
      expect(progressRes.body.data.today.completedActivityIds.length).toBeGreaterThanOrEqual(1);
    });
  });

  // =========================================================================
  // JOURNEY D: INDOOR AIR QUALITY OPTIMIZER
  // =========================================================================
  describe('Journey D: Indoor Air Quality & Sizing Workflow', () => {
    it('evaluates room CADR, retrieves ventilation status, and toggles clean air checklist', async () => {
      // Step 1: CADR calculations for master bedroom
      const cadrRes = await request(app)
        .post('/api/v1/indoor-air/cadr')
        .send({
          roomType: 'bedroom',
          areaSqM: 25,
          ceilingHeightMeters: 2.8,
          hasAirPurifier: true,
          currentPurifierCadr: 380,
          filterCondition: 'good',
        });

      expect(cadrRes.status).toBe(200);
      expect(cadrRes.body.data.requiredCadrM3h).toBe(336); // 25 * 2.8 * 4.8 = 336
      expect(cadrRes.body.data.existingPurifierEvaluation.isAdequate).toBe(true);

      // Step 2: Intelligent ventilation guidance check
      const ventRes = await request(app)
        .get('/api/v1/indoor-air/ventilation')
        .query({
          city: 'New Delhi',
          lat: 28.6139,
          lon: 77.2090,
        });

      expect(ventRes.status).toBe(200);
      expect(ventRes.body.data.ventilationRecommendation.status).toBeDefined();
      expect(ventRes.body.data.honestSensoryDisclosure).toBeDefined();

      // Step 3: Fetch household clean-air checklist
      const checklistRes = await request(app)
        .get('/api/v1/indoor-air/checklist')
        .set('Authorization', `Bearer ${authToken}`);

      expect(checklistRes.status).toBe(200);
      const items = checklistRes.body.data.tasks;
      expect(items.length).toBeGreaterThan(0);

      // Step 4: Toggle checklist item
      const toggleRes = await request(app)
        .post('/api/v1/indoor-air/checklist/toggle')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          taskId: items[0].id,
          completed: true,
        });

      expect(toggleRes.status).toBe(200);
      expect(toggleRes.body.data.completedTaskIds).toContain(items[0].id);
    });
  });

  // =========================================================================
  // JOURNEY E: ENVIRONMENTAL IMPACT TRACKER
  // =========================================================================
  describe('Journey E: Sustainable Modal Shift & Impact Analytics', () => {
    it('calculates avoided emissions, logs sustainable action, and tracks achievement badges', async () => {
      // Step 1: Calculate transport emissions modal shift
      const calcRes = await request(app)
        .post('/api/v1/impact/calculate-transport')
        .send({
          distanceKm: 22,
          baselineVehicle: 'petrol_car',
          alternativeTransport: 'metro_rail',
        });

      expect(calcRes.status).toBe(200);
      expect(calcRes.body.data.avoidedCo2eKg).toBeGreaterThan(2.5);

      // Step 2: Log the sustainable action
      const actionRes = await request(app)
        .post('/api/v1/impact/actions')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          category: 'transportation',
          title: 'Daily Metro Shift to Connaught Place',
          description: 'Subway commute instead of solo petrol drive',
          transportDetails: {
            distanceKm: 22,
            baselineVehicle: 'petrol_car',
            alternativeTransport: 'metro_rail',
          },
        });

      expect(actionRes.status).toBe(201);
      expect(actionRes.body.data.id).toBeDefined();
      expect(actionRes.body.data.avoidedCo2eKg).toBeGreaterThan(2.5);

      // Step 3: Verify updated impact dashboard and milestone unlocking
      const dashRes = await request(app)
        .get('/api/v1/impact/dashboard')
        .set('Authorization', `Bearer ${authToken}`);

      expect(dashRes.status).toBe(200);
      expect(dashRes.body.data.metrics.totalAvoidedCo2eKg).toBeGreaterThanOrEqual(2.5);
      const firstActionBadge = dashRes.body.data.achievements.find((a: any) => a.code === 'FIRST_ACTION');
      expect(firstActionBadge).toBeDefined();
      expect(firstActionBadge.isUnlocked).toBe(true);
    });
  });

  // =========================================================================
  // JOURNEY F: FAMILY & COMMUNITY ECOSYSTEM
  // =========================================================================
  describe('Journey F: Household Collaboration & Community Platform', () => {
    let householdId: string;
    let inviteCode: string;

    it('creates household, invites family member, manages tasks, and shares community post', async () => {
      // Step 1: Create new household
      const hhRes = await request(app)
        .post('/api/v1/family-community/household')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          name: 'The Verma Clean Air Sanctuary',
          cityName: 'Delhi',
          ownerDisplayName: 'Sunita Verma',
        });

      expect(hhRes.status).toBe(201);
      householdId = hhRes.body.data.household.id;
      expect(householdId).toBeDefined();

      // Step 2: Generate invitation code for family member
      const inviteRes = await request(app)
        .post('/api/v1/family-community/household/invitation')
        .set('Authorization', `Bearer ${authToken}`)
        .send({ householdId });

      expect(inviteRes.status).toBe(201);
      inviteCode = inviteRes.body.data.code;
      expect(inviteCode).toMatch(/^BW-/);

      // Step 3: Family member joins using code
      const joinRes = await request(app)
        .post('/api/v1/family-community/household/join')
        .set('Authorization', `Bearer ${familyAuthToken}`)
        .send({
          code: inviteCode,
          displayName: 'Rohan Verma',
        });

      expect(joinRes.status).toBe(200);
      expect(joinRes.body.data.membership.role).toBe('member');

      // Step 4: Create shared household task
      const taskRes = await request(app)
        .post(`/api/v1/family-community/household/${householdId}/tasks`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          title: 'Wash Nursery Pre-Filter Screen',
          category: 'air_filter',
          priority: 'high',
        });

      expect(taskRes.status).toBe(201);
      const taskId = taskRes.body.data.id;

      // Step 5: Family member completes the shared task
      const toggleTaskRes = await request(app)
        .post(`/api/v1/family-community/household/${householdId}/tasks/${taskId}/toggle`)
        .set('Authorization', `Bearer ${familyAuthToken}`)
        .send({ isCompleted: true });

      expect(toggleTaskRes.status).toBe(200);
      expect(toggleTaskRes.body.data.isCompleted).toBe(true);

      // Step 6: Post to community awareness feed
      const postRes = await request(app)
        .post('/api/v1/family-community/posts')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          title: 'Pre-Filter Maintenance Tip During Severe Smog',
          content: 'Washing the mesh pre-filter every 10 days prevents HEPA clogging and maintains CADR by 25%.',
          category: 'tip',
        });

      expect(postRes.status).toBe(201);
      expect(postRes.body.data.id).toBeDefined();

      // Step 7: Verify post appears in community feed
      const feedRes = await request(app)
        .get('/api/v1/family-community/posts')
        .set('Authorization', `Bearer ${familyAuthToken}`);

      expect(feedRes.status).toBe(200);
      expect(feedRes.body.data.some((p: any) => p.id === postRes.body.data.id)).toBe(true);
    });
  });

  // =========================================================================
  // JOURNEY G: AUTH LIFECYCLE & SECURITY HARDENING
  // =========================================================================
  describe('Journey G: Auth Lifecycle, Token Revocation & Boundary Enforcement', () => {
    it('authorizes valid requests, revokes tokens upon logout, and preserves public access', async () => {
      // Step 1: Active token successfully accesses protected endpoint
      const activeRes = await request(app)
        .get(`/api/v1/ai/history/${journeyUser}`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(activeRes.status).toBe(200);

      // Step 2: User initiates logout -> token revoked and added to memory blacklist
      revokeToken(authToken);

      // Step 3: Attempting access with revoked token is immediately rejected (401 TOKEN_REVOKED)
      const revokedRes = await request(app)
        .get(`/api/v1/ai/history/${journeyUser}`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(revokedRes.status).toBe(401);
      expect(revokedRes.body.error.code).toBe('TOKEN_REVOKED');

      // Step 4: Unauthenticated request to protected route is rejected (401 UNAUTHORIZED)
      const unauthRes = await request(app)
        .get(`/api/v1/ai/history/${journeyUser}`);

      expect(unauthRes.status).toBe(401);
      expect(unauthRes.body.error.code).toBe('UNAUTHORIZED');

      // Step 5: Public endpoints (Health, Telemetry) remain operational and responsive
      const healthRes = await request(app).get('/api/v1/health');
      expect(healthRes.status).toBe(200);
      expect(healthRes.body.data.status).toBe('operational');
    });
  });
});
