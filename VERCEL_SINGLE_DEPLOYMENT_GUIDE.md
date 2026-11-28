# BreatheWise AI — Single Vercel Deployment Guide
## Complete Guide for Deploying Frontend and Backend on a Single Vercel Project

**Project:** BreatheWise AI – Your Personal Urban Air Quality Companion  
**Challenge:** Virtual Prompt Wars – Challenge 6: Urban Air Quality Assistant  
**Architecture:** Single Vercel Project · Single Public Domain · Monorepo Serverless Function (`api/index.ts`) + Vite SPA (`client/dist`)  
**Status:** Verified & Production Ready  

---

## 1. Architectural Overview

BreatheWise AI is engineered to deploy as a **unified, single Vercel deployment**. Both the React + TypeScript frontend and the Express + TypeScript backend reside in a single repository and run on a **single public domain** (e.g., `https://breathewise.vercel.app`).

```
                    ┌─────────────────────────────────────────────────────────┐
                    │               Unified Public Domain                     │
                    │           https://breathewise.vercel.app                │
                    └────────────────────────────┬────────────────────────────┘
                                                 │
                        ┌────────────────────────┴────────────────────────┐
                        │              Vercel Edge Router                 │
                        │                (vercel.json)                    │
                        └────────────┬───────────────────────┬────────────┘
                                     │                       │
             Path matches `/api/(.*)`│                       │ All other paths `/(.*)`
                                     ▼                       ▼
                    ┌─────────────────────────┐     ┌─────────────────────────┐
                    │ Vercel Serverless Node  │     │   Static Asset Hosting  │
                    │       Runtime           │     │       (Edge CDN)        │
                    │      api/index.ts       │     │       client/dist       │
                    │  (Express App Wrapper)  │     │     (Vite React App)    │
                    ├─────────────────────────┤     ├─────────────────────────┤
                    │ • /api/v1/health        │     │ • index.html (SPA)      │
                    │ • /api/v1/aqi/*         │     │ • /assets/*.js          │
                    │ • /api/v1/auth/*        │     │ • /assets/*.css         │
                    │ • /api/v1/routines/*    │     │ • /icons, /manifest     │
                    │ • /api/v1/indoor-air/*  │     └─────────────────────────┘
                    │ • /api/v1/ai/*          │
                    │ • /api/v1/impact/*      │
                    │ • /api/v1/community/*   │
                    └─────────────────────────┘
```

### Key Advantages of Single-Domain Deployment
1. **Zero Cross-Origin Preflights (No CORS Latency):** Browser requests to `/api/v1` are strictly same-origin. Preflight `OPTIONS` handshakes are eliminated, saving 100–300ms on every API interaction.
2. **Elimination of Cold Backend Sleep (No Render Spin-up Delays):** Traditional free tier platforms (Render, Railway) spin down idle servers, causing 50+ second cold-start delays. Vercel Serverless Functions initialize in under 250ms.
3. **Single SSL/TLS Certificate:** No separate domain management, DNS record routing, or certificate expiration issues.
4. **Synchronized Deployments:** A single `git push main` compiles both frontend and backend atomically, preventing version skew between client contracts and API schemas.

---

## 2. Monorepo Project Structure

```
C:\challenge6\
├── api/
│   └── index.ts                 # Vercel Serverless Function entry point (Express adapter)
├── client/                      # React 19 + TypeScript + Vite frontend
│   ├── src/
│   │   ├── config/
│   │   │   ├── api.ts           # Central API base URL resolver (defaults to '/api/v1')
│   │   │   └── firebase.ts      # Client Firebase Authentication configuration
│   │   ├── services/            # All 7 frontend API services using relative routing
│   │   ├── components/          # UI components (Header, Footer, Alert, Card, etc.)
│   │   └── pages/               # Application views (Dashboard, AI, Planner, Indoor, etc.)
│   ├── vite.config.ts           # Vite build config with dev proxy to http://localhost:5000
│   └── package.json             # Frontend dependencies and build script
├── server/                      # Express + TypeScript backend
│   ├── src/
│   │   ├── app.ts               # Core Express app, middleware, CORS, security, route mounts
│   │   ├── routes/              # Express API routers (/health, /aqi, /auth, /ai, etc.)
│   │   ├── services/            # Environmental, Gemini, Impact, Routine, Cache services
│   │   └── tests/               # 15 Vitest test files (205 tests, 100% passing)
│   ├── tsconfig.json            # Server TypeScript configuration
│   └── package.json             # Backend dependencies and test scripts
├── vercel.json                  # Root Vercel routing, build output, rewrites, and headers
├── package.json                 # Root monorepo orchestration & dependencies
└── tsconfig.json                # Root TypeScript configuration for api/index.ts
```

