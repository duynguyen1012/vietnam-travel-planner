# Master QA Test Plan, ISTQB Test Design & Defect Log

> **System Under Test (SUT):** Vietnam Travel & Smart Budget Planner (`v5.0`)
> **QA Engineer:** Nguyen Duc Duy (`@duynguyen1012`)
> **Live Interactive QA Runner:** https://duynguyen1012.github.io/vietnam-travel-planner/qa-report.html
> **Automated CI Pipeline:** Node.js 22 Unit/Static Suite (`27 tests`) + Headless Chromium Playwright E2E (`13 specs`)

---

## 1. Master Test Plan

### 1.1 Objectives & Scope

Verify functional accuracy, boundary resilience, client-side security, PWA offline assets, mobile layout integrity, and cross-page state handoff across all **11 HTML screens** and the shared ES domain core (`assets/js/planner-core.mjs`).

| Scope Category | In-Scope Modules & Features | Out-of-Scope |
| :--- | :--- | :--- |
| **Functional & CRUD** | Region filter chips, unaccented Vietnamese search, 36 attraction modals, URL deep-linking (`?dest=&title=&note=&template=&share=`), Full CRUD, Day Timeline, Demo Seeder | Real payment gateway processing |
| **Financial & Temporal Rules** | VNĐ rounding & ceiling (`0..1B`), 3-State Trip Budget Cap (`Safe <80%`, `Warning 80–100%`, `Over >100%`), `<60m` Schedule Conflict detector, Create vs. Edit past-date rule, Multi-currency conversion (`VND/USD/EUR/JPY/KRW`), Splitwise greedy group debt settlement (`paidBy`) | Live FX order execution |
| **Security & Data Export** | Stored DOM XSS escaping (`escapeHtml`), CSV Formula Injection neutralization (`=`, `+`, `-`, `@`), UTF-8 BOM (`\uFEFF`) Excel compatibility, Schema-validated JSON backup/import & tampered Share URL rejection, Zalo copy formatter | Server-side OAuth / JWT |
| **UI, Charts, Mobile & PWA** | Dual `Chart.js` canvas `.destroy()` lifecycle + Dark Mode sync, `onerror` local hero fallbacks, `@media print` A4 layout, Offline PWA (`manifest.webmanifest` + `sw.js`), Mobile `390×844` zero horizontal overflow | Native iOS/Android wrappers |

### 1.2 Multi-Layer Automation Pyramid

```mermaid
flowchart TB
    E2E["Layer 3: Chromium Playwright E2E (tests/e2e/travelPlanner.spec.mjs)<br/>13 Real Browser Journeys: Discovery • Full CRUD • Budget Cap • XSS & Dark Mode • QA Hub 25/25 • Currency & Splitwise • Selective Split/VietQR/Transit • Mobile 390px & PWA"]
    STATIC["Layer 2: Static HTML, Asset, PWA & Lifecycle Crawler (tests/siteIntegrity.test.mjs)<br/>Verifies 11 HTML pages, local assets, PWA manifest/SW, themechange event, hero fallbacks & Chart.js lifecycle"]
    UNIT["Layer 1: Pure Domain BVA / EP / Decision / Security Suite (tests/plannerCore.test.mjs)<br/>Deterministic validation, KPI math, Haversine routing, Splitwise settlement, Multi-Currency & XSS/CSV/JSON checks"]

    UNIT --> STATIC --> E2E
```

### 1.3 Entry & Exit Criteria (CI Quality Gate)

- **Entry Criteria:** Source code syntax valid; static server reachable on `http://127.0.0.1:4173`; deterministic `FIXED_NOW` clock injected for date boundary tests.
- **Exit Criteria (Definition of Done):**
  - `100%` pass rate across all **27 Node unit/static tests** (**`99.59%` line & `98.86%` function coverage** across `assets/js/core/*.mjs` & `planner-core.mjs`, enforcing a `>= 90%` CI gate) and **13 Playwright Chromium E2E specs** (including `390×844` Mobile zero-overflow, PWA Manifest, Selective Split, VietQR, Vietnam Transit Auto-Fix, Debt Settlement, Multi-Currency, Zalo Copy, Dark Mode Chart sync, and `25/25` live assertions on `qa-report.html`).
  - `0` uncaught `pageerror` exceptions during Chart.js re-renders, dark mode switches, and modal transitions.
  - `0` open `Critical` (`P0`) or `High` (`P1`) defects.

