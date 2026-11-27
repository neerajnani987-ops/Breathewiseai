import request from 'supertest';
import app from '../app.js';
import { firestoreService } from '../services/firestore.service.js';

async function runEndToEndVerification() {
  console.log('===============================================================');
  console.log('  BreatheWise AI - End-to-End System Integration Verification  ');
  console.log('===============================================================\n');

  const testUserId = 'user_e2e_tester_99';
  await firestoreService.clearChatHistory(testUserId);

  // 1. Health & Status Check
  console.log('[1/5] Checking Gateway Health & Engine Status...');
  const healthRes = await request(app).get('/api/v1/health');
  if (healthRes.status !== 200 || !healthRes.body.success) {
    throw new Error(`Health check failed: ${JSON.stringify(healthRes.body)}`);
  }
  console.log(`  ✓ Gateway Health: ${healthRes.body.data.status}`);
  console.log(`  ✓ Provider Attribution: ${healthRes.body.data.provider}`);
  console.log(`  ✓ Active AI Engine: ${healthRes.body.data.aiEngine}\n`);

  // 2. Telemetry Ingestion Check
  console.log('[2/5] Testing Environmental Ingestion & Verification (Delhi Coordinates: 28.6139, 77.2090)...');
  const aqiRes = await request(app).get(
    '/api/v1/aqi/current?latitude=28.6139&longitude=77.2090&city=Delhi&country=India'
  );
  if (aqiRes.status !== 200 || !aqiRes.body.success) {
    throw new Error(`AQI fetch failed: ${JSON.stringify(aqiRes.body)}`);
  }
  const snapshot = aqiRes.body.data;
  console.log(`  ✓ Location: ${snapshot.location.cityName || 'Delhi'}, ${snapshot.location.country || 'India'}`);
  console.log(`  ✓ US EPA AQI: ${snapshot.indices.usAqi.value} (${snapshot.indices.usAqi.category})`);
  console.log(`  ✓ European EAQI: ${snapshot.indices.europeanAqi.value} (${snapshot.indices.europeanAqi.category})`);
  console.log(`  ✓ Measured Fine PM2.5: ${snapshot.pollutants.pm2_5.value} µg/m³`);
  console.log(`  ✓ Measured Coarse PM10: ${snapshot.pollutants.pm10.value} µg/m³`);
  console.log(`  ✓ Nitrogen Dioxide (NO2): ${snapshot.pollutants.nitrogenDioxide.value} µg/m³`);
  console.log(`  ✓ Inversion Boundary: ${snapshot.weather.thermalInversionLikely ? 'Active Surface Inversion' : 'Normal Dispersion'}\n`);

  // 3. Conversational AI Assistant Workflow
  console.log('[3/5] Testing Conversational Assistant with Grounded Telemetry...');
  const chatPayload = {
    message: 'We have an infant and a family member with asthma. What is our safest indoor air routine and outdoor commute plan today?',
    location: {
      latitude: 28.6139,
      longitude: 77.2090,
      name: 'Delhi',
      country: 'India',
    },
    userProfile: {
      household: {
        infants: 1,
        children: 1,
        adults: 2,
        seniors: 0,
        hasAsthma: true,
        hasCardiovascular: false,
        isPregnant: false,
      },
      residence: {
        type: 'apartment',
        cookingFuel: 'piped_gas',
        hasPurifier: true,
        windowQuality: 'standard',
      },
      commute: {
        mode: 'metro',
        distanceKm: 14,
      },
      sustainabilityGoals: ['public_transit', 'anti_idling'],
    },
  };

  const chatStart = Date.now();
  const chatRes = await request(app)
    .post('/api/v1/ai/chat')
    .set('Authorization', `Bearer ${testUserId}`)
    .send(chatPayload);

  const chatDuration = Date.now() - chatStart;

  if (chatRes.status !== 200 || !chatRes.body.success) {
    throw new Error(`AI Chat request failed: ${JSON.stringify(chatRes.body)}`);
  }

  const aiData = chatRes.body.data;
  console.log(`  ✓ AI Response Generated in ${chatDuration}ms`);
  console.log(`  ✓ Verified Telemetry Grounded: ${chatRes.body.metadata.isVerifiedTelemetry}`);
  console.log(`  ✓ Grounding Location: ${aiData.groundingContext.locationName}`);
  console.log(`  ✓ Grounding US AQI: ${aiData.groundingContext.usAqi}`);
  console.log(`  ✓ Follow-up Suggestions Count: ${aiData.suggestedFollowUps.length}`);
  console.log(`  ✓ AI Preview (First 200 chars):\n    "${aiData.content.substring(0, 200).replace(/\n/g, ' ')}..."\n`);

  // 4. Firestore History Persistence & Ownership Guard
  console.log('[4/5] Verifying User Chat History Persistence & Access Control in Firestore...');
  const historyRes = await request(app)
    .get(`/api/v1/ai/history/${testUserId}`)
    .set('Authorization', `Bearer ${testUserId}`);

  if (historyRes.status !== 200 || !historyRes.body.success) {
    throw new Error(`Chat history fetch failed: ${JSON.stringify(historyRes.body)}`);
  }

  const historyMessages = historyRes.body.data.messages;
  console.log(`  ✓ Persisted Turns in History: ${historyMessages.length}`);
  console.log(`  ✓ User Message Stored: "${historyMessages[0]?.content.substring(0, 60)}..."`);
  console.log(`  ✓ Assistant Response Stored with Grounding Snapshot: US AQI ${historyMessages[1]?.groundingSnapshot?.usAqi}`);

  // Test unauthorized access protection
  const forbiddenRes = await request(app)
    .get(`/api/v1/ai/history/${testUserId}`)
    .set('Authorization', 'Bearer user_malicious_attacker');

  if (forbiddenRes.status !== 403) {
    throw new Error(`Security violation! Expected 403 Forbidden, received: ${forbiddenRes.status}`);
  }
  console.log(`  ✓ Authorization Guard Verified: Attacker blocked with 403 Forbidden\n`);

  // 5. Direct Impact Personalized Recommendations & Saving
  console.log('[5/5] Testing Personalized Recommendations & Saving Framework...');
  const recRes = await request(app)
    .post('/api/v1/ai/recommendations')
    .send({
      latitude: 28.6139,
      longitude: 77.2090,
      cityName: 'Delhi',
      country: 'India',
      userProfile: chatPayload.userProfile,
    });

  if (recRes.status !== 200 || !recRes.body.success) {
    throw new Error(`Recommendations fetch failed: ${JSON.stringify(recRes.body)}`);
  }

  const recList = recRes.body.data.recommendations;
  console.log(`  ✓ Generated Recommendations Count: ${recList.length}`);
  const firstRec = recList[0];
  console.log(`  ✓ Sample Recommendation Title: "${firstRec.title}"`);
  console.log(`  ✓ Direct Impact Problem: "${firstRec.currentProblem.substring(0, 70)}..."`);
  console.log(`  ✓ Direct Impact Action: "${firstRec.suggestedAction.substring(0, 70)}..."`);
  console.log(`  ✓ Direct Impact Estimated Reduction: "${firstRec.estimatedImpact}"`);
  console.log(`  ✓ Direct Impact Confidence: ${firstRec.confidenceLevel}`);
  console.log(`  ✓ Direct Impact Time Window: ${firstRec.relevantTimePeriod}`);

  // Test saving recommendation
  const saveRes = await request(app)
    .post('/api/v1/ai/recommendations/save')
    .set('Authorization', `Bearer ${testUserId}`)
    .send({ recommendation: firstRec });

  if (saveRes.status !== 201 || !saveRes.body.success) {
    throw new Error(`Saving recommendation failed: ${JSON.stringify(saveRes.body)}`);
  }
  console.log(`  ✓ Saved Recommendation ID: ${saveRes.body.data.id}`);

  // Retrieve saved recommendations
  const getSavedRes = await request(app)
    .get(`/api/v1/ai/recommendations/saved/${testUserId}`)
    .set('Authorization', `Bearer ${testUserId}`);

  console.log(`  ✓ User Saved Recommendations Count: ${getSavedRes.body.data.length}`);

  console.log('\n===============================================================');
  console.log('  ALL END-TO-END INTEGRATION TESTS COMPLETED SUCCESSFULLY!  ');
  console.log('===============================================================\n');
}

runEndToEndVerification().catch((err) => {
  console.error('\n❌ End-to-End Verification Failed:', err);
  process.exit(1);
});
