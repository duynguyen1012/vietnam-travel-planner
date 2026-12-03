<div align="center">

# Công Cụ Lập Lịch Trình & Chia Tiền Du Lịch Việt Nam (`v4.5`)

**Ứng Dụng Lên Kế Hoạch Du Lịch (PWA) Tích Hợp Bản Đồ `Leaflet`, Thời Tiết `Open-Meteo`, Quy Đổi Đa Tiền Tệ, Bù Trừ Công Nợ Nhóm Kiểu Splitwise & Bộ Test Tự Động Playwright E2E**

<p>
  <a href="README.md"><strong>English</strong></a> ·
  <a href="README.vi.md"><strong>Tiếng Việt</strong></a> ·
  <a href="https://duynguyen1012.github.io/vietnam-travel-planner/"><strong>Mở Web Trực Tiếp</strong></a> ·
  <a href="https://duynguyen1012.github.io/vietnam-travel-planner/planner.html"><strong>Smart Planner</strong></a> ·
  <a href="https://duynguyen1012.github.io/vietnam-travel-planner/qa-report.html"><strong>Trang Chạy Test Trực Tiếp</strong></a> ·
  <a href="docs/QA_TEST_PLAN_AND_BUG_REPORTS.md"><strong>Test Plan &amp; Bug Reports</strong></a> ·
  <a href="docs/BA_SRS_AND_USER_STORIES.md"><strong>Đặc Tả BA (SRS)</strong></a>
</p>

