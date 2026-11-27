# BreatheWise AI — Application Screenshots & Visual Tour
**Virtual Prompt Wars — Challenge 6: Urban Winter Smog & Air Quality Assistant**  

---

## 1. Visual Design System

BreatheWise AI is styled using a modern, accessible environmental palette:
- **Primary Accent:** Forest Green (`#064E3B`) and Nature Emerald (`#10B981`)
- **Backgrounds:** Clean Crisp White (`#FFFFFF`) with cool mint tints (`#F0FDF4`)
- **Typography:** High-contrast Charcoal (`#1F2937`) meeting WCAG 2.2 Level AA contrast requirements (up to 14.1:1 on headings).

---

## 2. Core Application Views & Interface Specifications

### View 1: Real-Time AQI Dashboard & Diurnal Boundary Layer Chart
- **Path:** `/` or `/dashboard`
- **Visual Structure:**
  - Top radial US EPA AQI gauge displaying current index (e.g. 342 Hazardous) with dominant pollutant ($PM_{2.5}$ at $218.4\,\mu\text{g}/\text{m}^3$, 14.6x WHO guideline).
  - Prominent **Thermal Inversion Banner**: *"Inversion Risk: Severe (Boundary layer height < 220m)"*.
  - Interactive SVG diurnal curve contrasting the 6:00 AM – 9:30 AM morning inversion trap against the 1:30 PM – 3:30 PM solar convective trough.
  - Multi-pollutant grid detailing $PM_{2.5}$, $PM_{10}$, $\text{NO}_2$, $\text{SO}_2$, $\text{O}_3$, and $\text{CO}$.

### View 2: Grounded AI Clean-Air Advisor
- **Path:** `/advisor`
- **Visual Structure:**
  - Conversational chat interface with quick-action prompts (e.g. *"Can houseplants clean bedroom smog?"*).
  - Responses rendered in rich, accessible Markdown enforcing the **Direct Impact Framework**:
    - *Actionable Step*
    - *Quantified Exposure Reduction*
    - *Biological Health Mechanism*
  - Active prompt injection defense banner if malicious tokens are submitted.

### View 3: Smart Daily Routine Planner
- **Path:** `/planner`
- **Visual Structure:**
  - User profile selector toggling between *"General Adult"*, *"Asthmatic Child"*, and *"Elderly Household"*.
  - 5 diurnal blocks (Early Morning Peak, Midday Transition, Convective Trough, Evening Commute, Night Rest).
  - Interactive checkboxes updating the Daily Smog Resilience score in real time.

### View 4: Indoor Air Quality Optimizer & CADR Sizing
- **Path:** `/indoor`
- **Visual Structure:**
  - Interactive room volume calculator (Length $\times$ Width $\times$ Height in meters).
  - Clean Air Delivery Rate (CADR) output in both $\text{m}^3/\text{h}$ and $\text{CFM}$ based on ASHRAE 4.8 Air Changes per Hour.
  - Step-by-step DIY **Corsi-Rosenthal Box** guide (4 MERV-13 filters + 20" box fan, $50 total, zero ozone).

### View 5: Environmental Impact Tracker
- **Path:** `/impact`
- **Visual Structure:**
  - Log sustainable action modal (transport shift, heating setback, idle-free pledge).
  - Cumulative counters showing verified avoided $\text{CO}_2\text{e}$ (kg) and $PM_{2.5}$ (g) based on DEFRA 2024 factors.
  - Personal eco-score tier badge (*"Clean Air Guardian"*).

### View 6: Family Hub & Community Ecosystem
- **Path:** `/family` and `/community`
- **Visual Structure:**
  - Multi-member family cards with 6-character household invite code (`DEL-8492`).
  - Shared clean-air chore checklists (filter inspections, window seal checks).
  - Neighborhood pledge board (*"Idle-Free School Zones"*, *"Carpool Week"*).
