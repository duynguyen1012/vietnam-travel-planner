# Software Requirements Specification (SRS), User Stories & Traceability (RTM)

> **Product:** Vietnam Travel & Smart Budget Planner (`v5.0`)
> **System Engineer & QA Author:** Nguyen Duc Duy (`@duynguyen1012`)
> **Live Product:** https://duynguyen1012.github.io/vietnam-travel-planner/

---

## 1. Business Problem & As-Is vs. To-Be Process Analysis

### 1.1 Problem Statement
Independent travelers planning multi-region trips in Vietnam face high friction: destination guides live in static web pages, activity schedules live in plain notes without time-overlap checks, and shared budgets live in disconnected spreadsheets without multi-currency views or group debt settlement.

### 1.2 Process Improvement Summary (`As-Is v1.0` → `To-Be v5.0`)

| Process Step | As-Is Legacy Prototype (`v1.0`) | To-Be Rebuilt System (`v5.0`) | Measurable UX / Business Value |
| :--- | :--- | :--- | :--- |
| **1. Destination Discovery** | Manual scrolling across 6 static cards; no region or keyword search | Region chips (*North / Central / South*) + instant unaccented Vietnamese search | Finds target destination in `< 2 seconds` |
| **2. Landmark Selection** | Read-only modal; user must memorize & re-type landmark into Planner | 1-click Deep-Link CTA (`?dest=&title=&note=`) auto-fills Planner form | Eliminates manual copy-paste & context switching |
| **3. Itinerary Scheduling** | Add/Delete only; no overlap detection | Full CRUD (including Edit) + automatic `< 60 min` schedule conflict detection | Prevents unrealistic back-to-back bookings |
| **4. Financial Control** | Zero cost fields; broken static chart | Per-item VNĐ cost + Category Bar Chart + 3-State Trip Budget Cap progress bar | Immediate visual warning at `≥80%` and `>100%` of budget |
| **5. Sharing & Hand-off** | Locked inside browser `localStorage` | UTF-8 BOM Excel CSV export + print-optimized A4/PDF stylesheet | Ready for group sharing & offline travel |

---

## 2. Target User Personas

1. **Minh Anh (22, Budget Solo Traveler / University Student):**
   - *Goals:* Visit Hội An & Đà Nẵng under an `8,000,000 VNĐ` total ceiling; search landmarks quickly without typing Vietnamese diacritics; export expenses to Excel.
   - *Key Features Used:* Unaccented search, Trip Budget Cap (`8M` preset + `Warning`/`Over Budget` alerts), CSV export.
2. **Hoàng Nam (27, Family Trip Coordinator):**
   - *Goals:* Plan a structured 4-day Hạ Long / Ninh Bình family itinerary with realistic transit buffers and printable daily schedules.
   - *Key Features Used:* 36 landmark modals, Deep-link to Planner, `< 60 min` Schedule Conflict alerts, `In / Lưu PDF`.

---

## 3. System Flow & Interaction Modeling

### 3.1 Sequence Diagram: Discovery Deep-Link to Real-Time Budget & Conflict Engine

```mermaid
sequenceDiagram
    actor Traveler
    participant Guide as Destination Page & Modal
    participant UI as Planner UI (planner.js)
    participant Core as Domain Engine (planner-core.mjs)
    participant Store as Browser localStorage

    Traveler->>Guide: Clicks landmark card & "Thêm điểm này vào Lịch trình"
    Guide->>UI: Navigates to planner.html?dest=hoian&title=...&note=...
    UI->>UI: applyUrlPrefillIfPresent() populates Destination, Title & Notes
    Traveler->>UI: Enters Scheduled Time, Priority & Estimated VND Cost -> Submit
    UI->>Core: validatePlanInput(payload, { allowPastDate: isEditing })
    alt Validation Fails (BR-01..BR-03)
        Core-->>UI: { valid: false, error, message }
        UI-->>Traveler: Displays non-blocking error toast
    else Validation Succeeds
        Core-->>UI: { valid: true, item }
        UI->>Store: Persist updated travelPlans JSON
        UI->>Core: computePlannerKpis(plans) + evaluateBudgetCap() + detectScheduleConflicts()
        Core-->>UI: KPIs + Budget Status (Safe/Warning/Over) + Conflict IDs
        UI-->>Traveler: Renders escaped DOM list, Conflict badges & Dual Chart.js visuals
    end
```

