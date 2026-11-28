# BreatheWise AI — Environment Variables Guide
## Complete Configuration Matrix for Unified Single-Domain Deployment

**Project:** BreatheWise AI – Your Personal Urban Air Quality Companion  
**Challenge:** Virtual Prompt Wars – Challenge 6: Urban Air Quality Assistant  
**Scope:** Serverless Function Runtime (`api/index.ts`) + Vite Client Build (`client/`)  

---

## 1. Master Variable Reference

| Variable Name | Target Scope | Required | Default / Fallback | Purpose & Security Impact |
| :--- | :--- | :--- | :--- | :--- |
| `NODE_ENV` | Serverless Function | **Yes** | `production` | Enforces production security headers, error shielding, and stack trace suppression. |
| `ALLOWED_ORIGINS` | Serverless Function | **Yes** | `https://*.vercel.app` | Comma-separated CORS origin allowlist. Permits production domain, preview PR URLs, and local dev. |
| `GEMINI_API_KEY` | Serverless Function | Optional | Grounded Atmospheric Rules Engine | Secret API key for Google Gemini 2.5 Flash / Flash Lite model. If omitted or timed out, the server activates its zero-hallucination grounded atmospheric rules engine. **Keep private; never expose to client.** |
| `RATE_LIMIT_WINDOW_MS` | Serverless Function | Optional | `900000` (15 mins) | Sliding window interval in milliseconds for rate limiter defense. |
| `RATE_LIMIT_MAX_REQUESTS`| Serverless Function | Optional | `200` | Maximum allowed API requests per IP address per sliding window. |
| `FIREBASE_PROJECT_ID` | Serverless Function | Optional | `breathewise-ai` | GCP/Firebase project identifier for Firestore and server-side token verification. |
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

## 2. Server-Side Secret Management

Server-side environment variables are accessed via `process.env.*` in the Vercel Serverless Function (`api/index.ts` and `server/src/app.ts`). 

### Key Security Invariants:
1. **Never Prefix Secrets with `VITE_`:** Vite embeds any variable prefixed with `VITE_` directly into client JavaScript chunks. `GEMINI_API_KEY`, `FIREBASE_PRIVATE_KEY`, and database tokens must NEVER use the `VITE_` prefix.
2. **Zero-Failure Architecture without Keys:** If `GEMINI_API_KEY` is not provided in Vercel settings, BreatheWise AI gracefully falls back to its built-in **Grounded Atmospheric Intelligence Engine**. The application does not crash or return errors; it generates expert clean-air guidance backed by scientific EPA/WHO guidelines.
3. **No Secrets in Version Control:** Verified that `.env`, `.env.local`, and service account JSON keys are strictly ignored by `.gitignore`.

---

## 3. Client Build-Time Configuration

Variables prefixed with `VITE_` are read during `vite build` (`client/src/config/`).

* **`VITE_API_BASE_URL`:** In a single Vercel deployment, this variable is intentionally left **blank or unset**. The client configuration automatically resolves `API_BASE_URL` to `'/api/v1'`, guaranteeing same-origin communication with zero CORS issues.
* **`VITE_FIREBASE_*`:** If configured, the client authenticates against your live Firebase Authentication and Firestore instance. If omitted, the client operates in **Demo Mode**, allowing hackathon evaluators to sign in immediately using pre-configured accounts (`user@breathewise.ai`, `family@breathewise.ai`, `vulnerable@breathewise.ai`).

---

## 4. How to Configure in Vercel

### In Vercel Web Dashboard:
1. Go to your Project on [vercel.com](https://vercel.com).
2. Navigate to **Settings** > **Environment Variables**.
3. Add the key-value pairs.
4. Select all target environments: **Production**, **Preview**, and **Development**.
5. Click **Save**.
6. Redeploy or push a new commit to apply changes.
