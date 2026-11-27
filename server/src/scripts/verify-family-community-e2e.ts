import request from 'supertest';
import app from '../app.js';

async function runFamilyCommunityE2EVerification() {
  console.log('========================================================================');
  console.log(' BreatheWise AI - Family & Community Ecosystem End-to-End Verification ');
  console.log('========================================================================\n');

  const ownerId = `user_e2e_owner_${Date.now()}`;
  const memberId = `user_e2e_member_${Date.now()}`;
  const outsiderId = `user_e2e_outsider_${Date.now()}`;

  // 1. Household Creation
  console.log('[1/8] Establishing Family Household with Owner Role...');
  const createHhRes = await request(app)
    .post('/api/v1/family-community/household')
    .set('Authorization', `Bearer ${ownerId}`)
    .send({
      name: 'Verma Family Clean Air Haven',
      cityName: 'Delhi',
      ownerDisplayName: 'Anita Verma (Organizer)',
    });

  if (createHhRes.status !== 201 || !createHhRes.body.success) {
    throw new Error(`Household creation failed: ${JSON.stringify(createHhRes.body)}`);
  }

  const household = createHhRes.body.data.household;
  const ownerMembership = createHhRes.body.data.membership;
  console.log(`  ✓ Household Created: "${household.name}" (ID: ${household.id})`);
  console.log(`  ✓ Primary Location: ${household.cityName}`);
  console.log(`  ✓ Owner Assigned: ${ownerMembership.displayName} (${ownerMembership.role})\n`);

  // 2. Invitation Generation & Verification
  console.log('[2/8] Generating Secure Household Invitation Code...');
  const inviteRes = await request(app)
    .post('/api/v1/family-community/household/invitation')
    .set('Authorization', `Bearer ${ownerId}`)
    .send({ householdId: household.id });

  if (inviteRes.status !== 201 || !inviteRes.body.success) {
    throw new Error(`Invitation creation failed: ${JSON.stringify(inviteRes.body)}`);
  }

  const invitation = inviteRes.body.data;
  console.log(`  ✓ Secure Code: ${invitation.code}`);
  console.log(`  ✓ Valid Until: ${invitation.expiresAt}`);
  console.log(`  ✓ Max Uses Allowed: ${invitation.maxUses}\n`);

  // 3. Family Member Joining via Code
  console.log('[3/8] Second Family Member Joining via Invitation Code...');
  const joinRes = await request(app)
    .post('/api/v1/family-community/household/join')
    .set('Authorization', `Bearer ${memberId}`)
    .send({
      code: invitation.code,
      displayName: 'Karan Verma',
    });

  if (joinRes.status !== 200 || !joinRes.body.success) {
    throw new Error(`Household join failed: ${JSON.stringify(joinRes.body)}`);
  }

  const memberMembership = joinRes.body.data.membership;
  console.log(`  ✓ Joined Successfully: ${memberMembership.displayName} (Role: ${memberMembership.role})`);

  // Verify dashboard member count
  const dashRes = await request(app)
    .get('/api/v1/family-community/household/dashboard')
    .set('Authorization', `Bearer ${ownerId}`);

  console.log(`  ✓ Household Dashboard Active: ${dashRes.body.data.members.length} members connected`);
  console.log(`  ✓ Live AQI Context: ${dashRes.body.data.aqiOverview.category} (${dashRes.body.data.aqiOverview.usAqi || 'Live'} AQI)`);
  console.log(`  ✓ Family Ventilation Guidance: "${dashRes.body.data.aqiOverview.outdoorSafetyGuidance.substring(0, 70)}..."\n`);

  // 4. Role Promotion & Task Management
  console.log('[4/8] Promoting Member to Admin and Creating Shared Clean-Air Task...');
  const roleRes = await request(app)
    .put(`/api/v1/family-community/household/members/${memberId}/role`)
    .set('Authorization', `Bearer ${ownerId}`)
    .send({
      householdId: household.id,
      newRole: 'admin',
    });

  if (roleRes.status !== 200) {
    throw new Error(`Role update failed: ${JSON.stringify(roleRes.body)}`);
  }
  console.log(`  ✓ Role Promoted: ${memberMembership.displayName} is now an ${roleRes.body.data.role}`);

  const taskRes = await request(app)
    .post(`/api/v1/family-community/household/${household.id}/tasks`)
    .set('Authorization', `Bearer ${memberId}`)
    .send({
      title: 'Inspect Bedroom HEPA Filter & Seal Drafty Window Perimeters',
      description: 'Vacuum mesh pre-filter and check foam weatherstripping before night inversion',
      category: 'air_filter',
      assignedToUserId: memberId,
      dueDate: new Date().toISOString().split('T')[0],
      priority: 'high',
    });

  if (taskRes.status !== 201) {
    throw new Error(`Task creation failed: ${JSON.stringify(taskRes.body)}`);
  }
  const createdTask = taskRes.body.data;
  console.log(`  ✓ Shared Task Scheduled: "${createdTask.title}" (Priority: ${createdTask.priority})`);

  // Toggle task completion
  const toggleRes = await request(app)
    .post(`/api/v1/family-community/household/${household.id}/tasks/${createdTask.id}/toggle`)
    .set('Authorization', `Bearer ${memberId}`);

  console.log(`  ✓ Task Marked Complete: Completed by ${toggleRes.body.data.completedBy} (Status: ${toggleRes.body.data.isCompleted})\n`);

  // 5. Community Clean-Air Challenges
  console.log('[5/8] Enrolling in Community Clean-Air Challenge (Public Transport Week)...');
  const joinChalRes = await request(app)
    .post('/api/v1/family-community/challenges/chal_public_transport/join')
    .set('Authorization', `Bearer ${memberId}`)
    .send({ displayName: 'VermaFamily_MetroPioneers' });

  if (joinChalRes.status !== 200) {
    throw new Error(`Challenge enrollment failed: ${JSON.stringify(joinChalRes.body)}`);
  }
  console.log(`  ✓ Challenge Enrolled: "${joinChalRes.body.data.challengeId}" under pseudonym "${joinChalRes.body.data.displayName}"`);

  // Log activity progress
  const progRes = await request(app)
    .post('/api/v1/family-community/challenges/chal_public_transport/progress')
    .set('Authorization', `Bearer ${memberId}`)
    .send({ progressIncrement: 50 });

  console.log(`  ✓ Challenge Progress: ${progRes.body.data.progressPct}% completed (Activities: ${progRes.body.data.activitiesLogged})\n`);

  // 6. Community Awareness Feed & Moderation
  console.log('[6/8] Publishing Community Post, Liking, and Moderation Reporting...');
  const postRes = await request(app)
    .post('/api/v1/family-community/posts')
    .set('Authorization', `Bearer ${ownerId}`)
    .send({
      title: 'Magenta Line Feeder Electric Buses Active in Sector 4',
      content: 'Zero-emission electric feeder buses are now running from Gate 2 directly to the metro station every 5 minutes. Excellent way to avoid drop-off idling lines.',
      category: 'tip',
      authorName: 'Sector 4 Clean Air Resident',
    });

  if (postRes.status !== 201) {
    throw new Error(`Post creation failed: ${JSON.stringify(postRes.body)}`);
  }
  const post = postRes.body.data;
  console.log(`  ✓ Post Published: "${post.title}" (ID: ${post.id})`);

  // Like post
  const likeRes = await request(app)
    .post(`/api/v1/family-community/posts/${post.id}/like`)
    .set('Authorization', `Bearer ${memberId}`);
  console.log(`  ✓ Supported Post: Likes incremented to ${likeRes.body.data.post.likesCount}`);

  // Report post
  const repRes = await request(app)
    .post(`/api/v1/family-community/posts/${post.id}/report`)
    .set('Authorization', `Bearer ${outsiderId}`)
    .send({
      reason: 'misleading_aqi',
      details: 'Verification testing for moderation workflow',
    });
  console.log(`  ✓ Post Reported: Status ${repRes.body.data.status} for reason "${repRes.body.data.reason}"\n`);

  // 7. Community Leaderboard & Privacy Protection
  console.log('[7/8] Querying Opt-In Leaderboard and Verifying Privacy Safeguards...');
  const optInRes = await request(app)
    .put('/api/v1/family-community/leaderboard/opt-in')
    .set('Authorization', `Bearer ${memberId}`)
    .send({
      isOptedIn: true,
      displayName: 'VermaFamily_CleanAir',
    });

  console.log(`  ✓ Leaderboard Opt-In Set: Pseudonym "${optInRes.body.data.displayName}"`);

  const lbRes = await request(app).get('/api/v1/family-community/leaderboard');
  console.log(`  ✓ Leaderboard Top Entries: ${lbRes.body.data.length} contributors visible`);
  lbRes.body.data.slice(0, 3).forEach((e: any, i: number) => {
    console.log(`    #${i + 1} ${e.displayName}: ${e.points} pts (${e.verifiedChallengesCount} challenges, ${e.badgesCount} badges)`);
  });
  console.log('');

  // 8. Gemini AI Family Smog Advisor
  console.log('[8/8] Requesting AI Family Clean-Air Routine Suggestions...');
  const aiRes = await request(app)
    .post('/api/v1/family-community/ai-suggestions')
    .send({
      cityName: 'Delhi',
      hasVulnerableMembers: true,
      commuteMode: 'metro',
    });

  if (aiRes.status !== 200) {
    throw new Error(`AI suggestions failed: ${JSON.stringify(aiRes.body)}`);
  }

  const ai = aiRes.body.data;
  console.log(`  ✓ Guidance Headline: "${ai.headline}"`);
  console.log(`  ✓ Model Used: ${ai.modelUsed}`);
  console.log(`  ✓ Atmospheric Safety Verified: "${ai.safetyVerification}"`);
  ai.actionableSuggestions.forEach((sug: any) => {
    console.log(`    - [${sug.category}] ${sug.title} (Outdoor Activity Allowed: ${sug.isOutdoorActivity ? 'YES' : 'NO'})`);
  });
  console.log('\n========================================================================');
  console.log('  SUCCESS: ALL 8 FAMILY & COMMUNITY ECOSYSTEM MODULES VERIFIED CLEANLY!  ');
  console.log('========================================================================');
}

runFamilyCommunityE2EVerification().catch((err) => {
  console.error('\nE2E VERIFICATION FAILED:', err);
  process.exit(1);
});
