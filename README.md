<div align="center">

# Vietnam Travel & Smart Budget Planner (`v4.5`)

**Modular JavaScript Web Application for Exploring Destinations, Building Trip Itineraries, Checking Live Weather, and Splitting Group Expenses**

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

`Vietnam Travel & Smart Budget Planner` is a client-side web application upgraded from an introductory static coursework site into an interactive trip-planning tool covering **6 Vietnamese destinations (`36` landmarks)**. It helps small travel groups organize daily schedules, check distances and live weather, track multi-currency budgets, and settle shared expenses cleanly—even when mobile connectivity drops during a trip.

### Core Features & Engineering Details

| Module | What It Does | Source Files |
| :--- | :--- | :--- |
| **Destination Map & Live Weather** | Displays 6 destinations (*Hạ Long, Hội An, Sa Pa, Phú Quốc, Đà Nẵng, Ninh Bình*) on **Leaflet** maps with route distance calculation (`km`), live **Open-Meteo** weather forecasts, and Vietnamese search without diacritics. | [`index.html`](index.html) · [`assets/js/`](assets/js/) |
| **Trip Schedule & Overlap Alerts** | Full add/edit/delete itinerary management with `Ctrl+Z` Undo, day-by-day timeline grouping, and automatic warnings when two scheduled activities are less than `60` minutes apart. | [`planner.html`](planner.html) · [`assets/js/core/`](assets/js/core/) |
| **Multi-Currency & Group Expense Split** | Converts budgets across `5` currencies (`VND`, `USD`, `EUR`, `JPY`, `KRW`) and calculates minimal group transfers while distributing odd remainders (`100,000 VND / 3`) so balances never drift by `1 VND`. | [`assets/js/core/`](assets/js/core/) |
| **Safe Input/Export & Offline Caching** | Escapes HTML special characters on user inputs, prefixes unsafe leading characters (`=`, `+`, `-`, `@`) when exporting **CSV / Excel** files, and caches pages via Service Worker for offline viewing. | [`assets/js/core/text-and-security.mjs`](assets/js/core/text-and-security.mjs) · [`sw.js`](sw.js) |
| **Automated Unit & Browser Testing** | Verified by **Node.js** unit/static tests for calculation modules and **Playwright** browser tests covering CRUD flows, undo, group splitting, and `390px` mobile screens on **GitHub Actions**. | [`tests/plannerCore.test.mjs`](tests/plannerCore.test.mjs) · [`tests/e2e/travelPlanner.spec.mjs`](tests/e2e/travelPlanner.spec.mjs) |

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

- **v2.0 -> v4.5 Modular JavaScript Features, Expense Splitting & Automated Tests:** Developed by **Nguyen Duc Duy** (*Application / Software Development Intern* · [@duynguyen1012](https://github.com/duynguyen1012) · [LinkedIn](https://www.linkedin.com/in/ducduynguyen1012) · [duyndpht@gmail.com](mailto:duyndpht@gmail.com)).
- **Original v1.0 Coursework Landing Pages:** Created with *Team Sivi* (Hoang Bao Long, Nguyen Duc Duy, Phan Le Hai Dang, Bui Anh Quan, Do Minh Quan).
- Licensed under the [MIT License](LICENSE).
