<div align="center">

# Vietnam Travel & Smart Budget Planner (`v4.5`)

**Travel Planning PWA with Interactive Leaflet Maps, Open-Meteo Live Weather, Multi-Currency Budget Tracking, Splitwise-Style Debt Settlement, and Automated Playwright QA**

<p>
  <a href="README.md"><strong>English</strong></a> ·
  <a href="README.vi.md"><strong>Tiếng Việt</strong></a> ·
  <a href="https://duynguyen1012.github.io/vietnam-travel-planner/"><strong>Live Web App</strong></a> ·
  <a href="https://duynguyen1012.github.io/vietnam-travel-planner/planner.html"><strong>Smart Planner</strong></a> ·
  <a href="https://duynguyen1012.github.io/vietnam-travel-planner/qa-report.html"><strong>In-Browser QA Runner</strong></a> ·
  <a href="docs/QA_TEST_PLAN_AND_BUG_REPORTS.md"><strong>Test Plan &amp; Bug Reports</strong></a> ·
  <a href="docs/BA_SRS_AND_USER_STORIES.md"><strong>BA SRS &amp; User Stories</strong></a>
</p>

[![QA & Playwright E2E CI](https://github.com/duynguyen1012/vietnam-travel-planner/actions/workflows/ci.yml/badge.svg)](https://github.com/duynguyen1012/vietnam-travel-planner/actions/workflows/ci.yml)
[![Playwright E2E](https://img.shields.io/badge/Playwright_Chromium-12%2F12_Passing-2ea043?logo=playwright&logoColor=white)](tests/e2e/travelPlanner.spec.mjs)
[![Coverage](https://img.shields.io/badge/Domain_Coverage-99.43%25_Lines_%7C_98.41%25_Funcs-0ea5e9?logo=nodedotjs&logoColor=white)](tests/)
[![Offline PWA](https://img.shields.io/badge/PWA-Offline_Ready-0284c7?logo=pwa&logoColor=white)](manifest.webmanifest)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

</div>

<p align="center">
  <img src="docs/assets/travel-hero.svg" alt="Vietnam Travel Planner v4.5 Architecture Overview" width="100%" />
</p>

---

## Screenshots

<table>
  <tr>
    <td width="50%" valign="top">
      <h4 align="center">Heritage Map, Open-Meteo Weather &amp; Destination Finder</h4>
      <a href="https://duynguyen1012.github.io/vietnam-travel-planner/">
        <img src="docs/assets/preview-home.jpg" alt="Leaflet Heritage Map, Live Weather and Smart Destination Recommender" width="100%" />
      </a>
      <p align="center"><sub>Interactive <code>Leaflet</code> map across 6 Vietnam destinations with live <code>Open-Meteo</code> temperatures, weather notes, and budget/duration scoring.</sub></p>
    </td>
    <td width="50%" valign="top">
      <h4 align="center">Multi-Currency, Templates &amp; Splitwise Debt Settlement</h4>
      <a href="https://duynguyen1012.github.io/vietnam-travel-planner/planner.html">
        <img src="docs/assets/preview-planner.jpg" alt="Multi-Currency Switcher, Splitwise Debt Settlement and Group Expense Splitter" width="100%" />
      </a>
      <p align="center"><sub>5-currency display toggle (<code>VND/USD/EUR/JPY/KRW</code>), group debt settlement transfers (<code>Lan → Duy</code>), 3-state budget cap, and <code>Chart.js</code> KPIs.</sub></p>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h4 align="center">Haversine Route Map (km) &amp; Packing Checklist</h4>
      <a href="https://duynguyen1012.github.io/vietnam-travel-planner/planner.html">
        <img src="docs/assets/preview-route-packing.jpg" alt="Chronological Route Map and Dynamic Packing Checklist" width="100%" />
      </a>
      <p align="center"><sub>Chronological polyline route calculating total leg distance (<code>km</code>) paired with automatic sea/mountain/heritage packing suggestions.</sub></p>
    </td>
    <td width="50%" valign="top">
      <h4 align="center">In-Browser QA Runner (22/22 PASS) &amp; Documentation</h4>
      <a href="https://duynguyen1012.github.io/vietnam-travel-planner/qa-report.html">
        <img src="docs/assets/preview-qa-hub.jpg" alt="Interactive QA Testing and Business Analysis Hub" width="100%" />
      </a>
      <p align="center"><sub>Runs <strong>22 live assertions</strong> against the actual business logic module directly in the browser, alongside 8 Bug Reports and traceability matrices.</sub></p>
    </td>
  </tr>
</table>

---

## About This Project

This repository started as a static university group website introducing 6 tourist destinations in Vietnam. After the course ended, I kept the destination content and rebuilt the core application from scratch so friends can actually plan a trip together in the browser — without sign-ups, ads, or a backend server:

1. **Interactive Map & Live Weather (`index.html`):** Pins 6 iconic spots (*Hạ Long, Hội An, Sa Pa, Phú Quốc, Đà Nẵng, Ninh Bình*) on `Leaflet` with real-time **Open-Meteo** temperatures, rain warnings, region filtering, accent-insensitive Vietnamese search, and a destination matcher based on your budget and trip length.
2. **Templates & Deep-Linking (`?dest=`, `?template=`, `?share=`):** Jump straight from any of 36 attraction modals into the planner, or load 5 sample multi-day Vietnam itineraries in one click.
3. **Itinerary Builder, Multi-Currency & Group Debt Settlement (`planner.html`):**
   - Full CRUD with List and Day-by-Day Timeline views, `60ms` debounced search, **Multi-Currency toggle (`VND`, `USD`, `EUR`, `JPY`, `KRW`)**, Chart.js theme sync for Dark Mode, and Undo (`Ctrl+Z`).
   - 3-state budget cap warning (`Safe <80%`, `Warning 80–100%`, `Over >100%`), `< 60m` schedule conflict alerts, customizable group member names, *"Paid By"* tracking, and greedy **Splitwise-style debt settlement** that minimizes bank transfers while keeping net rounding balanced (`0đ`).
4. **Offline PWA & Practical Trip Exports:** Installable PWA (`manifest.webmanifest` + `sw.js` offline cache), responsive layout verified at `390px` mobile width, **Haversine route km calculations**, context-aware packing checklist, **Zalo/Messenger summary copy**, **Base64url share links (`?share=...`)**, UTF-8 BOM Excel CSV, validated JSON backups, and printable A4 layouts.

---

## Software Testing & QA Work

> Full documentation: **[`docs/QA_TEST_PLAN_AND_BUG_REPORTS.md`](docs/QA_TEST_PLAN_AND_BUG_REPORTS.md)** · Live test runner: **[`qa-report.html`](https://duynguyen1012.github.io/vietnam-travel-planner/qa-report.html)**

- **36 Automated CI Checks (`24 Unit/Static + 12 Playwright E2E`):**
  - **Domain & Coverage Gate (`Node 22`):** Reaches **`99.43%` Line Coverage & `98.41%` Function Coverage** across `assets/js/core/*.mjs` & `planner-core.mjs` (enforcing a strict `>= 90%` CI gate), using ISTQB **BVA**, **EP**, **Decision Tables**, and **State Transition** test cases across `BR-01..BR-19`.
  - **Static Integrity & Asset Checks:** Verifies all 11 HTML pages, internal links/images, hero image fallbacks, PWA manifest & `sw.js` cache entries, Chart.js destroy/update safety, absence of blocking `alert()`/`confirm()` dialogs, and `< 1.2 MB` per-image limits.
  - **12 Playwright Chromium E2E Tests:** Covers search & modal deep-linking, Full CRUD + Undo, budget caps & `<60m` schedule overlaps, stored DOM XSS sanitization (`window.__xssPwned === undefined`), Timeline view, invalid JSON upload rejection, Splitwise costing & debt settlement, `VND -> USD` switching, Zalo copy, Dark Mode chart sync, `390px` mobile overflow checks, PWA manifest verification, Haversine routing, packing checklist, and `?share=` cross-session round-trips.
- **8 Logged Bug Reports (`BUG-TRV-001 .. BUG-TRV-008`):** Documented issues caught during testing and code review (Chart.js canvas reuse crash, stored XSS vector, `Number(null) === 0` budget coercion, image compression `-77.4%` from `8.61 MB` to `1.95 MB`, and CARTO tile watermark replacement).

---

## Business Analysis & System Docs

> Full specification: **[`docs/BA_SRS_AND_USER_STORIES.md`](docs/BA_SRS_AND_USER_STORIES.md)**

- Documents the `As-Is (v1.0)` -> `To-Be (v4.5)` workflow transition, **6 Gherkin User Stories (`US-01..06`)**, **19 Business Rules (`BR-01..19`)**, **5 Non-Functional Requirements (`NFR-01..05`)**, and a bidirectional **Requirements Traceability Matrix (`RTM`)**.

```mermaid
flowchart LR
    A["Landing Portal (index.html)<br/>Leaflet Map • Open-Meteo Weather • Recommender"] -->|"Deep-Link ?dest= or ?template="| C["Smart Planner PWA (planner.html)<br/>Full CRUD • Timeline • Splitwise Settlement"]
    A --> B["6 Destination Guides<br/>36 Landmarks"] --> C
    C <--> D["Pure Domain Core (planner-core.mjs)<br/>BR-01..19 • Multi-Currency • XSS/CSV/JSON"]
    D --> E["Charts • Route Map • Packing Checklist<br/>Zalo Copy • ?share= URL • BOM CSV • Offline SW"]
    F["CI Pipeline (.github/workflows/ci.yml)<br/>99.43% Coverage + 12 Chromium E2E"] -.->|"Verifies"| C
```

---

## Quick Start

- **Live Landing Map & Weather:** https://duynguyen1012.github.io/vietnam-travel-planner/
- **Smart Planner & Debt Settlement:** https://duynguyen1012.github.io/vietnam-travel-planner/planner.html
- **Live QA Test Runner (`22/22 PASS`):** https://duynguyen1012.github.io/vietnam-travel-planner/qa-report.html

```bash
git clone https://github.com/duynguyen1012/vietnam-travel-planner.git
cd vietnam-travel-planner
npm install
npx playwright install chromium

npm run test:coverage   # Runs 24 Unit & Static tests (99.43% line / 98.41% func coverage)
npm run test:e2e        # Runs all 12 Playwright Chromium E2E tests
npm start               # Serves locally at http://127.0.0.1:4173
```

---

## Credits & License

- **v2.0 -> v4.5 Application Architecture, QA & BA Work:** Rebuilt, tested, and documented by **Nguyen Duc Duy** ([@duynguyen1012](https://github.com/duynguyen1012) · [LinkedIn](https://www.linkedin.com/in/ducduynguyen1012) · [duyndpht@gmail.com](mailto:duyndpht@gmail.com)).
- **Original v1.0 University Coursework Baseline:** Created with *Team Sivi* (Hoang Bao Long, Nguyen Duc Duy, Phan Le Hai Dang, Bui Anh Quan, Do Minh Quan). The original class repository remains untouched as historical coursework.
- Licensed under the [MIT License](LICENSE).
