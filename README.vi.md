<div align="center">

# ✈️ Cổng Du Lịch Việt Nam Thông Minh & Quản Trị Ngân Sách Nhóm (`v4.5 PWA`)

**Ứng Dụng Du Lịch Offline PWA Tích Hợp Bản Đồ `Leaflet`, Thời Tiết `Open-Meteo`, Lịch Trình Timeline, Quyết Toán Nợ Nhóm Splitwise, Đa Tiền Tệ (`VNĐ/USD/EUR/JPY/KRW`), Copy Zalo 1 Chạm & Tháp Kiểm Thử `99.55%` Coverage + `12 Luồng Playwright E2E`**

<p>
  <a href="README.md"><strong>🇬🇧 English</strong></a> ·
  <a href="README.vi.md"><strong>🇻🇳 Tiếng Việt</strong></a> ·
  <a href="https://duynguyen1012.github.io/vietnam-travel-planner/"><strong>🌐 Trải Nghiệm Web Trực Tiếp</strong></a> ·
  <a href="https://duynguyen1012.github.io/vietnam-travel-planner/planner.html"><strong>🗓️ Smart Planner</strong></a> ·
  <a href="https://duynguyen1012.github.io/vietnam-travel-planner/qa-report.html"><strong>🧪 Cổng Live QA &amp; BA Hub</strong></a> ·
  <a href="docs/QA_TEST_PLAN_AND_BUG_REPORTS.md"><strong>🐞 Test Plan &amp; Bug Log</strong></a> ·
  <a href="docs/BA_SRS_AND_USER_STORIES.md"><strong>📐 Đặc Tả SRS &amp; User Stories</strong></a>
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
  <img src="docs/assets/travel-hero.svg" alt="Tổng quan Kiến trúc Vietnam Travel Discovery & Smart Budget Planner v4.5" width="100%" />
</p>

---

## ✨ Toàn Cảnh Trải Nghiệm Web Thương Mại & Cổng Kiểm Định QA

<table>
  <tr>
    <td width="50%" valign="top">
      <h4 align="center">🗺️ Bản Đồ Di Sản, Thời Tiết Thực &amp; Trợ Lý Chọn Điểm Đến</h4>
      <a href="https://duynguyen1012.github.io/vietnam-travel-planner/">
        <img src="docs/assets/preview-home.jpg" alt="Bản đồ Leaflet, Thời tiết Open-Meteo và Gợi ý Điểm đến theo ngân sách" width="100%" />
      </a>
      <p align="center"><sub>Bản đồ tương tác <code>Leaflet</code> 6 vùng di sản kết hợp nhiệt độ thực tế <code>Open-Meteo</code>, lời khuyên trang phục &amp; chấm điểm độ phù hợp.</sub></p>
    </td>
    <td width="50%" valign="top">
      <h4 align="center">💳 Quyết Toán Nợ Splitwise, Đa Tiền Tệ &amp; Copy Zalo 1 Chạm</h4>
      <a href="https://duynguyen1012.github.io/vietnam-travel-planner/planner.html">
        <img src="docs/assets/preview-planner.jpg" alt="Đa tiền tệ, Quyết toán công nợ Splitwise và chia tiền nhóm" width="100%" />
      </a>
      <p align="center"><sub>Chuyển đổi 5 tiền tệ (<code>VNĐ/USD/EUR/JPY/KRW</code>), bù trừ công nợ tối thiểu giao dịch (<code>Minh → Duy</code>), trần ngân sách 3 ngưỡng &amp; 2 biểu đồ <code>Chart.js</code> đồng bộ Dark Mode.</sub></p>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h4 align="center">📍 Bản Đồ Lộ Trình (km) &amp; Checklist Hành Lý Tự Động</h4>
      <a href="https://duynguyen1012.github.io/vietnam-travel-planner/planner.html">
        <img src="docs/assets/preview-route-packing.jpg" alt="Bản đồ nối chặng Haversine và danh sách hành lý tự động theo địa hình" width="100%" />
      </a>
      <p align="center"><sub>Nối tuyến lộ trình theo thứ tự thời gian kèm khoảng cách địa lý Haversine (<code>2.778,1 km</code>) và gợi ý hành lý theo biển đảo/núi cao/di sản.</sub></p>
    </td>
    <td width="50%" valign="top">
      <h4 align="center">🧪 Cổng Live QA Runner (22/22 PASS) &amp; Hồ Sơ BA/Tester</h4>
      <a href="https://duynguyen1012.github.io/vietnam-travel-planner/qa-report.html">
        <img src="docs/assets/preview-qa-hub.jpg" alt="Trung tâm Kiểm định Chất lượng QA và Phân tích Nghiệp vụ BA" width="100%" />
      </a>
      <p align="center"><sub>Thực thi trực tiếp <strong>22 bài kiểm thử BVA / EP / Split / Công nợ / Tiền tệ / Bảo mật</strong> trên trình duyệt kèm 8 Bug Reports chuẩn Jira &amp; RTM.</sub></p>
    </td>
  </tr>
