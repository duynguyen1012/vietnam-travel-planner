<div align="center">

# Vietnam Travel & Smart Budget Planner (`v5.0`)

**Modular JavaScript Web Application for Planning Realistic Vietnam Itineraries, Checking Door-to-Door Transit & Local Timing Traps, and Settling Selective Group Expenses via Instant VietQR**

[![CI Workflow](https://github.com/duynguyen1012/vietnam-travel-planner/actions/workflows/ci.yml/badge.svg)](https://github.com/duynguyen1012/vietnam-travel-planner/actions/workflows/ci.yml)
[![JavaScript](https://img.shields.io/badge/Frontend-Modular_JavaScript-F7DF1E?logo=javascript&logoColor=black)](assets/js/)
[![Playwright](https://img.shields.io/badge/Browser_Tests-Playwright-2ea043?logo=playwright&logoColor=white)](tests/e2e/travelPlanner.spec.mjs)
[![Offline Support](https://img.shields.io/badge/Service_Worker-Offline_Ready-0284c7)](manifest.webmanifest)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

<p>
  <a href="https://duynguyen1012.github.io/vietnam-travel-planner/"><img src="https://img.shields.io/badge/🚀_Live_Web_App-Open_Demo-2563EB?style=for-the-badge" alt="Live Web App" /></a>
  <a href="https://duynguyen1012.github.io/vietnam-travel-planner/qa-report.html"><img src="https://img.shields.io/badge/🧪_Browser_Test_Page-Run_Checks-059669?style=for-the-badge" alt="Browser Test Page" /></a>
  <a href="docs/BA_SRS_AND_USER_STORIES.md"><img src="https://img.shields.io/badge/📐_Feature_Docs-Workflows_%26_Rules-0F172A?style=for-the-badge" alt="Feature Docs" /></a>
  <a href="docs/QA_TEST_PLAN_AND_BUG_REPORTS.md"><img src="https://img.shields.io/badge/🐞_Bug_Fix_Log-Resolved_Issues-DC2626?style=for-the-badge" alt="Bug Fix Log" /></a>
</p>

<p>
  <strong>Language:</strong> <a href="README.md"><strong>English</strong></a> · <a href="README.vi.md"><strong>Tiếng Việt</strong></a>
</p>

</div>

---

## Project Overview

`Vietnam Travel & Smart Budget Planner` is an offline-capable client-side web application covering **6 Vietnamese destinations (`36` landmarks)**. Beyond basic itinerary CRUD, `v5.0` focuses on solving **practical problems specific to group travel in Vietnam**: splitting individual expenses selectively among participating members with **1-scan VietQR Napas 247 bank transfer codes**, estimating **realistic cross-province transit times & modes** (*Limousine, Sleeper Cabin Bus, Domestic Flight / Ferry*), and warning travelers about **poorly timed stops (weekend events, evening spots, midday heat)** or impossible cross-province schedules (such as Hạ Long -> Ninh Bình 1 hour apart).

### Core Features & Engineering Details

| Module | What It Does | Source Files |
| :--- | :--- | :--- |
| **Selective Group Split & Instant VietQR** | Lets groups pick which members actually joined each meal/ticket/room (`participants` subset), minimizes bank transfers while keeping net balances at exact `0 VND`, and generates ready-to-scan **VietQR Napas 247** bank QR codes (`VCB, MB, TCB, BIDV, ACB...`) pre-filled with exact settlement amounts and sanitized memos. | [`assets/js/core/finance-and-split.mjs`](assets/js/core/finance-and-split.mjs) · [`assets/js/core/vietnam-travel-intel.mjs`](assets/js/core/vietnam-travel-intel.mjs) |
| **Vietnam Door-to-Door Transit & Auto-Reschedule** | Estimates realistic road/air transit durations, Vietnamese transport modes (*GrabCar, Intercity Limousine, Sleeper Bus/Train, Domestic Flight/Island Ferry*), and group fare estimates (with 1-click `+ Add to expenses`), plus **1-click Auto-Shift** (`Ctrl+Z` undoable) when cross-province stops are scheduled unrealistically close. | [`assets/js/core/vietnam-travel-intel.mjs`](assets/js/core/vietnam-travel-intel.mjs) · [`assets/js/planner/route-and-packing.js`](assets/js/planner/route-and-packing.js) |
| **Poorly Timed Stop & Live Weather Advisor** | Flags poorly timed stops (weekend events such as Đà Nẵng's Dragon Bridge fire show scheduled Mon–Thu, evening lantern spots in Hội An at midday, midday outdoor climbs under high UV) alongside live **Open-Meteo** rain risk alerts for outdoor activities. | [`assets/js/core/vietnam-travel-intel.mjs`](assets/js/core/vietnam-travel-intel.mjs) · [`planner.html`](planner.html) |
| **Destination Map, Multi-Currency & Share Link** | Interactive **Leaflet** maps across 6 destinations, unaccented Vietnamese search, `5`-currency conversion (`VND, USD, EUR, JPY, KRW`), Zalo/Messenger itinerary copy, and URL-encoded trip sharing that preserves selective participant splits without a backend database. | [`index.html`](index.html) · [`assets/js/core/itinerary-and-io.mjs`](assets/js/core/itinerary-and-io.mjs) |
| **Safe Input/Export, Offline Support & Automated Tests** | Escapes HTML special characters on form inputs, blocks formula injection (`=`, `+`, `-`, `@`) on UTF-8 **CSV / Excel** exports, provides offline viewing support via Service Worker (`vn-travel-v5.0`), and runs **27 Node.js** unit/static tests (`>99%` core line coverage) + **13 Playwright** E2E browser tests on **GitHub Actions**. | [`tests/plannerCore.test.mjs`](tests/plannerCore.test.mjs) · [`tests/e2e/travelPlanner.spec.mjs`](tests/e2e/travelPlanner.spec.mjs) |

---

## Code Highlights: Safe Input Handling & Rounding-Safe Expense Split

1. **Escaping Form Input & Safe CSV / Excel Export (`assets/js/core/text-and-security.mjs`):** Special characters entered into activity titles/notes are escaped before rendering into the page, and exported CSV cells starting with `=`, `+`, `-`, or `@` are prefixed with `'` (alongside a UTF-8 BOM `\uFEFF` so Vietnamese characters open cleanly in Excel):

```javascript
export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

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

2. **Group Expense Splitting Without Rounding Drift:** When an odd amount like `100,000 VND` is shared among `3` people, integer remainders are distributed deterministically (`33,334`, `33,333`, `33,333`) so total net balances always sum to exact `0 VND` before matching transfers.

---

## Application & Automated Test Screenshots

<table>
  <tr>
    <td width="50%" valign="top">
      <h4 align="center">Node.js Unit &amp; Static Test Output</h4>
      <img src="docs/screenshots/node-coverage-report.png" alt="Node Test Runner output" width="100%" />
    </td>
    <td width="50%" valign="top">
      <h4 align="center">Playwright Browser Test Report</h4>
      <img src="docs/screenshots/playwright-e2e-report.png" alt="Playwright HTML Report" width="100%" />
    </td>
  </tr>
</table>

<p align="center">
  <img src="docs/screenshots/mobile-390px-views.png" alt="Mobile 390x844 Responsive Views" width="100%" />
</p>

<table>
  <tr>
    <td width="50%" valign="top">
      <h4 align="center">Destination Map &amp; Live Weather</h4>
      <a href="https://duynguyen1012.github.io/vietnam-travel-planner/">
        <img src="docs/assets/preview-home.jpg" alt="Leaflet Map and Live Weather" width="100%" />
      </a>
    </td>
    <td width="50%" valign="top">
      <h4 align="center">Multi-Currency &amp; Group Expense Split</h4>
      <a href="https://duynguyen1012.github.io/vietnam-travel-planner/planner.html">
        <img src="docs/assets/preview-planner.jpg" alt="Multi-Currency and Group Expense Splitter" width="100%" />
      </a>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h4 align="center">Route Distance Map (km) &amp; Packing List</h4>
      <a href="https://duynguyen1012.github.io/vietnam-travel-planner/planner.html">
        <img src="docs/assets/preview-route-packing.jpg" alt="Route Map and Dynamic Packing Checklist" width="100%" />
      </a>
    </td>
    <td width="50%" valign="top">
      <h4 align="center">In-Browser Calculation Test Page</h4>
      <a href="https://duynguyen1012.github.io/vietnam-travel-planner/qa-report.html">
        <img src="docs/assets/preview-qa-hub.jpg" alt="In-Browser Calculation Test Page" width="100%" />
      </a>
    </td>
  </tr>
</table>

---

## Quick Start

```bash
git clone https://github.com/duynguyen1012/vietnam-travel-planner.git
cd vietnam-travel-planner
npm install
npx playwright install chromium

npm test                # Runs Node.js unit & static page checks
npm run test:e2e        # Runs Playwright browser tests
npm start               # Starts local web server at http://127.0.0.1:4173
```

---

## Credits & License

- **v2.0 -> v5.0 Modular JavaScript Features, Vietnam Transit/Timing Advisor, Selective VietQR Settlement & Automated Tests:** Developed by **Nguyen Duc Duy** (*Application / Software Development Intern* · [@duynguyen1012](https://github.com/duynguyen1012) · [LinkedIn](https://www.linkedin.com/in/ducduynguyen1012) · [duyndpht@gmail.com](mailto:duyndpht@gmail.com)).
- **Original v1.0 Coursework Landing Pages:** Created with *Team Sivi* (Hoang Bao Long, Nguyen Duc Duy, Phan Le Hai Dang, Bui Anh Quan, Do Minh Quan).
- Licensed under the [MIT License](LICENSE).
