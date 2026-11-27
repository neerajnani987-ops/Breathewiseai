# BreatheWise AI — Environmental Impact Tracker & Transparent Emissions Engine
**Virtual Prompt Wars — Challenge 6 | System Architecture & Scientific Verification Report**

---

## 1. Executive Summary

The **BreatheWise AI Environmental Impact Tracker** is an evidence-based analytics platform and interactive ledger designed to quantify, visualize, and gamify sustainable personal decisions. It empowers urban families to track their contributions to clean air and climate stabilization through verified emissions accounting.

Unlike generic green trackers that fabricate arbitrary sustainability percentages or conflate tailpipe emissions with personal inhaled exposure, BreatheWise AI enforces **strict atmospheric integrity**:
- **Separation of Metrics:** Distinguishes global greenhouse gas mitigation ($\text{kg CO}_2\text{e}$) from localized toxic tailpipe particulate soot abatement ($\text{g PM}_{2.5}$).
- **Documented Emission Standards:** Computes savings strictly derived from UK DEFRA 2024 Conversion Factors, US EPA AP-42 combustion databases, and Central Electricity Authority (CEA) India Baseline v19.
- **Explainable Scoring:** Personal Sustainability Score ($0–100$) is rule-based and transparent, incorporating habit streak consistency, modal diversity, and goal attainment without artificial inflation.
- **Anti-Fraud Guard:** Prevents duplicate action logging on the same calendar day from double-counting points or inflating community ledgers.
- **Weekly Environmental Report:** Generates structured weekly intelligence via Google Gemini 2.5 Flash with a guaranteed deterministic Grounded Atmospheric Fallback.

---

## 2. Documented Scientific Emission Factors & Methodologies

All emission factors are housed in a dedicated, decoupled calculation service (`server/src/services/emissionsCalculator.service.ts`) and never hardcoded in UI templates.

### A. Transportation Baseline Fleet Emission Factors
Derived from **UK DEFRA 2024 Conversion Factors for Company Reporting** and **US EPA AP-42 Compilation of Air Pollutant Emission Factors**:

| Vehicle Category | Description & Displacement | $\text{CO}_2\text{e}$ Factor ($\text{g/km}$) | Tailpipe $\text{PM}_{2.5}$ Factor ($\text{mg/km}$) | Combustion $\text{NO}_x$ Factor ($\text{mg/km}$) |
| :--- | :--- | :---: | :---: | :---: |
| **Petrol Sedan** | Average 1.2L–1.6L petrol engine | $170.5$ | $3.50$ | $42.0$ |
| **Diesel Sedan** | Average 1.5L–2.0L diesel engine | $192.0$ | $5.20$ | $82.0$ |
| **Petrol SUV** | Mid-size petrol SUV / Crossover | $232.0$ | $5.80$ | $55.0$ |
| **Diesel SUV** | Mid-to-full size diesel SUV | $248.0$ | $7.10$ | $98.0$ |
| **Strong Hybrid** | Full hybrid electric vehicle | $104.0$ | $2.10$ | $22.0$ |
| **Two-Wheeler** | Motorcycle / Scooter (100cc–150cc) | $82.0$ | $4.00$ | $28.0$ |
| **Auto-Rickshaw** | CNG/LPG 3-wheeler auto-rickshaw | $95.0$ | $2.80$ | $34.0$ |

### B. Clean Mobility & Alternative Transit Factors
Calculated on a **per passenger-kilometer** basis:

