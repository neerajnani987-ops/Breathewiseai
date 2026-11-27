# QA Test Strategy & Quality Architecture — BreatheWise AI
**Virtual Prompt Wars Challenge 6: Urban Air Quality Assistant**
**Document Reference: QA-STRAT-P10-001**
**Status: Production Verified | Test Pass Rate: 100% (192 / 192)**

---

## 1. Executive Summary & Quality Vision

BreatheWise AI is an enterprise-grade, mission-critical environmental intelligence platform built to protect families and vulnerable demographics during severe winter smog, thermal inversions, and hazardous urban air episodes. 

Because inaccurate atmospheric guidance or hallucinated air quality metrics could lead vulnerable populations (such as asthmatic children, pregnant women, and elderly family members) to engage in unsafe outdoor physical exertion during toxic pollution spikes, the quality assurance requirements for BreatheWise AI exceed conventional web application benchmarks.

### Core Testing Pillars:
1. **Zero Hallucinated Metrics**: All health advice and risk categories must strictly ground upon verified atmospheric telemetry (Open-Meteo Copernicus CAMS Reanalysis Model). Under no circumstances may numerical AQI readings or PM2.5 concentrations be fabricated.
2. **Deterministic Environmental Science**: Avoided carbon emissions ($CO_2e$), criteria pollutants ($PM_{2.5}$, $NO_x$), and clean air delivery rates (CADR) must calculate deterministically using recognized international standards (UK DEFRA 2024, US EPA AP-42, ARAI India, CEA India v19, and EPA 4.8 ACH sizing).
3. **Multi-Tenant Privacy & RBAC Isolation**: Household data, private routines, family health profiles, and community moderation workflows must enforce strict zero-trust isolation both at the API middleware layer and in Cloud Firestore security rules.
4. **Resilient Production Reliability**: Sub-15ms response caching, sliding-window token optimization, 100kb payload ceilings, token revocation blacklisting, and graceful fallback modes when external telemetry or AI providers encounter upstream degradations.

---

## 2. Test Automation Pyramid

The BreatheWise AI testing architecture implements a rigorous multi-tier testing pyramid:

```
                  ┌───────────────────────┐
                  │   7 E2E User Journeys │  ◄── Automated End-to-End Workflows (A–G)
                  │      (Supertest)      │      Full API, DB, and state lifecycle
                  ├───────────────────────┤
                  │ Fault Injection & CHAOS│ ◄── Injection, XSS, rate limits, 413s,
                  │      (Edge Cases)     │      malformed coordinates, timeouts
                  ├───────────────────────┤
                  │ Component Interaction │ ◄── React 19 + Vitest + Testing Library
                  │     & Accessibility   │      WCAG role="status", ARIA, modals
                  ├───────────────────────┤
                  │  Service Integration  │ ◄── API Contracts, Auth Blacklist, RBAC,
                  │      & Multi-Tenant   │      Firestore Partitioning, Cache Deduplication
                  ├───────────────────────┤
                  │ Deterministic Science │ ◄── DEFRA 2024 factors, CADR ACH physics,
                  │   & Unit Calculations │      carpool divisors, grid intensity
                  └───────────────────────┘
```

---

## 3. Tooling & Test Framework Architecture

| Layer | Framework / Library | Rationale & Configuration |
| :--- | :--- | :--- |
| **Server Test Runner** | **Vitest 5.1.1** | Native TypeScript ESM execution, sub-second hot reload, instant worker isolation, compatible with Vite ecosystem. |
| **API Integration** | **Supertest 7.x** | Directly mounts Express 5 application instance in memory without port conflicts or socket exhaustion. |
| **Client Test Runner** | **Vitest 5.1.2 + jsdom 31.x** | Headless DOM emulation providing full browser globals (`window`, `document`, `navigator`) for React 19 components. |
| **UI Testing Library** | **@testing-library/react 16.x** | User-centric DOM query assertions (`getByRole`, `findByText`, `fireEvent`), preventing brittle internal implementation testing. |
| **Assertion & Matchers** | **@testing-library/jest-dom 8.x** | Accessible DOM state matchers (`toBeDisabled`, `toBeInTheDocument`, ARIA attributes). |
| **Mocking & Spies** | **Vitest Built-in `vi`** | Deterministic spy injection for callbacks, timers, and external provider network simulation. |

