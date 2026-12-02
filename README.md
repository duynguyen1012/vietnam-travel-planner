<div align="center">

# ✈️ Vietnam Travel Discovery & Smart Trip/Budget Planner (`v3.0`)

**A QA-Verified, Performance-Optimized Web Platform Unifying Multi-Region Heritage Discovery, Timeline & Budget Ceiling CRUD, Undo/JSON Schema Guards & Automated Playwright E2E Quality Gates**

<p>
  <a href="README.md"><strong>🇬🇧 English</strong></a> ·
  <a href="README.vi.md"><strong>🇻🇳 Tiếng Việt (Bản đầy đủ chi tiết)</strong></a> ·
  <a href="https://duynguyen1012.github.io/vietnam-travel-planner/"><strong>🌐 Live Web App</strong></a> ·
  <a href="https://duynguyen1012.github.io/vietnam-travel-planner/qa-report.html"><strong>🧪 Live QA &amp; BA Hub</strong></a> ·
  <a href="docs/QA_TEST_PLAN_AND_BUG_REPORTS.md"><strong>🐞 Test Plan &amp; Bug Log</strong></a> ·
  <a href="docs/BA_SRS_AND_USER_STORIES.md"><strong>📐 BA SRS &amp; User Stories</strong></a>
</p>

[![QA & Playwright E2E CI](https://github.com/duynguyen1012/vietnam-travel-planner/actions/workflows/ci.yml/badge.svg)](https://github.com/duynguyen1012/vietnam-travel-planner/actions/workflows/ci.yml)
[![Playwright E2E](https://img.shields.io/badge/Playwright_Chromium-7%2F7_E2E_Passing-2ea043?logo=playwright&logoColor=white)](tests/e2e/travelPlanner.spec.mjs)
[![Coverage](https://img.shields.io/badge/Domain_Coverage-100%25_Lines_%26_Funcs_(%E2%89%A590%25_Gate)-0ea5e9?logo=nodedotjs&logoColor=white)](tests/)
[![ISTQB Design](https://img.shields.io/badge/ISTQB-EP_%E2%80%A2_BVA_%E2%80%A2_Decision_%E2%80%A2_NFR-7c3aed)](docs/QA_TEST_PLAN_AND_BUG_REPORTS.md)
[![Live Demo](https://img.shields.io/badge/GitHub_Pages-Live_Demo-0f766e?logo=github)](https://duynguyen1012.github.io/vietnam-travel-planner/)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

</div>

<p align="center">
  <img src="docs/assets/travel-hero.svg" alt="Vietnam Travel Discovery & Smart Budget Planner Architecture Banner" width="100%" />
</p>

---

## ✨ Visual Product & Live QA Showcase

<p align="center">
  <a href="https://duynguyen1012.github.io/vietnam-travel-planner/">
    <img src="docs/assets/preview-home.jpg" alt="Vietnam Travel Discovery Hero & Multi-Region Catalog" width="100%" />
  </a>
</p>

<table>
  <tr>
    <td width="50%" valign="top">
      <h4 align="center">📊 Smart Trip CRUD, 3-State Budget Cap &amp; Dual Chart.js</h4>
      <a href="https://duynguyen1012.github.io/vietnam-travel-planner/planner.html">
        <img src="docs/assets/preview-planner.jpg" alt="Smart Trip and Budget Analytics Dashboard" width="100%" />
      </a>
      <p align="center"><sub>Real-time VNĐ ceiling bar, Day-by-Day Timeline view, 1-click Undo Toast, JSON Schema Backup &amp; smooth Chart.js morphing.</sub></p>
    </td>
    <td width="50%" valign="top">
      <h4 align="center">🧪 Interactive In-Browser QA Runner &amp; Defect Hub</h4>
      <a href="https://duynguyen1012.github.io/vietnam-travel-planner/qa-report.html">
        <img src="docs/assets/preview-qa-hub.jpg" alt="Interactive QA Testing and Business Analysis Hub" width="100%" />
      </a>
      <p align="center"><sub>Execute <strong>15 live BVA / EP / Security / Schema assertions</strong> directly in your browser + inspect 8 Jira-style Bug Reports &amp; RTM.</sub></p>
    </td>
  </tr>
</table>

---

## 📖 Project Overview — What Problem Does It Solve & Why Does It Stand Out?

Travelers planning multi-stop journeys across Vietnam typically bounce between static travel blogs, note-taking apps with zero overlap warnings, and disconnected Excel sheets.

**Vietnam Travel Discovery & Smart Trip/Budget Planner (`v3.0`)** solves that friction in one instant-loading web platform—while serving as an end-to-end **Software Testing (QA) & Business Analysis (BA) case study**:

1. **From Buggy Prototype to Verified Production App:** Starting from an unverified university coursework baseline (`v1.0`), I performed a structured **Functional, Security & Non-Functional Performance QA Audit** that uncovered and resolved **8 real-world defects** (`Chart.js` canvas reuse crash, keystroke chart render-thrashing, `8.61 MB` uncompressed hero payload, stored DOM XSS, missing CRUD Edit mode, blocking `alert()`/`confirm()` dialogs, corrupted external media, and a `Number(null) === 0` cold-start coercion bug).
2. **Requirements-Driven Re-Engineering & Buttery UX:** Authored formal **User Stories (`US-01..06`)** with Gherkin (`Given/When/Then`) acceptance criteria, **11 Business Rules (`BR-01..BR-11`)**, and **5 Non-Functional Requirements (`NFR-01..05`)**—delivering `-77.4%` faster image payloads, GPU-composited scroll progress, **Day-by-Day Timeline grouping**, **1-click Undo Toast (`Ctrl+Z`)**, **Schema-Validated JSON Backup/Import**, **3-State Trip Budget Ceiling**, and **`<60 Minute` Schedule Conflict Detection**.
3. **3-Layer Automated Quality & Coverage Gate:** Protected every requirement behind **15 Node.js Unit & Static Crawler tests (`100%` line & function coverage on `planner-core.mjs`, `≥90%` CI gate)**, **7 real Chromium Playwright E2E user journeys**, and an interactive **Live QA Hub (`qa-report.html`)**.

---

## 🧪 Spotlight #1: Software Testing & QA Engineering Highlights

> Full deliverable: **[`docs/QA_TEST_PLAN_AND_BUG_REPORTS.md`](docs/QA_TEST_PLAN_AND_BUG_REPORTS.md)** · Live runner: **[`qa-report.html`](https://duynguyen1012.github.io/vietnam-travel-planner/qa-report.html)**

- **ISTQB Test Design Techniques Applied Directly to Code:**
  - **Boundary Value Analysis (BVA):** Exact boundary verification at `79.9%` (`safe`) → `80.0%` (`warning`) → `100.0%` (`warning`, `0đ` left) → `100.01%` (`over_budget`), `<60m` schedule conflict (`59 min` flagged vs `60 min` safe), cost limits (`-1đ`, `0đ`, `1B VNĐ`, `1B+1 VNĐ`), and title length (`0`, `1`, `120`, `121` chars).
  - **Equivalence Partitioning (EP):** Valid/invalid enum partitions, floating-point VNĐ rounding (`"450000.4" → 450000`), and Vietnamese diacritic-insensitive search (`"cao lau hoi an"`, `"PHU QUOC"`).
  - **Decision Table Testing:** Temporal rule matrix (`Create` + past date → rejected `PAST_DATETIME`, whereas `Edit` + past date → accepted via `allowPastDate: true` so travelers can update historical expenses).
  - **State Transition Testing:** Verified transitions across `Safe ↔ Warning ↔ Over Budget ↔ Unconfigured` and `Pending ↔ Done` (confirming `done` items automatically clear `<60m` schedule conflicts).
- **Client-Side Security & Data Export Testing:**
  - Verified **Stored DOM XSS** neutralization (`<img src=x onerror="window.__xssPwned=true">`) in both unit tests (`TC-TRV-06`) and real Chromium DOM (`E2E-04`).
  - Verified **CSV Formula Injection** protection (`=CMD|'/C calc'!A0`, `@SUM`, `+100-200`) and `\uFEFF` UTF-8 BOM generation for Microsoft Excel Vietnamese rendering (`TC-TRV-07`).
- **Real E2E Defect Catch (`BUG-TRV-007`):** Playwright `E2E-03` caught a real cold-start bug where `Number(localStorage.getItem('travelBudgetCapVnd'))` evaluated `Number(null) === 0` on fresh browser profiles—demonstrating why integration/E2E testing complements isolated unit tests.

---

## 📐 Spotlight #2: Business Analysis (BA) & Product Design Highlights

> Full deliverable: **[`docs/BA_SRS_AND_USER_STORIES.md`](docs/BA_SRS_AND_USER_STORIES.md)**

- **As-Is (`v1.0`) vs. To-Be (`v2.5`) Process Re-Engineering:** Identified journey drop-offs (auth wall on landing page, manual copy-pasting between 36 attraction modals and Planner, lack of budget visibility) and redesigned a frictionless discovery-to-execution funnel.
- **Structured SRS, Personas & Gherkin BDD Stories:** Documented 2 primary traveler personas, **6 User Stories (`US-01..US-06`)** with testable `Given / When / Then` criteria, **9 Business Rules (`BR-01..BR-09`)**, and explicit JSON data contracts (`TravelPlanItem`, `BudgetCapEvaluation`, `ConsultationLead`).
- **End-to-End Requirements Traceability Matrix (`RTM`):** Every business rule maps `1:1` to its domain function in [`assets/js/planner-core.mjs`](assets/js/planner-core.mjs) and its automated verification IDs (`TC-TRV-*` & `E2E-*`).

```mermaid
flowchart LR
    A["Landing Catalog (index.html)<br/>Region Chips + Unaccented Search"] --> B["6 Heritage Guides<br/>36 Verified Landmarks + Modals"]
    B -->|"Deep-Link ?dest=&title=&note="| C["Smart Planner (planner.html)<br/>Full CRUD + 3-State Budget Cap"]
    C <--> D["Pure Domain Core (planner-core.mjs)<br/>BR-01..09 • XSS & CSV Guards"]
    D --> E["Dual Chart.js KPIs + Conflict Alerts<br/>+ UTF-8 BOM CSV + A4 Print"]
    F["CI Quality Gate (.github/workflows/ci.yml)<br/>13 Unit/Static + 5 Chromium E2E"] -.->|"Verifies"| C
    F -.->|"Verifies"| D
```

---

## 🔄 Legacy `v1.0` Prototype vs. `v2.5` QA/BA Flagship Edition

| Dimension | Legacy `v1.0` Coursework Baseline | `v2.5` QA & BA Portfolio Edition |
| :--- | :--- | :--- |
| **Onboarding & Navigation** | Blocking `alert('Vui lòng đăng nhập!')`; empty cold-start Planner | Frictionless access, glassmorphism hero stats, auto-seeded 5-city sample itinerary |
| **Discovery → Planner Funnel** | Disconnected static pages | 1-click Deep-Link (`?dest=&title=&note=`) from all 6 sidebars & 36 attraction modals |
| **Itinerary & Budget Logic** | Add/Delete only; no Edit, no cost tracking, no conflict warning | **Full CRUD (incl. Edit)** + **3-State Budget Cap (`Safe/Warning/Over`)** + **`<60m` Conflict Detector** |
| **Visual KPIs (`Chart.js`)** | Crashed on 2nd action (`Canvas is already in use`) + static `[2, 5]` data | Clean `.destroy()` lifecycle + **2 live charts** (Completion Doughnut & Category Spend Bar) |
| **Security & Export** | Raw `innerHTML` Stored XSS vulnerability; no export | `escapeHtml()` XSS defense + **UTF-8 BOM Excel CSV export** (formula-injection safe) + A4 Print |
| **QA & BA Governance** | 18+ mismatched placeholder URLs, 0 specs, 0 automated tests | **SRS + Test Plan + 7 Jira Bug Reports + Live `qa-report.html` + 18/18 Node & Playwright CI Tests** |

---

## 🚀 Quickstart (Run Locally & Execute Automated QA Suites)

### 1. Instant Browser Access (Zero Setup)
- **Main Application:** https://duynguyen1012.github.io/vietnam-travel-planner/
- **Smart Trip & Budget Dashboard:** https://duynguyen1012.github.io/vietnam-travel-planner/planner.html
- **Live QA & BA Engineering Hub:** https://duynguyen1012.github.io/vietnam-travel-planner/qa-report.html

### 2. Local Development & Test Execution (Node.js 20+)

```bash
git clone https://github.com/duynguyen1012/vietnam-travel-planner.git
cd vietnam-travel-planner
npm install

# 1. Run fast Domain BVA/EP + Static HTML/Asset Crawler tests (~130ms, zero external deps)
npm run test:unit

# 2. Install Chromium (first time only) & run 5 real browser Playwright E2E journeys
npx playwright install chromium
npm run test:e2e

# 3. Start local server at http://127.0.0.1:4173
npm start
```

---

## 📂 Repository Structure

```text
vietnam-travel-planner/
├── .github/workflows/ci.yml              # 2-Job CI Gate: Node 20 Unit/Crawler + Chromium Playwright E2E
├── assets/
│   ├── css/                              # Responsive Glassmorphism UI, Dark Mode, Budget Bar & @media print
│   ├── img/                              # Bundled local hero photography (6 heritage regions)
│   └── js/
│       ├── planner-core.mjs              # Pure ES module: BR-01..09 validation, Budget Cap, Conflicts, XSS/CSV
│       ├── planner.js                    # Planner controller, localStorage sync & dual Chart.js lifecycle
│       ├── modal.js                      # Accessible landmark modal, deep-link builder & hero fallback
│       └── theme.js                      # Persistent Light / Dark mode toggle
├── docs/
│   ├── assets/                           # Vector architecture banner + Retina UI screenshots
│   ├── QA_TEST_PLAN_AND_BUG_REPORTS.md   # ISTQB Test Plan, EP/BVA/Decision Tables & 7 Jira Bug Reports
│   ├── BA_SRS_AND_USER_STORIES.md        # As-Is/To-Be, Personas, Sequence Diagram, Gherkin Stories & RTM
│   └── PRODUCT_SPEC_AND_TEST_CASES.md    # Documentation index
├── scripts/serve.mjs                     # Zero-dependency local HTTP server for ES modules & Playwright
├── tests/
│   ├── plannerCore.test.mjs              # Unit BVA/EP/Security suite (TC-TRV-01..07, TC-TRV-12..13)
│   ├── siteIntegrity.test.mjs            # Static 11-page crawler & regression guard (TC-TRV-08..11)
│   └── e2e/travelPlanner.spec.mjs        # 5 Chromium Playwright E2E journeys (E2E-01..05)
├── index.html                            # Discovery portal, region chips, unaccented search & lead form
├── planner.html                          # Smart Trip & 3-State Budget Analytics Dashboard
├── qa-report.html                        # Interactive In-Browser QA Assertion Runner & BA Showcase
├── halong.html | hoian.html | sapa.html | phuquoc.html | danang.html | ninhbinh.html
└── login.html | admin-login.html         # Client-side profile personalization & admin demo screens
```

---

## 🤝 Credits & Acknowledgment

- **v2.5 QA & BA Portfolio Overhaul (Requirements Engineering, Pure Domain Core, 3-State Budget & Conflict Engine, Security Hardening, Live QA Hub & Playwright E2E CI):** Designed, tested, and maintained by **Nguyen Duc Duy** ([@duynguyen1012](https://github.com/duynguyen1012)).
- **Original v1.0 Coursework Prototype:** Built collaboratively by university group *Team Sivi* (Hoàng Bảo Long, Nguyễn Đức Duy, Phan Lê Hải Đăng, Bùi Anh Quân, Đỗ Minh Quân). The original team repository remains preserved untouched; this standalone repository showcases a comprehensive QA, BA, and frontend engineering transformation.

## 📄 License

Distributed under the [MIT License](LICENSE).