| Transit Mode | Description | $\text{CO}_2\text{e}$ Factor ($\text{g/passenger-km}$) | Tailpipe $\text{PM}_{2.5}$ Factor ($\text{mg/passenger-km}$) | Tailpipe Exhaust Status |
| :--- | :--- | :---: | :---: | :---: |
| **Electric Metro Rail** | Urban Mass Rapid Transit (e.g. Delhi Metro) | $28.2$ | $0.05$ | Zero street-level tailpipe exhaust (0.05 mg brake dust) |
| **Electric City Bus** | Municipal Battery Electric Bus Transit | $38.5$ | $0.10$ | Zero street-level tailpipe exhaust |
| **CNG City Bus** | Compressed Natural Gas municipal transit bus | $64.0$ | $0.80$ | Compressed clean gas combustion |
| **Shared Carpool** | Shared passenger private vehicle | $\frac{\text{Baseline}}{\text{Occupants}}$ | $\frac{\text{Baseline}}{\text{Occupants}}$ | Allocates baseline footprint equally per occupant |
| **Bicycle / Walking** | Non-motorized active human transport | $0.0$ | $0.00$ | $100\%$ zero emissions |
| **Telework / WFH** | Avoided trip via remote collaboration | $0.0$ | $0.00$ | $100\%$ zero emissions |

#### Carpool Allocation Formula:
$$\text{Emissions}_{\text{carpool}} = \frac{\text{Distance} \times \text{Factor}_{\text{baseline}}}{\max(\text{Occupants}, 2)}$$
$$\text{Avoided}_{\text{carpool}} = \text{Baseline} - \text{Emissions}_{\text{carpool}} = \text{Baseline} \times \left(1 - \frac{1}{\text{Occupants}}\right)$$
*Example:* A $22\text{ km}$ commute in a petrol SUV ($232\text{ g/km}$) with $4$ coworkers:
- Baseline solo trip: $22 \times 232 = 5,104\text{ g CO}_2\text{e}$
- Carpool allocation: $5,104 / 4 = 1,276\text{ g CO}_2\text{e}$
- **Net Avoided Emissions:** $5,104 - 1,276 = 3,828\text{ g} = 3.83\text{ kg CO}_2\text{e}$ ($75\%$ reduction).

### C. Household Electricity Carbon Intensity
Derived from **Central Electricity Authority (CEA) India $\text{CO}_2$ Baseline Database v19 (2024)** and **US EPA eGRID 2024**:
- Combined thermal margin grid emission factor: **$0.716\text{ kg CO}_2\text{e/kWh}$**.
- Thermal coal equivalence: **$0.85\text{ lbs}$ of coal unburned** per $\text{kWh}$ conserved.

$$\text{Avoided CO}_2\text{e}_{\text{energy}} (\text{kg}) = \text{kWh}_{\text{saved}} \times 0.716$$
$$\text{Coal Equivalent Saved} (\text{lbs}) = \text{kWh}_{\text{saved}} \times 0.85$$

---

## 3. Strict Scientific Metric Distinction Framework

BreatheWise AI explicitly reinforces the boundaries between global greenhouse gas mitigation and direct human exposure:

```
+---------------------------------------------------------------------------------------+
|                              SCIENTIFIC METRIC BOUNDARIES                             |
+------------------------------------+--------------------------------------------------+
| Avoided CO2e (kg)                  | - Global planetary greenhouse gas mitigation.    |
|                                    | - Displaces power plant & fuel lifecycle carbon. |
|                                    | - Long-term climate crisis stabilization.        |
+------------------------------------+--------------------------------------------------+
| Avoided PM2.5 Soot (g)             | - Direct neighborhood-level exhaust abatement.   |
|                                    | - Eliminates toxic roadside diesel soot & NOx.   |
|                                    | - Prevents immediate ground-level accumulation.  |
+------------------------------------+--------------------------------------------------+
| Personal Inhaled Dose              | - Determined by ambient outdoor AQI, ventilation |
|                                    |   timing, CADR HEPA filtration, and N95 masks.   |
|                                    | - NEVER equated directly to tailpipe grams.      |
+------------------------------------+--------------------------------------------------+
```

Every user calculation and generated weekly report carries this disclosure:
> *"Emissions avoided represent modeled lifecycle and combustion displacement. Tailpipe particulate soot reduction directly benefits immediate ground-level breathing air, whereas $\text{CO}_2\text{e}$ represents planetary climate stabilization."*

