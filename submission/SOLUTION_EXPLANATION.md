# BreatheWise AI — Solution Explanation & Methodology
**Virtual Prompt Wars — Challenge 6: Urban Winter Smog & Air Quality Assistant**  

---

## 1. System Philosophy: Grounded, Resilient & Actionable

BreatheWise AI is built upon the principle that public health software must be **scientifically grounded, mathematically verifiable, and fail-safe**. In respiratory emergencies, speculative advice or hallucinations can trigger acute health crises.

---

## 2. Core Methodological Pillars

### A. Atmospheric Telemetry: Copernicus CAMS 0.1° Regional Chemistry
- Ingests data from the European Centre for Medium-Range Weather Forecasts (ECMWF) Copernicus Atmosphere Monitoring Service (CAMS).
- Provides an **11-kilometer spatial grid** across criteria pollutants ($PM_{2.5}$, $PM_{10}$, $\text{NO}_2$, $\text{SO}_2$, $\text{O}_3$, and $\text{CO}$).
- Transparently discloses regional reanalysis model uncertainty ($\pm 10\text{–}15\%$) and distinguishes between physical mass concentrations ($\mu\text{g}/\text{m}^3$) and calculated EPA AQI index breakpoints.

### B. The Direct Impact Framework (GenAI Grounding)
Every generative AI recommendation follows a mandatory 3-part schema:
1. **Actionable Recommendation:** Direct, concrete guidance (e.g. seal windows, wear N95).
2. **Quantified Exposure Reduction:** Verifiable percentage reduction in inhaled particulate dose (e.g. 70–95%).
3. **Biological Health Mechanism:** Medical explanation linking particulate size to alveolar macrophage activation and microvascular inflammation.

### C. Mechanical CADR Sizing & Corsi-Rosenthal DIY Blueprints
- Calculates room-specific Clean Air Delivery Rate (CADR) in $\text{m}^3/\text{h}$ and $\text{CFM}$ adhering to the **ASHRAE 4.8 Air Changes per Hour (ACH)** standard.
- Formulates multi-unit distribution plans for large rooms ($> 150\,\text{m}^3$).
- Generates interactive, step-by-step assembly blueprints for the **Corsi-Rosenthal Box** (4 MERV-13 filters + 20" box fan), delivering 500 CFM CADR for under $50 with zero harmful ozone emission.

### D. Certified Carbon Accounting (DEFRA 2024 & EPA AP-42)
- Replaces arbitrary gamification points with certified emission calculations:
  - Passenger vehicle solo petrol shift: $0.191\,\text{kg } \text{CO}_2\text{e}/\text{km}$ avoided + $0.00131\,\text{g } PM_{2.5}/\text{km}$ avoided.
  - Electric metro shift: $0.028\,\text{kg } \text{CO}_2\text{e}/\text{p-km}$ net footprint.
  - Heating setback: $0.420\,\text{kg } \text{CO}_2\text{e}/\text{kWh}$ avoided.
- Displays transparent formulas directly to the user.

### E. Collaborative Family Hub & Community Networks
- Frictionless family onboarding via 6-character invite codes.
- Dynamic vulnerability weighting: elevated risk alerts if infants, asthmatics, or elderly family members are present.
- Shared clean-air checklists, filter maintenance timers, and neighborhood challenge boards.
