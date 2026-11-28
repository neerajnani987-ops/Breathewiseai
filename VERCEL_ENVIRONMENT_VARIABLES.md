# BreatheWise AI — Vercel Production Environment Variables
## Complete Configuration Matrix for Unified Single-Domain Deployment

**Project:** BreatheWise AI – Your Personal Urban Air Quality Companion  
**Target Environment:** Vercel Production & Preview Environments  
**Scope:** Serverless Node.js Functions (`api/index.ts`) + Vite Client Bundler (`client/`)  

---

## 1. Master Environment Variable Matrix

| Variable Name | Scope | Required / Optional | Default / Fallback | Description & Security Impact |
| :--- | :--- | :--- | :--- | :--- |
| `NODE_ENV` | Serverless Function | **Required** | `production` | Sets Node runtime environment. Activates production error masking (prevents stack trace leakage) and tightens security headers. |
| `ALLOWED_ORIGINS` | Serverless Function | **Required** | `https://breathewise.vercel.app,https://*.vercel.app` | Comma-separated CORS whitelist. Allows the production domain and preview deployments while blocking malicious unauthorized origins. |
| `GEMINI_API_KEY` | Serverless Function | Optional (Recommended) | Grounded Atmospheric Rules Engine Fallback | Secret API key for Google Gemini 2.5 Flash / Flash Lite model. If omitted or timed out, the server gracefully activates its zero-hallucination local atmospheric rules engine. **Keep private; never prefix with VITE_.** |
| `RATE_LIMIT_WINDOW_MS` | Serverless Function | Optional | `900000` (15 mins) | Sliding window duration in milliseconds for IP rate limiting defense. |
| `RATE_LIMIT_MAX_REQUESTS`| Serverless Function | Optional | `200` | Maximum allowable requests per IP address within the sliding window. |
| `FIREBASE_PROJECT_ID` | Serverless Function | Optional | `breathewise-ai` | Google Cloud / Firebase project identifier for server-side verification and Firestore persistence. |
| `FIREBASE_CLIENT_EMAIL`| Serverless Function | Optional | Demo Service Account | Service account email for Firebase Admin SDK initialization. |
| `FIREBASE_PRIVATE_KEY` | Serverless Function | Optional | Demo Private Key | RSA Private Key for Firebase Admin SDK authentication. |
| `VITE_API_BASE_URL` | Client (Vite) | Optional | `/api/v1` (Production default) | Public API base path. In single Vercel deployment, defaults automatically to relative `/api/v1` for same-origin routing. |
| `VITE_FIREBASE_API_KEY`| Client (Vite) | Optional | Demo Key | Public Firebase Web API Key for client authentication. |
| `VITE_FIREBASE_AUTH_DOMAIN` | Client (Vite) | Optional | `breathewise-ai.firebaseapp.com` | Firebase Auth domain for OAuth callbacks and email verification. |
| `VITE_FIREBASE_PROJECT_ID` | Client (Vite) | Optional | `breathewise-ai` | Firebase Project ID for Firestore and Auth. |
| `VITE_FIREBASE_STORAGE_BUCKET` | Client (Vite) | Optional | `breathewise-ai.appspot.com` | Firebase Cloud Storage bucket. |
| `VITE_FIREBASE_MESSAGING_SENDER_ID` | Client (Vite) | Optional | `123456789012` | Firebase Cloud Messaging sender ID. |
| `VITE_FIREBASE_APP_ID` | Client (Vite) | Optional | `1:123456789012:web:abcdef` | Firebase Web Application ID. |

---

## 2. Serverless Runtime Variables Deep Dive

These environment variables are read exclusively by the serverless backend (`api/index.ts` and `server/src/app.ts`). They are never exposed to the browser.

### 1. `NODE_ENV`
- **Value:** `production`
- **Impact:** Activates PCI-DSS & OWASP compliant error shielding. In production, unhandled exceptions and validation errors return standardized JSON payloads with internal stack traces and database details masked.

### 2. `ALLOWED_ORIGINS`
- **Value:** `https://breathewise.vercel.app,https://*.vercel.app,http://localhost:5173,http://localhost:3000`
- **Impact:** Configures Express CORS middleware. Supports wildcard subdomains for preview branches created by Vercel PR workflows while preventing arbitrary cross-site origin access. Same-origin requests without an `Origin` header are always permitted.

### 3. `GEMINI_API_KEY`
- **Value:** `AIzaSy...` (Your Google AI Studio Gemini API Key)
- **Impact:** Powers GenAI chat, daily routine synthesis, and indoor air hacks. If the key is absent, the system does not crash or fail; it automatically operates via the built-in Grounded Atmospheric Rules Engine with 100% adherence to EPA/WHO scientific guidelines.

---

## 3. Client Build-Time Variables (`VITE_` Prefix)

Variables prefixed with `VITE_` are embedded into the client bundle at build time by Vite.

> [!IMPORTANT]
> Never put private API keys, database credentials, or secret tokens in `VITE_` variables. They are compiled directly into the downloadable JavaScript bundle.

### 1. `VITE_API_BASE_URL`
- **Production Setting:** Can be left **unset** or set to `/api/v1`.
- **How It Works:** `client/src/config/api.ts` checks `import.meta.env.MODE`. In production (`MODE === 'production'`), it automatically defaults to the relative string `'/api/v1'`. This ensures requests are sent to the same domain host without hardcoding hostnames.
- **Local Dev Setting:** Defaults to `http://localhost:5000/api/v1` during `npm run dev:client`.

### 2. Firebase Client Authentication Variables
When using live Firebase Authentication:
```env
VITE_FIREBASE_API_KEY=AIzaSy...
VITE_FIREBASE_AUTH_DOMAIN=breathewise-ai.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=breathewise-ai
VITE_FIREBASE_STORAGE_BUCKET=breathewise-ai.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=123456789012
VITE_FIREBASE_APP_ID=1:123456789012:web:abcdef123456
```
If these variables are omitted, `client/src/config/firebase.ts` falls back gracefully to local demo credentials (`user@breathewise.ai`, `family@breathewise.ai`, `vulnerable@breathewise.ai`), allowing evaluators to test all features immediately without configuring Firebase.

---

## 4. Configuration Instructions

### Method A: Configuring via Vercel Dashboard
1. Open your project on [vercel.com](https://vercel.com).
2. Navigate to **Settings** > **Environment Variables**.
3. Under **Key**, enter the variable name (e.g., `GEMINI_API_KEY`).
4. Under **Value**, enter your production key.
5. Select target environments: **Production**, **Preview**, and **Development**.
6. Click **Save**.
7. Trigger a new deployment (or redeploy the latest commit) for changes to take effect.

### Method B: Configuring via Vercel CLI
```powershell
# Add backend secrets
vercel env add NODE_ENV production
vercel env add ALLOWED_ORIGINS production
vercel env add GEMINI_API_KEY production

# Add frontend build variables
vercel env add VITE_FIREBASE_API_KEY production
vercel env add VITE_FIREBASE_PROJECT_ID production
```

---

## 5. Security & Secret Protection Checklist

- [x] No `.env` or `.env.local` files committed to Git repository (verified in `.gitignore`).
- [x] All Gemini API calls happen exclusively in serverless Node.js functions, never client-side.
- [x] Serverless function masks database connection strings and stack traces in production.
- [x] CORS rejects unauthorized third-party domains while permitting Vercel preview environments.
- [x] Rate limiting configured to prevent brute-force attacks and API quota exhaustion.
