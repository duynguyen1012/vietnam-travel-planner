<div align="center">

# Vietnam Travel & Smart Budget Planner (`v4.5`)

**Offline-Capable JavaScript ESM Travel & Group Expense PWA with Leaflet Haversine Routing, Open-Meteo Weather, Multi-Currency Conversion, Zero-Drift Splitwise Settlement, and Full CI Security/E2E Automation**

[![QA & Playwright E2E CI](https://github.com/duynguyen1012/vietnam-travel-planner/actions/workflows/ci.yml/badge.svg)](https://github.com/duynguyen1012/vietnam-travel-planner/actions/workflows/ci.yml)
[![Playwright E2E](https://img.shields.io/badge/Playwright_Chromium-12%2F12_PASS-2ea043?logo=playwright&logoColor=white)](tests/e2e/travelPlanner.spec.mjs)
[![Node Coverage](https://img.shields.io/badge/Domain_Coverage-99.43%25_Lines_%7C_98.41%25_Funcs-0ea5e9?logo=nodedotjs&logoColor=white)](tests/plannerCore.test.mjs)
[![Offline PWA](https://img.shields.io/badge/PWA-Offline_Ready-0284c7?logo=pwa&logoColor=white)](manifest.webmanifest)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

<p>
  <a href="https://duynguyen1012.github.io/vietnam-travel-planner/"><img src="https://img.shields.io/badge/🚀_Live_Web_App-Open_Demo-2563EB?style=for-the-badge" alt="Live Web App" /></a>
  <a href="https://duynguyen1012.github.io/vietnam-travel-planner/qa-report.html"><img src="https://img.shields.io/badge/🧪_Live_QA_Runner-22%2F22_Assertions-059669?style=for-the-badge" alt="Live QA Runner" /></a>
  <a href="docs/BA_SRS_AND_USER_STORIES.md"><img src="https://img.shields.io/badge/📐_SRS_•_Gherkin_•_RTM-7_Stories_%7C_19_Rules-0F172A?style=for-the-badge" alt="SRS User Stories RTM" /></a>
  <a href="docs/QA_TEST_PLAN_AND_BUG_REPORTS.md"><img src="https://img.shields.io/badge/🐞_Jira_Defect_Log-8_Bug_Reports_%2B_RCA-DC2626?style=for-the-badge" alt="8 Jira Bug Reports" /></a>
</p>

<p>
  <strong>Language:</strong> <a href="README.md"><strong>English</strong></a> · <a href="README.vi.md"><strong>Tiếng Việt</strong></a>
</p>

</div>

---

## 30-Second Engineering & QA Evidence Summary

| Verification Layer | Measured Result (Live Codebase) | What Is Proven & Enforced in CI | Source / Artifact |
| :--- | :--- | :--- | :--- |
| **Unit & Static Suite (`node:test`)** | **`24 / 24 PASS`** (`< 1s`) | ISTQB `EP`, `BVA`, `Decision Table`, `State Transition` across `BR-01..BR-19` + 11-page HTML/asset/PWA crawler | [`tests/plannerCore.test.mjs`](tests/plannerCore.test.mjs) · [`tests/siteIntegrity.test.mjs`](tests/siteIntegrity.test.mjs) |
| **Domain Code Coverage Gate** | **`99.43%` Lines · `98.41%` Funcs** | Strict `--test-coverage-lines=90 --test-coverage-functions=90` gate across `assets/js/core/*.mjs` & `planner-core.mjs` | [`.github/workflows/ci.yml`](.github/workflows/ci.yml) |
| **Playwright Chromium E2E** | **`12 / 12 PASS`** (Desktop & `390px`) | Full CRUD + Undo, Stored DOM XSS block, Splitwise settlement, Multi-Currency, `?share=` URL & `390×844` zero-overflow | [`tests/e2e/travelPlanner.spec.mjs`](tests/e2e/travelPlanner.spec.mjs) |
| **In-Browser QA Runner** | **`22 / 22 PASS`** (`100%`) | Executes live assertions directly in the visitor's browser against `planner-core.mjs` with category filters | [`qa-report.html`](https://duynguyen1012.github.io/vietnam-travel-planner/qa-report.html) |
| **Defect Tracking & RCA** | **`8 Verified Fixed Bugs`** | Jira-formatted defect reports (`BUG-TRV-001..008`) with steps to reproduce, severity/priority, RCA & regression tests | [`docs/QA_TEST_PLAN_AND_BUG_REPORTS.md`](docs/QA_TEST_PLAN_AND_BUG_REPORTS.md) |
| **System Spec & Traceability** | **`7` Stories · `19` Rules · `5` NFRs** | `As-Is (v1.0) → To-Be (v4.5)` workflow, Gherkin `Given/When/Then`, Sequence Diagram & bidirectional `RTM` | [`docs/BA_SRS_AND_USER_STORIES.md`](docs/BA_SRS_AND_USER_STORIES.md) |

---

## Security & Quality Assurance Proof

### 1. Stored DOM XSS Neutralization (`TC-TRV-06` & `E2E-04`)

- **Threat Vector:** Untrusted activity titles, notes, or imported `?share=` / JSON payloads containing inline event handlers rendered into `#plan-list` (`BUG-TRV-002`).
- **Defense (`assets/js/core/text-and-security.mjs`):** Context-aware entity encoding via `escapeHtml()` before any DOM template interpolation:

```javascript
export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
```

- **Automated Verification (`tests/plannerCore.test.mjs` & `tests/e2e/travelPlanner.spec.mjs`):**

```javascript
// Unit test (TC-TRV-06):
const payload = `<img src=x onerror="alert('xss')"> & 'quote'`;
assert.equal(escapeHtml(payload), '&lt;img src=x onerror=&quot;alert(&#39;xss&#39;)&quot;&gt; &amp; &#39;quote&#39;');

// Real Chromium Playwright E2E test (E2E-04):
const xssPayload = `<img src=x onerror="window.__xssPwned=true">`;
await page.locator('#title').fill(xssPayload);
await page.locator('#deadline').fill('2028-09-10T10:00');
await page.locator('#btn-submit-plan').click();

const pwned = await page.evaluate(() => window.__xssPwned);
expect(pwned).toBeUndefined(); // Script never executes in DOM
await expect(page.locator('#plan-list')).toContainText('<img src=x onerror="window.__xssPwned=true">');
```

### 2. Spreadsheet CSV Formula Injection Guard (`TC-TRV-07`)

- **Threat Vector:** Exporting user-entered cells starting with `=`, `+`, `-`, `@`, `\t`, or `\r` into Excel / Google Sheets triggers DDE/formula execution (e.g., `=CMD|'/C calc'!A0`).
- **Defense (`assets/js/core/text-and-security.mjs`):** Prepends UTF-8 BOM (`\uFEFF`) for Vietnamese diacritics, prefixes dangerous leading characters with `'`, and escapes embedded double quotes:

```javascript
export function csvSafeCell(value, isNumeric = false) {
  if (value === null || value === undefined) return '';
  if (isNumeric) return String(value);
  let text = String(value);
  if (/^[=+\-@\t\r]/.test(text)) {
    text = `'${text}`;
  }
  return `"${text.replace(/"/g, '""')}"`;
}
```

- **Automated Verification (`tests/plannerCore.test.mjs` — `TC-TRV-07`):**

```javascript
const csv = buildPlansCsv([{
  id: 'xss_csv_1', destination: 'danang', category: 'food',
  title: "=CMD|'/C calc'!A0", deadline: '2027-05-01T12:00',
  priority: 'high', status: 'pending', estimatedCost: 250000,
  description: '@SUM(1+1) "quoted"',
}]);
assert.ok(csv.startsWith('\uFEFFID,Destination,Category,'));
assert.ok(csv.includes(`"'=CMD|'/C calc'!A0"`));
assert.ok(csv.includes(`"'@SUM(1+1) ""quoted"""`));
assert.equal(csvSafeCell('+100-200'), `"'` + `+100-200"`);
```

### 3. Splitwise Zero-Drift Settlement & `< 60m` Schedule Conflict Detection (`TC-TRV-22`, `TC-TRV-23`, `TC-TRV-13`)

- **Odd-Remainder Accounting Invariant (`BR-18`):** When `100,000đ` is split across `3` members, naive rounding loses `1đ`. `computeDebtSettlements()` distributes integer remainders deterministically (`33,334đ`, `33,333đ`, `33,333đ`) so net balances always sum to exact **`0đ`** before greedy debt matching:

```javascript
// TC-TRV-22: 100,000đ paid by Duy across 3 members (Duy, Minh, Lan)
const res = computeDebtSettlements([{ estimatedCost: 100_000, paidBy: 'Duy' }], 3, 'Duy, Minh, Lan');
assert.equal(res.balances[0].fairShareVnd, 33_334);
assert.equal(res.balances[1].fairShareVnd, 33_333);
assert.equal(res.balances[2].fairShareVnd, 33_333);
assert.equal(res.balances.reduce((acc, b) => acc + b.netVnd, 0), 0); // Exact zero-drift invariant

// TC-TRV-13: ISTQB BVA on < 60-minute schedule conflict detector (BR-09)
assert.equal(detectScheduleConflicts([
  { id: 'p1', status: 'pending', deadline: '2026-08-10T09:00' },
  { id: 'p2', status: 'pending', deadline: '2026-08-10T09:59' }, // Δ = 59m -> Conflict
]).conflictCount, 2);

assert.equal(detectScheduleConflicts([
  { id: 'p1', status: 'pending', deadline: '2026-08-10T09:00' },
  { id: 'p2', status: 'pending', deadline: '2026-08-10T10:00' }, // Δ = 60m -> Safe boundary
]).conflictCount, 0);
```

---

## Live Test Execution & Responsive UI Screenshots

### Automated Test & Coverage Proof (`docs/screenshots/`)

<table>
  <tr>
    <td width="50%" valign="top">
      <h4 align="center">Node.js Unit/Static Suite (24/24 PASS · 99.43% Line Cov)</h4>
      <img src="docs/screenshots/node-coverage-report.png" alt="Node Test Runner 24/24 PASS and 99.43% Line Coverage Table" width="100%" />
      <p align="center"><sub>Verbatim output of <code>npm run test:coverage</code> enforcing <code>&gt;= 90%</code> line &amp; function coverage across all core ES modules.</sub></p>
    </td>
    <td width="50%" valign="top">
      <h4 align="center">Playwright Chromium E2E Report (12/12 Passed)</h4>
      <img src="docs/screenshots/playwright-e2e-report.png" alt="Playwright HTML Report showing 12/12 Passed Chromium E2E Specs" width="100%" />
      <p align="center"><sub>Real Chromium E2E report verifying CRUD + Undo, Stored DOM XSS blocking, Splitwise settlement, and <code>390px</code> mobile layout.</sub></p>
    </td>
  </tr>
</table>

<p align="center">
  <img src="docs/screenshots/mobile-390px-views.png" alt="Mobile 390x844 Responsive Captures: Landing Map, Smart Budget Splitwise, and 22/22 Live QA Runner" width="100%" />
</p>
<p align="center"><sub>Verified <code>390×844</code> mobile viewports (<code>overflowX = 0px</code> in <code>E2E-12</code>): Landing Leaflet map, Smart Budget &amp; Splitwise settlement, and in-browser <code>22/22 PASS</code> QA Runner.</sub></p>

### Desktop Web Application Views (`docs/assets/`)

<table>
  <tr>
    <td width="50%" valign="top">
      <h4 align="center">Heritage Map, Open-Meteo Weather &amp; Destination Finder</h4>
      <a href="https://duynguyen1012.github.io/vietnam-travel-planner/">
        <img src="docs/assets/preview-home.jpg" alt="Leaflet Heritage Map, Live Weather and Smart Destination Recommender" width="100%" />
      </a>
    </td>
    <td width="50%" valign="top">
      <h4 align="center">Multi-Currency, Templates &amp; Splitwise Debt Settlement</h4>
      <a href="https://duynguyen1012.github.io/vietnam-travel-planner/planner.html">
        <img src="docs/assets/preview-planner.jpg" alt="Multi-Currency Switcher, Splitwise Debt Settlement and Group Expense Splitter" width="100%" />
      </a>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h4 align="center">Haversine Route Map (km) &amp; Smart Packing Checklist</h4>
      <a href="https://duynguyen1012.github.io/vietnam-travel-planner/planner.html">
        <img src="docs/assets/preview-route-packing.jpg" alt="Chronological Route Map and Dynamic Packing Checklist" width="100%" />
      </a>
    </td>
    <td width="50%" valign="top">
      <h4 align="center">In-Browser QA Runner (22/22 PASS) &amp; Defect Hub</h4>
      <a href="https://duynguyen1012.github.io/vietnam-travel-planner/qa-report.html">
        <img src="docs/assets/preview-qa-hub.jpg" alt="Interactive QA Testing and System Spec Hub" width="100%" />
      </a>
    </td>
  </tr>
</table>

---

## System Architecture & Feature Highlights

<p align="center">
  <img src="docs/assets/travel-hero.svg" alt="Vietnam Travel Planner v4.5 Architecture Overview" width="100%" />
</p>

```mermaid
flowchart LR
    A["Landing Portal (index.html)<br/>Leaflet Map • Open-Meteo Weather • Recommender"] -->|"Deep-Link ?dest= or ?template="| C["Smart Planner PWA (planner.html)<br/>Full CRUD • Timeline • Splitwise Settlement"]
    A --> B["6 Destination Guides<br/>36 Landmarks"] --> C
    C <--> D["Pure ES Domain Core (assets/js/core/*.mjs)<br/>BR-01..19 • Multi-Currency • XSS/CSV/JSON Guards"]
    D --> E["Charts • Haversine Route • Packing List<br/>Zalo Copy • ?share= URL • BOM CSV • Offline SW"]
    F["GitHub Actions CI (.github/workflows/ci.yml)<br/>24 Unit/Static (99.43% Cov) + 12 Chromium E2E"] -.->|"Verifies"| C
```

1. **Interactive Map & Live Weather (`index.html`):** Pins 6 destinations (*Hạ Long, Hội An, Sa Pa, Phú Quốc, Đà Nẵng, Ninh Bình*) across 36 attraction modals on `Leaflet` with live **Open-Meteo** temperatures, rain alerts, unaccented Vietnamese search, and a budget/duration recommender.
2. **Itinerary Builder, 5-Currency Toggle & Splitwise Settlement (`planner.html`):** Full CRUD + `Ctrl+Z` Undo, Day-by-Day Timeline, `VND/USD/EUR/JPY/KRW` conversion, 3-state budget cap (`Safe <80%`, `Warning 80–100%`, `Over >100%`), `<60m` overlap alerts, and greedy multi-payer debt settlement.
3. **Offline PWA & Validated Data I/O:** Installable Service Worker (`manifest.webmanifest` + `sw.js`), Haversine leg distance (`km`), terrain-adaptive packing checklist, Base64URL collaborative `?share=` links, schema-validated JSON backup (`<=200` items), and UTF-8 BOM Excel CSV export.

---

## Quick Start & Reproducing Test Results

```bash
git clone https://github.com/duynguyen1012/vietnam-travel-planner.git
cd vietnam-travel-planner
npm install
npx playwright install chromium

npm run test:coverage   # Runs 24 Unit & Static tests (99.43% line / 98.41% func coverage)
npm run test:e2e        # Runs all 12 Playwright Chromium E2E scenarios
npm start               # Serves locally at http://127.0.0.1:4173
```

---

## Credits & License

- **v2.0 -> v4.5 Application Architecture, Security, Automated QA & System Specs:** Designed, implemented, and tested by **Nguyen Duc Duy** (*Web Developer & QA Automation Engineer* · [@duynguyen1012](https://github.com/duynguyen1012) · [LinkedIn](https://www.linkedin.com/in/ducduynguyen1012) · [duyndpht@gmail.com](mailto:duyndpht@gmail.com)).
- **Original v1.0 University Coursework Baseline:** Created with *Team Sivi* (Hoang Bao Long, Nguyen Duc Duy, Phan Le Hai Dang, Bui Anh Quan, Do Minh Quan).
- Licensed under the [MIT License](LICENSE).
