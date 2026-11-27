# BreatheWise AI – Competition Demonstration Walkthrough

**Project:** BreatheWise AI – Urban Air Quality Assistant  
**Competition:** Virtual Prompt Wars – Challenge 6  
**Audience:** Competition Judges, Evaluators, and Technical Reviewers  
**Target Duration:** 5 to 7 Minutes  
**Demonstration Scope:** End-to-End User Journey (11 Guided Steps)  

---

## 1. Demonstration Overview

This script guides judges and evaluators through the complete BreatheWise AI application. It showcases live atmospheric telemetry ingestion, Google Gemini GenAI grounding, personal daily routine generation, room-by-room indoor air quality physics, transparent environmental impact calculations, household collaboration, and community clean-air challenges.

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                       11-STEP DEMONSTRATION WORKFLOW                        │
├─────────────────────────────────────────────────────────────────────────────┤
│ 1. Landing Page ────► 2. Location Select ──► 3. AQI Telemetry Breakdown     │
│                                                       │                     │
│ 6. Routine Planner ◄── 5. Gemini AI Advisor ◄───────── 4. Health Risk & CAMS│
│         │                                                                   │
│         ▼                                                                   │
│ 7. Indoor CADR ─────► 8. Log Impact Action ──► 9. Direct Impact Explanation │
│                                                       │                     │
│ 11. Community Challenge ◄── 10. Family Hub ◄──────────┘                     │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## 2. Step-by-Step Demonstration Script

### Step 1: Landing Page & Problem Framing
- **Action:** Open application root (`/` or click **Product Overview** in the sidebar).
- **What to Observe:**
  - Modern, nature-inspired visual identity (Forest Green `#1b3b2b`, Emerald `#10b981`, and Canvas `#f8f9f8`).
  - Hero banner highlighting the mission: helping families and communities navigate severe winter smog and urban air pollution.
  - Quick action CTA: *"Open Live AQI Dashboard"*.

---

### Step 2: Location Selection & Geocoding
- **Action:** Click the location badge in the top navigation bar (or the search bar) to open the **Location Search Dialog**.
- **What to Observe:**
  - Enter a major urban center experiencing winter smog (e.g., *"Delhi"*, *"London"*, or *"New York"*).
  - Observe real-time debounced geocoding search powered by the Open-Meteo Geocoding API.
  - Select *"Central Secretariat, New Delhi, India"* (or click *"Use Current GPS Location"*).
  - Modal automatically closes and smoothly updates the active coordinate grid (`28.61° N, 77.21° E`).

---

### Step 3: Live AQI Telemetry & Provenance Attribution
- **Action:** View the **Live Air Quality Dashboard** (`/dashboard`).
- **What to Observe:**
  - **Radial AQI Gauge:** Visual representation of US EPA AQI (e.g. `348 AQI - Hazardous`).
  - **Scientific Model Provenance Badge:** Explicitly states *"Open-Meteo European CAMS Atmospheric Chemical Reanalysis at 0.1° resolution"*, distinguishing modeled reanalysis from single-point ground monitors.
  - **Atmospheric Boundary Flag:** Notice the *"Surface Thermal Inversion Active"* indicator when ground wind speed is low and humidity is high.
  - **Cache Performance:** Sub-second data ingestion backed by spatial coordinate caching (~1.1km resolution).

---

### Step 4: Health Risk & Pollutant Exceedance Breakdown
- **Action:** Scroll to the **Health Risk Banner** and **Pollutant Breakdown Grid**.
- **What to Observe:**
  - **Actionable Health Banner:** High-priority protective guidance (*"Hazardous: N95/FFP2 tightly fitted respirator recommended. Keep residential windows sealed all day."*).
  - **Multi-Pollutant Details:**
    - **PM2.5:** Concentration in $\mu\text{g/m}^3$ paired with **WHO Exceedance Multiple** (e.g. *"19.9x WHO 24h Ceiling"*).
    - **PM10, NO2, O3, CO, SO2:** Detailed chemical status, WHO thresholds, and biological mechanisms (e.g. alveolar penetration, airway hyperreactivity).
  - **Diurnal Bar Chart:** 36-hour hourly trend showing the morning inversion trap (6:00 AM - 9:30 AM) vs. the solar convective trough window (1:30 PM - 3:30 PM).

---

### Step 5: AI Clean-Air Health Advisor (Gemini GenAI)
- **Action:** Navigate to **AI Smog Advisor** in the sidebar (`/ai-assistant`).
- **What to Observe:**
  - Welcome message is grounded in the active location's real atmospheric telemetry.
  - Click a quick-prompt chip: *"When should I ventilate my house?"* or ask a custom question: *"Is it safe for my child with asthma to play outside this afternoon?"*
  - **Strict Safety Mandate:** AI strictly warns against outdoor aerobic exercise when AQI > 150.
  - **Myth Refutation:** Ask *"Can houseplants clean smog?"* — watch the assistant politely refute the houseplant myth using NASA chamber study facts and recommend mechanical HEPA filtration.
  - Notice the isolated live region (`aria-live="polite"`) announcing new responses to screen readers without history flooding.

---