---

## 2. Applied ISTQB Test Design Techniques

### 2.1 Equivalence Partitioning (EP) & Boundary Value Analysis (BVA)

| Feature / Field | Invalid Lower | Min Valid | Nominal | Warning Boundary | Max / Upper Boundary | Invalid / Over Boundary |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **Activity Title (`BR-01`)** | `""` / `"   "` (`MISSING_TITLE`) | `1 char` (`"A"`) | `28 chars` | — | `120 chars` (Valid) | `121 chars` (`TITLE_TOO_LONG`) |
| **Estimated Cost VNĐ (`BR-03`)** | `-1` (`INVALID_COST`) | `0` (`0đ`) | `"450000.4"` → `450000` | — | `1,000,000,000` (Valid) | `1,000,000,001` (`INVALID_COST`) |
| **Trip Budget Cap (`BR-08`, Cap=`10M`)** | `Cap <= 0` (`unconfigured`) | `0đ` (`0%` `safe`) | `7,999,000đ` (`79.9%` `safe`) | `8,000,000đ` (`80.0%` `warning`) | `10,000,000đ` (`100.0%` `warning`) | `10,001,000đ` (`over_budget`, `+1.000đ`) |
| **Schedule Conflict (`BR-09`, `60m`)** | — | `Δ = 0 min` (Conflict) | `Δ = 30 min` (Conflict) | `Δ = 59 min` (Conflict) | `Δ = 60 min` (**Safe**) | `1 item = done` (**Safe**) |

### 2.2 Decision Table — Temporal Validation (`BR-02`)

| Condition / Action | Rule 1 (New Future) | Rule 2 (New Past) | Rule 3 (Edit Past) | Rule 4 (Malformed Date) |
| :--- | :---: | :---: | :---: | :---: |
| `isEditing` (`allowPastDate`) | `False` | `False` | `True` | `True / False` |
| `deadline` is valid ISO datetime | `True` | `True` | `True` | `False` |
| `deadline >= now - 60s` | `True` | `False` | `False` | N/A |
| **Expected System Action** | **Accept & Save** | **Reject (`PAST_DATETIME`)** | **Accept & Preserve ID/Status** | **Reject (`INVALID_DATETIME`)** |
| **Automated Test Coverage** | `TC-TRV-01`, `E2E-02` | `TC-TRV-02` | `TC-TRV-03` | `TC-TRV-02` |

### 2.3 State Transition Modeling (`BR-08` Trip Budget Cap)

```mermaid
stateDiagram-v2
    [*] --> Safe : Cap > 0 & Total < 80% Cap
    Safe --> Warning : Add/Edit item (80% <= Total <= 100% Cap)
    Warning --> OverBudget : Add/Edit item (Total > 100% Cap)
    OverBudget --> Warning : Delete item or raise Cap (80%..100%)
    Warning --> Safe : Delete item or raise Cap (< 80%)
    Safe --> Unconfigured : Set Cap = 0
    Unconfigured --> Safe : Set Cap > 0
```

---

## 3. Automated Test Case Suite Summary (`40 Automated CI Specs`)

