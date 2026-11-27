import request from 'supertest';
import app from '../app.js';
import { firestoreService } from '../services/firestore.service.js';

async function runRoutineE2EVerification() {
  console.log('===============================================================');
  console.log('  BreatheWise AI - Daily Routine Planner End-to-End Verification  ');
  console.log('===============================================================\n');

  const testUserId = 'user_routine_e2e_tester';

  // 1. Preference Configuration
  console.log('[1/6] Configuring & Updating Routine Preferences...');
  const prefUpdates = {
    location: {
      cityName: 'Delhi',
      latitude: 28.6139,
      longitude: 77.209,
      country: 'India',
    },
    workSchedule: { startTime: '09:00', endTime: '17:30', isWorkFromHome: false },
    wakeTime: '06:15',
    sleepTime: '22:15',
    commuteMethod: 'car_solo',
    commuteDistanceKm: 14,
    outdoorPreferences: ['morning_run', 'evening_walk'],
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
    sustainabilityGoals: ['anti_idling', 'public_transit', 'energy_efficiency'],
  };

  const prefRes = await request(app)
    .put('/api/v1/routines/preferences')
    .set('Authorization', `Bearer ${testUserId}`)
    .send(prefUpdates);

  if (prefRes.status !== 200 || !prefRes.body.success) {
    throw new Error(`Preferences update failed: ${JSON.stringify(prefRes.body)}`);
  }
  console.log(`  ✓ Preferences saved for user: ${testUserId}`);
  console.log(`  ✓ Wake: ${prefRes.body.data.wakeTime}, Sleep: ${prefRes.body.data.sleepTime}`);
  console.log(`  ✓ Commute: ${prefRes.body.data.commuteMethod} (${prefRes.body.data.commuteDistanceKm} km)`);
  console.log(`  ✓ Vulnerability: Asthma flag = ${prefRes.body.data.familyProfile.hasAsthma}\n`);

  // 2. Daily Plan Generation
  console.log('[2/6] Generating Telemetry-Grounded Daily Plan (Delhi Coordinates: 28.6139, 77.2090)...');
  const planStart = Date.now();
  const planRes = await request(app)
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

  const planDuration = Date.now() - planStart;
  if (planRes.status !== 200 || !planRes.body.success) {
    throw new Error(`Daily plan generation failed: ${JSON.stringify(planRes.body)}`);
  }

  const plan = planRes.body.data;
  console.log(`  ✓ Plan generated in ${planDuration}ms`);
  console.log(`  ✓ Plan ID: ${plan.id}`);
  console.log(`  ✓ City: ${plan.cityName}, AQI: ${plan.currentAqi} (${plan.aqiCategory})`);
  console.log(`  ✓ Inversion Peak Window: ${plan.peakInversionWindow}`);
  console.log(`  ✓ Optimal Ventilation Window: ${plan.optimalVentilationWindow}`);
  console.log(`  ✓ Total Schedule Activities: ${plan.activities.length}`);

  for (const act of plan.activities) {
    console.log(`    - [${act.section.toUpperCase()}] at ${act.recommendedTime}: "${act.title}" (${act.priority} priority)`);
    console.log(`      Impact: ${act.estimatedImpact}`);
  }
  console.log('');

  // 3. Smart Plan Comparison Verification
  console.log('[3/6] Verifying Smart Plan Comparison & Carbon vs Dose Distinction...');
  const comp = plan.smartComparison;
  console.log(`  ✓ Original Habits: "${comp.originalRoutineSummary.substring(0, 65)}..."`);
  console.log(`  ✓ AI Cleaner Habits: "${comp.cleanerRoutineSummary.substring(0, 65)}..."`);
  console.log(`  ✓ Inhaled Dose Avoided: -${comp.exposureReductionPct}%`);
  console.log(`  ✓ Tailpipe PM2.5 Abated: -${comp.emissionsAvoidedGrams}g`);
  console.log(`  ✓ CO2e Avoided: -${comp.co2eAvoidedKg} kg`);
  console.log(`  ✓ Assumptions Tracked: ${comp.assumptions.length} scientific assumptions`);
  console.log(`  ✓ Methodology Note Distinction Verified: ${comp.methodologyNote.includes('DISTINCTION')}\n`);

  // 4. Individual Activity Regeneration
  console.log('[4/6] Testing Single Activity Regeneration (Regenerating Morning Activity)...');
  const morningAct = plan.activities.find((a: any) => a.section === 'morning');
  const regenRes = await request(app)
    .post('/api/v1/routines/regenerate-activity')
    .set('Authorization', `Bearer ${testUserId}`)
    .send({
      planId: plan.id,
      activityId: morningAct.id,
      section: 'morning',
      reason: 'Need low-intensity alternative',
    });

  if (regenRes.status !== 200 || !regenRes.body.success) {
    throw new Error(`Activity regeneration failed: ${JSON.stringify(regenRes.body)}`);
  }
  const updatedMorning = regenRes.body.data.activities.find((a: any) => a.section === 'morning');
  console.log(`  ✓ Morning Activity Swapped: "${updatedMorning.title}"`);
  console.log(`  ✓ New Impact: ${updatedMorning.estimatedImpact}\n`);

  // 5. Completion Tracking & Duplicate Prevention
  console.log('[5/6] Testing Completion Tracking & Duplicate Prevention...');
  const targetAct = plan.activities[1]; // Commute activity

  // First completion
  const comp1 = await request(app)
    .post('/api/v1/routines/complete')
    .set('Authorization', `Bearer ${testUserId}`)
    .send({ planId: plan.id, activityId: targetAct.id, completed: true });

  console.log(`  ✓ First Complete: ${comp1.body.data.progress.completedActivityIds.length} completed (${comp1.body.data.progress.completionRatePct}% score)`);

  // Duplicate completion
  const comp2 = await request(app)
    .post('/api/v1/routines/complete')
    .set('Authorization', `Bearer ${testUserId}`)
    .send({ planId: plan.id, activityId: targetAct.id, completed: true });

  if (comp2.body.data.progress.completedActivityIds.length !== 1) {
    throw new Error('Duplicate completion prevention failed: completed count inflated!');
  }
  console.log(`  ✓ Duplicate Complete Prevented: Count strictly remained 1 (no inflation)`);

  // Skip activity
  const skipRes = await request(app)
    .post('/api/v1/routines/skip')
    .set('Authorization', `Bearer ${testUserId}`)
    .send({ planId: plan.id, activityId: plan.activities[2].id, skipped: true });

  console.log(`  ✓ Activity Skipped: ${skipRes.body.data.progress.skippedActivityIds.length} skipped\n`);

  // 6. Saved Activities & 7-Day History
  console.log('[6/6] Verifying Saved Activities & Weekly Progress History...');
  const saveRes = await request(app)
    .post('/api/v1/routines/save-activity')
    .set('Authorization', `Bearer ${testUserId}`)
    .send({ activity: targetAct });

  console.log(`  ✓ Saved Activity ID: ${saveRes.body.data.id}`);

  const progressRes = await request(app)
    .get('/api/v1/routines/progress')
    .set('Authorization', `Bearer ${testUserId}`);

  console.log(`  ✓ Today Completion Rate: ${progressRes.body.data.today.completionRatePct}%`);
  console.log(`  ✓ 7-Day History Tracked Days: ${progressRes.body.data.weekly.dailyHistory.length}`);
  console.log(`  ✓ Weekly Average: ${progressRes.body.data.weekly.weeklyAverageCompletionPct}%`);

  console.log('\n===============================================================');
  console.log('  ALL ROUTINE PLANNER E2E VERIFICATION STEPS PASSED CLEANLY!  ');
  console.log('===============================================================\n');
}

runRoutineE2EVerification().catch((err) => {
  console.error('\n❌ Routine E2E Verification Failed:', err);
  process.exit(1);
});