---

## 4. User Stories & Gherkin (`Given / When / Then`) Acceptance Criteria

### `US-01` — Regional & Diacritic-Insensitive Destination Discovery
> **As a** traveler researching Vietnam, **I want to** filter destinations by region and search keywords without Vietnamese accents, **so that** I can locate matching guides effortlessly.
- **AC-01.1:** **Given** the user is on `index.html`, **When** they click `Miền Trung (2)`, **Then** only *Phố cổ Hội An* and *Đà Nẵng* cards remain visible.
- **AC-01.2:** **Given** any active filter, **When** the user types `"bai sao"` or `"fansipan"`, **Then** matching cards appear regardless of uppercase/lowercase or Vietnamese diacritics.

### `US-02` — One-Click Landmark-to-Planner Deep-Linking
> **As a** trip planner browsing a destination guide, **I want to** send a specific attraction modal directly into the Planner, **so that** I do not have to re-enter its name and destination manually.
- **AC-02.1:** **Given** an open attraction modal on `<slug>.html`, **When** the user clicks *"Thêm điểm này vào Lịch trình"*, **Then** `planner.html` opens with `#plan-destination = <slug>`, `#title = <landmark>`, and `#description = <recommended_time>`.

### `US-03` — Full Itinerary CRUD with Historical Edit Support
> **As a** traveler adjusting my trip, **I want to** create, filter, sort, edit, complete, and delete activities—including updating actual costs on past stops—**so that** my itinerary stays accurate throughout the journey.
- **AC-03.1:** **Given** Create mode (`allowPastDate = false`), **When** the user submits a past timestamp, **Then** the system blocks submission with `PAST_DATETIME`.
- **AC-03.2:** **Given** Edit mode (`allowPastDate = true`), **When** the user updates the cost of an already-past or completed item, **Then** the update succeeds while preserving `id` and `status`.

### `US-04` — Three-State Trip Budget Ceiling Control
> **As a** budget-conscious traveler, **I want to** set a maximum VNĐ trip cap and see proactive color-coded alerts, **so that** I avoid overspending before booking.
- **AC-04.1:** **Given** a configured `budgetCapVnd > 0`, **When** total planned cost is `< 80%`, `80%–100%`, or `> 100%` of the cap, **Then** the progress bar transitions cleanly across `safe` (green), `warning` (amber), and `over_budget` (red with exact `+VNĐ` overrun).

### `US-05` — Automatic `< 60 Minute` Schedule Conflict Detection
> **As a** group coordinator, **I want** the system to flag pending activities scheduled less than 60 minutes apart, **so that** I can spot impossible transit overlaps early.
- **AC-05.1:** **Given** two `pending` activities scheduled `0..59` minutes apart, **When** the list renders, **Then** both items display the `Sát giờ (<60p)` badge and the summary warning banner appears; once either item is marked `done`, the conflict clears automatically.

### `US-06` — Spreadsheet-Safe CSV, Zalo Share Export & Offline PWA
> **As a** traveler sharing plans with companions, **I want to** export filtered items to Excel CSV, copy a formatted Zalo summary, share a URL token, or open the planner offline as a PWA, **so that** everyone can view the schedule anywhere.
- **AC-06.1:** **Given** Vietnamese text and leading formula symbols (`=`, `+`, `-`, `@`), **When** `Xuất CSV (Excel)` is clicked, **Then** the file starts with UTF-8 BOM `\uFEFF` and prefixes unsafe cells with `'`.
- **AC-06.2:** **Given** an active trip, **When** `Copy Zalo` or `Chia sẻ Link` is clicked, **Then** daily schedules or a Base64URL token (`?share=...`) are generated cleanly in the selected display currency.

### `US-07` — Route Mapping, Context Packing, Multi-Currency & Splitwise Debt Settlement
> **As a** trip coordinator splitting expenses across friends, **I want to** plot consecutive stops in km, generate a terrain-based packing checklist, view costs in VND/USD/EUR/JPY/KRW, and calculate who owes whom at the end of the trip, **so that** group coordination stays organized and fair.
- **AC-07.1:** **Given** `>= 2` group members with named companions and per-item `paidBy` payers, **When** expenses are added or edited, **Then** greedy settlement calculates minimal bank transfers while keeping total net balances balanced (`sum(netVnd) === 0`).

