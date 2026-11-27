# BreatheWise AI — Phased Development Roadmap

> **Virtual Prompt Wars Challenge 6: Urban Air Quality Assistant**  
> **Execution Strategy:** Test-Driven, Modular & Architecture-Aligned  
> **Target Status:** Production Ready  

---

## 1. Roadmap Overview & Timeline

The implementation is structured into **7 disciplined phases**, ensuring that core foundations, verified telemetry grounding, and backend security are established before assembling frontend visual components.

```mermaid
gantt
    title BreatheWise AI Implementation Phases
    dateFormat  YYYY-MM-DD
    section Phase 1: Foundation
    Workspace Scaffolding & Packages       :active, p1_1, 2026-11-24, 1d
    Shared Types & DTO Definitions        :active, p1_2, 2026-11-24, 1d
    section Phase 2: Grounding & Engine
    Open-Meteo Integration & Cache Layer  :p2_1, 2026-11-24, 1d
    Gemini GenAI Structured Client        :p2_2, 2026-11-24, 1d
    Deterministic Impact Calculator       :p2_3, 2026-11-24, 1d
    section Phase 3: Backend REST API
    Firebase Admin Auth Middleware        :p3_1, 2026-11-24, 1d
    Controllers & Zod Route Handlers      :p3_2, 2026-11-24, 1d
    section Phase 4: Frontend Shell
    Vite + React 19 + Tailwind Setup      :p4_1, 2026-11-24, 1d
    Auth & AirQuality Contexts            :p4_2, 2026-11-24, 1d
    section Phase 5: Feature Modules
    AQI Radial Gauge & Diurnal Curves     :p5_1, 2026-11-24, 1d
    AI Routine Planner & Checklists       :p5_2, 2026-11-24, 1d
    Indoor Hacks & DIY Purifier Wizard    :p5_3, 2026-11-24, 1d
    Community Pledge Board & AI Drawer    :p5_4, 2026-11-24, 1d
    section Phase 6: Quality & Validation
    Unit & Integration Test Suites        :p6_1, 2026-11-24, 1d
    Accessibility (a11y) & Performance    :p6_2, 2026-11-24, 1d
```

---

## 2. Phase-by-Phase Deliverables

### Phase 1: Foundation, Workspace Scaffolding & Shared Types
- **Goal:** Set up strict TypeScript monorepo tooling, root package management, and write unified contract types in `shared/types/`.
- **Tasks:**
  1. Configure root `package.json` with concurrently running workspace scripts (`npm run dev`, `npm run build`, `npm run test`).
  2. Setup `server/` with Node.js, Express, TypeScript, ts-node-dev, Zod, and helmet.
  3. Setup `client/` with Vite, React 19, TypeScript, Tailwind CSS, Lucide icons, and Axios.
  4. Implement `shared/types/`:
     - `aqi.ts`: Environmental snapshot, pollutants, diurnal hourly breakdown.
     - `routine.ts`: Routine task, impact metrics, schedule items.
     - `indoor.ts`: Indoor audit inputs, room specifications, hack recommendations.
     - `community.ts`: Pledge models, aggregated statistics.
     - `user.ts`: Household demographics, vulnerability flags, commute profiles.

### Phase 2: Grounding Services & Deterministic AI Engine
- **Goal:** Create the zero-hallucination data pipeline connecting Open-Meteo and Google Gemini.
- **Tasks:**
  1. **Open-Meteo Service (`server/src/services/openMeteo.service.ts`):**
     - Fetch current AQI (US AQI & European AQI), PM2.5, PM10, NO2, O3, CO, SO2.
     - Fetch 24-hr hourly forecast curve.
     - In-memory coordinate grid LRU cache with 20-minute TTL to shield external APIs.
  2. **Google Gemini Service (`server/src/services/gemini.service.ts`):**
     - Initialize `@google/genai` or official Google GenAI SDK.
     - Build strict system prompt templates forbidding metric alteration.
     - Enforce `responseSchema` for guaranteed JSON structure.
  3. **Deterministic Impact Engine (`server/src/services/impactCalculator.service.ts`):**
     - Formulate physical calculation models for lung dose avoided ($\mu\text{g} \text{ PM}_{2.5}$), personal risk score reduction, and community transport $\text{CO}_2\text{e}$ savings.

### Phase 3: Backend REST Controllers & Middleware
- **Goal:** Expose secure, validated, and resilient REST endpoints.
- **Tasks:**
  1. `auth.middleware.ts`: Verify Firebase ID tokens via `firebase-admin`, extract `req.user`. Include fallback development token support for testing.
  2. `validate.middleware.ts`: Generic Zod request body/query validator.
  3. `rateLimiter.ts`: Prevent abuse and quota exhaustion.
  4. Implement Controllers:
     - `aqi.controller.ts`: Current AQI, hourly forecasts, geocoded search.
     - `routine.controller.ts`: AI-generated routines, task completion toggling, historical retrieval.
     - `indoor.controller.ts`: Infiltration risk calculations, Corsi-Rosenthal DIY generator.
     - `community.controller.ts`: Pledge commitments, global impact aggregator.
     - `ai.controller.ts`: Conversational assistant with context grounding.

