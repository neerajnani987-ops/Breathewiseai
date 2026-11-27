import request from 'supertest';
import app from '../app.js';

async function runImpactE2EVerification() {
  console.log('========================================================================');
  console.log(' BreatheWise AI - Environmental Impact Tracker End-to-End Verification  ');
  console.log('========================================================================\n');

  // 1. Transport Emissions Calculator Simulation
  console.log('[1/7] Testing Modal Shift Transport Calculation (18 km Petrol Sedan -> Electric Metro)...');
  const transRes = await request(app)
    .post('/api/v1/impact/calculate-transport')
    .send({
      distanceKm: 18,
      baselineVehicle: 'petrol_car',
      alternativeTransport: 'metro_rail',
      frequencyPerWeek: 1,
    });

  if (transRes.status !== 200 || !transRes.body.success) {
    throw new Error(`Transport calculation failed: ${JSON.stringify(transRes.body)}`);
  }

  const trans = transRes.body.data;
  console.log(`  ✓ Baseline Footprint: ${trans.baselineCo2eGrams} g CO2e`);
  console.log(`  ✓ Alternative Footprint: ${trans.alternativeCo2eGrams} g CO2e`);
  console.log(`  ✓ Avoided CO2e: ${trans.avoidedCo2eKg} kg (${trans.percentCo2eReduction}% reduction)`);
  console.log(`  ✓ Avoided Tailpipe PM2.5 Soot: ${trans.avoidedPm25Grams} g (${trans.percentPm25Reduction}% soot abatement)`);
  console.log(`  ✓ Emission Authority: ${trans.emissionFactorSources.authority}`);
  console.log(`  ✓ Scientific Metric Distinction: "${trans.methodologyDistinction.substring(0, 75)}..."\n`);

  // 2. Household Energy Efficiency Simulation
  console.log('[2/7] Testing Household Electricity Emission Abatement (6.5 kWh Saved on Eco AC/LED)...');
  const energyRes = await request(app)
    .post('/api/v1/impact/calculate-energy')
    .send({
      kwhSaved: 6.5,
      deviceType: 'air_conditioner',
    });

  if (energyRes.status !== 200 || !energyRes.body.success) {
    throw new Error(`Energy calculation failed: ${JSON.stringify(energyRes.body)}`);
  }

  const energy = energyRes.body.data;
  console.log(`  ✓ Grid Factor: ${energy.gridFactorKgCo2ePerKwh} kg CO2e/kWh`);
  console.log(`  ✓ Avoided CO2e: ${energy.avoidedCo2eKg} kg`);
  console.log(`  ✓ Coal Equivalent Saved: ${energy.coalPoundsEquivalent} lbs coal`);
  console.log(`  ✓ Authority Dataset: ${energy.emissionFactorSources.dataset}\n`);

  // 3. Action Logging & Duplicate Action Prevention
  console.log('[3/7] Logging a New Sustainable Action and Testing Duplicate Prevention Guard...');
  const testDate = '2026-11-25';
  const testTitle = `E2E Verified Metro Trip ${Date.now()}`;

  const logRes = await request(app)
    .post('/api/v1/impact/actions')
    .send({
      category: 'transportation',
      title: testTitle,
      description: 'E2E automated test action for daily commute',
      date: testDate,
      transportDetails: {
        distanceKm: 25,
        baselineVehicle: 'suv_diesel',
        alternativeTransport: 'metro_rail',
      },
    });

  if (logRes.status !== 201 || !logRes.body.success) {
    throw new Error(`Action logging failed: ${JSON.stringify(logRes.body)}`);
  }

  const loggedAction = logRes.body.data;
  console.log(`  ✓ Logged Action ID: ${loggedAction.id}`);
  console.log(`  ✓ Avoided CO2e: -${loggedAction.avoidedCo2eKg} kg`);
  console.log(`  ✓ Avoided PM2.5: -${loggedAction.avoidedPm25Grams} g`);
  console.log(`  ✓ Baseline: "${loggedAction.baselineScenario}"`);
  console.log(`  ✓ Sustainable Choice: "${loggedAction.sustainableScenario}"`);

  // Attempt duplicate submission
  const dupRes = await request(app)
    .post('/api/v1/impact/actions')
    .send({
      category: 'transportation',
      title: testTitle,
      date: testDate,
      transportDetails: {
        distanceKm: 25,
        baselineVehicle: 'suv_diesel',
        alternativeTransport: 'metro_rail',
      },
    });

  if (dupRes.status === 409) {
    console.log(`  ✓ Duplicate Guard Active: Correctly rejected identical action with 409 Conflict.\n`);
  } else {
    throw new Error(`Expected 409 Conflict on duplicate action, received ${dupRes.status}`);
  }

  // 4. Complete Impact Dashboard Retrieval
  console.log('[4/7] Retrieving Complete Impact Dashboard with Real-Time Analytics...');
  const dashRes = await request(app).get('/api/v1/impact/dashboard');

  if (dashRes.status !== 200 || !dashRes.body.success) {
    throw new Error(`Dashboard fetch failed: ${JSON.stringify(dashRes.body)}`);
  }

  const dash = dashRes.body.data;
  console.log(`  ✓ Total Avoided CO2e: ${dash.metrics.totalAvoidedCo2eKg} kg`);
  console.log(`  ✓ Total Avoided Tailpipe PM2.5: ${dash.metrics.totalAvoidedPm25Grams} g`);
  console.log(`  ✓ Actions Count: ${dash.metrics.totalActionsCount}`);
  console.log(`  ✓ Personal Sustainability Score: ${dash.metrics.sustainabilityScore}/100`);
  console.log(`  ✓ Consecutive Streak: ${dash.metrics.currentStreakDays} days`);
  console.log(`  ✓ Weekly Goal Progress: ${dash.goalProgress.weeklyCo2ePercent}% of ${dash.goalProgress.weeklyCo2eTargetKg} kg target`);
  console.log(`  ✓ Daily Trends Buckets: ${dash.charts.dailyTrends.length} days modeled`);
  console.log(`  ✓ Weekly Trends Buckets: ${dash.charts.weeklyTrends.length} weeks modeled`);
  console.log(`  ✓ Monthly Trends Buckets: ${dash.charts.monthlyTrends.length} months modeled`);
  console.log(`  ✓ Category Distribution: ${dash.charts.categoryBreakdown.map((c: any) => `${c.label} (${c.percentage}%)`).join(', ')}\n`);

  // 5. Action Update and Deletion Verification
  console.log('[5/7] Testing Action Update and Deletion Operations...');
  const updateRes = await request(app)
    .put(`/api/v1/impact/actions/${loggedAction.id}`)
    .send({
      category: 'transportation',
      title: `${testTitle} (Updated)`,
      description: 'Updated with round-trip distance',
      date: testDate,
      transportDetails: {
        distanceKm: 36,
        baselineVehicle: 'suv_diesel',
        alternativeTransport: 'metro_rail',
      },
    });

  if (updateRes.status !== 200 || !updateRes.body.success) {
    throw new Error(`Action update failed: ${JSON.stringify(updateRes.body)}`);
  }
  console.log(`  ✓ Action Updated: Avoided CO2e recalibrated to -${updateRes.body.data.avoidedCo2eKg} kg`);

  const deleteRes = await request(app).delete(`/api/v1/impact/actions/${loggedAction.id}`);
  if (deleteRes.status !== 200 || !deleteRes.body.success) {
    throw new Error(`Action deletion failed: ${JSON.stringify(deleteRes.body)}`);
  }
  console.log(`  ✓ Action Deletion Verified: Successfully deleted ${loggedAction.id}\n`);

  // 6. Sustainability Goals & Achievements Check
  console.log('[6/7] Testing Sustainability Goals & Milestone Achievements Engine...');
  const goalsRes = await request(app)
    .put('/api/v1/impact/goals')
    .send({
      weeklyCo2eGoalKg: 30,
      weeklyPm25GoalGrams: 90,
      weeklyActionsGoalCount: 8,
      transportModeTarget: 'metro_rail',
    });

  if (goalsRes.status !== 200 || !goalsRes.body.success) {
    throw new Error(`Goals update failed: ${JSON.stringify(goalsRes.body)}`);
  }
  console.log(`  ✓ Goals Updated: Weekly CO2e Target set to ${goalsRes.body.data.weeklyCo2eGoalKg} kg`);

  const achRes = await request(app).get('/api/v1/impact/achievements');
  if (achRes.status !== 200 || !achRes.body.success) {
    throw new Error(`Achievements fetch failed: ${JSON.stringify(achRes.body)}`);
  }
  console.log(`  ✓ Achievements Evaluated: ${achRes.body.data.length} total achievements in catalog`);
  achRes.body.data.forEach((a: any) => {
    console.log(`    - [${a.code}] ${a.title}: ${a.description} (Unlocked: ${a.unlockedAt ? 'YES' : 'NO'})`);
  });
  console.log('');

  // 7. Weekly Environmental Impact Report Generation
  console.log('[7/7] Generating Audited Weekly Environmental Impact Report...');
  const reportRes = await request(app).get('/api/v1/impact/weekly-report');

  if (reportRes.status !== 200 || !reportRes.body.success) {
    throw new Error(`Weekly report generation failed: ${JSON.stringify(reportRes.body)}`);
  }

  const report = reportRes.body.data;
  console.log(`  ✓ Report Title: "${report.summaryTitle}"`);
  console.log(`  ✓ Audit Range: ${report.weekRange}`);
  console.log(`  ✓ Engine Mode: ${report.isAiGenerated ? 'Google Gemini 2.5 Flash' : 'Grounded Atmospheric Analytics Engine'}`);
  console.log(`  ✓ Model: ${report.modelUsed}`);
  console.log(`  ✓ Executive Summary: "${report.executiveSummary.substring(0, 110)}..."`);
  console.log(`  ✓ Avoided CO2e: ${report.headlineMetrics.totalCo2eAvoidedKg} kg`);
  console.log(`  ✓ Avoided PM2.5 Soot: ${report.headlineMetrics.totalPm25SootAvoidedGrams} g`);
  console.log(`  ✓ Equivalent Annual Trees: ${report.headlineMetrics.treesEquivalentAnnualAbsorption} mature trees`);
  console.log(`  ✓ Highlights (${report.keyHighlights.length}):`);
  report.keyHighlights.forEach((hl: string) => console.log(`    * ${hl}`));
  console.log(`  ✓ Health Analysis: "${report.climateHealthAnalysis.substring(0, 95)}..."`);
  console.log(`  ✓ Next Week Recommendations (${report.smartHabitRecommendations.length}):`);
  report.smartHabitRecommendations.forEach((r: any) => {
    console.log(`    * [${r.category}] ${r.recommendation} (Impact: ${r.expectedImpact})`);
  });
  console.log(`  ✓ Methodology Verification: "${report.methodologyVerification.substring(0, 80)}..."\n`);

  console.log('========================================================================');
  console.log('  SUCCESS: ALL 7 ENVIRONMENTAL IMPACT TRACKER SUITES VERIFIED CLEANLY!   ');
  console.log('========================================================================');
}

runImpactE2EVerification().catch((err) => {
  console.error('\nE2E VERIFICATION FAILED:', err);
  process.exit(1);
});
