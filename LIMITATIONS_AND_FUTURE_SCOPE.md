# BreatheWise AI – Technical Limitations & Future Scope

**Project:** BreatheWise AI – Urban Air Quality Assistant  
**Competition:** Virtual Prompt Wars – Challenge 6  
**Auditor / Architect:** Senior Atmospheric Systems Architect & Product Evaluator  
**Date:** November 27, 2026  

---

## 1. Current Technical & Scientific Limitations

In accordance with our core engineering commitment to **scientific honesty and zero-hallucination metrics**, the following limitations are explicitly documented:

### 1.1 Atmospheric Model Resolution vs. Hyperlocal Microclimates
- **Current Model:** BreatheWise AI ingests the Copernicus Atmosphere Monitoring Service (CAMS) regional atmospheric chemistry model via the Open-Meteo Air Quality API.
- **Resolution Constraint:** CAMS reanalysis operates on a spatial grid resolution of approximately **$0.1^\circ \times 0.1^\circ$ (roughly $11\text{ km} \times 11\text{ km}$ at the equator)**.
- **Real-World Impact:** While $0.1^\circ$ resolution provides superior regional accuracy compared to distant single-point monitors and accurately simulates diurnal boundary layer inversion dynamics, it cannot capture **hyperlocal micro-variations**, such as:
  - Street-canyon exhaust concentration trapped between high-rise buildings.
  - Localized biomass burning occurring within a 50-meter radius.
  - Roadside vehicular plumes within 10 meters of heavy traffic lanes.
- **Mitigation:** The application explicitly labels data as an **Atmospheric Model Reanalysis**, providing transparent provenance badges on all dashboard views.

### 1.2 Upstream Reanalysis Update Cadence
- **Update Frequency:** Copernicus CAMS models are typically synthesized on a 1-hour to 3-hour update cadence.
- **Latency Consideration:** Sudden rapid spikes in particulate matter (e.g., immediate commencement of agricultural stubble burning or sudden industrial flare-ups) may reflect a 60–90 minute model assimilation delay.
- **Mitigation:** BreatheWise AI implements an in-memory spatial cache with a conservative **15-minute Time-To-Live (TTL)**, ensuring the platform immediately ingests fresh upstream calculations as soon as they are published without stale accumulation.

### 1.3 Indoor Air Quality Estimates Without Hardware Telemetry
- **Hardware Agnostic:** BreatheWise AI operates entirely in software without requiring expensive proprietary indoor hardware sensors.
- **Limitation:** Indoor particulate infiltration rates and decay rates are calculated using **ASHRAE / EPA steady-state mass-balance physics models** based on outdoor concentrations, room volume, window quality, and user-reported air purifier CADR. It does not measure real-time indoor VOCs or radon.
- **Mitigation:** The platform prominently presents an **Honest Sensory Disclosure**: *"Estimates are calculated using physical mass-balance formulas. For certified medical-grade indoor readings, physical calibrated indoor hardware sensors are recommended."*

---

## 2. External API Dependencies & Reliability

| Dependency | Provider | Role in BreatheWise AI | Fallback Strategy During Outage |
| :--- | :--- | :--- | :--- |
| **Air Quality Telemetry** | Open-Meteo / Copernicus CAMS | Surface pollutants ($\text{PM}_{2.5}, \text{PM}_{10}, \text{NO}_2, \text{SO}_2, \text{CO}, \text{O}_3$), AQI indexes | 15-minute spatial cache $\to$ Graceful degradation to seasonal urban baselines with clear UI disclosure. |
| **Meteorological Forecast** | Open-Meteo Weather API | Temperature, wind speed, relative humidity, boundary layer thermal inversion flag | Non-fatal fallback; air quality calculations proceed without meteorology if weather endpoint fails. |
| **Geocoding Search** | Open-Meteo Geocoding API | Municipal names and global coordinates resolution | In-flight request deduplication and local coordinate cache. |
| **Generative AI** | Google Gemini 2.5 Flash | Context-aware clean-air guidance and personalized routine tailoring | Automatic sub-20ms cascade to the deterministic **Grounded Atmospheric Rules Engine**. |
| **Database & Auth** | Cloud Firestore / Firebase | User preferences, daily plans, household coordination, community feed | In-memory thread-safe partitions preserve local session data during network disruptions. |

---

## 3. Future Scope & Roadmap

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                       BREATHEWISE AI ROADMAP & SCOPE                        │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                             │
│  Phase 1: Current Release (v1.0.0 - Virtual Prompt Wars Submission)          │
│    ├── Live CAMS 0.1° Reanalysis Telemetry & Inversion Detection            │
│    ├── Gemini 2.5 Flash AI Copilot with Direct Impact Framework             │
│    ├── Diurnal Daily Routine Planner (Solar Convective Trough Timing)       │
│    ├── Room CADR Sizing & DIY Corsi-Rosenthal Box Sizing                    │
│    ├── DEFRA 2024 / EPA Transport & Energy Emissions Tracker                │
│    └── Family Household Collaboration & Privacy-Preserving Leaderboard      │
│                                │                                            │
│                                ▼                                            │
│  Phase 2: Near-Term Enhancements (v1.5.0)                                   │
│    ├── IoT Sensor Integration (PurpleAir, Sensirion SPS30, Plantower PMS)  │
│    ├── Smart Home Purifier Automation (Home Assistant, Tuya, Apple HomeKit) │
│    ├── Mobile Application Builds (React Native / Capacitor iOS & Android)   │
│    └── Push Notifications for Rapid Inversion Lid Traps                     │
│                                │                                            │
│                                ▼                                            │
│  Phase 3: Community & Municipal Scale (v2.0.0)                              │
│    ├── Municipal Emergency Common Alerting Protocol (CAP) Integration       │
│    ├── Street Canyon Computational Fluid Dynamics (CFD) Micro-Routing       │
│    └── School District Commute Clean-Air Shield Networks                    │
│                                                                             │
└─────────────────────────────────────────────────────────────────────────────┘
```

### 3.1 Direct IoT Particulate Sensor Integration
- **Concept:** Allow users with commercial or DIY low-cost optical particulate sensors (e.g., Plantower PMS5003, Sensirion SPS30, or PurpleAir monitors) to link their personal hardware via MQTT or WebSockets.
- **Value:** Compares actual real-time indoor measurements against the physics mass-balance infiltration model, enabling continuous automatic calibration of window infiltration rates.

### 3.2 Smart Home Purifier Automation
- **Concept:** Direct integration with Home Assistant, Apple HomeKit, Google Home, and Tuya-compatible air purifiers.
- **Value:** Automatically ramps air purifiers to maximum CADR fan speed at 06:00 AM before the morning radiation inversion lid traps ground emissions, and powers down purifiers when windows are opened during clean solar convective troughs.

### 3.3 Street-Canyon Computational Fluid Dynamics (CFD) Routing
- **Concept:** Ingest high-resolution urban building morphology data to simulate street-canyon wind tunnels and localized particulate accumulation.
- **Value:** Recommends pedestrian and cycling paths through interior parks and low-traffic alleys, reducing inhaled particulate doses by an additional $30\text{–}40\%$ compared to main arterial roads.

### 3.4 Municipal Emergency Alerts & School Shields
- **Concept:** Partner with municipal clean-air authorities to broadcast Common Alerting Protocol (CAP) emergency notices directly to participating family households.
- **Value:** Enables schools to coordinate synchronized idle-free pickup zones and indoor recess schedules during hazardous pollution alerts.