### Phase 4: Frontend Core Infrastructure & Layout Shell
- **Goal:** Build the React 19 application shell with responsive navigation and state management.
- **Tasks:**
  1. Implement Tailwind theme styling with AQI color palette (Good $\to$ Moderate $\to$ Unhealthy for Sensitive $\to$ Unhealthy $\to$ Very Unhealthy $\to$ Hazardous).
  2. Implement `AuthContext.tsx` with Firebase Web SDK (Google Sign-In, Email Sign-In, Guest Mode).
  3. Implement `AirQualityContext.tsx` maintaining selected coordinates, city, live AQI data, and loading states.
  4. Build reusable atomic components in `components/common/`:
     - `Button.tsx`, `Card.tsx`, `Badge.tsx`, `Modal.tsx`, `Input.tsx`, `Spinner.tsx`.
  5. Assemble layout components in `components/layout/`:
     - `Navbar.tsx` (with dynamic location switcher and AQI pill).
     - `Sidebar.tsx` / Tab navigation for switching views.
     - `Footer.tsx` with Open-Meteo & Gemini attributions.

### Phase 5: Feature Modules Implementation
- **Goal:** Deliver the user-facing functional modules.
- **Tasks:**
  1. **Live Air Quality Dashboard (`components/air-quality/`):**
     - `AqiGauge.tsx`: Visual radial SVG gauge displaying current US AQI and category.
     - `PollutantCard.tsx`: Grid showing exact PM2.5, PM10, NO2, O3 with WHO guideline comparison.
     - `HourlySmogChart.tsx`: Visual bar/line chart highlighting peak smog and safe diurnal windows.
     - `HealthRiskBanner.tsx`: Personalized risk warnings according to household vulnerabilities.
  2. **AI Low-Emission Routine Planner (`components/routines/`):**
     - `RoutineGeneratorForm.tsx`: Lifestyle input modal (commute, children, exercise).
     - `RoutineTimeline.tsx`: Interactive chronologically ordered schedule.
     - `RoutineItemCard.tsx`: Checkbox toggle for completed actions, displaying personal risk reduction and emissions abated.
     - `ImpactMetricBadge.tsx`: Displays cumulative daily savings.
  3. **Indoor Hacks & Audit Wizard (`components/indoor-hacks/`):**
     - `IndoorAuditWizard.tsx`: Step-by-step form assessing room size, windows, purifiers, and stove types.
     - `DiyPurifierGuide.tsx`: Interactive visual guide for building a Corsi-Rosenthal box.
     - `VentilationAdvisor.tsx`: Clear instructions on when to seal vs when to micro-ventilate.
  4. **Community Action & Pledge Board (`components/community/`):**
     - `EmissionPledgeBoard.tsx`: Pledge selector with real-time impact estimations.
     - `CommunityImpactStats.tsx`: Cumulative counters for kg of PM2.5 and metric tons of CO2e avoided.
  5. **Interactive AI Advisor Drawer (`components/ai-advisor/`):**
     - `ChatDrawer.tsx`: Collapsible side panel for natural language queries.
     - `QuickPromptPills.tsx`: Contextual instant prompts ("Can my kids play outside today?", "Best mask for two-wheelers?").

### Phase 6: Verification, Testing & Polish
- **Goal:** Guarantee production reliability, code quality, and accessibility.
- **Tasks:**
  1. Unit tests for AQI conversions and deterministic impact formulas.
  2. Integration tests for Express routes and Zod validation schemas.
  3. WCAG 2.1 AA accessibility audit:
     - Color contrast validation on AQI badges.
     - ARIA attributes on interactive charts, modals, and drawers.
     - Keyboard navigation (Tab, Enter, Escape).
  4. Performance audit: bundle size check, Vite build optimization, fast first contentful paint (FCP).

### Phase 7: Production Readiness & Documentation
- **Goal:** Final deployment readiness.
- **Tasks:**
  1. Comprehensive environment configuration guides (`.env.example` on server and client).
  2. Production build verification (`npm run build`).
  3. Complete walkthrough and demonstration scenarios.

---

## 3. Immediate Next Step

**Await user review and approval** of the architecture specification (`PROJECT_ARCHITECTURE.md`), API contracts (`API_DOCUMENTATION.md`), and phased development roadmap (`DEVELOPMENT_ROADMAP.md`). Upon approval, proceed directly with **Phase 1: Foundation, Workspace Scaffolding & Shared Types**.