### `US-08` — Selective Group Expense Splitting, Instant VietQR & Vietnam Transit Feasibility Auto-Fix
> **As a** group trip coordinator in Vietnam, **I want to** pick exact participants per shared expense, generate pre-filled VietQR bank transfer codes, detect unrealistic intercity legs or poorly timed stops, and auto-shift tight schedules in one click, **so that** both money settlement and daily pacing work in real-world trips.
- **AC-08.1:** **Given** a multi-member trip where an expense only applies to selected participants, **When** debts are settled, **Then** excluded members pay `0đ` for that item, exact integer VNĐ remainders balance (`sum(netVnd) === 0`), and clicking a settlement row opens a valid Napas 247 `VietQR` code pre-filled with bank, account, amount, and sanitized memo.
- **AC-08.2:** **Given** consecutive stops across Vietnam provinces with insufficient transit time or risky local timing (*weekend Dragon Bridge show, evening lantern streets, midday alpine/outdoor heat, high rain probability*), **When** the Feasibility Advisor runs, **Then** it flags each warning and `Auto-Fix` shifts colliding stops forward until `infeasibleTransitCount === 0`.

---

## 5. Business Rules Catalog (`BR-01` .. `BR-22`) & Requirements Traceability Matrix (`RTM`)

| Rule ID | Business Rule Definition | User Story | Implementation Module | Automated QA Verification |
| :--- | :--- | :---: | :--- | :--- |
| **BR-01** | `title` required after trim, `1..120` chars | `US-03` | `validatePlanInput()` | `TC-TRV-01`, `TC-TRV-02` |
| **BR-02** | Reject past `deadline` on Create; allow on Edit (`allowPastDate`) | `US-03` | `validatePlanInput()` | `TC-TRV-02`, `TC-TRV-03` |
| **BR-03** | `estimatedCost` integer VNĐ in `0..1,000,000,000` | `US-03`, `US-04` | `validatePlanInput()` | `TC-TRV-01`, `TC-TRV-02` |
| **BR-04** | Accent-insensitive (`NFD` + `đ→d`) search & multi-sort | `US-01`, `US-03` | `stripVietnameseAccents()`, `filterAndSortPlans()` | `TC-TRV-04`, `E2E-01` |
| **BR-05** | Zero-division-safe KPIs (`0%` when empty) + `.destroy()` charts | `US-03`, `US-04` | `computePlannerKpis()`, `planner.js` | `TC-TRV-05`, `TC-TRV-11`, `E2E-02` |
| **BR-06** | `escapeHtml()` DOM XSS defense + `\uFEFF` BOM & CSV formula guard | `US-06` | `escapeHtml()`, `buildPlansCsv()` | `TC-TRV-06`, `TC-TRV-07`, `E2E-04` |
| **BR-07** | Verified landmark imagery + `onerror` local hero fallback + deep-links | `US-02` | `modal.js`, `*.html` | `TC-TRV-09`, `TC-TRV-10`, `E2E-01` |
| **BR-08** | 3-State Trip Budget Cap (`<80%` safe, `80–100%` warning, `>100%` over) | `US-04` | `evaluateBudgetCap()` | `TC-TRV-12`, `E2E-03`, `E2E-05` |
| **BR-09** | Pending schedule conflict alert when `|t2 - t1| < 60 min` | `US-05` | `detectScheduleConflicts()` | `TC-TRV-13`, `E2E-03`, `E2E-05` |
| **BR-10** | Chronological Day-by-Day Timeline grouping with per-day VNĐ subtotals | `US-03`, `US-05` | `groupPlansByDay()` | `TC-TRV-14`, `E2E-06` |
| **BR-11** | Schema-validated JSON backup/import (`<=200` items, cost/date checks, ID dedup) + 1-click Undo rollback | `US-06` | `serializePlansBackup()`, `parseAndValidatePlansJson()` | `TC-TRV-15`, `E2E-07` |
| **BR-12** | Great-circle Haversine route distance (`km`) & chronological Leaflet stop polyline plotting | `US-07` | `haversineKm()`, `computeItineraryRoute()` | `TC-TRV-16`, `E2E-08` |
| **BR-13** | Splitwise-style group per-person cost (`1..50` members) + contingency reserve buffer (`0..50%`) | `US-04` | `computeGroupBudgetSplit()` | `TC-TRV-17`, `E2E-09` |
| **BR-14** | Context-aware Smart Packing Checklist auto-adapting to active beach, mountain & heritage stops | `US-07` | `generateSmartPackingList()` | `TC-TRV-18`, `E2E-08` |
| **BR-15** | Zero-backend UTF-8 Base64URL collaborative share token (`?share=<token>`) with schema validation | `US-06` | `encodeShareableTrip()`, `decodeShareableTrip()` | `TC-TRV-19`, `E2E-10` |
| **BR-16** | Live Open-Meteo weather code interpretation + budget/day/style Trip Recommender scoring | `US-01` | `interpretWeatherCode()`, `recommendDestinations()` | `TC-TRV-20`, `E2E-09` |
| **BR-17** | Multi-currency live conversion (`VND`, `USD`, `EUR`, `JPY`, `KRW`) with unknown-code fallback to `VND` | `US-04` | `convertVndToCurrency()`, `formatMoney()` | `TC-TRV-21`, `E2E-11` |
| **BR-18** | Greedy Splitwise debt settlement balancing uneven integer VNĐ cents (`sum(netVnd) === 0`) | `US-04` | `parseMemberRoster()`, `computeDebtSettlements()` | `TC-TRV-22`, `TC-TRV-23`, `E2E-11` |
| **BR-19** | Emoji-formatted Zalo/Messenger itinerary export with daily subtotals & Offline PWA (`manifest` + `sw.js`) | `US-06` | `formatItineraryShareText()`, `sw.js` | `TC-TRV-24`, `E2E-12` |
| **BR-20** | Selective per-participant expense splitting with deduped participants, exact VNĐ remainder balancing & share-token round-trip | `US-08` | `validatePlanInput()`, `computeDebtSettlements()`, `encodeShareableTrip()` | `TC-TRV-25`, `E2E-13` |
| **BR-21** | Napas 247 `VietQR` account validation, sanitized ASCII transfer memo & pre-filled QR settlement URL generation | `US-08` | `validateVietQrAccount()`, `sanitizeTransferMemo()`, `buildVietQrSettlement()` | `TC-TRV-26`, `E2E-13` |
| **BR-22** | Door-to-door Vietnam transit estimator (*GrabCar, Limousine, Cabin Bus, Flight*), local timing/weather advisor & 1-click schedule auto-fix | `US-08` | `estimateVietnamTransitLeg()`, `analyzeItineraryFeasibility()`, `autoFixTransitSchedule()` | `TC-TRV-27`, `E2E-13` |