---

## 4. Personal Sustainability Scoring System

The **Personal Sustainability Score** is an explainable, rule-based rating scaled from $10$ to $100$:

$$\text{Score} = \min\Big(100, \max\big(10, S_{\text{volume}} + S_{\text{streak}} + S_{\text{diversity}} + S_{\text{goals}}\big)\Big)$$

1. **Action Volume ($S_{\text{volume}} \le 30$):**
   - $3\text{ points}$ per verified action logged (capped at $10$ actions = $30\text{ points}$).
2. **Habit Consistency Streak ($S_{\text{streak}} \le 25$):**
   - $1\text{ day streak}$: $8\text{ points}$
   - $2–4\text{ day streak}$: $15\text{ points}$
   - $5+\text{ day streak}$: $25\text{ points}$
3. **Modal Category Diversity ($S_{\text{diversity}} \le 25$):**
   - $1\text{ category}$: $10\text{ points}$
   - $2\text{ categories}$: $18\text{ points}$
   - $3+\text{ categories}$ (e.g. Transit + Energy + Community): $25\text{ points}$
4. **Weekly Goal Attainment ($S_{\text{goals}} \le 20$):**
   - Proportional ratio: $\min\left(1.0, \frac{\text{Actual CO}_2\text{e Avoided}}{\text{Weekly Target (kg)}}\right) \times 20\text{ points}$

*Anti-Gaming Guard:* Identical actions on the same calendar day are rejected with HTTP 409 Conflict to prevent score inflation.

---

## 5. Gamification & Achievements Showcase

BreatheWise AI includes a milestone achievement engine evaluated reactively upon each action logging event:

| Badge Code | Title | Category | Unlock Criterion | Verification Logic |
| :--- | :--- | :--- | :--- | :--- |
| `FIRST_ACTION` | **First Step to Clean Air** | Milestone | Log first sustainable action | $\text{count} \ge 1$ |
| `CLEAN_COMMUTER` | **Transit Champion** | Transit | Complete 3 public transit / active trips | $\text{transitActions} \ge 3$ |
| `ENERGY_GUARDIAN` | **Energy Guardian** | Energy | Save at least 5 kWh electricity | $\sum \text{kWh} \ge 5.0$ |
| `CONSISTENCY_CHAMPION` | **Consistency Champion** | Streak | Maintain 3 consecutive days of actions | $\text{streak} \ge 3$ |
| `COMMUNITY_CHAMPION` | **Clean Air Advocate** | Community | Participate in clean air pledge / advocacy | $\text{communityActions} \ge 1$ |
| `CENTURY_CLUB` | **25kg Climate Defender** | Milestone | Avoid over 25 kg cumulative $\text{CO}_2\text{e}$ | $\sum \text{CO}_2\text{e} \ge 25.0\text{ kg}$ |
| `SOOT_REDUCER` | **Particulate Shield** | Milestone | Abate over 100 mg ($0.1\text{g}$) tailpipe $\text{PM}_{2.5}$ | $\sum \text{PM}_{2.5} \ge 0.10\text{ g}$ |

---

## 6. Architecture & Implementation Map

```
c:\challenge6\
├── client\
│   └── src\
│       ├── services\
│       │   └── impactService.ts         # Type-safe API client for calculations, actions, and reports
│       └── pages\
│           └── ImpactTrackerPage.tsx    # Premium responsive dashboard with charts, modals, and export
└── server\
    └── src\
        ├── schemas\
        │   └── impact.schema.ts         # Zod schemas for transport, energy, and action payloads
        ├── services\
        │   ├── emissionsCalculator.service.ts # DEFRA 2024 / EPA AP-42 / CEA v19 calculation engine
        │   ├── impact.service.ts        # Dashboard aggregator, scoring, achievements & Gemini report
        │   └── firestore.service.ts     # Persistent store for actions, goals, and badges
        ├── controllers\
        │   └── impact.controller.ts     # Validated HTTP request handlers with error boundary
        ├── routes\
        │   └── impact.routes.ts         # Mounted at /api/v1/impact in app.ts
        ├── tests\
        │   └── impact.test.ts           # 15 Vitest automated unit and integration tests
        └── scripts\
            └── verify-impact-e2e.ts     # Comprehensive end-to-end verification script
```

