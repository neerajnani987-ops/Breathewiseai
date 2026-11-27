# 🍃 BreatheWise AI – Urban Air Quality Assistant

> **Virtual Prompt Wars – Challenge 6 Submission**  
> *A GenAI-powered assistant helping families and communities navigate severe winter smog and urban air pollution through low-emission routines, indoor air-quality hacks, and sustainable alternatives with transparent impact explanations.*

[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-blue.svg)](https://www.typescriptlang.org/)
[![React](https://img.shields.io/badge/React-19.0-61dafb.svg)](https://react.dev/)
[![Node.js](https://img.shields.io/badge/Node.js-22.x-green.svg)](https://nodejs.org/)
[![Vite](https://img.shields.io/badge/Vite-6.x-purple.svg)](https://vitejs.dev/)
[![Google Gemini](https://img.shields.io/badge/Google_Gemini-2.5_Flash-orange.svg)](https://ai.google.dev/)
[![WCAG](https://img.shields.io/badge/WCAG-2.2_Level_AA-success.svg)](https://www.w3.org/WAI/standards-guidelines/wcag/)
[![Tests](https://img.shields.io/badge/Tests-205_Passed_(100%25)-brightgreen.svg)]()

---

## 📖 Table of Contents
1. [Problem Statement & Solution Overview](#problem-statement--solution-overview)
2. [Key Platform Capabilities](#key-platform-capabilities)
3. [System Architecture](#system-architecture)
4. [Technology Stack](#technology-stack)
5. [Local Setup & Quickstart](#local-setup--quickstart)
6. [Environment Variables Guide](#environment-variables-guide)
7. [API Gateway Overview](#api-gateway-overview)
8. [Testing & Quality Assurance](#testing--quality-assurance)
9. [Security & Compliance](#security--compliance)
10. [Accessibility (WCAG 2.2 AA)](#accessibility-wcag-22-aa)
11. [Production Deployment Guide](#production-deployment-guide)
12. [Deliverables & Competition Documentation](#deliverables--competition-documentation)

---

## 1. Problem Statement & Solution Overview

### The Challenge
Severe winter smog and urban air pollution episodes (such as nocturnal radiation inversions in the Indo-Gangetic Plain and industrial valleys) endanger millions of families. Particulate matter ($\text{PM}_{2.5}$) penetrates deeply into pulmonary alveoli and enters the bloodstream, aggravating asthma, cardiovascular conditions, and pregnancy risks. Consumers are flooded with confusing numbers, deceptive marketing (e.g. claims that houseplants replace air purifiers), and uncoordinated advice.

### The BreatheWise AI Solution
BreatheWise AI is an enterprise-grade environmental copilot that bridges atmospheric data science and everyday consumer life:
1. **Real Atmospheric Telemetry:** Ingests live Open-Meteo European CAMS $0.1^\circ$ reanalysis data, detecting surface thermal inversion traps.
2. **Context-Aware Gemini GenAI:** Combines Google Gemini 2.5 Flash with the 7-part **Direct Impact Framework** to explain why recommendations matter biologically and environmentally.
3. **Diurnal Daily Routine Planner:** Tailors schedules around solar convective troughs (1:30 PM – 3:30 PM) for micro-ventilation and necessary errands, keeping windows sealed during morning inversion peaks.
4. **Indoor CADR Physics Engine:** Sizes true mechanical HEPA requirements for 4.8 Air Changes per Hour (ACH) and provides DIY Corsi-Rosenthal box guides.
5. **Transparent Impact Analytics:** Quantifies avoided $\text{CO}_2\text{e}$ and tailpipe $\text{PM}_{2.5}$ using DEFRA 2024 and EPA standards.
6. **Family & Community Ecosystem:** Coordinates shared clean-air chores and neighborhood challenges with privacy-preserving opt-in leaderboards.

---

## 2. Key Platform Capabilities

- **Live AQI Dashboard:** Radial US EPA AQI gauge (0–500), EAQI scale, multi-pollutant breakdown ($\text{PM}_{2.5}$, $\text{PM}_{10}$, $\text{NO}_2$, $\text{O}_3$, $\text{CO}$, $\text{SO}_2$), WHO exceedance multiples, and CAMS model provenance.
- **AI Clean-Air Health Advisor:** Gemini 2.5 Flash SDK copilot with adversarial prompt injection defenses, myth-busting intelligence, and a deterministic Grounded Atmospheric Rules Engine fallback.
- **Personalized Daily Planner:** 5-section daily habit organizer (Morning, Commute, Afternoon, Evening, Night) with habit checkboxes, task regeneration, and particulate dose avoided toasts.
- **Indoor Air Optimizer:** Physics-based Clean Air Delivery Rate (CADR) room sizer, filter condition multipliers, ventilation timing recommendations, and maintenance reminders.
- **Environmental Impact Tracker:** DEFRA/EPA emissions calculator comparing solo vehicles against transit/carpooling/EVs, personal eco-scores, and weekly AI impact reports.
- **Family Hub:** Multi-tenant household creation with 6-character invitation codes, role-based access control (Owner, Admin, Member), and shared clean-air chores.
- **Community Clean-Air Platform:** Neighborhood challenges (*"Idle-Free School Zones"*, *"Carpool Week"*), participatory knowledge feed with reporting, and pseudonymous leaderboards.

---

## 3. System Architecture

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                          BREATHEWISE AI TOPOLOGY                             │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                             │
│  [ FRONTEND VIEWPORT: React 19 + TypeScript + Vite + Tailwind CSS ]          │
│    ├── 9 Code-Split Pages via React.lazy & Suspense                         │
│    ├── Design System (Nature Greens #1b3b2b & High-Contrast Charcoals)      │
│    ├── WCAG 2.2 AA (Skip Link, Modal Focus Traps, Isolated Live Regions)    │
│    └── Zod Typed API Client Layer                                           │
│                                │                                            │
│                                ▼ HTTP / JSON                                │
│                                                                             │
│  [ BACKEND GATEWAY: Node.js 22 + Express + TypeScript ]                     │
│    ├── Security: Helmet CSP, Rate Limiting (100 req/15m), Token Blacklist   │
│    ├── Spatial Cache: ~1.1km LRU Memory Cache (15-min TTL, in-flight dedupe)│
│    ├── Physics Engines: CADR (ASHRAE 4.8 ACH), Emissions (DEFRA/EPA AP-42)  │
│    └── AI Layer: Google Gemini 2.5 Flash SDK + Grounded Rules Engine        │
│                                │                                            │
│              ┌─────────────────┴─────────────────┐                          │
│              ▼                                   ▼                          │
│  [ GOOGLE GEMINI API ]              [ OPEN-METEO AIR QUALITY API ]          │
│  • Direct Impact Framework          • Copernicus CAMS 0.1° Reanalysis       │
│  • Zero-Hallucination Guardrails    • Surface Meteorological Telemetry      │
│                                                                             │
│              ┌───────────────────────────────────┐                          │
│              ▼                                                              │
│  [ CLOUD FIRESTORE & FIREBASE AUTH ]                                        │
│  • Strict Multi-Tenant Isolation (firestore.rules)                          │
│  • Household Role-Based Access Control (Owner / Admin / Member)             │
│                                                                             │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## 4. Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 19, TypeScript 5.7, Vite 6, Tailwind CSS 3.4, Lucide React Icons |
| **Backend** | Node.js 22 LTS, Express.js 4.21, TypeScript 5.7, Zod 3.24, Axios |
| **GenAI** | Google Gemini 2.5 Flash (`@google/genai`), Grounded Rules Engine Fallback |
| **Atmospheric Data** | Open-Meteo Air Quality API, Copernicus CAMS Regional Model (0.1°) |
| **Database & Auth** | Cloud Firestore, Firebase Authentication, Declarative Security Rules |
| **Testing** | Vitest 5.1, React Testing Library 16, Supertest 7, jsdom 31 |
| **Security & DevOps** | Helmet, express-rate-limit, Docker, Vercel, Render |

---

## 5. Local Setup & Quickstart

### Prerequisites
- Node.js 20.x or 22.x LTS
- npm 10.x or pnpm

### Quick Installation

```bash
# 1. Clone the repository
git clone https://github.com/your-username/breathewise-ai.git
cd breathewise-ai

# 2. Install dependencies across both workspaces
cd server && npm install
cd ../client && npm install
cd ..

# 3. Configure environment variables (optional for local testing)
cp server/.env.example server/.env
cp client/.env.example client/.env

# 4. Run the full-stack test suite (205 tests)
npm test

# 5. Build for production
npm run build

# 6. Start the backend server (runs on port 5000)
npm run dev:server

# 7. In a separate terminal, start the Vite frontend (runs on port 3000)
npm run dev:client
```

Open your browser to `http://localhost:3000`.

---

## 6. Environment Variables Guide

### Server Configuration ([`server/.env.example`](file:///c:/challenge6/server/.env.example))
```bash
# Server Port Configuration (Defaults to 5000)
PORT=5000

# Node Environment ('production' activates Helmet CSP, error masking & CORS)
NODE_ENV=production

# Google Gemini API Key (Optional: Falls back to Grounded Rules Engine if omitted)
GEMINI_API_KEY=your_gemini_api_key_here

# Allowed CORS Origins (Comma-separated)
ALLOWED_ORIGINS=http://localhost:3000,https://breathewise.vercel.app
```

### Client Configuration ([`client/.env.example`](file:///c:/challenge6/client/.env.example))
```bash
# Backend Gateway Endpoint
VITE_API_BASE_URL=http://localhost:5000/api/v1
```

*Note:* Gemini API keys and server secrets are **never** included or bundled in the frontend client.

---

## 7. API Gateway Overview

All endpoints are prefixed with `/api/v1` and protected by rate limiting and correlation IDs:

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/v1/health` | Gateway liveness probe & system health diagnostics |
| `GET` | `/api/v1/ready` | Gateway readiness probe, memory statistics, and cache metrics |
| `GET` | `/api/v1/aqi/current` | Live atmospheric telemetry & meteorological conditions |
| `GET` | `/api/v1/aqi/forecast` | 36-hour diurnal smog trend & multi-day forecasts |
| `GET` | `/api/v1/aqi/search` | Debounced geocoding search across global municipalities |
| `POST` | `/api/v1/ai/chat` | Context-grounded Gemini 2.5 Flash conversational advice |
| `POST` | `/api/v1/routines/generate`| Synthesizes a personalized 5-section daily clean-air plan |
| `PUT` | `/api/v1/routines/preferences` | Updates household, commute, and vulnerability preferences |
| `POST` | `/api/v1/indoor-air/cadr` | CADR sizing physics calculation (4.8 ACH target) |
| `GET` | `/api/v1/indoor-air/ventilation` | Solar convective trough ventilation window recommendations |
| `POST` | `/api/v1/impact/calculate-transport` | DEFRA 2024 transport emissions avoided calculation |
| `POST` | `/api/v1/family-community/household` | Creates a new family household with invite codes |
| `GET` | `/api/v1/family-community/community/challenges` | Active neighborhood clean-air challenges |

---

## 8. Testing & Quality Assurance

BreatheWise AI is backed by an automated test suite with **205 passing tests across 16 test suites (100% pass rate)**:

```bash
# Execute entire test suite
npm test

# Execute server tests only (176 tests)
npm run test:server

# Execute client tests only (29 tests)
npm run test:client
```

### Test Coverage Highlights:
- **Unit & Physics Tests:** CADR room calculations, transport emissions models, and energy savings formulas.
- **Integration Tests:** REST API validation schemas, query parameter handling, and error response shapes.
- **Security Tests:** 12 prompt injection vectors, rate limiting (429), token revocation, and stack trace masking.
- **Database Rules:** Multi-tenant user data isolation and household RBAC permissions in `firestore.rules`.
- **E2E Journeys:** 7 full user journeys (A through G) verifying the complete user experience.
- **Accessibility Tests:** 13 WCAG tests verifying focus traps, skip links, aria-labels, and live regions.

---

## 9. Security & Compliance

- **Adversarial Prompt Injection Defense:** User inputs pass through `sanitizeUserPrompt` before reaching the AI model, neutralizing 12 known jailbreak and delimiter patterns while enforcing a 1,000-character boundary.
- **Token Blacklisting:** In-memory token revocation registry immediately invalidates logged-out or compromised sessions.
- **Multi-Tenant Firestore Rules:** Strict database rules prevent cross-user data leakage.
- **HTTP Gateway Hardening:** Enforces Helmet security headers, 100 KB payload bounds, IP rate limiting, and production stack trace masking.

---

## 10. Accessibility (WCAG 2.2 AA)

Certified compliant with **W3C WCAG 2.2 Level AA**:
- **Bypass Blocks:** Visible `#main-content` skip link allows keyboard users to bypass navigation.
- **Modal Focus Management:** Traps Tab/Shift+Tab focus within active dialogs, dismisses on `Escape`, and restores focus to the triggering element upon close.
- **High-Contrast Typography:** Muted text token `charcoal-400` calibrated to `#5e6861` ($5.01:1$ contrast against white).
- **Color Independence:** Never relies on color alone for AQI severity; pairs visual tints with explicit text labels (*"Unhealthy"*), numeric index bands, and distinctive iconography.
- **Isolated AI Live Regions:** Dedicated polite live region announces new responses without re-reading the entire chat history.

---

## 11. Production Deployment Guide

### Deploying Frontend to Vercel
1. Connect repository to [Vercel](https://vercel.com).
2. Set Root Directory to `client` (or use root [`vercel.json`](file:///c:/challenge6/vercel.json)).
3. Build Command: `npm run build` | Output Directory: `dist`.
4. Add Environment Variable: `VITE_API_BASE_URL=https://your-api-gateway.onrender.com/api/v1`.
5. Deploy. SPA rewrites are handled automatically via `vercel.json`.

### Deploying Backend to Render / Cloud Run
1. Connect repository to [Render](https://render.com).
2. Select **Blueprint** to use [`render.yaml`](file:///c:/challenge6/render.yaml), or create a Web Service pointing to `server`.
3. Build Command: `npm install && npm run build` | Start Command: `npm start`.
4. Add Environment Variables: `NODE_ENV=production`, `ALLOWED_ORIGINS=https://your-frontend.vercel.app`, `GEMINI_API_KEY=...`.
5. Health Check: `/api/v1/health`.

---

## 12. Deliverables & Competition Documentation

Comprehensive documentation has been authored in the project repository:
- [**`FINAL_PROJECT_AUDIT.md`**](file:///c:/challenge6/FINAL_PROJECT_AUDIT.md): Complete repository and architecture audit across all 12 modules.
- [**`COMPETITION_EVALUATION_SCORECARD.md`**](file:///c:/challenge6/COMPETITION_EVALUATION_SCORECARD.md): Evidence-based assessment across the 6 competition dimensions.
- [**`PROBLEM_ALIGNMENT_REPORT.md`**](file:///c:/challenge6/PROBLEM_ALIGNMENT_REPORT.md): Direct mapping against the 9 Challenge 6 problem areas.
- [**`FINAL_BUG_REGISTER.md`**](file:///c:/challenge6/FINAL_BUG_REGISTER.md): Log of all 22 identified and resolved defects and vulnerabilities.
- [**`DEMO_WALKTHROUGH.md`**](file:///c:/challenge6/DEMO_WALKTHROUGH.md): 11-step hackathon demonstration script for judges.
- [**`PRODUCTION_DEPLOYMENT_REPORT.md`**](file:///c:/challenge6/PRODUCTION_DEPLOYMENT_REPORT.md): Complete cloud hosting architecture and deployment runbooks.
- [**`LIVE_DEMO_TEST_REPORT.md`**](file:///c:/challenge6/LIVE_DEMO_TEST_REPORT.md): Verification report for the 7 primary user journeys.
- [**`WCAG_ACCESSIBILITY_AUDIT.md`**](file:///c:/challenge6/WCAG_ACCESSIBILITY_AUDIT.md): Detailed WCAG 2.2 Level AA compliance verification.
- [**`INCLUSIVE_DESIGN_GUIDELINES.md`**](file:///c:/challenge6/INCLUSIVE_DESIGN_GUIDELINES.md): Inclusive UX standards and component contracts.
- [**`SUBMISSION_CHECKLIST.md`**](file:///c:/challenge6/SUBMISSION_CHECKLIST.md): Complete competition submission verification checklist.
- [**`LIMITATIONS_AND_FUTURE_SCOPE.md`**](file:///c:/challenge6/LIMITATIONS_AND_FUTURE_SCOPE.md): Scientific limitations and future roadmap.
