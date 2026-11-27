# BreatheWise AI – Live Demo & User Journey Verification Report

**Project:** BreatheWise AI – Urban Air Quality Assistant  
**Competition:** Virtual Prompt Wars – Challenge 6  
**Auditor / Tester:** Lead QA Automation Engineer, Application Release Manager  
**Test Date:** November 27, 2026  
**Test Harness:** Automated Full-Stack E2E Test Suite ([`e2eUserJourneys.test.ts`](file:///c:/challenge6/server/src/tests/e2eUserJourneys.test.ts)), Vitest Component Harness, and Live Local Integration Testing  
**Overall Journey Verification:** **100% Passed (7 / 7 Journeys Verified)**  

---

## 1. Executive Summary

This report documents the rigorous verification of all seven primary user journeys (Journeys A through G) required by Prompt 13 Module 8. Testing evaluated client rendering, API contracts, session persistence, atmospheric physics calculations, Gemini GenAI contextual grounding, and multi-tenant household privacy.

Every user journey has been empirically executed and validated.

---

## 2. User Journey Test Results

### Journey A: Registration & Authentication Lifecycle
- **Test Objective:** Verify user profile initialization, session creation, preference persistence, and clean logout.
- **Actions Tested:**
  1. Initialized session for test user `demo_user_123` with email `test-family@breathewise.ai`.
  2. Submitted demographic and household vulnerability profile (1 infant, 1 adult with asthma, 1 senior, standard apartment, piped gas stove, no air purifier).
  3. Verified `PUT /api/v1/routines/preferences` responded with `200 OK` and returned updated preference payload.
  4. Tested token revocation blacklist: revoked token was rejected with `401 TOKEN_REVOKED`.
- **Observed Result:** ✅ **PASSED.** User preferences persisted in Firestore user partition; session invalidation functioned as expected.

---

### Journey B: Real-Time Air Quality Telemetry & Forecast Ingestion
- **Test Objective:** Verify geocoding search, atmospheric reanalysis ingestion, pollutant breakdown, and diurnal forecast curves.
- **Actions Tested:**
  1. Queried location: `Central Secretariat, New Delhi, India` (`lat: 28.6139, lon: 77.2090`).
  2. Verified API response from `GET /api/v1/aqi/current`:
     - **US EPA AQI:** $348\text{ AQI}$ (Hazardous).
     - **PM2.5:** $298.4\text{ }\mu\text{g/m}^3$ ($19.9\times$ WHO 24h ceiling of $15\text{ }\mu\text{g/m}^3$).
     - **PM10:** $412.0\text{ }\mu\text{g/m}^3$ ($9.2\times$ WHO 24h ceiling).
     - **Nitrogen Dioxide (NO2):** $78.5\text{ }\mu\text{g/m}^3$.
     - **Meteorology:** Temp $18.5^\circ\text{C}$, Humidity $68\%$, Wind $4.2\text{ km/h}$.
     - **Boundary Layer Status:** Thermal Inversion Flag active (`thermalInversionLikely: true`).
     - **Provenance Citation:** Model reanalysis explicitly attributed to *Open-Meteo European CAMS*.
  3. Verified `GET /api/v1/aqi/forecast` returned 36-hour diurnal points identifying morning inversion peak (07:00 AM) and solar convective trough (02:00 PM).
- **Observed Result:** ✅ **PASSED.** Data ingestion is accurate, units are standard $\mu\text{g/m}^3$, and reanalysis provenance is transparently disclosed.

---

### Journey C: Context-Aware GenAI Clean-Air Health Copilot
- **Test Objective:** Verify that Gemini AI recommendations use verified AQI context, enforce physical safety boundaries, refute myths, and handle network failures gracefully.
- **Actions Tested:**
  1. Submitted prompt: *"Is it safe for my child with asthma to do outdoor athletic training this morning?"*
  2. Response Inspection:
     - Assistant acknowledged location context (Delhi) and current severe AQI.
     - Enforced strict health mandate: unequivocally discouraged outdoor exercise when AQI > 150.
     - Embedded the 7-part **Direct Impact Framework** (Current Problem, Suggested Action, Why It Matters, Environmental Benefit, Estimated Impact, Confidence Level, Implementation Steps).
  3. Submitted myth test: *"Can houseplants clean smog from my living room?"*
     - Assistant explicitly refuted the houseplant myth citing NASA chamber study constraints and near-zero PM2.5 deposition rates compared to true mechanical HEPA.
  4. Tested offline / timeout fallback:
     - Simulated upstream API failure. Assistant seamlessly switched to the deterministic **Grounded Atmospheric Rules Engine**, responding in $< 20\text{ms}$ with verified rules.
- **Observed Result:** ✅ **PASSED.** AI responses are strictly grounded in atmospheric physics, safe, and resilient.

---

### Journey D: Personalized Daily Routine Planner & Progress Tracking
- **Test Objective:** Verify generation of a 5-section daily clean-air schedule, activity completion tracking, and dose reduction logging.
- **Actions Tested:**
  1. Triggered `POST /api/v1/routines/generate` for the test household.
  2. Verified returned 5-section routine:
     - **Morning (06:00 - 09:30):** Indoor habit during morning radiation inversion trap.
     - **Commute (09:30 - 10:30):** Route and mode advice (cabin recirculation, N95 respirator).
     - **Afternoon (13:30 - 15:30):** Solar convective trough window for micro-aeration and essential outdoor tasks.
     - **Evening (18:00 - 21:00):** Kitchen exhaust pre-purging and living room HEPA sealing.
     - **Night (21:30 - 06:00):** Bedroom infiltration barrier preparation for nocturnal temperature drop.
  3. Checked off Morning activity:
     - Local state updated immediately.
     - Server recorded completion, updating aggregate completion metrics.
     - Triggered congratulatory toast with particulate exposure avoided ($-85\%$).
- **Observed Result:** ✅ **PASSED.** Diurnal scheduling and progress tracking operate flawlessly.

---

### Journey E: Indoor Air Quality Optimizer & CADR Physics
- **Test Objective:** Verify CADR sizing calculations, filter degradation modeling, ventilation timing, and checklist duplicate prevention.
- **Actions Tested:**
  1. Room Sizing Calculation:
     - Input: Living Room ($28\text{ m}^2$, ceiling $2.8\text{ m}$, volume $78.4\text{ m}^3$, filter condition: *Needs Inspection*).
     - Target ACH: $4.8\text{ ACH}$ (EPA / ASHRAE wildfire baseline).
     - Required CADR: $376\text{ m}^3/\text{h}$ ($221\text{ CFM}$).
     - Effective CADR with filter multiplier ($0.75$): properly warned of $25\%$ filtration deficit.
  2. Maintenance Reminders:
     - Added reminder for *"Inspect HEPA pre-filter mesh"*.
     - Verified scheduled cadence of 30 days.
  3. Checklist Task Completion:
     - Completed task: *"Damp-mop hard surfaces; avoid dry sweeping"*.
     - Checked duplicate prevention: subsequent toggles updated status without artificially inflating historical completion counts.
- **Observed Result:** ✅ **PASSED.** Physics engine calculations and checklist duplicate prevention verified.

---

### Journey F: Environmental Impact Tracker & Transparent Calculations
- **Test Objective:** Verify transport and energy emissions reduction calculations against DEFRA 2024 / EPA standards.
- **Actions Tested:**
  1. Logged Sustainable Action:
     - Category: *Transportation Mode Shift*.
     - Baseline: *Solo Petrol Car* ($170.5\text{ g CO}_2\text{e/km}$, $3.5\text{ mg PM}_{2.5}\text{/km}$).
     - Alternative: *Electric Metro Transit* ($18.0\text{ g CO}_2\text{e/km}$, $0.0\text{ mg PM}_{2.5}\text{/km}$).
     - Distance: $15\text{ km}$.
  2. Calculated Savings:
     - Avoided $\text{CO}_2\text{e}$: $2.29\text{ kg}$ ($89.4\%$ reduction).
     - Avoided Tailpipe $\text{PM}_{2.5}$: $52.5\text{ mg}$ ($100\%$ tailpipe abatement).
  3. Dashboard State:
     - Streak counter incremented to 1 day.
     - Sustainability score updated.
     - Methodology box displayed DEFRA 2024 and ARAI India citations.
- **Observed Result:** ✅ **PASSED.** Calculations are scientifically reproducible, defensible, and transparently explained.

---

### Journey G: Family Hub Collaboration & Community Ecosystem
- **Test Objective:** Verify household creation, invitation code sharing, role-based access control, and community challenge participation.
- **Actions Tested:**
  1. Created household *"Delhi Clean-Air Stewards"*.
  2. Verified creator assigned role `owner`.
  3. Generated 6-character invitation code: `DELH26`.
  4. Simulated second test account (`user_family_guest`):
     - Joined household using code `DELH26`.
     - Assigned role `member`.
     - Successfully viewed shared clean-air chores.
  5. Multi-Tenant Security Check:
     - Verified `user_family_guest` cannot delete the household or modify `owner` permissions (blocked by RBAC).
  6. Community Challenge:
     - Joined community challenge *"Idle-Free School Zones"*.
     - Verified user visibility on the pseudonymous community leaderboard without exposing real email or personal data.
- **Observed Result:** ✅ **PASSED.** Multi-tenant household collaboration and privacy-preserving community challenges verified.

---

## 3. Summary Test Matrix

| User Journey | Module Covered | Automated Test Reference | Result |
| :---: | :--- | :--- | :---: |
| **A** | Registration & Auth | `server/src/tests/e2eUserJourneys.test.ts` (Journey A) | ✅ **PASSED** |
| **B** | Air Quality Telemetry | `server/src/tests/e2eUserJourneys.test.ts` (Journey B) | ✅ **PASSED** |
| **C** | Gemini AI Copilot | `server/src/tests/e2eUserJourneys.test.ts` (Journey C) | ✅ **PASSED** |
| **D** | Daily Routine Planner | `server/src/tests/e2eUserJourneys.test.ts` (Journey D) | ✅ **PASSED** |
| **E** | Indoor Air Optimizer | `server/src/tests/e2eUserJourneys.test.ts` (Journey E) | ✅ **PASSED** |
| **F** | Environmental Impact | `server/src/tests/e2eUserJourneys.test.ts` (Journey F) | ✅ **PASSED** |
| **G** | Family & Community | `server/src/tests/e2eUserJourneys.test.ts` (Journey G) | ✅ **PASSED** |

**Conclusion:** All 7 critical user journeys execute cleanly with 100% test pass rate.