---

## 3. Deployment Methods

### Method A: GitHub Integration via Vercel Dashboard (Recommended)

This is the standard, zero-maintenance CI/CD approach for hackathon evaluations and production.

#### Step 1: Push Repository to GitHub
Ensure the repository is committed and pushed to your GitHub account:
```powershell
git add .
git commit -m "feat: complete single Vercel deployment architecture"
git push origin main
```

#### Step 2: Import into Vercel
1. Log in to your [Vercel Dashboard](https://vercel.com).
2. Click **Add New...** > **Project**.
3. Select your GitHub repository (`breathewise-ai` or `challenge6`).
4. In the **Configure Project** screen, set:
   - **Project Name:** `breathewise-ai` (or your preferred name)
   - **Framework Preset:** `Vite`
   - **Root Directory:** `./` (Leave as root directory)

#### Step 3: Configure Build and Output Settings
Vercel automatically detects `vercel.json`, but verify the overrides in the dashboard:
- **Build Command:** `npm run build`
- **Output Directory:** `client/dist`
- **Install Command:** `npm install`

#### Step 4: Configure Environment Variables
Expand **Environment Variables** and enter the production variables detailed in [VERCEL_ENVIRONMENT_VARIABLES.md](file:///C:/challenge6/VERCEL_ENVIRONMENT_VARIABLES.md):
- `NODE_ENV` = `production`
- `GEMINI_API_KEY` = `your_gemini_api_key`
- `ALLOWED_ORIGINS` = `https://breathewise.vercel.app,https://*.vercel.app`
- `VITE_FIREBASE_API_KEY` = `your_firebase_api_key`
- `VITE_FIREBASE_AUTH_DOMAIN` = `your_project.firebaseapp.com`
- `VITE_FIREBASE_PROJECT_ID` = `your_project_id`
- *(See full list in VERCEL_ENVIRONMENT_VARIABLES.md)*

#### Step 5: Deploy
Click **Deploy**. Vercel will:
1. Run `npm install` across all dependencies.
2. Execute `npm run build` (`npm --prefix server run build && npm --prefix client run build`).
3. Package `api/index.ts` into a serverless function.
4. Upload `client/dist` to global Edge CDN.
5. Provide your live production URL (e.g., `https://breathewise-ai.vercel.app`).

---

### Method B: Vercel CLI Deployment

Deploy directly from your terminal using the official Vercel CLI.

#### Step 1: Install Vercel CLI Globally
```powershell
npm install -g vercel
```

#### Step 2: Login to Vercel
```powershell
vercel login
```

#### Step 3: Link Project & Pull Environment
Run in `C:\challenge6`:
```powershell
vercel link
```
Follow the interactive prompts:
- Set up and deploy `C:\challenge6`? **Yes**
- Which scope? **Select your personal/team account**
- Link to existing project? **No**
- What's your project's name? **breathewise-ai**
- In which directory is your code located? **./**

#### Step 4: Add Environment Variables via CLI
```powershell
vercel env add NODE_ENV production
vercel env add GEMINI_API_KEY production
vercel env add ALLOWED_ORIGINS production
vercel env add VITE_FIREBASE_API_KEY production
vercel env add VITE_FIREBASE_AUTH_DOMAIN production
vercel env add VITE_FIREBASE_PROJECT_ID production
```

#### Step 5: Deploy to Production
```powershell
vercel --prod
```
The CLI will output the deployed production URL and inspection dashboard link.

---

## 4. Vercel Configuration Deep Dive (`vercel.json`)

```json
{
  "$schema": "https://openapi.vercel.sh/vercel.json",
  "version": 2,
  "buildCommand": "npm run build",
  "outputDirectory": "client/dist",
  "framework": "vite",
  "rewrites": [
    {
      "source": "/api/v1/(.*)",
      "destination": "/api"
    },
    {
      "source": "/api/(.*)",
      "destination": "/api"
    },
    {
      "source": "/api",
      "destination": "/api"
    },
    {
      "source": "/((?!assets/|favicon\\.ico|manifest\\.json|robots\\.txt|.*\\..*).*)",
      "destination": "/index.html"
    }
  ],
  "headers": [
    {
      "source": "/api/(.*)",
      "headers": [
        { "key": "X-Content-Type-Options", "value": "nosniff" },
        { "key": "X-Frame-Options", "value": "DENY" },
        { "key": "X-XSS-Protection", "value": "1; mode=block" },
        { "key": "Referrer-Policy", "value": "strict-origin-when-cross-origin" }
      ]
    },
    {
      "source": "/assets/(.*)",
      "headers": [
        { "key": "Cache-Control", "value": "public, max-age=31536000, immutable" }
      ]
    }
  ]
}
```

### Explanation of Rewrite Mechanics
1. **`/api/v1/(.*)` -> `/api`:**  
   Directs every API request (e.g., `/api/v1/aqi/current?latitude=28.61&longitude=77.20`) to the Vercel Node function defined in `api/index.ts`.
2. **`api/index.ts` Path Normalization:**  
   Vercel's rewrite router passes the original request path to Express. `api/index.ts` contains a normalization guard:
   ```typescript
   if (req.url && !req.url.startsWith('/api') && req.url.startsWith('/v1')) {
     req.url = `/api${req.url}`;
   }
   ```
   This guarantees that Express routes mounted at `/api/v1/...` match reliably regardless of edge rewrites.
3. **SPA Fallback `/(.*)` -> `/index.html`:**  
   Guarantees that direct browser navigation to client routes (e.g., `/dashboard`, `/ai-chat`, `/indoor-air`, `/planner`, `/family-hub`) serves `index.html` so React Router takes over client-side navigation. Assets with file extensions (`.js`, `.css`, `.png`, `.svg`) are excluded from fallback and served directly from CDN cache.

---

## 5. Post-Deployment Verification & Smoke Testing

After deployment completes, perform the following live verification tests against your live domain:

### Test 1: API Health Check Probe
```bash
curl -i https://<your-project>.vercel.app/api/v1/health
```
**Expected Response:** HTTP 200 OK
```json
{
  "success": true,
  "data": {
    "status": "operational",
    "timestamp": "2026-11-28T...",
    "securityProfile": "hardened-pci-dss-owasp-v2026",
    "environment": "production"
  }
}
```

### Test 2: Readiness Probe & Cache Stats
```bash
curl -i https://<your-project>.vercel.app/api/v1/ready
```
**Expected Response:** HTTP 200 OK
```json
{
  "success": true,
  "data": {
    "status": "ready",
    "cacheStats": {
      "aqiCacheSize": 0,
      "aiCacheSize": 0,
      "geocodingCacheSize": 0
    }
  }
}
```

### Test 3: Atmospheric Telemetry Ingestion (Delhi Coordinates)
```bash
curl -i "https://<your-project>.vercel.app/api/v1/aqi/current?latitude=28.6139&longitude=77.2090&cityName=Delhi&country=India"
```
**Expected Response:** HTTP 200 OK with real-time US EPA AQI, EAQI, PM2.5, PM10, and full provenance attribution.

### Test 4: Demo Account Authentication
```bash
curl -i -X POST https://<your-project>.vercel.app/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"user@breathewise.ai","password":"BreatheSafe2026!"}'
```
**Expected Response:** HTTP 200 OK with JWT token and user profile object.

### Test 5: Frontend UI Validation Checklist
1. Open `https://<your-project>.vercel.app/` in a browser.
2. Confirm the Landing Page renders with hero illustration and atmospheric statistics.
3. Click **Demo Accounts** and sign in as **Primary Resident** (`user@breathewise.ai`).
4. Verify Dashboard displays live AQI gauge, pollutant cards, and personalized recommendations.
5. Navigate to **Daily Routine Planner** -> Generate routine based on current AQI.
6. Navigate to **Indoor Air Guide** -> Verify active air purifier hacks and seal recommendations.
7. Navigate to **AI Assistant** -> Test chat query ("Can I take a morning walk today?").
8. Test **Sign Out** and verify clean session invalidation.

---

## 6. Troubleshooting & Operational Runbook

| Symptom | Probable Cause | Corrective Action |
| :--- | :--- | :--- |
| `FUNCTION_INVOCATION_TIMEOUT` (504) | Serverless execution exceeded default 15s limit (e.g. Gemini slow response) | GeminiService has built-in 8s timeout with instant grounded atmospheric fallback. Check Vercel function timeout in project settings. |
| `CORS Error` in Browser Console | Request sent with unexpected `Origin` header | Ensure `ALLOWED_ORIGINS` includes your specific custom domain or Vercel preview domain in Vercel project settings. |
| White Screen on Deep Link Refresh (e.g. `/dashboard`) | Missing SPA rewrite rule | Verify `vercel.json` contains the SPA fallback rewrite to `/index.html`. |
| `401 Unauthorized` on New User Registration | Firebase Admin credentials missing | In demo mode, accounts authenticate via validated local records. For live Firebase, configure `VITE_FIREBASE_*` and `FIREBASE_*` environment variables. |
| In-Memory Cache Reset | Serverless function container recycled | BreatheWise AI uses stateless architecture. All user data is persisted in Firestore; caches are non-critical optimizations with immediate re-fetch. |
