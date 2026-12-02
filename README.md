<div align="center">

# ✈️ Vietnam Travel Discovery & Smart Trip/Budget Planner (`v4.5 Commercial PWA`)

**A Production-Grade Offline PWA Travel Ecosystem Unifying Live Interactive Maps (`Leaflet`), Real-Time Weather (`Open-Meteo`), Full CRUD Itinerary, Splitwise Debt Settlement, Multi-Currency (`VND/USD/EUR/JPY/KRW`), Zalo Share Export & a `99.55%` Coverage + 12 Playwright E2E CI Quality Gate**

<p>
  <a href="README.md"><strong>🇬🇧 English</strong></a> ·
  <a href="README.vi.md"><strong>🇻🇳 Tiếng Việt (Bản đầy đủ chi tiết)</strong></a> ·
  <a href="https://duynguyen1012.github.io/vietnam-travel-planner/"><strong>🌐 Live Web App</strong></a> ·
  <a href="https://duynguyen1012.github.io/vietnam-travel-planner/planner.html"><strong>🗓️ Smart Planner</strong></a> ·
  <a href="https://duynguyen1012.github.io/vietnam-travel-planner/qa-report.html"><strong>🧪 Live QA &amp; BA Hub</strong></a> ·
  <a href="docs/QA_TEST_PLAN_AND_BUG_REPORTS.md"><strong>🐞 Test Plan &amp; Bug Log</strong></a> ·
  <a href="docs/BA_SRS_AND_USER_STORIES.md"><strong>📐 BA SRS &amp; User Stories</strong></a>
</p>

