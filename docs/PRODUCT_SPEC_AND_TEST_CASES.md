# Product Requirements Specification, Defect Audit & QA Strategy

> **System:** Vietnam Travel Discovery & Smart Trip/Budget Planner (`v2.0 Portfolio Edition`)
> **Author & Maintainer:** Nguyen Duc Duy (`@duynguyen1012`) — *Technical BA, QA Automation & Data/Product Engineering*
> **Live Deployment:** https://duynguyen1012.github.io/vietnam-travel-planner/

---

## 1. Executive Context & v1.0 → v2.0 Defect Audit

Originally developed as a university team web prototype (*Team Sivi*), the `v1.0` codebase provided attractive static destination guides for 6 Vietnamese regions (`Hạ Long`, `Hội An`, `Sa Pa`, `Phú Quốc`, `Đà Nẵng`, `Ninh Bình`) alongside a basic browser-stored checklist.

Before promoting the system to a production portfolio application, a structured **Technical BA & QA Static/Dynamic Audit** uncovered **6 high-impact functional, UX, and security defects**, all of which were resolved and regression-locked in `v2.0`:

| Audit ID | Severity | Legacy v1.0 Defect Uncovered | v2.0 Architectural Fix & Regression Guard |
| :--- | :---: | :--- | :--- |
| **BUG-01** | **Critical** | `planner.js` instantiated `const myChart = new Chart(...)` shadowing global `let myChart = null` without calling `.destroy()`, throwing `Error: Canvas is already in use` on every 2nd user interaction — and hardcoded static `data: [2, 5]` instead of actual completion counts. | Managed `progressChart` & `budgetChart` lifecycles with explicit `.destroy()` before re-render; wired live `computePlannerKpis(plans)` metrics (`TC-TRV-05`, `TC-TRV-11`). |
| **BUG-02** | **High** | Incomplete CRUD: users could add, toggle, or delete activities, but could **not edit** an existing activity's time, priority, notes, or budget. | Added full Edit/Update state machine (`#editing-id`, `allowPastDate: true` for historical items, cancel-edit reset) (`TC-TRV-03`). |
| **BUG-03** | **High** | Stored DOM XSS vector: `${plan.title}` and `${plan.description}` were interpolated raw into `item.innerHTML`. | Extracted `escapeHtml()` in `planner-core.mjs` and sanitized all dynamic fields and attributes (`TC-TRV-06`). |
| **BUG-04** | **High** | Unusable first-time experience: clicking "Planner" on `index.html` blocked visitors with `alert('Vui lòng đăng nhập!')` and opened an empty dashboard with zero sample data. | Removed auth wall; auto-seeded 5 realistic multi-city itinerary items on first visit (`travelPlansDemoSeeded_v2`) + added 1-click Demo Seeder & non-blocking toast notifications (`TC-TRV-08`). |
| **BUG-05** | **Medium** | Disconnected user journey: browsing 36 attractions across 6 destination pages had no way to send a chosen landmark into the Trip Planner. | Added deep-link query handoff (`planner.html?dest=<slug>&title=<title>&note=<time>`) from both attraction modals and destination sidebars (`TC-TRV-10`). |
| **BUG-06** | **Medium** | Data quality corruption: 18+ external Wikimedia URLs across destination pages pointed to unrelated placeholder files (flags, rhinos, portraits) and lacked offline `onerror` fallbacks; desktop `.destinations-grid` used `repeat(4, 1fr)` for 6 cards (unbalanced 4+2 layout). | Verified 36/36 authentic Wikimedia Commons landmark thumbnails (`960px`), attached local hero `onerror` fallbacks, fixed desktop grid to balanced `3×2`, and added static crawler checks (`TC-TRV-09`, `TC-TRV-10`). |

---

## 2. End-to-End User Journey & Data Flow

```mermaid
flowchart LR
    A["Landing Catalog (index.html)<br/>Region Chips + Unaccented Search"] --> B["6 Destination Guides<br/>36 Landmarks + Packing/Cost Tips"]
    B --> C["Attraction Modal / Sidebar CTA<br/>Deep-Link ?dest=&title=&note="]
    C --> D["Planner Form (planner.html)<br/>Create / Edit Activity + VND Cost"]
    D --> E["Pure Domain Core (planner-core.mjs)<br/>validatePlanInput + escapeHtml"]
    E --> F[("Browser State Store<br/>localStorage.travelPlans")]
    F --> G["Multi-Criteria Filter & Sort<br/>Status • Destination • Unaccented Keyword"]
    F --> H["Real-Time Analytics Engine<br/>4 KPI Cards + Dual Chart.js"]
    G --> I["Safe Excel Export<br/>UTF-8 BOM + Formula-Injection Guard"]
```

---

## 3. Domain Data Contracts

### 3.1 `TravelPlanItem` (`localStorage["travelPlans"]`)

| Field | Type | Constraints / Allowed Domain | Description |
| :--- | :--- | :--- | :--- |
| `id` | `string` | Non-empty unique identifier (`plan_<ts>_<rand>` or `demo_*`) | Primary key for Toggle / Edit / Delete operations |
| `title` | `string` | Trimmed length `1..120` chars (Required) | Landmark or travel activity name |
| `destination` | `enum` | `halong \| hoian \| sapa \| phuquoc \| danang \| ninhbinh \| other` | Linked destination slug |
| `category` | `enum` | `sightseeing \| food \| stay \| transport \| activity` | Expense & activity classification for budget bar chart |
| `deadline` | `string` | Valid ISO-like datetime (`YYYY-MM-DDTHH:mm`) | Scheduled activity timestamp |
| `priority` | `enum` | `high` (*Must Go*) \| `medium` (*Should Go*) \| `low` (*Chill*) | Itinerary priority tier |
| `estimatedCost` | `integer` | `0 <= cost <= 1,000,000,000` (rounded VNĐ) | Planned expenditure in Vietnamese Đồng |
| `description` | `string` | Trimmed length `0..500` chars | Logistics notes, opening hours, or packing reminders |
| `status` | `enum` | `pending \| done` | Completion state |

