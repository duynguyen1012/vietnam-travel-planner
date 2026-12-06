<div align="center">

# Vietnam Travel & Smart Budget Planner (`v4.5`)

**Ứng Dụng Lập Lịch Trình & Chia Tiền Du Lịch Offline PWA (JavaScript ESM) Tích Hợp Bản Đồ `Leaflet`, Thời Tiết `Open-Meteo`, Đa Tiền Tệ, Quyết Toán Nợ Nhóm `Splitwise` & Kiểm Thử Tự Động `Playwright E2E`**

[![QA & Playwright E2E CI](https://github.com/duynguyen1012/vietnam-travel-planner/actions/workflows/ci.yml/badge.svg)](https://github.com/duynguyen1012/vietnam-travel-planner/actions/workflows/ci.yml)
[![Playwright E2E](https://img.shields.io/badge/Playwright_Chromium-12%2F12_PASS-2ea043?logo=playwright&logoColor=white)](tests/e2e/travelPlanner.spec.mjs)
[![Node Coverage](https://img.shields.io/badge/Domain_Coverage-99.43%25_Lines_%7C_98.41%25_Funcs-0ea5e9?logo=nodedotjs&logoColor=white)](tests/plannerCore.test.mjs)
[![Offline PWA](https://img.shields.io/badge/PWA-Offline_Ready-0284c7?logo=pwa&logoColor=white)](manifest.webmanifest)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

<p>
  <a href="https://duynguyen1012.github.io/vietnam-travel-planner/"><img src="https://img.shields.io/badge/🚀_Mở_Web_Chạy_Thật-Live_Demo-2563EB?style=for-the-badge" alt="Mở Web Chạy Thật" /></a>
  <a href="https://duynguyen1012.github.io/vietnam-travel-planner/qa-report.html"><img src="https://img.shields.io/badge/🧪_QA_Runner_Trực_Tiếp-22%2F22_PASS-059669?style=for-the-badge" alt="QA Runner Trực Tiếp" /></a>
  <a href="docs/BA_SRS_AND_USER_STORIES.md"><img src="https://img.shields.io/badge/📐_SRS_•_Gherkin_•_RTM-7_Stories_%7C_19_Rules-0F172A?style=for-the-badge" alt="Tài liệu SRS & RTM" /></a>
  <a href="docs/QA_TEST_PLAN_AND_BUG_REPORTS.md"><img src="https://img.shields.io/badge/🐞_Nhật_Ký_Lỗi_Jira-8_Bug_Reports_%2B_RCA-DC2626?style=for-the-badge" alt="8 Jira Bug Reports" /></a>
</p>

<p>
  <strong>Ngôn ngữ:</strong> <a href="README.md"><strong>English</strong></a> · <a href="README.vi.md"><strong>Tiếng Việt</strong></a>
</p>

</div>

---

## Tóm Tắt Nhanh Bằng Chứng Kỹ Thuật & Kiểm Thử (30 Giây)

| Lớp kiểm chứng | Kết quả đo thực tế | Phạm vi kiểm soát trên CI | File mã nguồn / Tài liệu |
| :--- | :--- | :--- | :--- |
| **Unit & Static Suite (`node:test`)** | **`24 / 24 PASS`** (`< 1s`) | Thiết kế ca test theo ISTQB (`EP`, `BVA`, `Decision Table`, `State Transition`) cho `BR-01..19` + quét tĩnh 11 trang HTML/PWA/ảnh | [`tests/plannerCore.test.mjs`](tests/plannerCore.test.mjs) · [`tests/siteIntegrity.test.mjs`](tests/siteIntegrity.test.mjs) |
| **Cổng kiểm soát Coverage CI** | **`99.43%` Lines · `98.41%` Funcs** | Chặn CI tự động nếu dưới `90%` (`--test-coverage-lines=90`) trên toàn bộ `assets/js/core/*.mjs` & `planner-core.mjs` | [`.github/workflows/ci.yml`](.github/workflows/ci.yml) |
| **Playwright Chromium E2E** | **`12 / 12 PASS`** (Desktop & `390px`) | Kiểm thử Full CRUD + Undo, chặn thực thi Stored DOM XSS, chia tiền Splitwise, đổi ngoại tệ, link `?share=` & mobile `390×844` không tràn ngang | [`tests/e2e/travelPlanner.spec.mjs`](tests/e2e/travelPlanner.spec.mjs) |
| **In-Browser QA Runner** | **`22 / 22 PASS`** (`100%`) | Nạp trực tiếp `planner-core.mjs` trên trình duyệt người xem để chạy lại 22 ca kiểm thử theo từng nhóm kỹ thuật | [`qa-report.html`](https://duynguyen1012.github.io/vietnam-travel-planner/qa-report.html) |
| **Quản lý lỗi & RCA** | **`8 Bug Reports` đã khóa hồi quy** | Báo cáo lỗi chuẩn Jira (`BUG-TRV-001..008`) kèm bước tái hiện, mức độ ưu tiên, nguyên nhân gốc (RCA) và bài test chặn lỗi quay lại | [`docs/QA_TEST_PLAN_AND_BUG_REPORTS.md`](docs/QA_TEST_PLAN_AND_BUG_REPORTS.md) |
| **Đặc tả Hệ thống & RTM** | **`7` Stories · `19` Rules · `5` NFRs** | Luồng `As-Is (v1.0) → To-Be (v4.5)`, User Stories chuẩn Gherkin (`Given/When/Then`), Sequence Diagram & ma trận `RTM` hai chiều | [`docs/BA_SRS_AND_USER_STORIES.md`](docs/BA_SRS_AND_USER_STORIES.md) |

---

## Security & Quality Assurance Proof (Bằng Chứng Bảo Mật & Logic Cốt Lõi)

### 1. Chặn thực thi Stored DOM XSS (`TC-TRV-06` & `E2E-04`)

- **Nguy cơ:** Tên hoạt động, ghi chú hoặc dữ liệu nạp từ link chia sẻ `?share=` / JSON chứa thẻ kịch bản độc hại ghi vào `#plan-list` (`BUG-TRV-002`).
- **Cơ chế xử lý (`assets/js/core/text-and-security.mjs`):** Mã hóa thực thể HTML qua `escapeHtml()` trước mọi thao tác render DOM:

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

- **Kiểm chứng tự động trên trình duyệt thật (`tests/e2e/travelPlanner.spec.mjs` — `E2E-04`):**

```javascript
const xssPayload = `<img src=x onerror="window.__xssPwned=true">`;
await page.locator('#title').fill(xssPayload);
await page.locator('#deadline').fill('2028-09-10T10:00');
await page.locator('#btn-submit-plan').click();

const pwned = await page.evaluate(() => window.__xssPwned);
expect(pwned).toBeUndefined(); // Khẳng định mã độc không bao giờ được thực thi
await expect(page.locator('#plan-list')).toContainText('<img src=x onerror="window.__xssPwned=true">');
```

### 2. Chống CSV Formula Injection khi xuất Excel (`TC-TRV-07`)

- **Nguy cơ:** Ô dữ liệu bắt đầu bằng `=`, `+`, `-`, `@`, `\t`, `\r` (ví dụ `=CMD|'/C calc'!A0`) có thể kích hoạt thực thi lệnh khi mở bằng Excel / Google Sheets.
- **Cơ chế xử lý & Test (`assets/js/core/text-and-security.mjs` & `tests/plannerCore.test.mjs`):** Gắn UTF-8 BOM `\uFEFF` giữ dấu tiếng Việt và tự động chèn dấu nháy đơn `'` khóa công thức:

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

// TC-TRV-07 verification:
const csv = buildPlansCsv([{ id: 'xss_csv_1', destination: 'danang', category: 'food',
  title: "=CMD|'/C calc'!A0", deadline: '2027-05-01T12:00', priority: 'high',
  status: 'pending', estimatedCost: 250000, description: '@SUM(1+1) "quoted"' }]);
assert.ok(csv.startsWith('\uFEFFID,Destination,Category,'));
assert.ok(csv.includes(`"'=CMD|'/C calc'!A0"`));
assert.equal(csvSafeCell('+100-200'), `"'` + `+100-200"`);
```

### 3. Bù trừ công nợ Splitwise không lệch số lẻ & Cảnh báo trùng lịch `< 60 phút` (`TC-TRV-22`, `TC-TRV-13`)

- **Bất biến kế toán (`sum(netVnd) === 0`):** Khi chia khoản `100.000đ` cho `3` người, phép làm tròn thông thường sẽ làm lệch `1đ`. `computeDebtSettlements()` phân bổ phần dư nguyên (`33.334đ`, `33.333đ`, `33.333đ`) để tổng chênh lệch ròng luôn bằng đúng `0đ` trước khi ghép cặp chuyển khoản tối thiểu:

```javascript
const res = computeDebtSettlements([{ estimatedCost: 100_000, paidBy: 'Duy' }], 3, 'Duy, Minh, Lan');
assert.equal(res.balances[0].fairShareVnd, 33_334);
assert.equal(res.balances[1].fairShareVnd, 33_333);
assert.equal(res.balances[2].fairShareVnd, 33_333);
assert.equal(res.balances.reduce((acc, b) => acc + b.netVnd, 0), 0);

// Kiểm thử giá trị biên (BVA) cảnh báo trùng khung giờ < 60 phút (TC-TRV-13):
assert.equal(detectScheduleConflicts([
  { id: 'p1', status: 'pending', deadline: '2026-08-10T09:00' },
  { id: 'p2', status: 'pending', deadline: '2026-08-10T09:59' }, // Cách 59 phút -> Cảnh báo
]).conflictCount, 2);
assert.equal(detectScheduleConflicts([
  { id: 'p1', status: 'pending', deadline: '2026-08-10T09:00' },
  { id: 'p2', status: 'pending', deadline: '2026-08-10T10:00' }, // Đủ 60 phút -> An toàn
]).conflictCount, 0);
```

---

## Ảnh Chụp Kết Quả Chạy Test Thật & Giao Diện Ứng Dụng

### Kết quả kiểm thử tự động (`docs/screenshots/`)

<table>
  <tr>
    <td width="50%" valign="top">
      <h4 align="center">Node.js Unit/Static Suite (24/24 PASS · 99.43% Line Cov)</h4>
      <img src="docs/screenshots/node-coverage-report.png" alt="Bảng kết quả chạy npm run test:coverage đạt 99.43%" width="100%" />
      <p align="center"><sub>Log thực tế của <code>npm run test:coverage</code> với ngưỡng kiểm soát <code>&gt;= 90%</code> trên toàn bộ module lõi.</sub></p>
    </td>
    <td width="50%" valign="top">
      <h4 align="center">Playwright Chromium E2E Report (12/12 Passed)</h4>
      <img src="docs/screenshots/playwright-e2e-report.png" alt="Báo cáo HTML Playwright 12/12 kịch bản PASS" width="100%" />
      <p align="center"><sub>Báo cáo HTML xuất từ <code>npx playwright test</code> xác nhận toàn bộ 12 kịch bản E2E vượt qua kiểm thử.</sub></p>
    </td>
  </tr>
</table>

<p align="center">
  <img src="docs/screenshots/mobile-390px-views.png" alt="Giao diện Mobile 390x844 thực tế trên 3 màn hình chính" width="100%" />
</p>
<p align="center"><sub>Hiển thị thực tế trên khung nhìn điện thoại <code>390×844</code> (<code>overflowX = 0px</code> trong <code>E2E-12</code>): Trang chủ bản đồ, Smart Budget Splitwise và QA Runner <code>22/22 PASS</code>.</sub></p>

### Giao diện Desktop (`docs/assets/`)

<table>
  <tr>
    <td width="50%" valign="top">
      <h4 align="center">Bản đồ điểm đến, Thời tiết Open-Meteo &amp; Gợi ý</h4>
      <a href="https://duynguyen1012.github.io/vietnam-travel-planner/">
        <img src="docs/assets/preview-home.jpg" alt="Bản đồ Leaflet, Thời tiết Open-Meteo và Gợi ý Điểm đến" width="100%" />
      </a>
    </td>
    <td width="50%" valign="top">
      <h4 align="center">Đa tiền tệ, Lịch trình mẫu &amp; Bù trừ nợ Splitwise</h4>
      <a href="https://duynguyen1012.github.io/vietnam-travel-planner/planner.html">
        <img src="docs/assets/preview-planner.jpg" alt="Đa tiền tệ, Quyết toán công nợ Splitwise và chia tiền nhóm" width="100%" />
      </a>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h4 align="center">Bản đồ nối chặng Haversine (km) &amp; Checklist hành lý</h4>
      <a href="https://duynguyen1012.github.io/vietnam-travel-planner/planner.html">
        <img src="docs/assets/preview-route-packing.jpg" alt="Bản đồ nối chặng Haversine và danh sách hành lý tự động" width="100%" />
      </a>
    </td>
    <td width="50%" valign="top">
      <h4 align="center">Trang chạy kiểm thử trực tiếp (22/22 PASS)</h4>
      <a href="https://duynguyen1012.github.io/vietnam-travel-planner/qa-report.html">
        <img src="docs/assets/preview-qa-hub.jpg" alt="Trang kiểm thử QA tự động và đặc tả hệ thống" width="100%" />
      </a>
    </td>
  </tr>
</table>

---

## Kiến Trúc & Chạy Thử Tại Máy

<p align="center">
  <img src="docs/assets/travel-hero.svg" alt="Tổng quan kiến trúc Vietnam Travel & Smart Budget Planner v4.5" width="100%" />
</p>

```bash
git clone https://github.com/duynguyen1012/vietnam-travel-planner.git
cd vietnam-travel-planner
npm install
npx playwright install chromium

npm run test:coverage   # Chạy 24 bài Unit/Static (99.43% Line / 98.41% Func Coverage)
npm run test:e2e        # Chạy 12 luồng Playwright Chromium E2E
npm start               # Mở local server tại http://127.0.0.1:4173
```

---

## Đóng Góp & Giấy Phép

- **Kiến trúc ứng dụng, bảo mật, kiểm thử tự động & đặc tả hệ thống (`v2.0 -> v4.5`):** Thiết kế, phát triển và kiểm thử bởi **Nguyễn Đức Duy** (*Web Developer & QA Automation Engineer* · [@duynguyen1012](https://github.com/duynguyen1012) · [LinkedIn](https://www.linkedin.com/in/ducduynguyen1012) · [duyndpht@gmail.com](mailto:duyndpht@gmail.com)).
- **Nền tảng giao diện môn học ban đầu (`v1.0`):** Thực hiện cùng nhóm *Team Sivi* (Hoàng Bảo Long, Nguyễn Đức Duy, Phan Lê Hải Đăng, Bùi Anh Quân, Đỗ Minh Quân).
- Phát hành theo giấy phép [MIT License](LICENSE).