| Test ID | Layer | Technique | Summary of Verified Behavior |
| :--- | :--- | :--- | :--- |
| `TC-TRV-01` | Unit (`node:test`) | EP | Valid input normalization, whitespace trim, VNĐ rounding, default `pending` state |
| `TC-TRV-02` | Unit (`node:test`) | BVA / Negative | Rejects empty/121-char title, invalid/past date on create, `-10,000đ` & `1.5B VNĐ` cost |
| `TC-TRV-03` | Unit (`node:test`) | Decision Table | Edit mode (`allowPastDate: true`) updates historical completed activity without date error |
| `TC-TRV-04` | Unit (`node:test`) | EP | Vietnamese unaccented search (`"cao lau"`, `"phu quoc"`), status filter & cost/priority sort |
| `TC-TRV-05` | Unit (`node:test`) | State / Math | Empty-array zero-division guard (`0%`, never `NaN`) + multi-city category budget sums |
| `TC-TRV-06` | Unit (`node:test`) | Security | `escapeHtml()` neutralizes `<img src=x onerror="alert('xss')">` & quotes |
| `TC-TRV-07` | Unit (`node:test`) | Security | `buildPlansCsv()` prepends `\uFEFF` BOM & prefixes `'` on `=CMD`, `@SUM`, `+100-200` |
| `TC-TRV-08` | Static Crawler | Static QA / PWA | Verifies all 11 HTML pages have UTF-8, viewport meta, PWA manifest link, theme-color, `<title>`, zero blocking `alert()` |
| `TC-TRV-09` | Static Crawler | Link Integrity | Verifies 100% of local `href`, `src`, and CSS `url(...)` assets exist on disk |
| `TC-TRV-10` | Static Crawler | Data Quality | Verifies 36 attraction cards (`6×6`), `onerror` hero fallbacks & `planner.html?dest=` deep-links |
| `TC-TRV-11` | Static Crawler | Lifecycle / NFR | Verifies `Chart.js` `.destroy()`, `sw.js`/`manifest.webmanifest`, `themechange` event, zero `alert`/`confirm`, image size `< 1.2 MB` |
| `TC-TRV-12` | Unit (`node:test`) | BVA | `evaluateBudgetCap()` exact transitions at `0`, `7.999M`, `8.0M` (`80%`), `10.0M`, `10.001M` |
| `TC-TRV-13` | Unit (`node:test`) | BVA / State | `detectScheduleConflicts()` at `59m` (conflict) vs `60m` (safe) & excludes `done` items |
| `TC-TRV-14` | Unit (`node:test`) | EP | `groupPlansByDay()` chronological daily groups, unscheduled fallback & daily VNĐ subtotals |
| `TC-TRV-15` | Unit (`node:test`) | Schema / Negative | `serializePlansBackup()` & `parseAndValidatePlansJson()` reject corrupt items & negative costs |
| `TC-TRV-16` | Unit (`node:test`) | Domain Math | `haversineKm()` & `computeItineraryRoute()` aggregate stop-to-stop km distances |
| `TC-TRV-17` | Unit (`node:test`) | BVA | `computeGroupBudgetSplit()` contingency `%`, per-person ceiling rounding & member `1..50` clamp |
| `TC-TRV-18` | Unit (`node:test`) | EP | `generateSmartPackingList()` dynamic items across sea, alpine, heritage & outdoor stops |
| `TC-TRV-19` | Unit (`node:test`) | Security / Encoding | `encodeShareableTrip()` & `decodeShareableTrip()` preserve Vietnamese UTF-8 & reject tampered tokens |
| `TC-TRV-20` | Unit (`node:test`) | EP | `recommendDestinations()`, `interpretWeatherCode()` & all 5 curated templates |
| `TC-TRV-21` | Unit (`node:test`) | BVA / Fallback | `CURRENCY_CONFIG`, `convertVndToCurrency()`, `formatMoney()` across `VND/USD/EUR/JPY/KRW` & unknown currency fallback |
| `TC-TRV-22` | Unit (`node:test`) | Invariant / BVA | `parseMemberRoster()` deduplication & `computeDebtSettlements()` remainder balancing (`sum(netVnd) === 0`) |
| `TC-TRV-23` | Unit (`node:test`) | Greedy Algorithm | Multi-payer Splitwise minimal transfers & solo/empty edge handling |
| `TC-TRV-24` | Unit (`node:test`) | Formatting | `formatItineraryShareText()` Zalo/Messenger daily summary in active display currency |
| `TC-TRV-25` | Unit (`node:test`) | Invariant / Round-trip | Selective participant split preserves exact VNĐ remainder (`sum(netVnd) === 0`) & share-token round-trip |
| `TC-TRV-26` | Unit (`node:test`) | Security / Validation | VietQR Napas 247 account validation, ASCII memo sanitization & QR URL generation |
| `TC-TRV-27` | Unit (`node:test`) | Heuristic / Scheduling | Vietnam door-to-door transit estimator, local timing/weather feasibility alerts & 1-click auto-fix |
| `E2E-01` | Playwright E2E | End-to-End | Landing region filter → unaccented `"hoi an"` search → Attraction Modal → Deep-link prefill |
| `E2E-02` | Playwright E2E | End-to-End | Demo auto-seed (`40%`) → Create → In-place Edit → Toggle (`50%`) → Delete + Undo (`0` pageerrors) |
| `E2E-03` | Playwright E2E | State / BVA | Live DOM Budget Cap (`Safe` → `Warning` → `Over Budget`) + `<60m` Conflict banner |
| `E2E-04` | Playwright E2E | Security / UI | Real Chromium DOM XSS execution block (`window.__xssPwned === undefined`) + Dark Mode reload |
| `E2E-05` | Playwright E2E | Smoke / QA Hub | Opens `qa-report.html`, verifies **`25 / 25 PASS` (`100%`)**, category filter & live re-run button |
| `E2E-06` | Playwright E2E | Timeline / Nav | Day-by-Day Timeline view grouping & cross-destination breadcrumb navigation |
| `E2E-07` | Playwright E2E | Security / Schema | JSON backup import rejects tampered negative-cost payload and restores valid backup |
| `E2E-08` | Playwright E2E | Functional | Group split + contingency `%`, Haversine km route summary & smart packing checklist |
| `E2E-09` | Playwright E2E | Funnel | Smart Destination Recommender & 1-click curated template loader + Undo |
| `E2E-10` | Playwright E2E | Cross-Session | Shareable URL (`?share=...`) round-trip hydration in clean browser context |
| `E2E-11` | Playwright E2E | Commercial Flow | `VND -> USD` switch, named group debt settlement (`Lan → ...`), Zalo copy toast & Dark Mode Chart sync |
| `E2E-12` | Playwright E2E | Mobile / PWA | Mobile `390×844` zero horizontal overflow across landing/planner/QA Hub + valid `/manifest.webmanifest` (`200`) |
| `E2E-13` | Playwright E2E | End-to-End (`v5.0`) | Selective participant split (`Duy, Minh` excluding `Lan`), instant VietQR modal, transit infeasibility warning, 1-click auto-fix & route-leg transit add |

