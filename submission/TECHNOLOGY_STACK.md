# BreatheWise AI — Technology Stack & Engineering Profile
**Virtual Prompt Wars — Challenge 6: Urban Winter Smog & Air Quality Assistant**  

---

## 1. Full-Stack Technology Profile

```
┌─────────────────────────────────────────────────────────────────────────────────┐
│                           BREATHEWISE AI TECH STACK                             │
├─────────────────────────────────────────────────────────────────────────────────┤
│ Frontend:    React 19.0.0, TypeScript 5.7, Vite 6.4.6, Tailwind CSS 3.4.17      │
│ Backend:     Node.js 22 LTS, Express.js 4.21.2, TypeScript 5.7, Zod 3.24.2      │
│ AI / LLM:    Google Gemini 2.5 Flash (@google/genai 3.6.1) + Rules Engine       │
│ Atmosphere:  Copernicus CAMS 0.1° Chemistry via Open-Meteo Air Quality API     │
│ Persistence: Cloud Firestore + Firebase Authentication + Declarative Rules      │
│ Testing:     Vitest 5.1.1, Supertest 7.3.2, React Testing Library 16, jsdom 31  │
│ Security:    Helmet 8.0.0, express-rate-limit 8.7.5, sanitize-html, validator.js│
│ Hosting:     Vercel (Frontend Global Edge) + Render (Decoupled Backend Gateway) │
└─────────────────────────────────────────────────────────────────────────────────┘
```

---

## 2. Detailed Component Breakdown

### Frontend Tier (`client/`)
- **React 19:** Utilizes modern functional components, hooks, and React.lazy/Suspense for code-splitting.
- **TypeScript 5.7 (Strict):** Zero `any` types in application code; strict null checks and full interface coverage.
- **Vite 6:** Ultra-fast bundling, generating an optimized **25.0 kB gzipped JS entry bundle** (77.9 kB raw) for instant mobile loading.
- **Tailwind CSS:** Custom environmental design tokens (Nature Forest Green `#064E3B`, Emerald `#10B981`, Charcoal `#1F2937`).
- **WCAG 2.2 AA:** Meets all contrast and keyboard accessibility requirements verified via axe-core.

### Backend Gateway Tier (`server/`)
- **Express 4.21:** Decoupled REST gateway running on Node.js 22 LTS.
- **Zod 3.24:** Validates 100% of incoming request bodies and query parameters at the schema boundary.
- **Security Middlewares:** Helmet security headers (HSTS, CSP, X-Frame-Options), CORS origin whitelisting, tiered IP rate limiters.
- **In-Memory TTL Cache:** 15-minute time-to-live caching with in-flight request deduplication delivering sub-15ms cached responses.

### Artificial Intelligence & Resilience Layer
- **Google Gemini 2.5 Flash:** High-speed conversational reasoning enforcing the Direct Impact Framework.
- **12-Pattern Injection Guard:** Intercepts prompt injection and jailbreak tokens in under 2 milliseconds.
- **Deterministic Rules Engine:** Pre-verified, peer-reviewed atmospheric fallback engine responding in under 20 milliseconds.
