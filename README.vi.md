<div align="center">

# ✈️ Cổng Khám Phá Du Lịch Việt Nam & Quản Trị Ngân Sách Thông Minh (`v3.0`)

**Dự Án Thực Chiến Kết Hợp Kiểm Thử Chức Năng / Bảo Mật / Hiệu Năng Chuẩn ISTQB & Playwright E2E (QA Testing) Cùng Phân Tích Nghiệp Vụ Hệ Thống (Business Analysis)**

<p>
  <a href="README.md"><strong>🇬🇧 English</strong></a> ·
  <a href="README.vi.md"><strong>🇻🇳 Tiếng Việt</strong></a> ·
  <a href="https://duynguyen1012.github.io/vietnam-travel-planner/"><strong>🌐 Trải Nghiệm Web Trực Tiếp</strong></a> ·
  <a href="https://duynguyen1012.github.io/vietnam-travel-planner/qa-report.html"><strong>🧪 Cổng Live QA &amp; BA Hub</strong></a> ·
  <a href="docs/QA_TEST_PLAN_AND_BUG_REPORTS.md"><strong>🐞 Test Plan &amp; Nhật Ký Bug</strong></a> ·
  <a href="docs/BA_SRS_AND_USER_STORIES.md"><strong>📐 Đặc Tả SRS &amp; User Stories</strong></a>
</p>