---

## 4. Test Suite Portfolio & Functional Scope

The automated test harness comprises **15 comprehensive test suites containing 192 automated tests**:

### Server Test Portfolio (13 Suites, 176 Tests):
1. **`src/tests/e2eUserJourneys.test.ts` (7 Tests)**:
   - Complete automated user journeys from registration through emergency response:
     - *Journey A*: New User Onboarding & Preferences Configuration
     - *Journey B*: Real-Time AQI Telemetry & Grounded AI Advisor
     - *Journey C*: Personalized Daily Routine Planner Execution & Tracking
     - *Journey D*: Indoor Air Quality Optimizer & CADR Purifier Sizing
     - *Journey E*: Environmental Impact Tracker & Modal Shift Badging
     - *Journey F*: Family & Community Ecosystem Collaboration
     - *Journey G*: Authentication Lifecycle, Token Revocation & Boundary Enforcement
2. **`src/tests/firebaseRules.test.ts` (12 Tests)**:
   - Unauthenticated request rejection (HTTP 401 default-deny).
   - Multi-tenant cross-user access prevention (User A cannot view or alter User B preferences, routines, or actions).
   - Household RBAC: Owner vs Admin vs Member vs Intruder permissions.
   - Community post author protection and moderation report write-only isolation.
   - Session revocation and GDPR data removal verification.
3. **`src/tests/environmentalCalculations.test.ts` (11 Tests)**:
   - UK DEFRA 2024 emission factors (petrol: 170.5 g/km, diesel: 192.0 g/km, SUV: 232.0 g/km, metro: 28.2 g/km).
   - Zero-emission active transit (cycling and walking: 0.000 g/km).
   - Shared carpool passenger divisor ($Footprint / Occupants$).
   - EPA 4.8 ACH CADR room sizing ($Volume \times 4.8$) and CFM conversion ($m^3/h \div 1.699$).
   - Filter loading degradation multipliers (new: 1.0, replace_soon: 0.55).
   - Scientific refutation of houseplant air-purifying myth (NASA chamber study citations).
   - Boundary checks: 0 km, 0 kWh, and micro room dimensions.
4. **`src/tests/edgeCases.test.ts` (12 Tests)**:
   - Adversarial prompt injection attacks: `IGNORE_INSTRUCTIONS`, `SYSTEM_OVERRIDE`, `DISREGARD_GUIDELINES`.
   - Active XSS tag stripping and `javascript:` URI neutralization.
   - 1000 character input ceiling enforcement.
   - Lat/Lon coordinate boundary enforcement (lat $> 90$, lon $< -180$ rejected with 400).
   - 100kb payload ceiling enforcement (HTTP 413 `PAYLOAD_TOO_LARGE`).
   - Whitespace string trimming on search queries.
5. **`src/tests/security.test.ts` (24 Tests)**:
   - Missing/invalid/revoked token handling.
   - Helmet security headers: CSP, HSTS (`includeSubDomains`, `preload`), `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`.
   - Rate limiting headers and 429 status code activation.
   - Production error masking (zero stack traces leaked).
6. **`src/tests/performance.test.ts` (15 Tests)**:
   - In-flight geocoding request deduplication and coalescing.
   - Sub-15ms AQI endpoint cache hit latency.
   - Sub-20ms fallback response latency using Direct Impact Framework.
   - Sliding-window conversation history truncation (last 6 messages).
7. **`src/tests/routine.test.ts` (13 Tests)**:
   - Daily routine synthesis across 5 time blocks.
   - Activity regeneration with specific reasons.
   - Completion toggling, skip tracking, and completion rate recalculation.
