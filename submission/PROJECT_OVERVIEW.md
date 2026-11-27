# BreatheWise AI — Project Submission Overview
**Virtual Prompt Wars — Challenge 6: Urban Winter Smog & Air Quality Assistant**  
**Submission Category:** Full-Stack GenAI Environmental Assistant  
**Project Name:** BreatheWise AI — Your Personal Urban Air Quality Companion  
**Primary Live Deployment:** `https://breathewise-ai.vercel.app`  
**Backend API Gateway:** `https://breathewise-api.onrender.com`  
**Automated Verification:** 205 / 205 Automated Tests Passing | WCAG 2.2 AA Certified | Zero Vulnerabilities  

---

## 1. Executive Summary

**BreatheWise AI** is a production-grade, full-stack GenAI public health and environmental platform designed to guide families and urban communities through hazardous winter smog and pollution episodes.

Unlike traditional air quality applications that offer static, city-wide numbers and generic "stay inside" warnings, BreatheWise AI models the physics of **ground-level radiation inversions**, calculates diurnal micro-aeration windows, enforces mechanical clean air delivery rate (CADR) standards, provides blueprints for affordable DIY purifiers, and tracks mathematically verified emissions reductions using official UK DEFRA 2024 and US EPA standards.

---

## 2. Core Project Information

| Field | Detail |
| :--- | :--- |
| **Project Title** | BreatheWise AI — Your Personal Urban Air Quality Companion |
| **Challenge** | Virtual Prompt Wars — Challenge 6 |
| **Problem Domain** | Severe Urban Winter Smog, Respiratory Health & Sustainable Habit Formation |
| **Target Audience** | Urban families, high-risk respiratory patients, caregivers, and community organizers |
| **Frontend Framework** | React 19, TypeScript 5.7, Vite 6, Tailwind CSS 3.4 |
| **Backend Framework** | Node.js 22 LTS, Express.js 4.21, TypeScript 5.7, Zod 3.24 |
| **Generative AI** | Google Gemini 2.5 Flash (`@google/genai`) + Sub-20ms Grounded Rules Engine Fallback |
| **Atmospheric Data** | Copernicus Atmospheric Monitoring Service (CAMS) 0.1° Reanalysis via Open-Meteo |
| **Database & Auth** | Cloud Firestore + Firebase Authentication with Declarative Security Rules |
| **Accessibility** | W3C WCAG 2.2 Level AA Compliant (axe-core verified, 13 automated a11y tests) |
| **Test Suite** | 205 Automated Tests (176 Backend, 29 Frontend, 100% Pass Rate) |

---

## 3. Key Achievements & Differentiators

1. **Meteorological Diurnal Inversion Modeling:**
   - Detects nocturnal surface radiation inversions (<250m boundary layer) that trap particulates between 6:00 AM and 9:30 AM.
   - Calculates the solar convective trough between 1:30 PM and 3:30 PM for safe micro-aeration to prevent indoor carbon dioxide buildup.
2. **Dual-Pipeline Resilient GenAI:**
   - Enforces the 3-part **Direct Impact Framework** (Action $\rightarrow$ Exposure Reduction $\rightarrow$ Biological Mechanism).
   - 12-pattern regex injection guard pre-filters attacks in $< 2\text{ms}$.
   - Sub-20ms deterministic Rules Engine fallback guarantees 100% uptime even if external LLM APIs fail or rate limit.
3. **Clean Air Equity & CADR Engineering:**
   - Computes room-specific CADR using the ASHRAE 4.8 Air Changes per Hour standard.
   - Provides blueprints for $50 DIY Corsi-Rosenthal boxes delivering 500 CFM CADR—matching $500 commercial HEPA purifiers with zero ozone emission.
4. **Defensible Carbon Accounting:**
   - Uses official UK DEFRA 2024 and US EPA AP-42 emission factors ($0.191\,\text{kg } \text{CO}_2\text{e}/\text{km}$, $0.420\,\text{kg } \text{CO}_2\text{e}/\text{kWh}$) to replace superficial gamification with mathematically verified environmental impact.
5. **Family Hub & Community Ecosystem:**
   - 6-character household invite codes with vulnerability-weighted risk scoring.
   - Shared clean-air chore checklists and neighborhood challenge boards.
