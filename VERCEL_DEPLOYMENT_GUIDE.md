# BreatheWise AI — Complete Vercel Deployment Guide
## Step-by-Step Instructions for Single-Project Monorepo Deployment

**Project:** BreatheWise AI – Your Personal Urban Air Quality Companion  
**Challenge:** Virtual Prompt Wars – Challenge 6: Urban Air Quality Assistant  
**Repository:** `https://github.com/neerajnani987-ops/Breathewiseai`  
**Target:** 1 Vercel Project · 1 Deployment · 1 Public URL  

---

## 1. Vercel Project Settings Configuration

When importing or configuring the project on Vercel, use the exact settings below:

| Configuration Field | Exact Setting | Explanation |
| :--- | :--- | :--- |
| **Project Name** | `breathewise-ai` | Public project identifier on Vercel |
| **Root Directory** | `./` (Repository Root) | **DO NOT** select `client` or `server`. The root contains `vercel.json`, `api/`, and workspace configurations. |
| **Framework Preset** | `Vite` (or `Other`) | Vercel detects Vite and uses the custom build settings from `vercel.json`. |
| **Build Command** | `npm run build` | Executes `npm run build:server && npm run build:client` (compiles both backend and frontend). |
| **Output Directory** | `client/dist` | Points to Vite's compiled production bundle containing `index.html` and assets. |
| **Install Command** | `npm install` | Leverages npm workspaces (`client`, `server`) to install and hoist all dependencies into root `node_modules/`. |
| **Node.js Version** | `20.x` or `22.x` | Supported LTS runtime for `@vercel/node` and Express. |

---

## 2. Deployment Instructions

### Method A: Deploy via Vercel Dashboard (GitHub Integration)

1. **Commit and Push to GitHub:**
   ```powershell
   git add .
   git commit -m "feat(deploy): unified monorepo single Vercel deployment"
   git push origin main
   ```
2. **Import into Vercel:**
   * Open [vercel.com](https://vercel.com) and log in.
   * Click **Add New...** > **Project**.
   * Import the repository: `neerajnani987-ops/Breathewiseai`.
3. **Verify Build Settings:**
   * **Root Directory:** `./`
   * **Framework Preset:** `Vite`
   * **Build Command:** `npm run build`
   * **Output Directory:** `client/dist`
   * **Install Command:** `npm install`
4. **Configure Environment Variables:**
   * Add the required production environment variables (see [ENVIRONMENT_VARIABLES_GUIDE.md](file:///C:/challenge6/ENVIRONMENT_VARIABLES_GUIDE.md)).
   * Crucial variables: `NODE_ENV=production`, `ALLOWED_ORIGINS=https://*.vercel.app`, and optional `GEMINI_API_KEY`.
5. **Click Deploy:**
   * Vercel executes `npm install` (hoisting dependencies).
   * Vercel runs `npm run build` (compiling `server/` to `dist/` and `client/` to `client/dist/`).
   * Vercel discovers and packages `api/index.ts` as the serverless function.
   * The live application is provisioned at `https://breathewise-ai.vercel.app`.

---

### Method B: Deploy via Vercel CLI

1. **Install Vercel CLI Globally:**
   ```powershell
   npm install -g vercel
   ```
2. **Log In to Vercel:**
   ```powershell
   vercel login
   ```
3. **Link Repository & Set Root Directory:**
   ```powershell
   cd C:\challenge6
   vercel link
   ```
   * Set up and deploy `C:\challenge6`? **Yes**
   * Link to existing project? **No**
   * Project name: **breathewise-ai**
   * Code location: **./**
4. **Set Production Environment Variables:**
   ```powershell
   vercel env add NODE_ENV production
   vercel env add ALLOWED_ORIGINS production
   vercel env add GEMINI_API_KEY production
   ```
5. **Execute Production Deployment:**
   ```powershell
   vercel --prod
   ```

---

## 3. Post-Deployment Verification & Smoke Tests

Verify that both frontend and backend are functional on the single public domain:

### Test 1: Health Probe Check
```bash
curl -i https://<your-project>.vercel.app/api/v1/health
```
* **Expected Output:** HTTP 200 OK with `status: "operational"`, security profile details, and provider attribution.

### Test 2: Readiness Probe Check
```bash
curl -i https://<your-project>.vercel.app/api/v1/ready
```
* **Expected Output:** HTTP 200 OK with `status: "ready"` and cache statistics.

### Test 3: Atmospheric Telemetry Endpoint
```bash
curl -i "https://<your-project>.vercel.app/api/v1/aqi/current?latitude=28.6139&longitude=77.2090&cityName=Delhi&country=India"
```
* **Expected Output:** HTTP 200 OK with calculated US EPA AQI, EAQI, and pollutant concentrations.

### Test 4: Authentication & JWT Login
```bash
curl -i -X POST https://<your-project>.vercel.app/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"user@breathewise.ai","password":"BreatheSafe2026!"}'
```
* **Expected Output:** HTTP 200 OK with JWT token and user profile.

### Test 5: Client SPA Deep-Link Navigation
* In a browser, navigate directly to `https://<your-project>.vercel.app/dashboard`.
* Press `Ctrl+F5` (Hard Refresh).
* **Expected Result:** The page refreshes smoothly without returning a 404 error, as `vercel.json` rewrites client routes to `/index.html`.

---

## 4. Operational Troubleshooting

| Issue | Cause | Solution |
| :--- | :--- | :--- |
| **`404 NOT_FOUND` on API calls** | Root directory incorrectly set to `client` or `server` in Vercel | Set Vercel Root Directory to `./` so `api/index.ts` is recognized as the serverless function. |
| **`Vite: command not found`** | Missing workspaces in root `package.json` | Ensure `"workspaces": ["client", "server"]` is present in root `package.json`. |
| **White Screen on Page Refresh** | Missing SPA rewrite rule | Ensure `vercel.json` contains the SPA fallback rule routing non-static paths to `/index.html`. |
| **CORS errors in preview builds** | Preview URL missing from CORS allowlist | In `server/src/app.ts`, CORS allows any `*.vercel.app` origin by default. |
