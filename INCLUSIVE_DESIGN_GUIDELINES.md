# BreatheWise AI – Inclusive Design Guidelines & Accessibility Standard

**Version:** 2.0  
**Status:** Active Production Standard  
**Compliance Target:** W3C WCAG 2.2 Level AA  
**Scope:** Engineering, Product Design, Data Visualization, and Content Architecture  

---

## 1. Core Philosophy: Environmental Health as an Essential Right

BreatheWise AI delivers atmospheric data, particulate mitigation guidance, and personalized daily routines. Because poor air quality poses severe physiological risks—particularly to children, elderly individuals, pregnant persons, and those with cardiopulmonary vulnerabilities—access to protective air quality information must never be gated by sensory, physical, or cognitive limitations.

Our design philosophy centers on **universal, barrier-free access**:
1. **Never rely on a single sensory modality:** Critical data must always be accessible visually, textually, and programmatically.
2. **Predictable and calm user interfaces:** Air quality crises cause anxiety; interfaces must present unambiguous, high-clarity facts without sensationalism or visual disorientation.
3. **Robust keyboard and screen-reader parity:** Power users, switch-control users, and screen-reader users must have complete feature parity with mouse/touch users.

---

## 2. Color Independence & Contrast Standards

### 2.1 The Multi-Cue Rule for Environmental Severity (WCAG 1.4.1)
Air quality severity must **never** be communicated via color alone. Every visual indicator representing an AQI band or pollutant threshold must bundle four synchronized cues:

```
┌─────────────────────────────────────────────────────────────┐
│ 1. Color Tint   : #ef4444 (Unhealthy Red)                   │
│ 2. Text Label   : "Unhealthy (151–200)"                     │
│ 3. Explicit Data: "182 US AQI" / "74.2 µg/m³ PM2.5"         │
│ 4. Iconography  : <ShieldAlert className="w-4 h-4" />       │
└─────────────────────────────────────────────────────────────┘
```

#### AQI Scale Inclusive Attribute Matrix

| AQI Band | Numeric Range | Color Token | Hex Code | Text Label | Icon Symbol | Contrast vs White |
| :--- | :---: | :---: | :---: | :--- | :---: | :---: |
| **Good** | 0 – 50 | `emerald-500` | `#10b981` | Good | `<Sun />` | 2.51:1 (Paired with dark text) |
| **Moderate** | 51 – 100 | `amber-500` | `#f59e0b` | Moderate | `<Clock />` | 2.14:1 (Paired with dark text) |
| **Unhealthy for Sensitive** | 101 – 150 | `orange-500` | `#f97316` | Unhealthy for Sensitive | `<AlertCircle />` | 3.01:1 (Paired with dark text) |
| **Unhealthy** | 151 – 200 | `red-500` | `#ef4444` | Unhealthy | `<ShieldAlert />` | 4.12:1 (White text: 4.61:1) |
| **Very Unhealthy** | 201 – 300 | `purple-600` | `#9333ea` | Very Unhealthy | `<Flame />` | 6.82:1 (White text: 6.82:1) |
| **Hazardous** | 301 – 500+ | `rose-900` | `#881337` | Hazardous | `<Skull />` / `<Flame />` | 11.45:1 (White text: 11.45:1) |

*Rule:* When using badges for lower bands (Good/Moderate), text must render in `charcoal-900` or `forest-900` to maintain $\ge 4.5:1$ contrast against light background fills.

### 2.2 Contrast Tokens (WCAG 1.4.3 & 1.4.11)
- **Normal Text ($< 18\text{pt}$ or $< 14\text{pt}$ bold):** Minimum contrast ratio **$4.5:1$**.
- **Large Text ($\ge 18\text{pt}$ or $\ge 14\text{pt}$ bold):** Minimum contrast ratio **$3.0:1$**.
- **UI Boundaries & Active Controls:** Minimum contrast ratio **$3.0:1$**.
- **Token Specifications:**
  - `charcoal-900` (`#141916`): Main headlines and high-priority labels ($15.22:1$).
  - `charcoal-700` (`#363d38`): Primary body text ($9.64:1$).
  - `charcoal-400` (`#5e6861`): Secondary metadata, captions, timestamps ($5.01:1$).
  - `forest-800` (`#1b3b2b`): Primary call-to-action buttons ($9.12:1$).
  - `forest-600` (`#285740`): Keyboard focus indicators ($6.18:1$).

---

## 3. Keyboard Navigation & Focus Management

### 3.1 Visible Focus Indicators (WCAG 2.4.7)
Every interactive element must exhibit an unmistakable, high-contrast focus indicator upon keyboard activation.

```css
/* Standard Focus Token */
className="focus:outline-none focus-visible:ring-2 focus-visible:ring-forest-600 focus-visible:ring-offset-2"
```

- Always use `:focus-visible` rather than bare `:focus` to ensure mouse and touch clicks do not produce distracting rings while maintaining pristine visibility during keyboard navigation.
- Minimum focus ring thickness: **$2\text{px}$**.
- Minimum focus ring contrast against adjacent background: **$3.0:1$**.

### 3.2 Bypass Blocks / Skip Navigation (WCAG 2.4.1)
All application layouts must provide a top-level skip link positioned immediately inside the `<body>` before any navigation headers:

```tsx
<a
  href="#main-content"
  className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:px-4 focus:py-2.5 focus:bg-forest-900 focus:text-white focus:rounded-xl focus:shadow-2xl focus:ring-2 focus:ring-emerald-400 focus:font-bold text-sm"
>
  Skip to main content
</a>
```