[![QA & Playwright E2E CI](https://github.com/duynguyen1012/vietnam-travel-planner/actions/workflows/ci.yml/badge.svg)](https://github.com/duynguyen1012/vietnam-travel-planner/actions/workflows/ci.yml)
[![Playwright E2E](https://img.shields.io/badge/Playwright_Chromium-12%2F12_E2E_Passing-2ea043?logo=playwright&logoColor=white)](tests/e2e/travelPlanner.spec.mjs)
[![Coverage](https://img.shields.io/badge/Domain_Coverage-99.55%25_Lines_%7C_98.28%25_Funcs-0ea5e9?logo=nodedotjs&logoColor=white)](tests/)
[![ISTQB Design](https://img.shields.io/badge/ISTQB-EP_%E2%80%A2_BVA_%E2%80%A2_Decision_%E2%80%A2_NFR-7c3aed)](docs/QA_TEST_PLAN_AND_BUG_REPORTS.md)
[![Offline PWA](https://img.shields.io/badge/PWA-Offline_Service_Worker-0284c7?logo=pwa&logoColor=white)](manifest.webmanifest)
[![Live Demo](https://img.shields.io/badge/GitHub_Pages-Live_Demo-0f766e?logo=github)](https://duynguyen1012.github.io/vietnam-travel-planner/)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

</div>

<p align="center">
  <img src="docs/assets/travel-hero.svg" alt="Vietnam Travel Discovery & Smart Budget Planner v4.5 Architecture Banner" width="100%" />
</p>

---

## ✨ Visual Product & Live QA Showcase

<table>
  <tr>
    <td width="50%" valign="top">
      <h4 align="center">🗺️ Interactive Heritage Map, Live Weather &amp; Smart Recommender</h4>
      <a href="https://duynguyen1012.github.io/vietnam-travel-planner/">
        <img src="docs/assets/preview-home.jpg" alt="Leaflet Heritage Map, Live Weather and Smart Destination Recommender" width="100%" />
      </a>
      <p align="center"><sub>Interactive <code>Leaflet</code> map across 6 heritage hubs + real-time <code>Open-Meteo</code> temperatures, weather advice &amp; budget-matched scoring.</sub></p>
    </td>
    <td width="50%" valign="top">
      <h4 align="center">💳 Splitwise Debt Settlement, Multi-Currency &amp; Zalo Export</h4>
      <a href="https://duynguyen1012.github.io/vietnam-travel-planner/planner.html">
        <img src="docs/assets/preview-planner.jpg" alt="Multi-Currency Switcher, Splitwise Debt Settlement and Group Expense Splitter" width="100%" />
      </a>
      <p align="center"><sub>5-currency live switcher (<code>VND/USD/EUR/JPY/KRW</code>), Splitwise minimal debt transfers (<code>Minh → Duy</code>), 3-state budget cap &amp; dual Dark-Mode synced <code>Chart.js</code> KPIs.</sub></p>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h4 align="center">📍 Haversine Route Map (km) &amp; Context-Aware Smart Packing</h4>
      <a href="https://duynguyen1012.github.io/vietnam-travel-planner/planner.html">
        <img src="docs/assets/preview-route-packing.jpg" alt="Chronological Route Map and Dynamic Packing Checklist" width="100%" />
      </a>
      <p align="center"><sub>Chronological polyline map calculating leg-by-leg Haversine distance (<code>2,778.1 km</code>) alongside dynamic sea/alpine/heritage packing items.</sub></p>
    </td>
    <td width="50%" valign="top">
      <h4 align="center">🧪 Interactive In-Browser QA Runner (22/22 PASS) &amp; Defect Hub</h4>
      <a href="https://duynguyen1012.github.io/vietnam-travel-planner/qa-report.html">
        <img src="docs/assets/preview-qa-hub.jpg" alt="Interactive QA Testing and Business Analysis Hub" width="100%" />
      </a>
      <p align="center"><sub>Run <strong>22 live BVA / EP / Split / Debt / Currency / Security assertions</strong> directly in your browser + inspect 8 Jira Bug Reports &amp; RTM.</sub></p>
    </td>
  </tr>
</table>

---

## 📖 Why Is This Project Genuinely Useful in Real Life?

Most student travel websites are static photo galleries with zero real trip-planning utility. **Vietnam Travel Discovery & Smart Trip/Budget Planner (`v4.5 Commercial PWA`)** is engineered to rival practical commercial travel planners (like *Wanderlog* or *TripIt + Splitwise*) with **zero login friction**, **offline PWA support**, and **zero server dependency**:

1. **Interactive Vietnam Map & Live Open-Meteo Weather (`index.html`):** View all 6 iconic hubs (*Hạ Long, Hội An, Sa Pa, Phú Quốc, Đà Nẵng, Ninh Bình*) pinned on an interactive `Leaflet` map with real-time temperatures, precipitation advice, region chips, Vietnamese accent-insensitive search, and a **Smart Budget/Style Destination Recommender** (`matchScore`).
2. **One-Click Discovery-to-Execution Funnel (`?dest=`, `?template=`, `?share=`):** Launch from 36 verified attraction modals or apply **5 curated multi-day Vietnam itineraries** (*Đà Nẵng–Hội An 4N3Đ*, *Hạ Long–Ninh Bình 3N2Đ*, *Sa Pa Săn Mây*, *Phú Quốc 4N3Đ*, *Xuyên Việt*) in one click.
3. **Full Financial Governance, Multi-Currency & Splitwise Debt Settlement (`planner.html`):**
   - **Full CRUD + Timeline Grouping:** Switch seamlessly between List View and **Day-by-Day Chronological Timeline** with per-day subtotals, `60ms` debounced live search, **Multi-Currency Toggle (`VND / USD / EUR / JPY / KRW`)**, Dark Mode chart contrast synchronization, and **1-Click Undo (`Ctrl+Z`)**.
   - **3-State Budget Cap + Payer-Tracked Debt Settlement:** Set a trip ceiling (`Safe <80%`, `Warning 80–100%`, `Over >100%`), customize companion names, record *Who Paid First*, compute **minimal Splitwise cash-flow settlement transfers** with zero rounding drift, and spot `<60m` schedule overlaps automatically.
4. **Offline PWA & Real-World Companion Utilities:** Installable as a standalone **Progressive Web App** (`manifest.webmanifest` + `sw.js` network-first offline cache), verified zero horizontal overflow on `390px` mobile screens, plots chronological **Haversine km routes**, auto-generates **Smart Packing Checklists**, copies formatted **Zalo / Messenger group summaries**, generates **Shareable Trip URLs (`?share=<base64url>`)**, exports **Excel-safe UTF-8 BOM CSV**, validates **JSON Backups**, and prints **A4 PDF schedules**.

---

## 🧪 Spotlight #1: Software Testing & QA Engineering Highlights

> Full deliverable: **[`docs/QA_TEST_PLAN_AND_BUG_REPORTS.md`](docs/QA_TEST_PLAN_AND_BUG_REPORTS.md)** · Live runner: **[`qa-report.html`](https://duynguyen1012.github.io/vietnam-travel-planner/qa-report.html)**

- **3-Layer Automated Quality Gate (`24 Unit/Static + 12 Playwright E2E = 36 Automated CI Checks`):**
  - **Unit & Domain Coverage Gate (`Node 22 LTS`):** Achieves **`99.55%` Line Coverage & `98.28%` Function Coverage** on `assets/js/planner-core.mjs` (`≥90%` strict CI gate), applying ISTQB **BVA**, **EP**, **Decision Tables**, and **State Transition** testing across `BR-01..BR-19`.
  - **Static Link, PWA & Performance Crawler:** Crawls all 11 HTML pages for broken assets, PWA manifest & `sw.js` precache integrity, `themechange` sync, hero fallbacks, Chart.js lifecycle safety, zero blocking `alert()`/`confirm()`, and enforces a strict `< 1.2 MB` per-image performance budget.
  - **12 Real Chromium Playwright E2E User Journeys:** Tests discovery search, attraction modal deep-linking, Full CRUD + Undo rollback, 3-State Budget Cap + `<60m` conflict flags, DOM XSS block (`window.__xssPwned === undefined`), Timeline view, tampered JSON upload rejection, Splitwise costing & minimal Debt Settlement, Multi-Currency `VND->USD`, Zalo Copy, Dark Mode Chart sync, `390px` Mobile zero overflow, valid PWA Manifest, Haversine routing, Smart Packing, and cross-session `?share=` URL round-trips.
- **8 Real Defects Found, Documented & Fixed (`BUG-TRV-001 .. BUG-TRV-008`):** Includes Root Cause Analysis (RCA) for Chart.js canvas crashes, Stored DOM XSS, cold-start `Number(null) === 0` coercion, `-77.4%` image optimization (`8.61 MB → 1.95 MB`), and proactive CARTO watermark migration caught during visual QA.

---

## 📐 Spotlight #2: Business Analysis (BA) & Architecture Highlights

> Full deliverable: **[`docs/BA_SRS_AND_USER_STORIES.md`](docs/BA_SRS_AND_USER_STORIES.md)**

- **Complete `As-Is (v1.0)` → `To-Be (v4.5)` Process Transformation** eliminating auth walls, fragmented spreadsheets, manual currency conversion, and post-trip settlement friction.
- **6 Gherkin User Stories (`US-01..06`)**, **19 Formal Business Rules (`BR-01..19`)**, **5 Non-Functional Requirements (`NFR-01..05`)**, and bidirectional **Requirements Traceability Matrix (`RTM`)**.

```mermaid
flowchart LR
    A["Landing Portal (index.html)<br/>Leaflet Map • Open-Meteo Weather • Smart Finder"] -->|"Deep-Link ?dest= or ?template="| C["Smart Planner PWA (planner.html)<br/>Full CRUD • Timeline • Splitwise Settlement"]
    A --> B["6 Heritage Guides<br/>36 Verified Landmarks"] --> C
    C <--> D["Pure Domain Core (planner-core.mjs)<br/>BR-01..19 • Multi-Currency • XSS/CSV/JSON"]
    D --> E["Dual Dark-Synced Charts • Route Map • Packing<br/>Copy Zalo • ?share= URL • BOM CSV • Offline SW"]
    F["CI Gate (.github/workflows/ci.yml)<br/>99.55% Coverage + 12 Chromium E2E"] -.->|"Verifies"| C
```

---

## 🚀 Quickstart (Live Web or Local Run)

- **🌐 Landing Map & Live Weather:** https://duynguyen1012.github.io/vietnam-travel-planner/
- **🗓️ Smart Trip, Route Map & Debt Settlement Planner:** https://duynguyen1012.github.io/vietnam-travel-planner/planner.html
- **🧪 Live Interactive QA Hub (`22/22 PASS`):** https://duynguyen1012.github.io/vietnam-travel-planner/qa-report.html

```bash
git clone https://github.com/duynguyen1012/vietnam-travel-planner.git
cd vietnam-travel-planner
npm install
npx playwright install chromium

npm run test:coverage   # Runs 24 Unit & Static Crawler tests (99.55% line / 98.28% func coverage)
npm run test:e2e        # Runs all 12 real Chromium Playwright E2E journeys
npm start               # Serves live locally at http://127.0.0.1:4173
```

---

## 🤝 Credits & License

- **v4.5 Commercial PWA & QA/BA Engineering Overhaul:** Designed, engineered, tested, and documented by **Nguyen Duc Duy** ([@duynguyen1012](https://github.com/duynguyen1012)).
- **Original v1.0 University Baseline:** Built collaboratively with university group *Team Sivi* (Hoàng Bảo Long, Nguyễn Đức Duy, Phan Lê Hải Đăng, Bùi Anh Quân, Đỗ Minh Quân). The original team repository remains untouched as historical coursework.
- Licensed under the [MIT License](LICENSE).
