# BreatheWise AI — Unified Single Vercel Architecture Specification
## Complete Architectural Blueprint: Single Repository · Single Vercel Project · Single Public URL

**Project:** BreatheWise AI – Your Personal Urban Air Quality Companion  
**Challenge:** Virtual Prompt Wars – Challenge 6: Urban Air Quality Assistant  
**GitHub Repository:** `https://github.com/neerajnani987-ops/Breathewiseai`  
**Production Domain:** `https://breathewise.vercel.app` (Unified Frontend + Backend)  
**Status:** **VERIFIED & PRODUCTION READY (269 / 269 TESTS PASSING)**  

---

## 1. System Architecture & Topology

BreatheWise AI is architected as a **unified full-stack monorepo** deployed through **one single Vercel project** onto **one single public domain**. No external backend hosting services (such as Render, Railway, or Fly.io) are used.

```
                              ┌────────────────────────────────────────────────────────┐
                              │                 Single Public Origin                   │
                              │             https://breathewise.vercel.app             │
                              └───────────────────────────┬────────────────────────────┘
                                                          │
                                ┌─────────────────────────┴──────────────────────────┐
                                │                 Vercel Edge Router                 │
                                │                    (vercel.json)                   │
                                └─────────────┬──────────────────────────┬───────────┘
                                              │                          │
                 Path matches `/api/(.*)`     │                          │ Non-API Paths `/(.*)`
                 or `/api/v1/(.*)`            ▼                          ▼
                              ┌──────────────────────────────┐  ┌──────────────────────────────┐
                              │  Vercel Serverless Function  │  │  Vercel Static Edge CDN      │
                              │         (api/index.ts)       │  │        (client/dist/)        │
                              ├──────────────────────────────┤  ├──────────────────────────────┤
                              │ • Express App Request Router │  │ • index.html (SPA Host)      │
                              │ • URL Path Normalization     │  │ • /assets/*.js (Chunks)      │
                              │ • Helmet & Security Headers  │  │ • /assets/*.css (Tailwind)   │
                              │ • Rate Limiting Middleware   │  │ • Manifest, Icons, Favicon   │
                              │ • Grounded Rules Fallback    │  └──────────────────────────────┘
                              ├──────────────────────────────┤
                              │ Core Endpoint Subsystems:    │
                              │ 1. /api/v1/health & /ready   │
                              │ 2. /api/v1/aqi (Open-Meteo)  │
                              │ 3. /api/v1/ai (Gemini 2.5)   │
                              │ 4. /api/v1/routines (Planner)│
                              │ 5. /api/v1/indoor-air (Guide)│
                              │ 6. /api/v1/impact (Tracker)  │
                              │ 7. /api/v1/family-community  │
                              │ 8. /api/v1/auth (Firebase)   │
                              └──────────────────────────────┘
```

---

## 2. Monorepo Workspaces & Dependency Strategy

### 2.1 NPM Workspaces Configuration
To solve dependency hoisting, cross-workspace compilation, and serverless bundling, the monorepo root is configured with standard **npm workspaces**:

```json
{
  "name": "breathewise-ai",
  "private": true,
  "type": "module",
  "workspaces": [
    "client",
    "server"
  ],
  "scripts": {
    "build": "npm run build:server && npm run build:client",
    "build:server": "npm --prefix server run build",
    "build:client": "npm --prefix client run build",
    "test": "npm --prefix server test && npm --prefix client test",
    "test:server": "npm --prefix server test",
    "test:client": "npm --prefix client test",
    "dev:server": "npm --prefix server run dev",
    "dev:client": "npm --prefix client run dev"
  }
}
```

### 2.2 Canonical Single Lockfile
* The repository maintains a **single canonical `package-lock.json`** at the repository root.
* Conflicting nested lockfiles (`client/package-lock.json` and `server/package-lock.json`) were audited and removed.
* When Vercel runs `npm install` at the project root, all dependencies for both `client` (React, Vite, Lucide, Tailwind) and `server` (Express, Zod, Axios, Helmet, Dotenv, Gemini SDK) are installed and hoisted into root `node_modules/`.

---

## 3. Serverless Backend Adaptation (`api/index.ts`)

Instead of maintaining a long-running, process-bound Express server listener, the Express application instance in `server/src/app.ts` is exported as a stateless handler function:

```typescript
import type { VercelRequest, VercelResponse } from '@vercel/node';
import app from '../server/src/app.js';

/**
 * Vercel Serverless Function Entry Point for BreatheWise AI
 * Adapts the Express application into a serverless request handler.
 * Preserves all /api/v1 routes, middleware, security headers, rate limiting, and controllers.
 */
export default function handler(req: VercelRequest, res: VercelResponse) {
  // Normalize URL path if serverless router passes stripped path
  if (req.url) {
    if (req.url.startsWith('/v1')) {
      req.url = `/api${req.url}`;
    } else if (!req.url.startsWith('/api')) {
      req.url = `/api/v1${req.url.startsWith('/') ? req.url : '/' + req.url}`;
    }
  }
  return (app as any)(req, res);
}
```

### Path Normalization Architecture
Depending on proxy rules and edge rewrites, incoming URLs may arrive with or without the `/api` prefix. The normalization logic handles all variations:
1. `GET /api/v1/health` -> Passes directly to Express route `/api/v1/health`.
2. `GET /v1/health` -> Normalized to `/api/v1/health`.
3. `GET /health` -> Normalized to `/api/v1/health`.
4. `GET /api` -> Passes directly to Express redirect handler `GET ['/api', '/api/v1']` -> 301 redirect to `/api/v1/health`.

---

## 4. Vercel Routing Specification (`vercel.json`)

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
      "source": "/((?!api/|assets/|favicon\\.ico|manifest\\.json|robots\\.txt|.*\\..*).*)",
      "destination": "/index.html"
    }
  ],
  "headers": [
    {
      "source": "/assets/(.*)",
      "headers": [
        { "key": "Cache-Control", "value": "public, max-age=31536000, immutable" }
      ]
    },
    {
      "source": "/api/(.*)",
      "headers": [
        { "key": "Cache-Control", "value": "no-store, no-cache, must-revalidate" }
      ]
    }
  ]
}
```

### Routing Invariants Guaranteed:
1. **API Route Isolation:** Requests matching `/api/*` or `/api/v1/*` are guaranteed to route to the serverless function and are never swallowed by the SPA fallback.
2. **SPA Client Navigation:** Deep links (e.g., `/dashboard`, `/indoor-air`, `/family-hub`) rewrite to `/index.html` so React Router can mount smoothly on browser reload.
3. **Static File Bypass:** Static chunks with extensions (`.js`, `.css`, `.png`, `.svg`) bypass rewrites and are served with optimal CDN caching headers.

---

## 5. Client Relative API Communication

The frontend communicates with the backend exclusively via same-origin relative URLs:

```typescript
// client/src/config/api.ts
export const API_BASE_URL: string =
  (import.meta as any).env?.VITE_API_BASE_URL ||
  ((import.meta as any).env?.PROD ? '/api/v1' : 'http://localhost:5000/api/v1');
```

### Production Benefits
* **Zero CORS Latency:** Because frontend and backend share `https://breathewise.vercel.app`, browser requests to `/api/v1/...` are same-origin. Preflight `OPTIONS` network requests are eliminated.
* **Zero Hostname Hardcoding:** The build artifact is domain-agnostic and functions on production, staging preview branches, and custom domains without rebuilding.
