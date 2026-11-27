import { describe, it, expect, beforeAll, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import app from '../app.js';
import { firestoreService } from '../services/firestore.service.js';
import { revokeToken, clearRevokedTokens } from '../middleware/auth.middleware.js';

describe('BreatheWise AI - Firebase Rules, Multi-Tenancy & Data Isolation Audit', () => {
  const userA = 'user_alice_tenancy_1';
  const userB = 'user_bob_tenancy_2';
  const userC = 'user_charlie_intruder';

  beforeEach(() => {
    clearRevokedTokens();
  });

  afterEach(() => {
    clearRevokedTokens();
  });

  // =========================================================================
  // 1. UNAUTHENTICATED REQUEST REJECTION (DEFAULT DENY)
  // =========================================================================
  describe('1. Unauthenticated Default-Deny Security (401)', () => {
    it('blocks access to protected user chat history when no token is present', async () => {
      const res = await request(app).get(`/api/v1/ai/history/${userA}`);
      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('UNAUTHORIZED');
    });

    it('blocks saving AI recommendations without authentication token', async () => {
      const res = await request(app)
        .post('/api/v1/ai/recommendations/save')
        .send({ recommendation: { id: 'rec_1', title: 'Clean Air Advice' } });
      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe('UNAUTHORIZED');
    });

    it('blocks deleting user chat history without authentication token', async () => {
      const res = await request(app).delete(`/api/v1/ai/history/${userA}`);
      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe('UNAUTHORIZED');
    });

    it('rejects invalid or corrupted token signature on protected routes', async () => {
      const res = await request(app)
        .get(`/api/v1/ai/history/${userA}`)
        .set('Authorization', 'Bearer invalid');
      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe('TOKEN_VERIFICATION_FAILED');
    });
  });

  // =========================================================================
  // 2. USER DATA ISOLATION (CROSS-USER ACCESS PREVENTION)
  // =========================================================================
  describe('2. Multi-Tenant User Data Isolation (User A vs User B)', () => {
    it('isolates user preferences strictly so User B cannot read User A data', async () => {
      // 1. User A saves preferences
      await request(app)
        .put('/api/v1/routines/preferences')
        .set('Authorization', `Bearer ${userA}`)
        .send({
          location: {
            cityName: 'Salt Lake City',
            latitude: 40.76,
            longitude: -111.89,
            country: 'United States',
          },
          wakeTime: '06:30',
          sleepTime: '22:30',
          commuteMethod: 'walking_cycling',
        });

      // 2. User A retrieves preferences -> successfully gets their own
      const resA = await request(app)
        .get('/api/v1/routines/preferences')
        .set('Authorization', `Bearer ${userA}`);
      expect(resA.status).toBe(200);
      expect(resA.body.data.location.cityName).toBe('Salt Lake City');

      // 3. User B retrieves preferences -> gets User B specific or default, never User A
      const resB = await request(app)
        .get('/api/v1/routines/preferences')
        .set('Authorization', `Bearer ${userB}`);
      expect(resB.status).toBe(200);
      expect(resB.body.data.location.cityName).not.toBe('Salt Lake City');
    });

    it('prevents User B from accessing or checking off User A routine activities', async () => {
      // 1. User A generates a routine plan
      const planRes = await request(app)
        .post('/api/v1/routines/generate')
        .set('Authorization', `Bearer ${userA}`)
        .send({
          city: 'New Delhi',
          lat: 28.61,
          lon: 77.23,
          wakeTime: '07:00',
          sleepTime: '23:00',
        });
      expect(planRes.status).toBe(200);
      const planId = planRes.body.data.id;
      const activityId = planRes.body.data.activities[0].id;

      // 2. User B tries to update completion status of User A activity
      const attackRes = await request(app)
        .post('/api/v1/routines/complete')
        .set('Authorization', `Bearer ${userB}`)
        .send({
          planId,
          activityId,
          completed: true,
        });

      // 3. Verify attack returned null plan or User A plan remains unmodified
      expect(attackRes.body.data.plan).toBeNull();

      // 4. Verify User A plan remains uncompleted
      const today = new Date().toISOString().split('T')[0];
      const userAPlan = await firestoreService.getDailyPlan(userA, today);
      const targetActivity = userAPlan?.activities.find((a) => a.id === activityId);
      expect(targetActivity?.isCompleted).toBe(false);
    });

    it('isolates user chat history so User B cannot read User A conversations', async () => {
      // User B attempts to access User A's chat history -> forbidden
      const res = await request(app)
        .get(`/api/v1/ai/history/${userA}`)
        .set('Authorization', `Bearer ${userB}`);

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('FORBIDDEN');
    });
  });

  // =========================================================================
  // 3. HOUSEHOLD MULTI-TENANT BOUNDARIES & RBAC
  // =========================================================================
  describe('3. Household Multi-Tenant Boundaries & RBAC', () => {
    let householdId: string;
    const testOwner = 'user_house_owner_rbac_77';
    const testMember = 'user_house_member_rbac_77';
    const testIntruder = 'user_house_intruder_rbac_77';

    beforeAll(async () => {
      const createRes = await request(app)
        .post('/api/v1/family-community/household')
        .set('Authorization', `Bearer ${testOwner}`)
        .send({
          name: 'Green Sanctuary Home',
          cityName: 'Salt Lake City',
          ownerDisplayName: 'Alice (Sanctuary Owner)',
        });
      expect(createRes.status).toBe(201);
      householdId = createRes.body.data.household.id;
    });

    it('prevents non-member User C from creating tasks in User A household', async () => {
      const res = await request(app)
        .post(`/api/v1/family-community/household/${householdId}/tasks`)
        .set('Authorization', `Bearer ${testIntruder}`)
        .send({
          title: 'Malicious Injected Task',
          category: 'air_filter',
          assignedToUserId: testIntruder,
        });

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('CREATE_TASK_ERROR');
    });

    it('prevents non-member User C from generating household invite codes', async () => {
      const res = await request(app)
        .post('/api/v1/family-community/household/invitation')
        .set('Authorization', `Bearer ${testIntruder}`)
        .send({ householdId });

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
    });

    it('allows invited User B to join via code and prevents non-owner from deleting household', async () => {
      // 1. User A (Owner) generates invite code
      const inviteRes = await request(app)
        .post('/api/v1/family-community/household/invitation')
        .set('Authorization', `Bearer ${testOwner}`)
        .send({ householdId });
      expect(inviteRes.status).toBe(201);
      const inviteCode = inviteRes.body.data.code;

      // 2. User B joins using code
      const joinRes = await request(app)
        .post('/api/v1/family-community/household/join')
        .set('Authorization', `Bearer ${testMember}`)
        .send({
          code: inviteCode,
          displayName: 'Bob Member',
        });
      expect(joinRes.status).toBe(200);

      // 3. User B (member) attempts to delete the entire household -> blocked (only Owner can delete)
      const deleteRes = await request(app)
        .delete(`/api/v1/family-community/household/${householdId}`)
        .set('Authorization', `Bearer ${testMember}`);
      expect(deleteRes.status).toBe(403);
      expect(deleteRes.body.error.code).toBe('DELETE_HOUSEHOLD_ERROR');
    });
  });

  // =========================================================================
  // 4. COMMUNITY POST AUTHOR PERMISSIONS
  // =========================================================================
  describe('4. Community Post Author Permissions & Moderation', () => {
    it('prevents User B from deleting User A community post', async () => {
      // 1. User A creates a post
      const postRes = await request(app)
        .post('/api/v1/family-community/posts')
        .set('Authorization', `Bearer ${userA}`)
        .send({
          title: 'Corsi-Rosenthal Box Build Guide',
          content: 'Built a 5-filter MERV 13 box with a 20-inch box fan. Dropped indoor PM2.5 by 88%!',
          category: 'tip',
        });
      expect(postRes.status).toBe(201);
      const postId = postRes.body.data.id;

      // 2. User B attempts to delete User A's post -> blocked (403)
      const deleteRes = await request(app)
        .delete(`/api/v1/family-community/posts/${postId}`)
        .set('Authorization', `Bearer ${userB}`);

      expect(deleteRes.status).toBe(403);
      expect(deleteRes.body.error.code).toBe('DELETE_POST_ERROR');
    });
  });

  // =========================================================================
  // 5. SESSION REVOCATION & DATA PRIVACY (GDPR)
  // =========================================================================
  describe('5. Session Revocation & Data Privacy Compliance', () => {
    it('immediately rejects requests after token revocation / logout', async () => {
      const activeToken = userA;

      // Valid call before revocation
      const validRes = await request(app)
        .get(`/api/v1/ai/history/${userA}`)
        .set('Authorization', `Bearer ${activeToken}`);
      expect(validRes.status).toBe(200);

      // Revoke token (user logs out)
      revokeToken(activeToken);

      // Same token is now rejected with 401 REVOKED
      const revokedRes = await request(app)
        .get(`/api/v1/ai/history/${userA}`)
        .set('Authorization', `Bearer ${activeToken}`);
      expect(revokedRes.status).toBe(401);
      expect(revokedRes.body.error.code).toBe('TOKEN_REVOKED');
    });
  });
});