### Step 6: Personalized Daily Routine Generation
- **Action:** Navigate to **Daily Planner** (`/daily-planner`).
- **What to Observe:**
  - 5-section daily schedule: **Morning**, **Commute**, **Afternoon**, **Evening**, and **Night**.
  - Morning schedule recommends indoor workouts and sealed windows during the radiation inversion peak.
  - Afternoon schedule flags the **1:30 PM – 3:30 PM solar convective trough** as the optimal window for necessary outdoor errands and brief cross-aeration.
  - Click *"Regenerate"* on any activity slot to witness on-the-fly alternative routine tailoring.
  - Click the completion checkbox on an activity to observe local state updates and congratulatory particulate dose reduction toasts (*"-85% Particulate Exposure Avoided"*).

---

### Step 7: Indoor Air Quality Optimizer & CADR Physics
- **Action:** Navigate to **Indoor Air Guide** (`/indoor-air`).
- **What to Observe:**
  - **CADR Physics Sizing Engine:** Select room dimensions ($25\text{ m}^2$ area, $2.8\text{ m}$ ceiling height). The engine calculates room volume ($70\text{ m}^3$) and specifies required Clean Air Delivery Rate ($336\text{ m}^3/\text{h}$ or $198\text{ CFM}$) to achieve the mandatory **4.8 Air Changes per Hour (ACH)**.
  - **Filter Degradation Multiplier:** Change filter condition from *"New"* to *"Replace Soon"* to observe effective CADR reduction.
  - **DIY Corsi-Rosenthal Box:** Review instructions for building a low-cost, 4-filter box-fan air cleaner for student hostels and budget-conscious families.
  - **Household Checklist:** Check off daily tasks (*"Damp-mop hard floors; avoid dry sweeping"*). Notice duplicate completion prevention.

---

### Step 8: Log Sustainable Activity (Emissions Calculator)
- **Action:** Navigate to **Impact Tracker** (`/impact-tracker`) and click *"Log Sustainable Action"*.
- **What to Observe:**
  - Choose Category: **Transportation Mode Shift**.
  - Baseline: *Solo Petrol Car*.
  - Sustainable Alternative: *Electric Metro Transit*.
  - Distance: *18 km commute*.
  - Click *"Save Action"*.

---

### Step 9: Transparent Environmental Impact Explanation
- **Action:** Review the updated **Impact Analytics Dashboard**.
- **What to Observe:**
  - **Emissions Avoided:** Transparent calculation showing avoided $\text{CO}_2\text{e}$ ($2.75\text{ kg}$) and avoided tailpipe $\text{PM}_{2.5}$ ($63\text{ mg}$).
  - **Methodology Transparency:** Displays emission factor dataset citations (DEFRA 2024 / ARAI India / EPA AP-42).
  - **Streak & Eco-Score:** Live updating personal sustainability score and consecutive habit streak.
  - Click *"Weekly AI Impact Report"* to view synthesized environmental achievements and upcoming week goals.

---

### Step 10: Family Household Collaboration
- **Action:** Navigate to **Family Hub** (`/family`).
- **What to Observe:**
  - View the active family household (e.g., *"Sharma Family Household"*).
  - Notice the **6-character secure invitation code** (with one-click clipboard copy).
  - Role-based badges: **Owner**, **Admin**, **Member**.
  - **Shared Clean-Air Chores:** View assigned household tasks (*"Inspect bedroom HEPA pre-filter"*, *"Weather-strip front door sill"*). Toggle task status to observe synchronized household progress.

---

### Step 11: Community Clean-Air Initiatives & Leaderboard
- **Action:** Navigate to **Community Platform** (`/community`).
- **What to Observe:**
  - **Active Challenges:** View *"Idle-Free School Zones"* and *"Carpool Week"*. Click *"Join Challenge"*.
  - **Community Knowledge Feed:** Browse resident-submitted tips, hacks, and air quality alerts. Test the *"Like"* and *"Report"* moderation actions.
  - **Pseudonymous Leaderboard:** Switch to the **Leaderboard tab**. Notice privacy-first pseudonyms (*"CleanAirWarrior_42"*) protecting user identities while celebrating collective soot and carbon reduction.

---

## 3. Demonstration Verification Summary

| Step | Feature Demonstrated | User Impact |
| :---: | :--- | :--- |
| **1** | Landing Page | Understands platform purpose and problem framing. |
| **2** | Location Selection | Real-time geocoding across global urban centers. |
| **3** | AQI Telemetry | Clear, transparent CAMS model attribution; zero hallucinated data. |
| **4** | Health Risks | Practical respirator and window-sealing directives based on WHO ceilings. |
| **5** | Gemini AI Copilot | Safe, grounded, myth-busting conversational advice. |
| **6** | Routine Planner | Diurnal trough exploitation; 5-section clean-air daily habits. |
| **7** | Indoor Optimizer | Scientific CADR sizing (4.8 ACH) and low-cost Corsi-Rosenthal boxes. |
| **8** | Action Logger | Simple, friction-free tracking of sustainable transit and energy actions. |
| **9** | Impact Explanation | Defensible DEFRA/EPA emissions avoided with complete transparency. |
| **10** | Family Hub | Household synchronization of clean-air chores and school commute safety. |
| **11** | Community Platform | Collective neighborhood challenges and privacy-preserving leaderboards. |
