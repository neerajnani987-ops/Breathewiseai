import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import app from '../app.js';
import { familyCommunityService } from '../services/familyCommunity.service.js';
import { firestoreService } from '../services/firestore.service.js';

describe('BreatheWise AI - Family & Community Ecosystem', () => {
  const ownerUserId = 'user_owner_test_101';
  const memberUserId = 'user_member_test_102';
  const outsiderUserId = 'user_outsider_test_103';

  describe('Household Creation & Access Control', () => {
    it('creates a household and assigns owner role to creator', async () => {
      const res = await request(app)
        .post('/api/v1/family-community/household')
        .set('Authorization', `Bearer ${ownerUserId}`)
        .send({
          name: 'Green Delhi Household',
          cityName: 'Delhi',
          ownerDisplayName: 'Priya Sharma (Organizer)',
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.household.id).toBeDefined();
      expect(res.body.data.household.name).toBe('Green Delhi Household');
      expect(res.body.data.membership.role).toBe('owner');
      expect(res.body.data.membership.userId).toBe(ownerUserId);
    });

    it('prevents a user already in a household from creating a second household', async () => {
      const res = await request(app)
        .post('/api/v1/family-community/household')
        .set('Authorization', `Bearer ${ownerUserId}`)
        .send({
          name: 'Second Conflicting Household',
          cityName: 'Delhi',
        });

      expect(res.status).toBe(409);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('ALREADY_IN_HOUSEHOLD');
    });

    it('GET /household/dashboard returns full household data, members, and environmental context', async () => {
      const res = await request(app)
        .get('/api/v1/family-community/household/dashboard')
        .set('Authorization', `Bearer ${ownerUserId}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.inHousehold).toBe(true);
      expect(res.body.data.household.name).toBe('Green Delhi Household');
      expect(res.body.data.members).toHaveLength(1);
      expect(res.body.data.aqiOverview).toBeDefined();
      expect(res.body.data.aqiOverview.cityName).toBe('Delhi');
      expect(res.body.data.taskSummary.total).toBeGreaterThanOrEqual(1);
    });
  });

  describe('Invitations & Membership Management', () => {
    let inviteCode = '';
    let testHouseholdId = '';

    beforeEach(async () => {
      const hhRes = await request(app)
        .get('/api/v1/family-community/household/dashboard')
        .set('Authorization', `Bearer ${ownerUserId}`);
      testHouseholdId = hhRes.body.data.household.id;
    });

    it('allows owner to generate a secure invitation code', async () => {
      const res = await request(app)
        .post('/api/v1/family-community/household/invitation')
        .set('Authorization', `Bearer ${ownerUserId}`)
        .send({ householdId: testHouseholdId });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.code).toMatch(/^BW-[A-Z0-9]+$/);
      expect(res.body.data.expiresAt).toBeDefined();
      inviteCode = res.body.data.code;
    });

    it('rejects invitation creation from unauthorized outsider', async () => {
      const res = await request(app)
        .post('/api/v1/family-community/household/invitation')
        .set('Authorization', `Bearer ${outsiderUserId}`)
        .send({ householdId: testHouseholdId });

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
    });

    it('allows a family member to join using a valid invitation code', async () => {
      const res = await request(app)
        .post('/api/v1/family-community/household/join')
        .set('Authorization', `Bearer ${memberUserId}`)
        .send({
          code: inviteCode,
          displayName: 'Aarav Sharma',
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.membership.role).toBe('member');
      expect(res.body.data.membership.displayName).toBe('Aarav Sharma');

      // Verify dashboard now shows 2 members
      const dash = await request(app)
        .get('/api/v1/family-community/household/dashboard')
        .set('Authorization', `Bearer ${ownerUserId}`);
      expect(dash.body.data.members).toHaveLength(2);
    });

    it('rejects joining with an invalid or malformed invitation code', async () => {
      const res = await request(app)
        .post('/api/v1/family-community/household/join')
        .set('Authorization', `Bearer ${outsiderUserId}`)
        .send({
          code: 'BW-INVALID-CODE-999',
          displayName: 'Fake User',
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it('allows owner to update member role from member to admin', async () => {
      const res = await request(app)
        .put(`/api/v1/family-community/household/members/${memberUserId}/role`)
        .set('Authorization', `Bearer ${ownerUserId}`)
        .send({
          householdId: testHouseholdId,
          newRole: 'admin',
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.role).toBe('admin');
    });

    it('prevents non-owner from modifying roles', async () => {
      const res = await request(app)
        .put(`/api/v1/family-community/household/members/${ownerUserId}/role`)
        .set('Authorization', `Bearer ${outsiderUserId}`)
        .send({
          householdId: testHouseholdId,
          newRole: 'member',
        });

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
    });
  });

  describe('Shared Household Clean-Air Tasks', () => {
    let testHouseholdId = '';
    let createdTaskId = '';

    beforeEach(async () => {
      const hhRes = await request(app)
        .get('/api/v1/family-community/household/dashboard')
        .set('Authorization', `Bearer ${ownerUserId}`);
      testHouseholdId = hhRes.body.data.household.id;
    });

    it('creates a new household clean-air task', async () => {
      const res = await request(app)
        .post(`/api/v1/family-community/household/${testHouseholdId}/tasks`)
        .set('Authorization', `Bearer ${ownerUserId}`)
        .send({
          title: 'Degrease Kitchen Exhaust Hood',
          description: 'Soak baffles in hot soapy water to maintain 400 CFM ventilation during evening cooking',
          category: 'ventilation',
          assignedToUserId: memberUserId,
          dueDate: new Date().toISOString().split('T')[0],
          priority: 'high',
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.title).toContain('Degrease Kitchen Exhaust');
      expect(res.body.data.isCompleted).toBe(false);
      createdTaskId = res.body.data.id;
    });

    it('toggles task completion and marks completedBy', async () => {
      const res = await request(app)
        .post(`/api/v1/family-community/household/${testHouseholdId}/tasks/${createdTaskId}/toggle`)
        .set('Authorization', `Bearer ${memberUserId}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.isCompleted).toBe(true);
      expect(res.body.data.completedBy).toBeDefined();
    });

    it('rejects task operations from an unauthorized outsider', async () => {
      const res = await request(app)
        .post(`/api/v1/family-community/household/${testHouseholdId}/tasks`)
        .set('Authorization', `Bearer ${outsiderUserId}`)
        .send({
          title: 'Unauthorized Task',
          category: 'air_filter',
        });

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
    });

    it('deletes a household task', async () => {
      const res = await request(app)
        .delete(`/api/v1/family-community/household/${testHouseholdId}/tasks/${createdTaskId}`)
        .set('Authorization', `Bearer ${ownerUserId}`);

      expect(res.status).toBe(200);
      expect(res.body.data.deleted).toBe(true);
    });
  });

  describe('Community Clean-Air Challenges', () => {
    it('GET /challenges returns the full catalog of 6 community challenges', async () => {
      const res = await request(app).get('/api/v1/family-community/challenges');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.length).toBeGreaterThanOrEqual(6);

      const transitChal = res.body.data.find((c: any) => c.category === 'transit');
      expect(transitChal).toBeDefined();
      expect(transitChal.educationalImpact).toContain('83%');
      expect(transitChal.inclusiveAlternatives).toBeDefined();
    });

    it('joins a community challenge with display pseudonym', async () => {
      const res = await request(app)
        .post('/api/v1/family-community/challenges/chal_public_transport/join')
        .set('Authorization', `Bearer ${ownerUserId}`)
        .send({ displayName: 'GreenMetroCommuter' });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.challengeId).toBe('chal_public_transport');
      expect(res.body.data.displayName).toBe('GreenMetroCommuter');
    });

    it('duplicate challenge enrollment is idempotent', async () => {
      const res = await request(app)
        .post('/api/v1/family-community/challenges/chal_public_transport/join')
        .set('Authorization', `Bearer ${ownerUserId}`)
        .send({ displayName: 'GreenMetroCommuter' });

      expect(res.status).toBe(200);
      expect(res.body.data.challengeId).toBe('chal_public_transport');
    });

    it('logs challenge activity progress and advances completion percentage', async () => {
      const res = await request(app)
        .post('/api/v1/family-community/challenges/chal_public_transport/progress')
        .set('Authorization', `Bearer ${ownerUserId}`)
        .send({ progressIncrement: 50 });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.progressPct).toBe(50);
      expect(res.body.data.activitiesLogged).toBeGreaterThanOrEqual(1);
    });

    it('allows a user to leave a challenge', async () => {
      const res = await request(app)
        .post('/api/v1/family-community/challenges/chal_public_transport/leave')
        .set('Authorization', `Bearer ${ownerUserId}`);

      expect(res.status).toBe(200);
      expect(res.body.data.left).toBe(true);
    });
  });

  describe('Community Awareness Feed & Reporting Moderation', () => {
    let createdPostId = '';

    it('creates a community post with sanitization and validation', async () => {
      const res = await request(app)
        .post('/api/v1/family-community/posts')
        .set('Authorization', `Bearer ${ownerUserId}`)
        .send({
          title: 'Magenta Line Extra Trains Operating During Inversion',
          content: 'Metro authorities have confirmed peak frequency every 2.5 minutes. Recommended over driving during 8-10 AM surface inversion.',
          category: 'tip',
          authorName: 'Sector 4 Metro Advocate',
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.id).toBeDefined();
      expect(res.body.data.likesCount).toBe(0);
      createdPostId = res.body.data.id;
    });

    it('rejects post creation when content is too short', async () => {
      const res = await request(app)
        .post('/api/v1/family-community/posts')
        .set('Authorization', `Bearer ${ownerUserId}`)
        .send({
          title: 'Hi',
          content: 'Too short',
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });

    it('toggles like support on a community post', async () => {
      const res = await request(app)
        .post(`/api/v1/family-community/posts/${createdPostId}/like`)
        .set('Authorization', `Bearer ${memberUserId}`);

      expect(res.status).toBe(200);
      expect(res.body.data.liked).toBe(true);
      expect(res.body.data.post.likesCount).toBe(1);

      // Unliking
      const unlikeRes = await request(app)
        .post(`/api/v1/family-community/posts/${createdPostId}/like`)
        .set('Authorization', `Bearer ${memberUserId}`);

      expect(unlikeRes.status).toBe(200);
      expect(unlikeRes.body.data.liked).toBe(false);
      expect(unlikeRes.body.data.post.likesCount).toBe(0);
    });

    it('reports an inappropriate post and prevents duplicate reporting from same user', async () => {
      const reportRes = await request(app)
        .post(`/api/v1/family-community/posts/${createdPostId}/report`)
        .set('Authorization', `Bearer ${memberUserId}`)
        .send({
          reason: 'misleading_aqi',
          details: 'Claimed AQI was 25 when ground monitor measured 280.',
        });

      expect(reportRes.status).toBe(201);
      expect(reportRes.body.success).toBe(true);
      expect(reportRes.body.data.reason).toBe('misleading_aqi');

      // Duplicate report attempt
      const dupRes = await request(app)
        .post(`/api/v1/family-community/posts/${createdPostId}/report`)
        .set('Authorization', `Bearer ${memberUserId}`)
        .send({ reason: 'misleading_aqi' });

      expect(dupRes.status).toBe(409);
      expect(dupRes.body.error.code).toBe('ALREADY_REPORTED');
    });

    it('prevents non-author from deleting someone elses post', async () => {
      const res = await request(app)
        .delete(`/api/v1/family-community/posts/${createdPostId}`)
        .set('Authorization', `Bearer ${outsiderUserId}`);

      expect(res.status).toBe(403);
    });

    it('allows author to delete their own post', async () => {
      const res = await request(app)
        .delete(`/api/v1/family-community/posts/${createdPostId}`)
        .set('Authorization', `Bearer ${ownerUserId}`);

      expect(res.status).toBe(200);
      expect(res.body.data.deleted).toBe(true);
    });
  });

  describe('Opt-In Leaderboard Privacy', () => {
    it('GET /leaderboard returns opted-in contributors with pseudonyms only', async () => {
      const res = await request(app).get('/api/v1/family-community/leaderboard');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.length).toBeGreaterThanOrEqual(1);

      res.body.data.forEach((entry: any) => {
        expect(entry.displayName).toBeDefined();
        // Never exposes real household names or physical addresses
        expect(entry.address).toBeUndefined();
        expect(entry.householdId).toBeUndefined();
      });
    });

    it('allows user to update leaderboard opt-in status and pseudonym', async () => {
      const res = await request(app)
        .put('/api/v1/family-community/leaderboard/opt-in')
        .set('Authorization', `Bearer ${memberUserId}`)
        .send({
          isOptedIn: true,
          displayName: 'EcoCommuter_Sector12',
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.isOptedIn).toBe(true);
      expect(res.body.data.displayName).toBe('EcoCommuter_Sector12');
    });
  });

  describe('AI Family Clean-Air Suggestions & Atmospheric Safety', () => {
    it('POST /ai-suggestions returns family guidance and enforces safety boundaries', async () => {
      const res = await request(app)
        .post('/api/v1/family-community/ai-suggestions')
        .send({
          cityName: 'Delhi',
          hasVulnerableMembers: true,
          commuteMode: 'metro',
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      const data = res.body.data;

      expect(data.headline).toBeDefined();
      expect(data.actionableSuggestions.length).toBeGreaterThanOrEqual(1);
      expect(data.safetyVerification).toContain('outdoor');

      // Crucial Safety Rule: Must never recommend outdoor exercise when smog is high
      data.actionableSuggestions.forEach((sug: any) => {
        expect(sug.isOutdoorActivity).toBe(false);
      });
    });
  });
});