---

## 6. Non-Functional Requirements (`NFR-01` .. `NFR-05`)

- **NFR-01 (Asset & Network Efficiency):** Total bundled destination hero imagery compressed from `8.61 MB` to `1.95 MB` (**77.4% reduction**) via `1920px` progressive JPEG & `AVIF` with `decoding="async"` and `loading="lazy"`.
- **NFR-02 (60fps Rendering & Zero Chart Thrashing):** Search/filter inputs execute debounced `DocumentFragment` list updates (`renderListOnly()`) without re-rendering `Chart.js`; data mutations morph charts smoothly in place via `.update()`.
- **NFR-03 (Forgiving UX & Zero Thread-Blocking Dialogs):** Zero `window.alert()` or `window.confirm()` calls in production flows; destructive actions provide an immediate **6-second Undo Toast (`↩ Hoàn tác` + `Ctrl+Z`)** and an accessible `Escape`-dismissible modal.
- **NFR-04 (Accessibility & Motion Sensitivity):** Full `aria-label` / `role="dialog"` / `aria-live="polite"` attributes plus `@media (prefers-reduced-motion: reduce)` support.
- **NFR-05 (Automated CI Coverage Gate):** Domain core (`assets/js/planner-core.mjs`) enforces **`≥ 90%` line & function coverage** alongside `100%` pass rate across Node Unit/Static and Chromium Playwright E2E suites.