</table>

---

## 📖 Vì Sao Dự Án Này Thật Sự Hữu Ích Như Các Nền Tảng Thương Mại Hiện Hành?

Phần lớn website du lịch của sinh viên chỉ dừng ở vài trang giới thiệu tĩnh, thiếu tính ứng dụng thực tế. **Vietnam Travel Discovery & Smart Trip/Budget Planner (`v4.5 Commercial PWA`)** được xây dựng hoàn chỉnh từ góc nhìn người đi du lịch thật — kết hợp trải nghiệm mượt mà tương đương *Wanderlog / Splitwise* mà **chạy được cả Offline (PWA)** và **không cần đăng ký tài khoản rườm rà**:

1. **Bản Đồ Tương Tác & Thời Tiết Thực Tế Theo Giờ (`index.html`):** Hiển thị 6 vùng di sản trọng điểm (*Hạ Long, Hội An, Sa Pa, Phú Quốc, Đà Nẵng, Ninh Bình*) trên bản đồ `Leaflet` kèm **dự báo thời tiết trực tiếp từ API Open-Meteo** (nhiệt độ, xác suất mưa, gợi ý mang ô/áo ấm/kem chống nắng), bộ lọc vùng miền, tìm kiếm tiếng Việt không dấu và **Trợ lý Chấm điểm Gợi ý Điểm đến** theo ngân sách & số ngày nghỉ.
2. **Kho 5 Lịch Trình Mẫu Thực Chiến & Deep-Link 1 Chạm (`?dest=`, `?template=`):** Mở ngay 5 lịch trình mẫu sát giá vé/khách sạn thực tế (*Đà Nẵng–Hội An 4N3Đ*, *Hạ Long–Ninh Bình 3N2Đ*, *Sa Pa Săn Mây*, *Phú Quốc 4N3Đ*, *Xuyên Việt*) hoặc nhấn chọn từ 36 danh thắng để đưa thẳng vào kế hoạch cá nhân.
3. **Quản Trị Lịch Trình, Đa Tiền Tệ & Quyết Toán Nợ Splitwise (`planner.html`):**
   - **Full CRUD + Đa Tiền Tệ + Timeline Theo Ngày:** Chuyển đổi tức thì giữa Danh sách & **Dòng thời gian từng Ngày**, quy đổi 5 tiền tệ (`VNĐ / USD / EUR / JPY / KRW`), biểu đồ Dark Mode đồng bộ, tìm kiếm không giật khung hình và **Hoàn tác 1 chạm (`Ctrl+Z`)**.
   - **Ngân Sách Trần 3 Ngưỡng + Bù Trừ Công Nợ Nhóm:** Theo dõi thanh cảnh báo chi tiêu (`An toàn <80%`, `Sắp chạm trần ≥80%`, `Vượt trần >100%`), nhập danh sách tên bạn đồng hành, gán *Người chi trả trước*, tự động tính **giao dịch chuyển khoản ít bước nhất** giữ tổng số dư `= 0` và phát hiện **trùng khung giờ `< 60 phút`**.