---

## 7. REST API Endpoints Specification

All endpoints are mounted under `/api/v1/impact`:

| Method | Route | Description | Auth Guard | Rate Limit |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/calculate-transport` | Calculate avoided $\text{CO}_2\text{e}$, $\text{PM}_{2.5}$, and $\text{NO}_x$ | Optional | Standard |
| `POST` | `/calculate-energy` | Calculate electricity $\text{CO}_2\text{e}$ and coal equivalent | Optional | Standard |
| `GET` | `/dashboard` | Retrieve complete metrics, goals, charts & achievements | Optional | Standard |
| `GET` | `/actions` | Retrieve recorded sustainable actions | Optional | Standard |
| `POST` | `/actions` | Log a sustainable action with duplicate guard | Optional | Standard |
| `PUT` | `/actions/:id` | Update an existing recorded action | Optional | Standard |
| `DELETE` | `/actions/:id` | Delete an action from the user's ledger | Optional | Standard |
| `GET` | `/goals` | Retrieve user's weekly sustainability targets | Optional | Standard |
| `PUT` | `/goals` | Update weekly $\text{CO}_2\text{e}$, actions, and transit target | Optional | Standard |
| `GET` | `/achievements` | Evaluate and list unlocked user achievements | Optional | Standard |
| `GET` | `/weekly-report` | Generate audited weekly report (Gemini / Grounded) | Optional | `aiRateLimiter` |

---

## 8. Automated Testing & Verification Results

### A. Vitest Test Suite (`npm test`)
All **68 tests** passed across all 6 suites:

```
 ✓ src/tests/environmental.test.ts (7 tests)
 ✓ src/tests/gemini.service.test.ts (5 tests)
 ✓ src/tests/ai.api.test.ts (12 tests)
 ✓ src/tests/routine.test.ts (13 tests)
 ✓ src/tests/indoorAir.test.ts (16 tests)
 ✓ src/tests/impact.test.ts (15 tests)

Test Files  6 passed (6)
     Tests  68 passed (68)
  Duration  3.59s
```

### B. End-to-End Live Verification Script (`verify-impact-e2e.ts`)
Run command: `npx tsx server/src/scripts/verify-impact-e2e.ts`
- **Suite 1:** Modal shift calculation ($18\text{ km}$ petrol car $\to$ electric metro) correctly output $2.56\text{ kg CO}_2\text{e}$ ($83\%$ reduction) and $0.062\text{ g PM}_{2.5}$ soot abated.
- **Suite 2:** Household energy calculation ($6.5\text{ kWh}$ saved) yielded $4.65\text{ kg CO}_2\text{e}$ and $5.52\text{ lbs}$ coal equivalent.
- **Suite 3:** Action logged successfully; duplicate submission for identical date/title immediately triggered HTTP 409 Conflict.
- **Suite 4:** Dashboard successfully aggregated $7$-day daily trends, $4$-week trends, $3$-month trends, and category breakdown.
- **Suite 5:** Action update and deletion verified.
- **Suite 6:** Goals updated and achievement catalog evaluated without duplicates.
- **Suite 7:** Audited Weekly Environmental Impact Report generated with headline metrics, health analysis, next-week recommendations, and DEFRA 2024 citations.

### C. Production Builds Verification
- **Backend Build (`tsc`):** Exited with code `0`, $0$ type errors.
- **Frontend Build (`vite build`):** Built cleanly in $6.28\text{s}$, producing optimized production bundle.