### 3.2 `ConsultationLead` (`localStorage["consultationLeads"]`)

Validated on `index.html` (`#contact-form`): requires non-empty `name`, `phone` matching `/^[0-9+\s()-]{9,15}$/`, standard `email`, `destination`, `guests >= 1`, departure `date`, and `message`, persisted with ISO `createdAt`.

---

## 4. Business & Validation Rules (`BR-01` – `BR-07`)

- **BR-01 (Mandatory Title & Length Cap):** Activity title must be non-empty after whitespace trimming and at most `120` characters (`MISSING_TITLE` / `TITLE_TOO_LONG`).
- **BR-02 (Temporal Integrity — Create vs. Edit):** Creating a **new** activity rejects timestamps more than 60 seconds in the past (`PAST_DATETIME`), whereas **editing** an existing activity sets `allowPastDate = true` so travelers can adjust actual costs or notes on completed/past stops without losing historical timestamps.
- **BR-03 (VNĐ Budget Guardrails):** `estimatedCost` defaults to `0` if left blank, rounds fractional input to the nearest integer VNĐ, and rejects `NaN`, negative numbers, or values exceeding `1,000,000,000 VNĐ` (`INVALID_COST`).
- **BR-04 (Vietnamese Diacritic-Insensitive Search):** Both the landing-page catalog search and the Planner search normalize Unicode (`NFD`), strip combining marks (`\u0300-\u036f`), and map `đ/Đ → d/D` so queries like `"cao lau"`, `"phu quoc"`, or `"ha long"` match accented Vietnamese records seamlessly.
- **BR-05 (Zero-Division-Safe KPI Aggregation):** When `plans` is empty (`totalCount === 0`), `completionPct` evaluates to `0%` (never `NaN%`) and the Doughnut chart renders a neutral placeholder ring while preserving canvas stability.
- **BR-06 (DOM XSS & CSV Formula-Injection Defense):** Every user-supplied string rendered via HTML templates passes through `escapeHtml()`, and every text cell exported to CSV is quoted (`""` escaped) and prefixed with a leading single quote (`'`) whenever it starts with `=`, `+`, `-`, `@`, `\t`, or `\r`, preceded by a UTF-8 BOM (`\uFEFF`) for Microsoft Excel Vietnamese compatibility.
- **BR-07 (Resilient Visual Fallbacks):** Every external landmark thumbnail across the 6 destination pages and attraction modal attaches an `onerror` handler falling back to the destination's bundled local hero asset (`assets/img/<slug>.*`).

---

## 5. Automated QA Traceability Matrix (`npm test`)

Executed automatically on every push and pull request via `.github/workflows/ci.yml` on **Node.js 20 LTS**:

| Test ID | Suite File | Verified Business Rules & Defect Guards | Automated Assertion Summary |
| :--- | :--- | :--- | :--- |
| **TC-TRV-01** | `tests/plannerCore.test.mjs` | `BR-01`, `BR-03` | Positive creation normalization, enum validation, integer VNĐ rounding, default `pending` state. |
| **TC-TRV-02** | `tests/plannerCore.test.mjs` | `BR-01`, `BR-02`, `BR-03` | Negative boundary checks: blank title, 121-char title, malformed date, past date on create, negative & `>1B` VNĐ cost. |
| **TC-TRV-03** | `tests/plannerCore.test.mjs` | `BR-02`, `BUG-02` | Edit mode (`allowPastDate: true`) updates cost/title on past-dated item while preserving `id` and `status: 'done'`. |
| **TC-TRV-04** | `tests/plannerCore.test.mjs` | `BR-04` | Unaccented Vietnamese keyword matching (`"cao lau hoi an"`, `"phu quoc"`), status filter, and `cost_desc` / `priority_desc` sorting. |
| **TC-TRV-05** | `tests/plannerCore.test.mjs` | `BR-05`, `BUG-01` | Empty-list `0%` safety + exact multi-city VNĐ total, completed, remaining, and per-category (`sightseeing`, `stay`, `food`, `activity`) sums. |
| **TC-TRV-06** | `tests/plannerCore.test.mjs` | `BR-06`, `BUG-03` | Neutralizes `<img src=x onerror="alert('xss')">` and single/double quotes in `escapeHtml()`. |
| **TC-TRV-07** | `tests/plannerCore.test.mjs` | `BR-06` | Asserts `\uFEFF` UTF-8 BOM, `\r\n` line endings, escaped quotes, and `'` prefixing on `=CMD...`, `@SUM...`, `+100-200`. |
| **TC-TRV-08** | `tests/siteIntegrity.test.mjs` | `BUG-04` | Crawls all 10 `.html` pages for UTF-8 charset, viewport meta, `<title>`, and zero blocking `alert()` calls. |
| **TC-TRV-09** | `tests/siteIntegrity.test.mjs` | `BUG-06` | Resolves every local `href`, `src`, and `url(...)` across all 10 pages against the filesystem. |
| **TC-TRV-10** | `tests/siteIntegrity.test.mjs` | `BR-07`, `BUG-05`, `BUG-06` | Verifies 36 attraction cards (`6×6`), `onerror` local hero fallbacks, `planner.html?dest=<slug>` deep-links, and zero legacy corrupted URLs. |
| **TC-TRV-11** | `tests/siteIntegrity.test.mjs` | `BUG-01` | Static regression guard verifying `.destroy()` calls on both Chart.js instances and absence of hardcoded `[2, 5]` data. |
