# Vietnam Travel Discovery & Smart Trip/Budget Planner

<p align="left">
  <a href="README.md"><strong>🇬🇧 English</strong></a> ·
  <a href="README.vi.md">🇻🇳 Tiếng Việt (Chi tiết dễ hiểu)</a> ·
  <a href="https://duynguyen1012.github.io/vietnam-travel-planner/"><strong>🌐 Live Interactive Demo</strong></a> ·
  <a href="docs/PRODUCT_SPEC_AND_TEST_CASES.md"><strong>📐 BA Product Spec &amp; QA Matrix</strong></a>
</p>

[![QA & Static Integrity CI](https://github.com/duynguyen1012/vietnam-travel-planner/actions/workflows/ci.yml/badge.svg)](https://github.com/duynguyen1012/vietnam-travel-planner/actions/workflows/ci.yml)
[![Live Demo](https://img.shields.io/badge/GitHub%20Pages-Live%20Demo-0f766e?logo=github)](https://duynguyen1012.github.io/vietnam-travel-planner/)
[![Node.js QA](https://img.shields.io/badge/Node.js-20%2B%20%7C%2011%2F11%20Tests%20Passing-2ea043?logo=nodedotjs&logoColor=white)](tests/)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

<p align="center">
  <img src="docs/assets/travel-hero.svg" alt="Vietnam Travel Discovery and Smart Budget Planner Overview" width="100%" />
</p>

## What Does This Project Do? (Plain-Language Overview)

Planning a multi-stop trip across Vietnam usually forces travelers to jump between static travel blogs, scattered notes, and separate budget spreadsheets.

**Vietnam Travel Discovery & Smart Trip/Budget Planner (`v2.0`)** unifies destination research and real-time itinerary/budget execution in a zero-backend, instant-loading web application:

1. **Explore 6 Iconic Destinations Across North, Central & South Vietnam:** Filter instantly by region (`Miền Bắc`, `Miền Trung`, `Miền Nam`) or Vietnamese accent-insensitive keywords (`"ha long"`, `"hoi an"`, `"fansipan"`, `"bai sao"`), inspect **36 curated landmarks** with 4-day suggested itineraries, packing checklists, and seasonal cost guides, and send any attraction straight into the Planner in **one click** (`?dest=&title=&note=`).
2. **Plan & Track Itinerary + VNĐ Budget in Real Time:** Create, edit, complete, filter, and sort trip activities with scheduled times, priority tiers (*Must Go / Should Go / Chill*), expense categories (*Sightseeing, Food, Stay, Transport, Activity*), and live **dual Chart.js visualizations** (Completion Doughnut + Category Budget Bar Chart).
3. **Export Clean Excel Reports & Enforce Automated QA:** Pre-seeded with a realistic 5-stop Vietnam itinerary on first visit for instant evaluation, equipped with **UTF-8 BOM CSV export** (protected against spreadsheet formula injection), and backed by an **11-test automated Node.js QA & static integrity CI pipeline**.

---

## Key Engineering Highlights (BA • QA • Frontend Architecture)

- **Decoupled Testable Domain Core ([`assets/js/planner-core.mjs`](assets/js/planner-core.mjs)):** Extracted validation rules, Vietnamese diacritic normalization (`stripVietnameseAccents`), KPI math (`computePlannerKpis`), HTML escaping, and CSV serialization into a pure ES module shared directly between the browser UI and Node's native `node:test` runner — zero framework bloat, 100% deterministic unit testing.
- **Full CRUD + Context-Aware Validation:** Supports Create, Read/Multi-Filter/Sort, **in-place Edit/Update** (preserving historical dates via `allowPastDate: true` while enforcing future-date checks on new items), Toggle Completion, single/bulk Delete, and 1-click Demo Data Seeding.
- **Dual Dynamic Chart.js Analytics:** Properly manages canvas lifecycles (`.destroy()` prior to re-instantiation) to render real-time **Trip Completion %** alongside **VNĐ Expenditure Breakdown by Category**.
- **Security & Data Integrity by Default:**
  - Neutralizes stored DOM XSS across titles, badges, and notes via `escapeHtml()`.
  - Neutralizes CSV/Excel formula injection (`=`, `+`, `-`, `@`) and prepends `\uFEFF` UTF-8 BOM so Vietnamese diacritics open cleanly in Microsoft Excel.
  - Attaches automatic local hero image fallbacks (`onerror`) across all 36 external landmark cards and modals.
- **Automated Static Site Crawler + Unit Suite ([`tests/`](tests/)):** 11 automated test cases (`TC-TRV-01` .. `TC-TRV-11`) verify business rules, negative boundaries, XSS/CSV defenses, Chart.js lifecycle safety, and 100% local link/asset integrity across all 10 HTML pages on every push via GitHub Actions.

---

## v1.0 University Prototype vs. v2.0 Portfolio Overhaul

| Dimension | Legacy v1.0 Team Prototype | v2.0 Production Portfolio Edition |
| :--- | :--- | :--- |
| **Landing UX & Onboarding** | Clicking *Planner* triggered a blocking `alert('Vui lòng đăng nhập!')`; empty dashboard on first load | Frictionless access, region filter chips + instant unaccented search, auto-seeded 5-city sample itinerary |
| **Discovery → Planner Flow** | Static pages with no connection to the Planner | 1-click deep-linking (`planner.html?dest=<slug>&title=...`) from all 6 sidebars & 36 attraction modals |
| **Itinerary Management** | Create, Toggle, Delete only (**no Edit**, no budget tracking) | **Full CRUD (including Edit mode)** + destination, expense category, VNĐ cost & multi-criteria sorting |
| **Analytics (`Chart.js`)** | Crashed on 2nd render (`Canvas is already in use`) and hardcoded static `[2, 5]` data | Proper `.destroy()` lifecycle management + **2 live charts** (Completion Doughnut & Category Budget Bar) + 4 KPI cards |
| **Data Export & Security** | No export; raw `${plan.title}` injected into `innerHTML` (DOM XSS) | `escapeHtml()` XSS guard + **Excel UTF-8 BOM CSV export** with CSV formula-injection neutralization |
| **Asset & QA Governance** | 18+ mismatched placeholder URLs, unbalanced 4+2 desktop grid, 0 automated tests | 36 verified landmark photos + local `onerror` fallbacks, balanced 3×2 grid, **BA Spec + 11/11 CI tests** |

---

## Architecture & Module Flow

```mermaid
flowchart TB
    subgraph UI["Presentation Layer (Static HTML5 / CSS3 / Dark Mode)"]
        IDX["index.html<br/>Region Filter • Unaccented Search • Lead Form"]
        DEST["6 Destination Guides<br/>halong • hoian • sapa • phuquoc • danang • ninhbinh"]
        MOD["assets/js/modal.js<br/>36 Landmark Modals + Deep-Link Builder"]
        PLN["planner.html + assets/js/planner.js<br/>4 KPI Cards • Dual Chart.js • Full CRUD UI"]
    end

    subgraph CORE["Shared Pure ES Module"]
        PC["assets/js/planner-core.mjs<br/>validatePlanInput • filterAndSortPlans • computePlannerKpis<br/>escapeHtml • buildPlansCsv"]
    end

    subgraph QA["Automated QA & CI Gate (.github/workflows/ci.yml)"]
        T1["tests/plannerCore.test.mjs<br/>TC-TRV-01 .. TC-TRV-07"]
        T2["tests/siteIntegrity.test.mjs<br/>TC-TRV-08 .. TC-TRV-11"]
    end

    IDX --> DEST --> MOD -->|"URL Params ?dest=&title="| PLN
    PLN <--> PC
    T1 --> PC
    T2 --> UI
```

---

## Quickstart (Local Preview & Running QA Suite)

### 1. Try Immediately in Browser (Live GitHub Pages)

- **Landing Catalog:** https://duynguyen1012.github.io/vietnam-travel-planner/
- **Smart Trip & Budget Planner:** https://duynguyen1012.github.io/vietnam-travel-planner/planner.html

### 2. Run Locally & Execute Automated Tests

Because `planner.html` loads [`assets/js/planner-core.mjs`](assets/js/planner-core.mjs) via native ES Modules (`<script type="module">`), serve the directory over local HTTP (requires **Node.js 20+** or Python 3):

```bash
git clone https://github.com/duynguyen1012/vietnam-travel-planner.git
cd vietnam-travel-planner

# Run the 11-test automated QA & static integrity suite (~180ms, zero npm dependencies)
npm test

# Start a local static web server (pick either option)
npx --yes serve . -l 3000
# or: python -m http.server 3000
```

Then open `http://localhost:3000` in your browser.

---

## Repository Structure

```text
vietnam-travel-planner/
├── .github/workflows/ci.yml            # GitHub Actions QA & Static Integrity CI (Node 20)
├── assets/
│   ├── css/
│   │   ├── style.css                   # Responsive design system, Dark Mode & Planner dashboard styles
│   │   └── modal.css                   # Attraction detail modal styles
│   ├── img/                            # Bundled local hero photography (6 destinations)
│   └── js/
│       ├── planner-core.mjs            # Pure domain logic: CRUD validation, KPI math, XSS & CSV guards
│       ├── planner.js                  # Planner UI controller, localStorage sync & dual Chart.js lifecycle
│       ├── modal.js                    # Accessible attraction modal + deep-link handoff + hero fallback
│       └── theme.js                    # Persistent Light/Dark theme toggle
├── docs/
│   ├── assets/travel-hero.svg          # Architecture & capability overview vector banner
│   └── PRODUCT_SPEC_AND_TEST_CASES.md  # Legacy bug audit, Data Contracts, BR-01..07 & QA Matrix
├── tests/
│   ├── plannerCore.test.mjs            # Unit & security tests (TC-TRV-01 .. TC-TRV-07)
│   └── siteIntegrity.test.mjs          # Static HTML/link/asset & regression crawler (TC-TRV-08 .. TC-TRV-11)
├── index.html                          # Main discovery portal, region filter chips & consultation form
├── planner.html                        # Smart Itinerary & VND Budget Analytics Dashboard
├── halong.html | hoian.html | sapa.html | phuquoc.html | danang.html | ninhbinh.html
├── login.html | admin-login.html       # Client-side profile personalization & admin demo screens
├── package.json                        # Zero-dependency ES module test runner manifest
├── README.md                           # English documentation
└── README.vi.md                        # Detailed Vietnamese documentation
```

---

## Credits & Acknowledgment

- **v2.0 Portfolio Architecture, Full CRUD & Budget Engine, Security Hardening, BA Specification & Automated QA Suite:** Engineered and maintained by **Nguyen Duc Duy** ([@duynguyen1012](https://github.com/duynguyen1012)).
- **Original v1.0 University Coursework Baseline:** Built collaboratively with university teammates (*Team Sivi*: Hoàng Bảo Long, Nguyễn Đức Duy, Phan Lê Hải Đăng, Bùi Anh Quân, Đỗ Minh Quân). The original team repository remains untouched as historical coursework; this independent repository represents a ground-up product, quality, and architectural upgrade.

## License

Released under the [MIT License](LICENSE).