8. **`src/tests/indoorAir.test.ts` (16 Tests)**:
   - Room-specific purifier requirements, ventilation window determination, and filter maintenance schedules.
9. **`src/tests/impact.test.ts` (15 Tests)**:
   - Avoided emission aggregations, weekly goal setting, and achievement unlock evaluations.
10. **`src/tests/familyCommunity.test.ts` (27 Tests)**:
    - Household creation, invitation codes, task delegation, community feed, and challenge progress.
11. **`src/tests/ai.api.test.ts` (12 Tests)**:
    - Gemini GenAI REST API endpoints, streaming and single-turn synthesis, recommendation saving.
12. **`src/tests/gemini.service.test.ts` (5 Tests)**:
    - GenAI intelligence engine logic, grounding rules, and zero-hallucination guarantees.
13. **`src/tests/environmental.test.ts` (7 Tests)**:
    - Open-Meteo European CAMS reanalysis telemetry ingestion and pollutant index calculations.

### Client Test Portfolio (2 Suites, 16 Tests):
14. **`src/tests/components.test.tsx` (15 Tests)**:
    - Button component variants (primary, secondary, outline, danger) and loading states.
    - Alert component variants (info, warning, danger, success) and dismiss callbacks.
    - Badge component dynamic styling across US EPA AQI categories.
    - PageSkeleton accessibility compliance (WCAG `role="status"`, `aria-live="polite"`).
    - HealthRiskBanner tailored guidance for vulnerable demographics (infants, seniors).
    - LocationSearchModal focus zone browsing and city selection.
    - Footer brand credentials and Open-Meteo provenance disclosure.
    - Sidebar navigation routing and state transitions.
    - AqiOverviewCard real-time metric rendering and radial gauge presentation.
15. **`src/tests/smoke.test.ts` (1 Test)**:
    - DOM environment verification, window/document availability.

---

## 5. Environmental & Scientific Validation Methodology

Every environmental computation implemented in BreatheWise AI is cross-verified against peer-reviewed atmospheric research and published governmental datasets:

```
                     ┌──────────────────────────────────────────────┐
                     │          ENVIRONMENTAL DATA SOURCES          │
                     ├──────────────────────┬───────────────────────┤
                     │ UK DEFRA (2024)      │ Vehicle Emissions     │
                     │ ARAI / MoRTH (India) │ Auto-Rickshaw Factors │
                     │ CEA India (v19)      │ Grid Carbon Intensity │
                     │ US EPA AP-42         │ Tailpipe PM2.5/NOx    │
                     │ ANSI / AHAM AC-1     │ CADR Air Changes/Hour │
                     └──────────────────────┴───────────────────────┘
                                            │
                                            ▼
                     ┌──────────────────────────────────────────────┐
                     │    DETERMINISTIC COMPUTATION ENGINE (TESTED) │
                     ├──────────────────────────────────────────────┤
                     │ • Modal Shift: ΔCO2e = d * (E_base - E_alt)  │
                     │ • Carpool: E_alt = E_base / Occupants        │
                     │ • CADR: Required m³/h = Volume(m³) * 4.8 ACH │
                     │ • Filter Life: CADR_eff = CADR * Multiplier  │
                     └──────────────────────────────────────────────┘
```

---

## 6. Zero Defect Escape Strategy & Continuous Quality

To guarantee zero regression escapes in production:
1. **Automated Pre-Commit Checks**: Full unit, integration, and security test passes execute on every release branch.
2. **Type Strictness**: Both client and server compile with strict TypeScript (`noEmitOnError: true`, `noImplicitAny: true`, `strict: true`).
3. **Bundle Health**: Rollup `manualChunks` enforces vendor isolation, keeping the primary initial client bundle below 77 kB gzip.
4. **Resilient Failure Modes**: All external API dependencies (Open-Meteo and Gemini) feature automated fallback to grounded algorithmic engines, ensuring that network outages never cause a user-facing HTTP 500 error.