The main viewport container must have `id="main-content" tabIndex={-1} className="focus:outline-none"`.

### 3.3 Modal Dialog Focus Contract (WCAG 2.1.2 & 2.4.3)
1. **Focus Trapping:** When a modal opens, focus must be trapped within the dialog container. Pressing `Tab` on the last interactive element loops to the first interactive element. Pressing `Shift+Tab` on the first element loops to the last.
2. **Initial Focus:** Automatically move focus to the first interactive element (or the dialog close button) upon mount.
3. **Focus Restoration:** Upon dialog closure (via close button, backdrop click, or `Escape`), keyboard focus must automatically return to the element that triggered the modal.
4. **Escape Dismissal:** Pressing `Escape` must dismiss the dialog immediately without submitting unconfirmed data.

---

## 4. Typography & Layout Hierarchy

### 4.1 Strict Semantic Heading Hierarchy (WCAG 1.3.1 & 2.4.6)
Every view in BreatheWise AI must follow a strict, non-skipping heading outline:
- **`<h1>`**: Exactly one primary title per page defining its unique role (e.g., "Live Air Quality Dashboard", "AI Clean-Air Health Advisor").
- **`<h2>`**: High-level module cards (e.g., "Hourly Diurnal Forecast", "Indoor Air Infiltration Assessment").
- **`<h3>`**: Sub-sections, modal titles, or individual activity cards.
- **Never skip levels:** An `<h2>` must never be directly followed by an `<h4>`.

### 4.2 Typography Scaling & Readability
- **Minimum Body Size:** `14px` (`text-sm`) with a minimum line-height of `1.5` (`leading-relaxed`).
- **Secondary Micro-Copy:** Minimum `12px` (`text-xs`), never below `11px`.
- **Form Labels:** Minimum `12px` uppercase bold (`tracking-wide uppercase font-semibold text-charcoal-700`).

---

## 5. Screen Reader Architecture & Live Regions

### 5.1 Chat & Stream Isolation (WCAG 4.1.3)
**Critical Screen Reader Anti-Pattern to Avoid:** Placing `aria-live="polite"` directly on a scrolling chat history container. This causes assistive technologies to re-read the entire accumulated chat transcript from turn 1 whenever a single new token arrives.

**Standard Pattern for AI Interfaces:**
1. Keep the scrollable message list as a standard, non-live container.
2. Provide a separate, invisible live announcement region:
```tsx
{/* Isolated Screen Reader Live Announcements */}
<div aria-live="polite" aria-atomic="true" className="sr-only">
  {latestAssistantAnnouncement}
</div>
<div role="status" aria-live="polite" className="sr-only">
  {isTyping ? "BreatheWise AI is analyzing real-time atmospheric readings..." : ""}
</div>
```
3. Update `latestAssistantAnnouncement` only when a complete assistant response or system alert is received.

### 5.2 Complex Data Visualizations (WCAG 1.1.1)
For graphs, gauges, and diurnal charts:
1. Hide decorative SVG elements using `aria-hidden="true"`.
2. Provide interactive child buttons for bar segments with descriptive labels:
   `aria-label="08:00 AM: US AQI 312, Hazardous. Morning Inversion Trap."`
3. Provide a screen-reader-only narrative summary (`<div className="sr-only">`) explaining minimums, maximums, peak smog windows, and optimal micro-ventilation windows.

---

## 6. Form Accessibility & Error Handling

### 6.1 Programmatic Linkage (WCAG 3.3.2 & 4.1.2)
All inputs must explicitly associate their label, control, error message, and helper text:
- `<label htmlFor={inputId}>` must match `<input id={inputId}>`.
- When an error occurs:
  - Set `aria-invalid="true"`.
  - Link the error message via `aria-describedby={`${inputId}-error`}`.
  - Render the error text with `role="alert"` so assistive technologies immediately announce the issue.
- When helper text is displayed, link via `aria-describedby={`${inputId}-helper`}`.
- For mandatory fields, set `aria-required="true"`.

```tsx
<label htmlFor="city-input" className="block text-xs font-semibold text-charcoal-700">
  City or Municipality
</label>
<input
  id="city-input"
  aria-invalid={!!error}
  aria-describedby={error ? 'city-input-error' : 'city-input-helper'}
  aria-required="true"
  className="..."
/>
{error && (
  <p id="city-input-error" role="alert" className="mt-1 text-xs text-red-600 font-medium">
    {error}
  </p>
)}
```

---

## 7. Inclusive Design Verification Checklist

Before releasing any new feature or component in BreatheWise AI, verify against this checklist:
- [ ] Does normal text meet $\ge 4.5:1$ contrast against its actual background?
- [ ] Are focus rings visible (`focus-visible:ring-2 focus-visible:ring-forest-600`)?
- [ ] Is every page identified by exactly one semantic `<h1>`?
- [ ] Does the skip-to-content link appear when `Tab` is pressed upon page load?
- [ ] Do modal dialogs trap focus and close upon pressing `Escape`?
- [ ] Does focus restore to the triggering button after closing a modal?
- [ ] Is AQI severity identifiable without color (via explicit text and icons)?
- [ ] Do inputs feature `aria-invalid`, `aria-describedby`, and `role="alert"` for errors?
- [ ] Are complex charts accompanied by a screen-reader text summary?
- [ ] Does the automated accessibility test suite (`npm --prefix client test`) pass 100%?