[![QA & Playwright E2E CI](https://github.com/duynguyen1012/vietnam-travel-planner/actions/workflows/ci.yml/badge.svg)](https://github.com/duynguyen1012/vietnam-travel-planner/actions/workflows/ci.yml)
[![Playwright E2E](https://img.shields.io/badge/Playwright_Chromium-7%2F7_E2E_Passing-2ea043?logo=playwright&logoColor=white)](tests/e2e/travelPlanner.spec.mjs)
[![Coverage](https://img.shields.io/badge/Domain_Coverage-100%25_Lines_%26_Funcs_(%E2%89%A590%25_Gate)-0ea5e9?logo=nodedotjs&logoColor=white)](tests/)
[![ISTQB Design](https://img.shields.io/badge/ISTQB-EP_%E2%80%A2_BVA_%E2%80%A2_Decision_%E2%80%A2_NFR-7c3aed)](docs/QA_TEST_PLAN_AND_BUG_REPORTS.md)
[![Live Demo](https://img.shields.io/badge/GitHub_Pages-Live_Demo-0f766e?logo=github)](https://duynguyen1012.github.io/vietnam-travel-planner/)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

</div>

<p align="center">
  <img src="docs/assets/travel-hero.svg" alt="Tổng quan Kiến trúc Vietnam Travel Discovery & Smart Budget Planner" width="100%" />
</p>

---

## ✨ Toàn Cảnh Giao Diện Sản Phẩm & Cổng Kiểm Định Trực Quan

<p align="center">
  <a href="https://duynguyen1012.github.io/vietnam-travel-planner/">
    <img src="docs/assets/preview-home.jpg" alt="Trang chủ Khám phá Di sản Ba Miền Việt Nam" width="100%" />
  </a>
</p>

<table>
  <tr>
    <td width="50%" valign="top">
      <h4 align="center">📊 Bảng Smart Planner, Cảnh Báo Trần Ngân Sách &amp; Biểu Đồ Kép</h4>
      <a href="https://duynguyen1012.github.io/vietnam-travel-planner/planner.html">
        <img src="docs/assets/preview-planner.jpg" alt="Bảng điều khiển Lịch trình và Ngân sách" width="100%" />
      </a>
      <p align="center"><sub>Thanh cảnh báo chi tiêu 3 ngưỡng, chế độ Timeline Theo Ngày, Hoàn tác xóa 1 chạm (<code>Ctrl+Z</code>), Sao lưu JSON &amp; morphing <code>Chart.js</code> 60fps.</sub></p>
    </td>
    <td width="50%" valign="top">
      <h4 align="center">🧪 Cổng Live QA Runner &amp; Hồ Sơ Phân Tích BA Ngay Trên Web</h4>
      <a href="https://duynguyen1012.github.io/vietnam-travel-planner/qa-report.html">
        <img src="docs/assets/preview-qa-hub.jpg" alt="Trung tâm Kiểm định Chất lượng QA và Phân tích Nghiệp vụ BA" width="100%" />
      </a>
      <p align="center"><sub>Bấm nút chạy trực tiếp <strong>15 ca kiểm thử BVA / EP / Security / Schema</strong> ngay trên trình duyệt, kèm 8 báo cáo Bug chuẩn Jira &amp; ma trận RTM.</sub></p>
    </td>
  </tr>
</table>

---

## 📖 Câu Chuyện Dự Án: Từ Bài Tập Nhóm Đến Sản Phẩm Chuẩn QA & BA (`v3.0`)

Khi tự lên lịch trình du lịch nhiều tỉnh thành tại Việt Nam, người dùng thường gặp cảnh: đọc blog ở một nơi, ghi chú giờ đi ở một ứng dụng khác (dễ xếp trùng giờ di chuyển) và cộng nhẩm tiền trên một file Excel rời rạc.

**Vietnam Travel Discovery & Smart Trip/Budget Planner (`v3.0`)** giải quyết trọn vẹn bài toán đó trên một nền tảng web siêu mượt — đồng thời được thiết kế như một **Hồ sơ năng lực thực chiến dành cho vị trí Thực tập sinh Tester/QA (Nguyện vọng 1) & Business Analyst (Nguyện vọng 2)**:

1. **Kiểm toán Toàn diện Chức năng, Bảo mật & Hiệu năng (`8 Bugs Found & Fixed`):** Xuất phát từ bản nguyên mẫu môn học (`v1.0`), tôi thực hiện rà soát tĩnh, kiểm thử thăm dò và đo kiểm hiệu năng (NFR), phát hiện và xử lý triệt để **8 lỗi thực tế**: sập biểu đồ `Canvas is already in use`, vẽ lại toàn bộ biểu đồ gây giật khi gõ từng phím tìm kiếm, bộ ảnh nền nặng `8.61 MB` gây trễ tải trang (**đã nén tối ưu giảm 77,4% xuống `1.95 MB`**), lỗ hổng **Stored DOM XSS**, thiếu chiều **Update (Sửa)** trong CRUD, hộp thoại `alert()`/`confirm()` chặn luồng thao tác, sai lệch ảnh địa danh ngoài và lỗi ép kiểu `Number(null) === 0`.
2. **Tái Thiết Kế Nghiệp Vụ & Trải Nghiệm Mượt Mà Như Ứng Dụng Thương Mại:** Đặc tả **6 User Stories (`US-01..US-06`)**, **11 Quy tắc Nghiệp vụ (`BR-01..BR-11`)** và **5 Yêu cầu Phi chức năng (`NFR-01..05`)** — bổ sung Deep-Link 1 chạm (`?dest=&title=&note=`), **Chế độ xem Dòng thời gian theo Ngày (`🗓️ Theo Ngày`)**, **Hoàn tác xóa tức thì (`↩ Hoàn tác` / `Ctrl+Z`)**, **Sao lưu/Nhập tệp JSON có kiểm định Schema**, **Máy trạng thái Trần ngân sách 3 ngưỡng** và **Phát hiện trùng khung giờ `< 60 phút`**.
3. **Tháp Kiểm Thử 3 Tầng + Cổng Độ Bao Phủ `100% Coverage` Trên CI:** Mọi quy tắc được khóa tự động bằng **15 ca kiểm thử Unit & Static Crawler (`100%` Line & Function Coverage trên `planner-core.mjs`, cổng chặn CI `≥90%`)**, **7 kịch bản Playwright E2E chạy trình duyệt Chromium thật** và cổng tương tác trực tiếp **[`qa-report.html`](https://duynguyen1012.github.io/vietnam-travel-planner/qa-report.html)**.

---

## 🧪 Điểm Nhấn Số 1: Năng Lực Kiểm Thử Phần Mềm (QA / Software Tester)

> Xem hồ sơ đầy đủ tại: **[`docs/QA_TEST_PLAN_AND_BUG_REPORTS.md`](docs/QA_TEST_PLAN_AND_BUG_REPORTS.md)** · Chạy thử trực tiếp tại: **[`qa-report.html`](https://duynguyen1012.github.io/vietnam-travel-planner/qa-report.html)**

- **Áp dụng bài bản 4 Kỹ thuật Thiết kế Test Case chuẩn ISTQB:**
  - **Phân tích Giá trị Biên (`BVA`):** Kiểm chứng chính xác các điểm gãy nhạy cảm của Trần ngân sách (`79.9%` An toàn → `80.0%` Cảnh báo vàng → `100.0%` Chạm trần dư `0đ` → `100.01%` Báo đỏ vượt trần), khoảng cách trùng lịch (`59 phút` cảnh báo vs `60 phút` an toàn), biên chi phí (`-1đ`, `0đ`, `1 tỷ VNĐ`, `1 tỷ + 1đ`) và độ dài tiêu đề (`0`, `1`, `120`, `121` ký tự).
  - **Phân vùng Tương đương (`EP`):** Kiểm tra chuẩn hóa tìm kiếm tiếng Việt không dấu/hoa thường (`"cao lau hoi an"`, `"PHU QUOC"`), làm tròn chi phí thập phân (`"450000.4" → 450000`) và xử lý an toàn Enum ngoài danh mục.
  - **Bảng Quyết định (`Decision Table`):** Xử lý thông minh bài toán thời gian — **chặn** ngày quá khứ khi *Tạo mới* (`PAST_DATETIME`), nhưng **cho phép** khi *Chỉnh sửa* (`allowPastDate: true`) để du khách cập nhật lại chi phí thực tế cho các chặng đã đi qua.
  - **Chuyển đổi Trạng thái (`State Transition`):** Kiểm chứng luồng chuyển trạng thái `Safe ↔ Warning ↔ Over Budget` và quy tắc tự động gỡ cảnh báo xung đột giờ ngay khi hoạt động được đánh dấu `Đã hoàn thành (done)`.
- **Kiểm thử Bảo mật Giao diện & Xuất Dữ liệu (Security QA):**
  - Chặn đứng mã độc **Stored DOM XSS** (`<img src=x onerror="window.__xssPwned=true">`) trên cả Unit Test (`TC-TRV-06`) lẫn trình duyệt Chromium thật (`E2E-04`).
  - Vô hiệu hóa tấn công **CSV Formula Injection** (`=CMD|'/C calc'!A0`, `@SUM`) và gắn mã `\uFEFF` UTF-8 BOM giúp mở file CSV trên Microsoft Excel tiếng Việt không lỗi phông (`TC-TRV-07`).
- **Minh chứng thực tế giá trị của E2E Test (`BUG-TRV-007`):** Kịch bản Playwright `E2E-03` đã bắt được lỗi `Number(localStorage.getItem('travelBudgetCapVnd'))` biến `null` thành `0` trên trình duyệt mới tinh — lỗi mà Unit Test đơn lẻ không phát hiện được.

---

## 📐 Điểm Nhấn Số 2: Năng Lực Phân Tích Nghiệp Vụ (IT Business Analyst)

> Xem tài liệu SRS đầy đủ tại: **[`docs/BA_SRS_AND_USER_STORIES.md`](docs/BA_SRS_AND_USER_STORIES.md)**

- **Phân tích Quy trình Hiện trạng (`As-Is`) vs. Đề xuất (`To-Be`):** Xác định đúng các điểm rơi người dùng (hộp thoại bắt đăng nhập vô lý, thao tác gõ tay lặp lại giữa trang đọc cẩm nang và trang lập kế hoạch, thiếu kiểm soát vượt chi tiêu) để thiết kế luồng nghiệp vụ khép kín.
- **Đặc tả SRS, Chân dung Người dùng (Personas) & User Stories chuẩn Gherkin BDD:** Xây dựng chi tiết **6 User Stories (`US-01..US-06`)** theo cấu trúc `Given / When / Then`, từ điển dữ liệu (`Data Dictionary`), sơ đồ tuần tự **Mermaid Sequence Diagram** và **9 Quy tắc Nghiệp vụ (`BR-01..BR-09`)**.
- **Ma trận Truy vết Yêu cầu Hai chiều (`RTM`):** Mọi yêu cầu nghiệp vụ đều liên kết chặt chẽ từ `User Story → Business Rule → Hàm xử lý code → Mã Test Case tự động (TC-TRV / E2E)`.

---

## 🔄 Bảng Đối Chiếu Nâng Cấp: Bản Gốc Môn Học (`v1.0`) vs. Bản Portfolio (`v2.5`)

| Tiêu chí | Bản gốc Môn học (`v1.0`) | Bản Đại Tu QA & BA Portfolio (`v2.5`) |
| :--- | :--- | :--- |
| **Trải nghiệm mở trang** | Bấm *Lập kế hoạch* bị chặn bởi `alert('Vui lòng đăng nhập!')`; bảng rỗng 0 dữ liệu | Truy cập mượt ngay lập tức, nạp sẵn 5 lịch trình mẫu đa tỉnh thành, thông báo Toast tinh tế |
| **Luồng Khám phá → Kế hoạch** | 6 trang điểm đến tách biệt hoàn toàn với công cụ lập kế hoạch | Deep-link 1 chạm (`?dest=&title=&note=`) từ cả 6 thanh bên và 36 hộp thoại danh thắng |
| **Nghiệp vụ Lịch trình & Tiền tệ** | Thiếu tính năng **Sửa (Edit)**; không có chi phí, không cảnh báo trùng giờ | **Full CRUD (có Edit tại chỗ)** + **Trần ngân sách 3 ngưỡng** + **Phát hiện trùng lịch `<60p`** |
| **Biểu đồ `Chart.js`** | Sập `Canvas is already in use` ở thao tác thứ 2; gắn cứng dữ liệu giả `[2, 5]` | Quản lý `.destroy()` chuẩn xác + **2 biểu đồ động** (Tiến độ & Chi tiêu theo 5 hạng mục) |
| **Xuất Báo cáo & Bảo mật** | Lỗ hổng Stored XSS qua `innerHTML`; không xuất được dữ liệu | Mã hóa `escapeHtml()` + **Xuất Excel CSV (UTF-8 BOM, chống Formula Injection)** + In A4/PDF |
| **Hồ sơ BA & Kiểm thử CI** | 18+ link ảnh ngoài sai địa danh, 0 tài liệu đặc tả, 0 bài kiểm thử | **Bộ SRS + Test Plan + 7 Jira Bug Reports + Cổng `qa-report.html` + 18/18 Test CI Xanh** |

---

## 🚀 Hướng Dẫn Trải Nghiệm & Chạy Bộ Kiểm Thử Tự Động

### Cách 1: Trải nghiệm ngay trên trình duyệt (Không cần cài đặt)
- **Trang chủ Khám phá Ba Miền:** https://duynguyen1012.github.io/vietnam-travel-planner/
- **Bảng Smart Planner & Ngân sách:** https://duynguyen1012.github.io/vietnam-travel-planner/planner.html
- **Trung tâm Kiểm định Live QA & BA Hub:** https://duynguyen1012.github.io/vietnam-travel-planner/qa-report.html

### Cách 2: Chạy dưới máy cá nhân & Thực thi Test Suite (Node.js 20+)

```bash
git clone https://github.com/duynguyen1012/vietnam-travel-planner.git
cd vietnam-travel-planner
npm install

# 1. Chạy nhanh 13 ca kiểm thử Unit BVA/EP & Trình quét tĩnh 11 trang HTML (~130ms)
npm run test:unit

# 2. Cài đặt trình duyệt Chromium (lần đầu) & chạy 5 kịch bản Playwright E2E thực tế
npx playwright install chromium
npm run test:e2e

# 3. Mở máy chủ cục bộ tại http://127.0.0.1:4173
npm start
```

---

## 🤝 Ghi Nhận Đóng Góp (Credits)

- **Phiên bản Nâng cấp Toàn diện `v2.5` (Kiểm toán lỗi, Phân tích BA SRS/RTM, Tầng nghiệp vụ Ngân sách trần & Chống trùng giờ, Bảo mật XSS/CSV, Cổng Live QA Hub & Kiểm thử tự động Playwright E2E CI):** Thực hiện độc lập bởi **Nguyễn Đức Duy** ([@duynguyen1012](https://github.com/duynguyen1012)).
- **Nền tảng Giao diện Môn học Ban đầu (`v1.0`):** Thực hiện cùng nhóm sinh viên *Team Sivi* (Hoàng Bảo Long, Nguyễn Đức Duy, Phan Lê Hải Đăng, Bùi Anh Quân, Đỗ Minh Quân). Kho lưu trữ gốc của nhóm được giữ nguyên vẹn làm kỷ niệm môn học; kho lưu trữ độc lập này phục vụ mục tiêu ứng tuyển Thực tập sinh **Software Tester / QA** và **IT Business Analyst**.

## 📄 Giấy Phép

Phát hành theo giấy phép [MIT License](LICENSE).
