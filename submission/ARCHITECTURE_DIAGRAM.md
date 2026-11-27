# BreatheWise AI — System Architecture Diagram
**Virtual Prompt Wars — Challenge 6: Urban Winter Smog & Air Quality Assistant**  

---

## 1. High-Level Topological Overview

```
+--------------------------------------------------------------------------------------------------------+
|                                    BREATHEWISE AI TOPOLOGY OVERVIEW                                    |
+--------------------------------------------------------------------------------------------------------+

                             [ PUBLIC INTERNET / CLIENT DEVICES ]
                                              │
                      ┌───────────────────────┴───────────────────────┐
                      │                                               │
                      ▼ HTTPS (Port 443)                              ▼ HTTPS (Port 443)
       +───────────────────────────────+               +───────────────────────────────+
       |   VERCEL EDGE CDN (FRONTEND)  |               |  RENDER CLOUD GATEWAY (API)   |
       |  React 19 + TypeScript + Vite  |               |  Node.js + Express Gateway    |
       |  - 25.0 kB gzipped bundle     |               |  - Helmet & Rate Limiting     |
       |  - WCAG 2.2 Level AA certified|               |  - 12-Pattern Injection Guard |
       |  - Responsive Mobile Viewport |               |  - Zod Schema Sanitization    |
       +───────────────────────────────+               +───────────────────────────────+
                      │                                               │
                      │ REST API Client Calls                         │
                      └───────────────────────┬───────────────────────┘
                                              │
                                              ▼
       +───────────────────────────────────────────────────────────────────────────────+
       |                         APPLICATION SERVICE LAYER                             |
       |                                                                               |
       |  [ Atmospheric Ingestion ]   [ Generative AI Layer ]   [ Physics Engines ]    |
       |   - OpenMeteo CAMS Provider   - Gemini 2.5 Flash SDK    - ASHRAE 4.8 CADR     |
       |   - In-Flight Deduplicator    - Prompt Injection Guard  - DEFRA 2024 Models   |
       |   - 15-min TTL LRU Cache      - Deterministic Fallback  - EPA AP-42 Grid      |
       +───────────────────────────────────────────────────────────────────────────────+
               │                                      │                        │
               ▼                                      ▼                        ▼
    +--------------------+                 +--------------------+    +--------------------+
    | Open-Meteo API     |                 | Google Gemini API  |    | Firebase Auth &    |
    | Copernicus CAMS    |                 | Gemini 2.5 Flash   |    | Cloud Firestore    |
    | 0.1° Reanalysis    |                 | Multimodal Engine  |    | - firestore.rules  |
    +--------------------+                 +--------------------+    +--------------------+
```

---

## 2. End-to-End Request Sequence Diagram

```mermaid
sequenceDiagram
    autonumber
    actor FamilyUser as Urban Family User
    participant Frontend as React 19 Client (Vercel)
    participant Gateway as Express Gateway (Render)
    participant Cache as Memory TTL Cache
    participant Telemetry as CAMS 0.1° Engine
    participant GeminiAI as Gemini 2.5 Flash SDK
    participant Fallback as Deterministic Rules Engine
    participant Database as Cloud Firestore

    FamilyUser->>Frontend: Request Personalized Smog Plan (Location: New Delhi)
    Frontend->>Gateway: POST /api/v1/routines/generate { lat, lon, vulnerability: "asthmatic" }
    Gateway->>Gateway: Validate Request Body via Zod Schema
    Gateway->>Cache: Check Cached Telemetry (cams:28.61:77.20)
    alt Cache HIT (< 15ms)
        Cache-->>Gateway: Return Hourly Chemistry Array
    else Cache MISS
        Gateway->>Telemetry: Fetch CAMS 0.1° Reanalysis
        Telemetry-->>Gateway: Ingestion Complete + Compute Boundary Layer Inversion
        Gateway->>Cache: Store in Cache (900s TTL)
    end
    alt Gemini Active & Responds < 5s
        Gateway->>GeminiAI: Generate Plan with Direct Impact Framework Context
        GeminiAI-->>Gateway: Return 5-Section Adaptive Plan
    else API Timeout / Quota Limit
        Gateway->>Fallback: Synthesize Rule-Grounded Daily Plan (< 20ms)
        Fallback-->>Gateway: Pre-verified Clinical Guidance
    end
    Gateway->>Database: Persist User Routine State (UID isolated)
    Database-->>Gateway: State Synchronized
    Gateway-->>Frontend: 200 OK (5-Section Daily Plan JSON)
    Frontend-->>FamilyUser: Render Diurnal Timeline & Micro-Aeration Window (< 300ms)
```
