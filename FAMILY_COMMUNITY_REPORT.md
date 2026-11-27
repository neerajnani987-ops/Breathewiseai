# BreatheWise AI — Family & Community Ecosystem
**Virtual Prompt Wars — Challenge 6 | System Architecture, Security & Verification Report**

---

## 1. Executive Summary

The **Family & Community Ecosystem** for **BreatheWise AI** introduces multi-user household collaboration, synchronized clean-air routines, collective community challenges, an educational awareness feed, and an opt-in contributor leaderboard.

Urban air pollution and severe winter smog cannot be resolved solely at the individual level. Protecting vulnerable family members (infants, asthmatics, elderly parents) requires coordinated household routines (such as sealing windows before night-time thermal inversions, vacuuming purifier pre-filters, and timing school runs to avoid vehicle idling plumes). Simultaneously, neighborhood clean-air challenges encourage collective shifts toward public transit, carpooling, and anti-idling practices.

### Core Architectural Principles Enforced:
1. **Privacy by Design:** Zero medical diagnoses or sensitive physical addresses are stored. Neighborhood feeds and leaderboards use user-chosen pseudonyms and broad city/sector tags.
2. **Server-Side Role-Based Access Control (RBAC):** Strict owner, admin, and member permission checks prevent unauthorized cross-household access or privilege escalation.
3. **Atmospheric Physics Safety Boundary:** Neither the AI assistant nor community challenges ever recommend outdoor exercise or gatherings during hazardous pollution episodes ($>150\text{ AQI}$).
4. **Resilient Data Layer:** Firestore collections paired with strict declarative security rules ([firestore.rules](file:///c:/challenge6/firestore.rules)) guarantee authenticated data isolation.

---

## 2. Features Implemented by Module

### Module 1: Household & Family Management
- **Household Creation:** Users can establish a clean-air household with a customized name and primary city. Creator is assigned the immutable `owner` role.
- **Secure Invitation Tokens:** Owners and Admins generate secure 6-character alphanumeric tokens (`BW-XXXXXX`) with an automatic 7-day expiration and configurable maximum usage limits ($5$ uses).
- **Joining a Household:** Family members can join instantly using an active invitation code. Replay and expired code attacks are rejected with explicit error codes.
- **Role Hierarchy & Membership:** Supports `owner`, `admin`, and `member` roles. Owners can promote/demote members, remove members, or disband the household. Members can voluntarily leave at any time.

### Module 2: Shared Family Clean-Air Dashboard
- **Household AQI Overview:** Automatically integrates real-time Open-Meteo atmospheric telemetry and CAMS reanalysis for the household's registered city.
- **Family Ventilation Guidance:** Dynamically alerts families whether outdoor conditions warrant sealed windows, micro-aeration, or convective ventilation.
- **Collaborative Task Checklist:** Task manager categorized by `air_filter`, `ventilation`, `commute`, `outdoor_safety`, and `energy`. Family members can claim, complete, and track tasks.
- **Household Weekly Progress:** Real-time completion rate tracking with positive reinforcement.

### Module 3: Community Clean-Air Challenges
Six pre-configured collective action campaigns:
1. **Public Transport Commute Week:** Swap 3 solo vehicle trips for electric metro or electric bus.
2. **Neighborhood Carpool Awareness:** Share school runs or office commutes with 2+ neighbors.
3. **Zero-Idling & Trip Consolidation:** Eliminate cold-start engine idling outside schools and residential complexes.
4. **Community Clean-Air Zone Pledge:** Organize neighborhood commitments against loose leaf and municipal waste burning.
5. **Winter Grid Peak Energy Conservation:** Set home AC/heating to eco-thresholds ($25^\circ\text{C} / 21^\circ\text{C}$) to ease thermal grid strain.
6. **Indoor Air Quality Awareness Week:** CADR sizing audits, pre-filter washing, and window perimeter insulation.
- **Inclusivity Guarantee:** Every challenge features explicit low-mobility/telework alternatives (e.g. WFH and home composting).
- **Safety Restriction:** Outdoor walking and cycling are strictly restricted during severe pollution alerts.

### Module 4: Community Dashboard
- **Aggregate Neighborhood Metrics:** Visualizes aggregate active families, community $\text{CO}_2\text{e}$ mitigated, and completed challenges without publishing individual household data.
- **Announcements Feed:** Broadcasts city-wide smog alerts (e.g., GRAP Stage IV commercial diesel bans) and community clean air events.

### Module 5: Community Awareness Feed & Moderation
- **Categorized Posts:** Residents share clean-air hacks, report smoke hotspots, ask questions, and celebrate milestones.
- **HTML Sanitization:** Strips all scripts and tags from submitted titles and content.
- **Community Support & Liking:** One-click like button with optimistic counters and duplicate vote prevention.
- **Safety Reporting & Auto-Moderation:** Users can report posts for misleading AQI data, unsafe health advice, harassment, or spam. Posts receiving 3+ reports are automatically quarantined from public feeds pending review.

### Module 6: Opt-In Community Leaderboard
- **Privacy Controls:** Users must explicitly opt in to appear on the leaderboard.
- **Pseudonymization:** Displays only user-chosen pseudonyms (e.g., `MetroCommuter_Delhi`). Never displays real names, household associations, or addresses.
- **Explainable Points:** Points are awarded strictly for verified habit completions and challenge progress.

### Module 7: Gemini AI Family Smog Advisor
- Integrates Google Gemini 2.5 Flash (`@google/genai`) to synthesize tailored family clean-air guidance.
- Enforces severe smog safety boundaries: when $\text{AQI} > 150$, `isOutdoorActivity` is strictly `false`.
- Deterministic Grounded Atmospheric Engine fallback guarantees uninterrupted guidance if the AI API is rate-limited or offline.

---

## 3. Files Created or Modified

| Component | Path | Action | Description |
| :--- | :--- | :---: | :--- |
| **Security Rules** | [firestore.rules](file:///c:/challenge6/firestore.rules) | Created | Declarative Firestore security rules enforcing RBAC and data isolation |
| **Backend Schemas** | [familyCommunity.schema.ts](file:///c:/challenge6/server/src/schemas/familyCommunity.schema.ts) | Created | Zod validation schemas for households, tasks, challenges, and posts |
| **Backend Service** | [familyCommunity.service.ts](file:///c:/challenge6/server/src/services/familyCommunity.service.ts) | Created | Business logic, invitation tokens, challenges, and Gemini advisor |
| **Backend Controller** | [familyCommunity.controller.ts](file:///c:/challenge6/server/src/controllers/familyCommunity.controller.ts) | Created | Validated Express request handlers with error boundary |
| **Backend Routes** | [familyCommunity.routes.ts](file:///c:/challenge6/server/src/routes/familyCommunity.routes.ts) | Created | Express routes mounted at `/api/v1/family-community` in `app.ts` |
| **Data Layer** | [firestore.service.ts](file:///c:/challenge6/server/src/services/firestore.service.ts) | Modified | Extended in-memory store for households, tasks, challenges, and feed |
| **Server App** | [app.ts](file:///c:/challenge6/server/src/app.ts) | Modified | Mounted `/api/v1/family-community` route |
| **Frontend Service** | [familyCommunityService.ts](file:///c:/challenge6/client/src/services/familyCommunityService.ts) | Created | Type-safe API client for all family and community endpoints |
| **Frontend Family Hub** | [FamilyHubPage.tsx](file:///c:/challenge6/client/src/pages/FamilyHubPage.tsx) | Created | Premium dashboard for household management, tasks, and invite codes |
| **Frontend Community** | [CommunityPage.tsx](file:///c:/challenge6/client/src/pages/CommunityPage.tsx) | Modified | 3-tab layout: Active Challenges, Awareness Feed, and Leaderboard |
| **Frontend Navigation** | [Sidebar.tsx](file:///c:/challenge6/client/src/components/layout/Sidebar.tsx) | Modified | Added `Family Hub` navigation entry with icon and badge |
| **Frontend Root** | [App.tsx](file:///c:/challenge6/client/src/App.tsx) | Modified | Bound routing for `family` and `community` views |
| **Automated Tests** | [familyCommunity.test.ts](file:///c:/challenge6/server/src/tests/familyCommunity.test.ts) | Created | 27 Vitest automated tests covering all 15 prompt requirements |
| **E2E Script** | [verify-family-community-e2e.ts](file:///c:/challenge6/server/src/scripts/verify-family-community-e2e.ts) | Created | Live 8-step end-to-end simulation script |

---

## 4. API Endpoints Specification

All endpoints are mounted under `/api/v1/family-community`:

### A. Household & Family Management
- `POST /household`: Create household and assign owner (Zod validated).
- `GET /household/dashboard`: Retrieve household details, members, tasks, and AQI context.
- `POST /household/invitation`: Generate a 7-day secure alphanumeric invite code (Owner/Admin only).
- `POST /household/join`: Join a household via invite code and pseudonym.
- `PUT /household/members/:userId/role`: Promote/demote members (`admin` / `member`).
- `DELETE /household/members/:userId`: Remove a member or voluntarily leave.
- `DELETE /household/:householdId`: Disband household (Owner only).

### B. Shared Clean-Air Tasks
- `POST /household/:householdId/tasks`: Schedule a household task.
- `POST /household/:householdId/tasks/:taskId/toggle`: Toggle completion and award points.
- `DELETE /household/:householdId/tasks/:taskId`: Delete a scheduled task.

### C. Community Challenges & Campaigns
- `GET /community/dashboard`: Retrieve aggregate community stats and challenges.
- `GET /challenges`: Retrieve all 6 community challenges with enrollment state.
- `POST /challenges/:challengeId/join`: Enroll in challenge with display pseudonym.
- `POST /challenges/:challengeId/leave`: Unenroll from challenge.
- `POST /challenges/:challengeId/progress`: Log verified activity and increment completion.

### D. Community Feed & Reporting
- `GET /posts`: Paginated awareness feed filtered by category.
- `POST /posts`: Publish sanitized educational post.
- `POST /posts/:postId/like`: Support/like a community post.
- `POST /posts/:postId/report`: Report inappropriate content (auto-moderates at 3 flags).
- `DELETE /posts/:postId`: Delete post (Author or Moderator only).

### E. Leaderboard & AI Advisor
- `GET /leaderboard`: Query opted-in clean-air contributors.
- `PUT /leaderboard/opt-in`: Toggle public visibility and pseudonym.
- `POST /ai-suggestions`: Generate family clean-air guidance via Gemini 2.5 Flash.

---

## 5. Security & Privacy Controls

1. **Role-Based Access Control (RBAC):**
   - Owners have exclusive permission to disband households.
   - Admins and Owners can generate invitation codes and manage task schedules.
   - Members can claim and toggle tasks and leave households voluntarily.
   - Non-members are barred from viewing or editing private family tasks (HTTP 403 Forbidden).
2. **Cryptographic Invitation Tokens:**
   - Generated as high-entropy codes (`BW-XXXXXX`) with a 7-day validity limit and a 5-use threshold to prevent unauthorized enumeration.
3. **Anti-Harassment & Content Sanitization:**
   - Submissions pass through HTML stripping regex (`/<[^>]*>?/gm`) to prevent script injection.
   - Auto-moderation isolates reported posts once report threshold is reached.
4. **Zero Address Disclosure:**
   - Aggregated metrics display broad city names (e.g., Delhi, NCR). Specific residential sectors or home coordinates are never published on community boards.

---

## 6. Automated Testing & Verification Results

### A. Vitest Test Suite (`npm test`)
All **95 tests passed cleanly** across all 7 test files:

```
Test Files  7 passed (7)
     Tests  95 passed (95)
  Duration  3.68s

 ✓ src/tests/gemini.service.test.ts (5 tests)
 ✓ src/tests/environmental.test.ts (7 tests)
 ✓ src/tests/impact.test.ts (15 tests)
 ✓ src/tests/routine.test.ts (13 tests)
 ✓ src/tests/indoorAir.test.ts (16 tests)
 ✓ src/tests/ai.api.test.ts (12 tests)
 ✓ src/tests/familyCommunity.test.ts (27 tests)
```

### B. End-to-End Live Verification Script (`verify-family-community-e2e.ts`)
Executed with command: `npx tsx server/src/scripts/verify-family-community-e2e.ts`
- **Step 1:** Successfully created "Verma Family Clean Air Haven" with owner assignment.
- **Step 2:** Generated 7-day secure invitation code `BW-JL6TRF`.
- **Step 3:** Second family member joined using invitation code; verified dashboard reflected 2 connected members.
- **Step 4:** Promoted member to admin, scheduled high-priority purifier task, and toggled completion.
- **Step 5:** Enrolled in "Public Transport Commute Week" under pseudonym `VermaFamily_MetroPioneers` and logged activity.
- **Step 6:** Published community post regarding electric metro feeders, supported post, and logged moderation report.
- **Step 7:** Configured leaderboard opt-in with custom pseudonym; verified top 3 entries.
- **Step 8:** Generated AI family suggestions with severe smog safety verification (`isOutdoorActivity: false`).

### C. Production Builds Verification
- **Server Compilation (`tsc`):** Exited with code `0`, **0 errors**.
- **Client Production Bundle (`vite build`):** Built cleanly in **$6.02\text{s}$**, producing optimized CSS and JS chunks.

---

## 7. Known Limitations & Recommendations

1. **In-Memory Store Persistence:** Current development utilizes thread-safe, partitioned in-memory Maps mirroring Firestore models. For production deployments with distributed Node.js clusters, swap with live `@google-cloud/firestore` SDK using the provided [firestore.rules](file:///c:/challenge6/firestore.rules).
2. **Community Direct Messaging:** Direct messaging was intentionally excluded per Prompt 7 instructions to prevent unmoderated private communication channels.