4. **Cài Đặt Offline PWA & Công Cụ Đồng Hành Thực Tế:** Cài đặt trực tiếp lên màn hình điện thoại (`manifest.webmanifest` + Service Worker `sw.js`), kiểm định chuẩn Mobile `390px` không tràn khung ngang, đo tổng cung đường (`km`) trên bản đồ tuyến tính, sinh **Checklist Hành lý Thông minh**, **Copy lịch trình chuẩn Zalo/Messenger 1 chạm**, tạo **Link Chia Sẻ (`?share=...`)**, xuất **Excel CSV BOM**, nhập/xuất **JSON Schema** và in **PDF A4**.

---

## 🧪 Điểm Nhấn Nổi Bật Cho Nhà Tuyển Dụng Tester (NV1) & Business Analyst (NV2)

- **Tháp Kiểm Thử Tự Động `36 Checks` (`99.55%` Line & `98.28%` Function Coverage):** Bao gồm **24 Unit/Static Tests** (BVA, EP, Decision Table, State Transition, Debt Settlement, Multi-Currency, PWA Manifest/SW, XSS, CSV Formula Injection, JSON Schema, `<1.2MB` Image NFR) + **12 luồng Playwright Chromium E2E** (gồm Responsive Mobile `390px` & Dark Mode Chart Sync), kèm **Cổng Chạy Test Trực Tiếp `qa-report.html` (`22/22 PASS`)**.
- **Nhật Ký `8 Bug Reports` Chuẩn Jira/ISTQB & Đặc Tả `BA SRS`:** Ghi chép đầy đủ lỗi thực tế từ nguyên nhân gốc đến bản vá hồi quy ([`QA_TEST_PLAN_AND_BUG_REPORTS.md`](docs/QA_TEST_PLAN_AND_BUG_REPORTS.md)), kèm tài liệu phân tích `As-Is → To-Be`, User Stories Gherkin và 19 Business Rules `BR-01..BR-19` ([`BA_SRS_AND_USER_STORIES.md`](docs/BA_SRS_AND_USER_STORIES.md)).

---

## 🚀 Trải Nghiệm Ngay Hoặc Chạy Dưới Máy

- **🌐 Trang Chủ Bản Đồ & Thời Tiết Live:** https://duynguyen1012.github.io/vietnam-travel-planner/
- **🗓️ Smart Planner (Lộ Trình, Chia Tiền Nhóm & Hành Lý):** https://duynguyen1012.github.io/vietnam-travel-planner/planner.html
- **🧪 Cổng Kiểm Định Live QA & BA Hub:** https://duynguyen1012.github.io/vietnam-travel-planner/qa-report.html

```bash
git clone https://github.com/duynguyen1012/vietnam-travel-planner.git
cd vietnam-travel-planner
npm install
npx playwright install chromium

npm run test:coverage   # Chạy 24 bài Unit/Static + Cổng Coverage (99.55% Line / 98.28% Func)
npm run test:e2e        # Chạy toàn bộ 12 luồng Playwright Chromium E2E
npm start               # Khởi chạy local server tại http://127.0.0.1:4173
```

---

## 🤝 Ghi Nhận Đóng Góp & Giấy Phép

- **Phiên bản Thương mại PWA & QA/BA `v4.5`:** Thiết kế kiến trúc, phát triển tính năng, kiểm thử tự động và tài liệu đặc tả độc lập bởi **Nguyễn Đức Duy** ([@duynguyen1012](https://github.com/duynguyen1012)).
- **Nền tảng Giao diện Môn học Ban đầu (`v1.0`):** Thực hiện cùng nhóm sinh viên *Team Sivi* (Hoàng Bảo Long, Nguyễn Đức Duy, Phan Lê Hải Đăng, Bùi Anh Quân, Đỗ Minh Quân).
- Phát hành theo giấy phép [MIT License](LICENSE).