---

## 4. Formal Defect Reports (`v1.0 Prototype Audit → v5.0 Verified Fixed`)

### `BUG-TRV-001` — Planner Dashboard Crashes on Second Render & Displays Hardcoded Chart Data
- **Severity:** `Critical` | **Priority:** `P0` | **Status:** `Verified Fixed`
- **Environment:** Chrome / Edge Desktop, `planner.html` (`v1.0`)
- **Steps to Reproduce:**
  1. Open `planner.html` and add Activity #1.
  2. Add Activity #2 (or toggle/delete Activity #1) and inspect DevTools Console & Doughnut chart.
- **Actual Result (v1.0):** Uncaught `Error: Canvas is already in use. Chart with ID '0' must be destroyed before the canvas with ID 'myChart' can be reused`; Doughnut chart always plotted hardcoded `data: [2, 5]`.
- **Expected Result (v2.5):** Previous `Chart` instances are destroyed cleanly before re-instantiation; Doughnut & Category Bar charts reflect live `[doneCount, pendingCount]` and `costByCategory` metrics.
- **Root Cause & Fix:** `const myChart = new Chart(...)` inside `updateStats()` shadowed global `let myChart = null`. Refactored into tracked `progressChart` & `budgetChart` module references with `.destroy()` guards (`TC-TRV-11`, `E2E-02`).

### `BUG-TRV-002` — Stored DOM Cross-Site Scripting (XSS) in Activity Title & Description
- **Severity:** `High` | **Priority:** `P0` | **Status:** `Verified Fixed`
- **Steps to Reproduce:** Submit `<img src=x onerror="alert(document.domain)">` as Activity Title on `planner.html`.
- **Actual Result (v1.0):** Raw HTML injected into `item.innerHTML` executed arbitrary JavaScript on every page load from `localStorage`.
- **Expected Result (v2.5):** Payload is entity-encoded via `escapeHtml()` and rendered strictly as inert text (`TC-TRV-06`, `E2E-04`).

### `BUG-TRV-003` — Missing "Update" Operation in Itinerary CRUD & Past-Date Edit Lockout
- **Severity:** `High` | **Priority:** `P1` | **Status:** `Verified Fixed`
- **Actual Result (v1.0):** Users could not modify an existing item's time, priority, cost, or notes without deleting and recreating it.
- **Expected Result (v2.5):** Clicking `✏️` loads item into edit mode (`#editing-id`), permitting historical timestamps (`allowPastDate: true`) while preserving item ID and completion status (`TC-TRV-03`, `E2E-02`).

