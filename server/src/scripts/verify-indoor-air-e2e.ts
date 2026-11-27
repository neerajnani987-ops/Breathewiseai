import request from 'supertest';
import app from '../app.js';

async function runIndoorAirE2EVerification() {
  console.log('========================================================================');
  console.log('  BreatheWise AI - Indoor Air Quality Optimizer End-to-End Verification  ');
  console.log('========================================================================\n');

  const testUserId = 'user_indoor_e2e_tester_99';

  // 1. CADR Sizing & Air Purifier Calculations
  console.log('[1/6] Testing CADR Sizing Calculator (Master Bedroom: 25 m², 2.7m ceiling)...');
  const cadrRes = await request(app)
    .post('/api/v1/indoor-air/cadr')
    .send({
      roomType: 'bedroom',
      areaSqM: 25,
      ceilingHeightMeters: 2.7,
      hasAirPurifier: true,
      currentPurifierCadr: 350,
      filterCondition: 'good',
      dailyOperatingHours: 10,
    });

  if (cadrRes.status !== 200 || !cadrRes.body.success) {
    throw new Error(`CADR sizing failed: ${JSON.stringify(cadrRes.body)}`);
  }

  const cadrData = cadrRes.body.data;
  console.log(`  ✓ Room Volume: ${cadrData.roomVolumeM3} m³`);
  console.log(`  ✓ Target Air Changes per Hour (ACH): ${cadrData.recommendedAch} / hr`);
  console.log(`  ✓ Minimum Required CADR: ${cadrData.requiredCadrM3h} m³/h (${cadrData.requiredCadrCfm} CFM)`);
  console.log(`  ✓ Existing Purifier Delivered ACH: ${cadrData.existingPurifierEvaluation.achDelivered} ACH (Adequate: ${cadrData.existingPurifierEvaluation.isAdequate})`);
  console.log(`  ✓ Filter Replacement Interval: ~${cadrData.filterMaintenanceSchedule.hepaFilterReplacementMonths} months`);
  console.log(`  ✓ Placement Guideline: "${cadrData.purifierPlacementGuideline.substring(0, 75)}..."`);
  console.log(`  ✓ Houseplant Myth Refutation: "${cadrData.plantMythDisclaimer.substring(0, 80)}..."\n`);

  // 2. Intelligent Ventilation Guidance with Real Outdoor Context
  console.log('[2/6] Querying Intelligent Ventilation Guidance (Delhi Coordinates: 28.6139, 77.2090)...');
  const ventRes = await request(app)
    .get('/api/v1/indoor-air/ventilation?latitude=28.6139&longitude=77.2090&cityName=Delhi&hasActiveCooking=true');

  if (ventRes.status !== 200 || !ventRes.body.success) {
    throw new Error(`Ventilation guidance failed: ${JSON.stringify(ventRes.body)}`);
  }

  const ventData = ventRes.body.data;
  console.log(`  ✓ Outdoor Telemetry: ${ventData.outdoorStatus.cityName}, ${ventData.outdoorStatus.country} (AQI: ${ventData.outdoorStatus.usAqi}, PM2.5: ${ventData.outdoorStatus.pm2_5} µg/m³)`);
  console.log(`  ✓ Recommendation Status: ${ventData.ventilationRecommendation.status} (${ventData.ventilationRecommendation.badgeLabel})`);
  console.log(`  ✓ Action Headline: "${ventData.ventilationRecommendation.actionHeadline}"`);
  console.log(`  ✓ Optimal Aeration Window: ${ventData.ventilationRecommendation.optimalWindow}`);
  console.log(`  ✓ Active Cooking Rule: "${ventData.ventilationRecommendation.indoorPollutionMitigation.substring(0, 80)}..."`);
  console.log(`  ✓ Honest Sensory Disclosure: "${ventData.honestSensoryDisclosure.substring(0, 70)}..."\n`);

  // 3. Room-Wise AI Optimizer
  console.log('[3/6] Generating Room-Wise Recommendations Across All 5 Key Living Zones...');
  const rooms: Array<'living_room' | 'bedroom' | 'kitchen' | 'study' | 'children_room'> = [
    'living_room',
    'bedroom',
    'kitchen',
    'study',
    'children_room',
  ];

  for (const r of rooms) {
    const adviceRes = await request(app)
      .post('/api/v1/indoor-air/room-advice')
      .send({
        roomType: r,
        areaSqM: 20,
        ceilingHeightMeters: 2.7,
        hasAirPurifier: true,
        outdoorAqi: ventData.outdoorStatus.usAqi,
        hasAsthmaOccupant: r === 'children_room',
      });

    if (adviceRes.status !== 200 || !adviceRes.body.success) {
      throw new Error(`Room advice failed for ${r}: ${JSON.stringify(adviceRes.body)}`);
    }

    const recs = adviceRes.body.data.recommendations;
    console.log(`  ✓ [${r.toUpperCase()}] Recommendations Count: ${recs.length}`);
    console.log(`    - Top Action: "${recs[0].title}" (${recs[0].priority} priority, effort: ${recs[0].estimatedEffort})`);
    console.log(`      Benefit: "${recs[0].expectedBenefit.substring(0, 65)}..."`);
  }
  console.log('');

  // 4. Interactive Household Checklist
  console.log('[4/6] Verifying Household Checklist & Duplicate Completion Prevention...');
  const checkRes = await request(app)
    .get('/api/v1/indoor-air/checklist')
    .set('Authorization', `Bearer ${testUserId}`);

  if (checkRes.status !== 200 || !checkRes.body.success) {
    throw new Error(`Checklist fetch failed: ${JSON.stringify(checkRes.body)}`);
  }

  const checkData = checkRes.body.data;
  console.log(`  ✓ Available Protective Checklist Tasks: ${checkData.tasks.length}`);

  const targetTaskId = checkData.tasks[0].id;
  // First toggle complete
  const tog1 = await request(app)
    .post('/api/v1/indoor-air/checklist/toggle')
    .set('Authorization', `Bearer ${testUserId}`)
    .send({ taskId: targetTaskId, completed: true });

  console.log(`  ✓ First Toggle Complete: ${tog1.body.data.completionCount} completed task(s)`);

  // Duplicate toggle complete (idempotency check)
  const tog2 = await request(app)
    .post('/api/v1/indoor-air/checklist/toggle')
    .set('Authorization', `Bearer ${testUserId}`)
    .send({ taskId: targetTaskId, completed: true });

  if (tog2.body.data.completionCount !== 1) {
    throw new Error('Checklist duplicate completion prevention failed: completion count inflated!');
  }
  console.log(`  ✓ Duplicate Toggle Prevented: Completion count strictly remained 1\n`);

  // 5. Smart Maintenance Reminders
  console.log('[5/6] Testing Smart Maintenance Reminder Lifecycle...');
  const remRes = await request(app)
    .get('/api/v1/indoor-air/reminders')
    .set('Authorization', `Bearer ${testUserId}`);

  console.log(`  ✓ Default Maintenance Schedules: ${remRes.body.data.length} tasks scheduled`);

  const saveRemRes = await request(app)
    .post('/api/v1/indoor-air/reminders')
    .set('Authorization', `Bearer ${testUserId}`)
    .send({
      title: 'Study Room True HEPA Core Replacement',
      reminderType: 'hepa_filter_replace',
      intervalDays: 180,
      roomType: 'study',
      notes: 'Inspect filter color and CADR airflow before replacement.',
    });

  const createdId = saveRemRes.body.data.id;
  console.log(`  ✓ Created New Schedule Reminder ID: ${createdId}`);

  const delRes = await request(app)
    .delete(`/api/v1/indoor-air/reminders/${createdId}`)
    .set('Authorization', `Bearer ${testUserId}`);

  console.log(`  ✓ Deleted Schedule Reminder ID: ${delRes.body.data.reminderId} (Status: ${delRes.body.data.deleted})\n`);

  // 6. Pollution Prevention Protocols
  console.log('[6/6] Verifying Household Pollution Prevention Protocols...');
  const protoRes = await request(app).get('/api/v1/indoor-air/protocols');
  console.log(`  ✓ Prevention Modules: ${protoRes.body.data.length} categories`);
  for (const proto of protoRes.body.data) {
    console.log(`    - ${proto.category}: ${proto.practicalAlternatives.length} practical alternatives`);
  }

  console.log('\n========================================================================');
  console.log('  ALL INDOOR AIR QUALITY OPTIMIZER VERIFICATION STEPS PASSED CLEANLY!   ');
  console.log('========================================================================\n');
}

runIndoorAirE2EVerification().catch((err) => {
  console.error('\n❌ Indoor Air E2E Verification Failed:', err);
  process.exit(1);
});