[![QA & Playwright E2E CI](https://github.com/duynguyen1012/vietnam-travel-planner/actions/workflows/ci.yml/badge.svg)](https://github.com/duynguyen1012/vietnam-travel-planner/actions/workflows/ci.yml)
[![Playwright E2E](https://img.shields.io/badge/Playwright_Chromium-12%2F12_Passing-2ea043?logo=playwright&logoColor=white)](tests/e2e/travelPlanner.spec.mjs)
[![Coverage](https://img.shields.io/badge/Domain_Coverage-99.43%25_Lines_%7C_98.41%25_Funcs-0ea5e9?logo=nodedotjs&logoColor=white)](tests/)
[![Offline PWA](https://img.shields.io/badge/PWA-Offline_Ready-0284c7?logo=pwa&logoColor=white)](manifest.webmanifest)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

</div>

<p align="center">
  <img src="docs/assets/travel-hero.svg" alt="Tổng quan kiến trúc Vietnam Travel & Smart Budget Planner v4.5" width="100%" />
</p>

---

## Hình ảnh giao diện thực tế

<table>
  <tr>
    <td width="50%" valign="top">
      <h4 align="center">Bản đồ điểm đến, Thời tiết Open-Meteo &amp; Gợi ý</h4>
      <a href="https://duynguyen1012.github.io/vietnam-travel-planner/">
        <img src="docs/assets/preview-home.jpg" alt="Bản đồ Leaflet, Thời tiết Open-Meteo và Gợi ý Điểm đến" width="100%" />
      </a>
      <p align="center"><sub>Bản đồ <code>Leaflet</code> 6 điểm đến kèm nhiệt độ thực tế từ <code>Open-Meteo</code>, gợi ý trang phục và chấm điểm theo ngân sách/số ngày.</sub></p>
    </td>
    <td width="50%" valign="top">
      <h4 align="center">Đa tiền tệ, Lịch trình mẫu &amp; Bù trừ nợ Splitwise</h4>
      <a href="https://duynguyen1012.github.io/vietnam-travel-planner/planner.html">
        <img src="docs/assets/preview-planner.jpg" alt="Đa tiền tệ, Quyết toán công nợ Splitwise và chia tiền nhóm" width="100%" />
      </a>
      <p align="center"><sub>Chuyển đổi 5 tiền tệ (<code>VNĐ/USD/EUR/JPY/KRW</code>), bảng bù trừ công nợ tối thiểu giao dịch (<code>Lan → Duy</code>), trần ngân sách và biểu đồ <code>Chart.js</code>.</sub></p>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h4 align="center">Bản đồ nối chặng (km) &amp; Checklist hành lý</h4>
      <a href="https://duynguyen1012.github.io/vietnam-travel-planner/planner.html">
        <img src="docs/assets/preview-route-packing.jpg" alt="Bản đồ nối chặng Haversine và danh sách hành lý tự động" width="100%" />
      </a>
      <p align="center"><sub>Tính khoảng cách Haversine giữa các chặng (<code>km</code>) theo thứ tự thời gian và tự gợi ý hành lý phù hợp biển đảo/núi cao/di sản.</sub></p>
    </td>
    <td width="50%" valign="top">
      <h4 align="center">Trang chạy kiểm thử trực tiếp (22/22 PASS)</h4>
      <a href="https://duynguyen1012.github.io/vietnam-travel-planner/qa-report.html">
        <img src="docs/assets/preview-qa-hub.jpg" alt="Trang kiểm thử QA và hồ sơ phân tích nghiệp vụ BA" width="100%" />
      </a>
      <p align="center"><sub>Chạy <strong>22 bài kiểm tra trực tiếp</strong> trên module nghiệp vụ ngay tại trình duyệt, kèm 8 Bug Reports và ma trận RTM.</sub></p>
    </td>
  </tr>
</table>

---

## Về dự án này

Dự án ban đầu là một bài tập nhóm tĩnh giới thiệu 6 địa điểm du lịch ở Việt Nam. Sau khi hoàn thành môn học, mình giữ lại phần nội dung giới thiệu địa danh và viết lại toàn bộ phần ứng dụng để biến nó thành công cụ lên lịch trình dùng được thật khi đi du lịch cùng bạn bè — không cần đăng nhập hay server backend:

1. **Bản đồ tương tác & thời tiết theo giờ (`index.html`):** Ghim 6 điểm đến (*Hạ Long, Hội An, Sa Pa, Phú Quốc, Đà Nẵng, Ninh Bình*) trên bản đồ `Leaflet` cùng **dự báo từ API Open-Meteo** (nhiệt độ, xác suất mưa, gợi ý đồ mang theo), lọc vùng miền, tìm tiếng Việt không dấu và lọc gợi ý theo ngân sách/số ngày nghỉ.
2. **Lịch trình mẫu & truyền dữ liệu trực tiếp (`?dest=`, `?template=`, `?share=`):** Từ 36 điểm tham quan có thể bấm đưa thẳng sang form lập lịch, hoặc nạp sẵn 5 mẫu lịch trình nhiều ngày.
3. **Quản lý lịch trình, đa tiền tệ & chia tiền nhóm (`planner.html`):**
   - Thêm/sửa/xóa hoạt động, xem dạng danh sách hoặc gom theo từng ngày, tìm kiếm debounce `60ms`, **đổi hiển thị 5 tiền tệ (`VNĐ / USD / EUR / JPY / KRW`)**, đồng bộ màu biểu đồ khi bật Dark Mode và nút Hoàn tác (`Ctrl+Z`).
   - Đặt hạn mức trần (`An toàn <80%`, `Sắp chạm trần 80–100%`, `Vượt trần >100%`), cảnh báo trùng lịch `< 60 phút`, nhập tên các thành viên trong nhóm, chọn *Người chi trả trước* cho từng khoản và tính **giao dịch chuyển khoản ít bước nhất** giữ tổng số dư không bị lệch.
4. **Hỗ trợ Offline (PWA) & xuất dữ liệu tiện lợi:** Cài được ra màn hình điện thoại (`manifest.webmanifest` + `sw.js`), kiểm tra hiển thị Mobile `390px` không tràn ngang, tính độ dài tuyến đường (`km`), gợi ý đồ đạc mang theo, nút **Copy Zalo** tóm tắt lịch trình theo từng ngày, tạo link chia sẻ `?share=...`, xuất Excel CSV (UTF-8 BOM), sao lưu JSON có kiểm định schema và in PDF A4.

---

## Công việc Kiểm thử (QA) & Phân tích Nghiệp vụ (BA)

- **36 bài kiểm tra tự động trên CI (`24 Unit/Static + 12 Playwright E2E`):**
  - **24 bài Unit & Static (`Node 22`):** Đạt **`99.43%` Line & `98.41%` Function Coverage** trên `assets/js/core/*.mjs` & `planner-core.mjs` (cổng CI `>= 90%`), thiết kế theo **BVA, EP, Decision Table, State Transition** cho `BR-01..19`; kiểm tra luôn 11 trang HTML, link ảnh, `manifest.webmanifest`, `sw.js`, kích thước ảnh `< 1.2 MB` và không dùng `alert()`/`confirm()`.
  - **12 luồng Playwright Chromium E2E:** Kiểm tra bộ lọc + modal, Full CRUD + Undo, ngân sách trần + trùng giờ, chặn Stored DOM XSS (`window.__xssPwned === undefined`), xem theo ngày, từ chối JSON lỗi, chia tiền & bù trừ nợ Splitwise, đổi `VNĐ -> USD`, Copy Zalo, đồng bộ biểu đồ Dark Mode, kiểm tra tràn ngang ở màn hình `390px`, PWA Manifest, bản đồ tuyến tính, hành lý và chia sẻ URL `?share=`.
- **Tài liệu đính kèm & Live Runner:**
  - Chạy thử trực tiếp **22 ca kiểm thử** trong trình duyệt tại [`qa-report.html`](https://duynguyen1012.github.io/vietnam-travel-planner/qa-report.html).
  - **8 Bug Reports** (từ lỗi dùng lại canvas Chart.js, lỗ hổng Stored XSS, lỗi ép kiểu `Number(null) === 0`, nén dung lượng ảnh `-77.4%` tới thay thế tile bản đồ dính watermark) ghi tại [`QA_TEST_PLAN_AND_BUG_REPORTS.md`](docs/QA_TEST_PLAN_AND_BUG_REPORTS.md).
  - Tài liệu phân tích **`As-Is -> To-Be`**, **6 User Stories (Gherkin)**, **19 Business Rules (`BR-01..19`)**, **5 NFR** và **Ma trận truy xuất (`RTM`)** tại [`BA_SRS_AND_USER_STORIES.md`](docs/BA_SRS_AND_USER_STORIES.md).

---

## Chạy thử trên máy hoặc trực tiếp trên web

- **Trang chủ bản đồ & thời tiết:** https://duynguyen1012.github.io/vietnam-travel-planner/
- **Smart Planner & Chia tiền nhóm:** https://duynguyen1012.github.io/vietnam-travel-planner/planner.html
- **Trang chạy Test (`22/22 PASS`):** https://duynguyen1012.github.io/vietnam-travel-planner/qa-report.html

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

## Đóng góp & Giấy phép

- **Kiến trúc ứng dụng, kiểm thử & tài liệu BA/QA (`v2.0 -> v4.5`):** Tự phát triển, viết test và tài liệu bởi **Nguyễn Đức Duy** ([@duynguyen1012](https://github.com/duynguyen1012) · [LinkedIn](https://www.linkedin.com/in/ducduynguyen1012) · [duyndpht@gmail.com](mailto:duyndpht@gmail.com)).
- **Nền tảng giao diện môn học ban đầu (`v1.0`):** Thực hiện cùng nhóm *Team Sivi* (Hoàng Bảo Long, Nguyễn Đức Duy, Phan Lê Hải Đăng, Bùi Anh Quân, Đỗ Minh Quân). Repo gốc của nhóm vẫn giữ nguyên trạng làm bài lưu trữ môn học.
- Phát hành theo giấy phép [MIT License](LICENSE).