### `BUG-TRV-004` — Blocking `alert()` Auth Wall & Empty Cold-Start Dashboard
- **Severity:** `High` | **Priority:** `P1` | **Status:** `Verified Fixed`
- **Actual Result (v1.0):** Clicking *Lập kế hoạch* on `index.html` blocked visitors with `alert('Vui lòng đăng nhập!')` and presented a blank dashboard with zero sample data.
- **Expected Result (v2.5):** Frictionless navigation, automatic first-visit seeding of 5 realistic multi-city itinerary items (`travelPlansDemoSeeded_v2`), and non-blocking toast notifications (`TC-TRV-08`, `E2E-01`).

### `BUG-TRV-005` — Disconnected Discovery-to-Planner User Journey
- **Severity:** `Medium` | **Priority:** `P1` | **Status:** `Verified Fixed`
- **Actual Result (v1.0):** Attraction modals and destination sidebars had no mechanism to pass the selected destination or landmark into `planner.html`.
- **Expected Result (v2.5):** 1-click deep-linking (`planner.html?dest=<slug>&title=<title>&note=<time>`) pre-populates the Planner form (`TC-TRV-10`, `E2E-01`).

### `BUG-TRV-006` — Corrupted External Wikimedia Thumbnails & Unbalanced 4-Column Desktop Grid
- **Severity:** `Medium` | **Priority:** `P2` | **Status:** `Verified Fixed`
- **Actual Result (v1.0):** 18+ attraction cards referenced unrelated placeholder images without `onerror` fallbacks; `.destinations-grid` used `repeat(4, 1fr)` for 6 items (`4+2` orphan row).
- **Expected Result (v2.5):** 36/36 verified Wikimedia landmark thumbnails with local hero `onerror` fallbacks + balanced `3×2` desktop grid (`TC-TRV-09`, `TC-TRV-10`).

### `BUG-TRV-007` — Cold-Start `Number(null) === 0` Coercion Disabled Default Budget Cap *(Caught Pre-Release by Playwright `E2E-03`)*
- **Severity:** `Medium` | **Priority:** `P1` | **Status:** `Verified Fixed`
- **Why Unit Tests Missed It & E2E Caught It:** Pure unit tests (`TC-TRV-12`) passed explicit numeric arguments into `evaluateBudgetCap()`, whereas on a brand-new browser profile `localStorage.getItem('travelBudgetCapVnd')` returns `null`. In JavaScript, `Number(null)` coerces to `0` (`Number.isFinite(0) === true`), silently overriding the `10,000,000 VNĐ` default cap to `unconfigured` (`0đ`).
- **Fix:** Explicitly checked `rawStoredCap === null || rawStoredCap === ''` prior to numeric coercion in `assets/js/planner.js`, then verified `E2E-03` green on fresh browser context.

### `BUG-TRV-008` — Non-Functional Performance: Chart.js Render Thrashing on Search Keystrokes & `8.61 MB` Hero Payload (`NFR`)
- **Severity:** `Medium` | **Priority:** `P1` | **Status:** `Verified Fixed in v3.0`
- **Actual Result (Pre-v3.0):**
  1. Typing into `#search-keyword` invoked `renderPlans()`, which destroyed and recreated both `Chart.js` `<canvas>` instances on **every single keystroke** even though underlying KPI/budget totals were unchanged.
  2. Uncompressed hero assets (`halong.jpeg` `3.78 MB`, `sapa.jpg` `2.90 MB`, PNG landscapes) totaled `8.61 MB`, while simultaneous `position: fixed` + `background-attachment: fixed` + full-screen `backdrop-filter: blur(10px)` caused GPU scroll jank.
- **Root Cause Fix (v3.0):**
  1. Decoupled `renderListOnly()` (debounced `60ms` on keystrokes, `0ms` chart overhead) from `updateStatsAndCharts()` (in-place `.update()` chart morphing).
  2. Compressed hero photography via `LANCZOS` progressive JPEG (`8.61 MB → 1.95 MB`, **-77.4% payload**) and switched to GPU-composited `translateZ(0)` static backdrop blur + `prefers-reduced-motion` support.
