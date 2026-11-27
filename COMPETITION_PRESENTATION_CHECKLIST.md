# BreatheWise AI — Competition Presentation Checklist & Staging Protocol
**Virtual Prompt Wars — Challenge 6: Urban Winter Smog & Air Quality Assistant**  
**Protocol Purpose:** Pre-Presentation Readiness, Hardware Staging, Redundancy Fallbacks, and Live Demo Execution Guide  

---

## 1. Pre-Presentation Technical Readiness Checklist

### A. Hardware & Display Setup (T-Minus 30 Minutes)
- [ ] **Display Resolution & Aspect Ratio:** Set presentation laptop to 1920x1080 (16:9).
- [ ] **Browser Window Setup:** Open clean Chrome / Edge profile with zero personal bookmarks, extensions disabled, and notifications muted (Do Not Disturb enabled).
- [ ] **Zoom Level:** Set browser zoom to 100% default (test with `Ctrl + 0`).
- [ ] **Power & Sleep Settings:** Plug in power adapter; disable screensaver and sleep timer (`caffeine` or Windows Power Plan set to "High Performance").
- [ ] **Audio & Microphone:** Verify external/built-in microphone levels; ensure system sounds are muted to prevent notification chimes during pitch.

### B. Cloud Services & Production Endpoint Verification (T-Minus 20 Minutes)
- [ ] **Frontend Live Verification:** Test `https://breathewise-ai.vercel.app` loads with 200 OK.
- [ ] **Backend Health Check:** Ping `https://breathewise-api.onrender.com/api/v1/health` (verify sub-100ms response and active status).
- [ ] **Cold-Start Warmup:** Send 1 request to `/api/v1/aqi/current?lat=28.61&lon=77.20` to ensure backend memory cache is warm and container is awake.
- [ ] **Gemini API Connectivity:** Send test question in AI Advisor to confirm live API key quotas.

### C. Local Staging Fallback Setup (Zero-Downtime Insurance) (T-Minus 15 Minutes)
- [ ] **Start Local Server:** Run `npm --prefix server run dev` in background terminal (`http://localhost:5000`).
- [ ] **Start Local Client:** Run `npm --prefix client run dev` in background terminal (`http://localhost:5173`).
- [ ] **Pre-Open Local Tab:** Open `http://localhost:5173` in a secondary browser tab pinned next to the production tab. If conference WiFi drops or fluctuates, seamlessly switch tabs without breaking stride.

---

## 2. Browser Tab Order & Staging Map

Arrange your browser tabs strictly in this order before speaking:

1. **Tab 1: Slide Deck Presentation** (`BREATHEWISE_PITCH_DECK.pptx` in PowerPoint or Full-Screen PDF/Slide mode).
2. **Tab 2: Production Application — Dashboard** (`https://breathewise-ai.vercel.app/`).
3. **Tab 3: Production Application — AI Advisor** (`https://breathewise-ai.vercel.app/advisor`).
4. **Tab 4: Production Application — Indoor Hacks / CADR** (`https://breathewise-ai.vercel.app/indoor`).
5. **Tab 5: Production Application — Impact Tracker** (`https://breathewise-ai.vercel.app/impact`).
6. **Tab 6: Local Staging Backup Tab** (`http://localhost:5173`).
7. **Tab 7: GitHub Repository / Test Results** (`205 Tests Passing badge`).

---

## 3. Live Demonstration Execution Checklist

Follow this timed checklist during the live demo segment:

| Elapsed Time | Action Item | Verification Check |
| :---: | :--- | :--- |
| **0:00 – 0:30** | Open Dashboard & point to high-contrast theme and responsive layout. | FCP < 500ms, title clear, connectivity active. |
| **0:30 – 1:00** | Click location search $\rightarrow$ select New Delhi $\rightarrow$ show multi-pollutants. | Debounced modal opens smoothly, metrics update. |
| **1:00 – 1:40** | Scroll to diurnal chart $\rightarrow$ point to 6:00 AM inversion trap vs 1:30 PM trough. | SVG hover tooltip reveals boundary layer depth. |
| **1:40 – 2:20** | Switch to AI Advisor $\rightarrow$ ask houseplant myth $\rightarrow$ show Direct Impact Framework. | Response streams in < 1s with Action/Reduction/Biology. |
| **2:20 – 2:55** | Switch to Daily Planner $\rightarrow$ toggle 'Asthmatic Child' $\rightarrow$ generate 5 blocks. | Dynamic safety threshold shifts to indoor yoga. |
| **2:55 – 3:30** | Switch to Indoor Hacks $\rightarrow$ input $5\times 4\times 2.8\text{m}$ $\rightarrow$ show CADR & DIY box. | CADR shows 158 CFM / $269\,\text{m}^3/\text{h}$ with DIY steps. |
| **3:30 – 4:05** | Switch to Impact Tracker $\rightarrow$ log 14 km subway trip $\rightarrow$ show DEFRA update. | $+2.67\,\text{kg } \text{CO}_2\text{e}$ and $+18.4\,\text{g } PM_{2.5}$ incremented. |
| **4:05 – 4:30** | Switch to Family Hub $\rightarrow$ show 6-char code `DEL-8492` & neighborhood pledges. | Multi-member cards and community pledges visible. |

---

## 4. Judge Q&A Handling & Body Language Playbook

### Physical Demeanor:
- **Eye Contact:** Divide eye contact equally across all judges (do not stare at your laptop screen).
- **Poise:** Stand tall, hands open and relaxed; avoid fidgeting or pacing.
- **Listen First:** Wait 1.5 seconds after a judge finishes asking a question before answering. Never interrupt a judge.

### Technical Defense Rules:
1. **Never Guess or Make Up Numbers:** If asked about an edge case, cite the exact formula or design choice used in the code.
2. **Acknowledge Limitations Honestly:** When asked about hardware, say:  
   *"Currently, we ingest regional 0.1° CAMS reanalysis. Direct IoT sensor streaming via Web Bluetooth and MQTT is our immediate Phase 2 milestone."* Judges reward intellectual honesty and penalize over-claiming.
3. **Anchor on Proof:** Reference the **205 passing automated tests**, the **WCAG 2.2 AA certification**, and **DEFRA 2024 / EPA AP-42 citations**.

---

## 5. Post-Presentation Immediate Actions

- [ ] Provide judges with the live application link: `https://breathewise-ai.vercel.app`.
- [ ] Share the GitHub repository link showing clean commit history, zero secrets, and full test logs.
- [ ] Hand over or link to [JUDGE_EVALUATION_REPORT.md](file:///c:/challenge6/JUDGE_EVALUATION_REPORT.md) and [COMPETITIVE_ADVANTAGE_REPORT.md](file:///c:/challenge6/COMPETITIVE_ADVANTAGE_REPORT.md) for in-depth technical verification.
