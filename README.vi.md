<div align="center">

# Vietnam Travel & Smart Budget Planner (`v4.5`)

**Ứng Dụng Web JavaScript Hỗ Trợ Tra Cứu Điểm Đến, Lập Lịch Trình Chuyến Đi, Xem Thời Tiết Thực Tế Và Chia Tiền Nhóm Du Lịch**

[![CI Workflow](https://github.com/duynguyen1012/vietnam-travel-planner/actions/workflows/ci.yml/badge.svg)](https://github.com/duynguyen1012/vietnam-travel-planner/actions/workflows/ci.yml)
[![JavaScript](https://img.shields.io/badge/Frontend-Modular_JavaScript-F7DF1E?logo=javascript&logoColor=black)](assets/js/)
[![Playwright](https://img.shields.io/badge/Browser_Tests-Playwright-2ea043?logo=playwright&logoColor=white)](tests/e2e/travelPlanner.spec.mjs)
[![Offline Support](https://img.shields.io/badge/Service_Worker-Lưu_Đệm_Offline-0284c7)](manifest.webmanifest)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

<p>
  <a href="https://duynguyen1012.github.io/vietnam-travel-planner/"><img src="https://img.shields.io/badge/🚀_Mở_Web_Chạy_Thật-Live_Demo-2563EB?style=for-the-badge" alt="Mở Web Chạy Thật" /></a>
  <a href="https://duynguyen1012.github.io/vietnam-travel-planner/qa-report.html"><img src="https://img.shields.io/badge/🧪_Trang_Chạy_Test-Kiểm_Tra_Trực_Tiếp-059669?style=for-the-badge" alt="Trang Chạy Test" /></a>
  <a href="docs/BA_SRS_AND_USER_STORIES.md"><img src="https://img.shields.io/badge/📐_Mô_Tả_Tính_Năng-Luồng_Xử_Lý-0F172A?style=for-the-badge" alt="Mô tả tính năng" /></a>
  <a href="docs/QA_TEST_PLAN_AND_BUG_REPORTS.md"><img src="https://img.shields.io/badge/🐞_Nhật_Ký_Sửa_Lỗi-Các_Lỗi_Đã_Khắc_Phục-DC2626?style=for-the-badge" alt="Nhật ký sửa lỗi" /></a>
</p>

<p>
  <strong>Ngôn ngữ:</strong> <a href="README.md"><strong>English</strong></a> · <a href="README.vi.md"><strong>Tiếng Việt</strong></a>
</p>

</div>

---

## Giới Thiệu Dự Án

`Vietnam Travel & Smart Budget Planner` là ứng dụng web phát triển nâng cấp từ bài tập giao diện tĩnh ban đầu thành công cụ lập kế hoạch chuyến đi cho **6 điểm đến tại Việt Nam (`36` địa danh)**. Ứng dụng giúp nhóm bạn đi du lịch sắp xếp lịch trình theo ngày, xem khoảng cách di chuyển và dự báo thời tiết, theo dõi ngân sách đa ngoại tệ, chia tiền nhóm gọn lượt chuyển khoản và vẫn mở xem lại được lịch trình khi điện thoại mất kết nối mạng.

### Tính năng & Cách tổ chức mã nguồn

| Nhóm chức năng | Nội dung triển khai | Mã nguồn |
| :--- | :--- | :--- |
| **Bản đồ điểm đến & Thời tiết** | Hiển thị 6 điểm đến (*Hạ Long, Hội An, Sa Pa, Phú Quốc, Đà Nẵng, Ninh Bình*) trên bản đồ **Leaflet** kèm tính quãng đường (`km`), gọi API thời tiết **Open-Meteo** và tìm kiếm tiếng Việt không dấu. | [`index.html`](index.html) · [`assets/js/`](assets/js/) |
| **Quản lý lịch trình & Cảnh báo trùng giờ** | Thêm/sửa/xóa hoạt động kèm hoàn tác (`Ctrl+Z`), gom nhóm lịch trình theo từng ngày và tự động cảnh báo khi hai hoạt động xếp sát nhau dưới `60` phút. | [`planner.html`](planner.html) · [`assets/js/core/`](assets/js/core/) |
| **Đổi 5 ngoại tệ & Chia tiền nhóm** | Quy đổi chi phí giữa `VND`, `USD`, `EUR`, `JPY`, `KRW` và tính toán bù trừ chi tiêu nhóm tối giản số lượt chuyển khoản, phân bổ phần dư nguyên để không lệch `1đ` khi chia số lẻ. | [`assets/js/core/`](assets/js/core/) |
| **Làm sạch dữ liệu & Lưu đệm Offline** | Mã hóa ký tự đặc biệt ở ô nhập liệu trên form web, khóa các ký tự đầu dòng nguy hiểm (`=`, `+`, `-`, `@`) khi xuất file **CSV / Excel** (kèm mã UTF-8 giữ dấu tiếng Việt) và lưu đệm qua Service Worker. | [`assets/js/core/text-and-security.mjs`](assets/js/core/text-and-security.mjs) · [`sw.js`](sw.js) |
| **Kiểm thử tự động trên GitHub Actions** | Tự viết bài test hàm tính toán bằng **Node.js** và kịch bản kiểm thử trình duyệt tự động bằng **Playwright** (thêm/sửa/xóa, hoàn tác, chia tiền và hiển thị trên màn hình điện thoại `390px`). | [`tests/plannerCore.test.mjs`](tests/plannerCore.test.mjs) · [`tests/e2e/travelPlanner.spec.mjs`](tests/e2e/travelPlanner.spec.mjs) |

---

## Hình Ảnh Giao Diện & Kết Quả Chạy Kiểm Thử

<table>
  <tr>
    <td width="50%" valign="top">
      <h4 align="center">Kiểm thử hàm tính toán bằng Node.js</h4>
      <img src="docs/screenshots/node-coverage-report.png" alt="Kết quả chạy kiểm thử Node.js" width="100%" />
    </td>
    <td width="50%" valign="top">
      <h4 align="center">Kiểm thử trình duyệt tự động Playwright</h4>
      <img src="docs/screenshots/playwright-e2e-report.png" alt="Báo cáo HTML Playwright" width="100%" />
    </td>
  </tr>
</table>

<p align="center">
  <img src="docs/screenshots/mobile-390px-views.png" alt="Giao diện Mobile 390x844 thực tế trên 3 màn hình chính" width="100%" />
</p>

<table>
  <tr>
    <td width="50%" valign="top">
      <h4 align="center">Bản đồ điểm đến &amp; Thời tiết Open-Meteo</h4>
      <a href="https://duynguyen1012.github.io/vietnam-travel-planner/">
        <img src="docs/assets/preview-home.jpg" alt="Bản đồ Leaflet và Thời tiết Open-Meteo" width="100%" />
      </a>
    </td>
    <td width="50%" valign="top">
      <h4 align="center">Đổi ngoại tệ &amp; Chia tiền nhóm</h4>
      <a href="https://duynguyen1012.github.io/vietnam-travel-planner/planner.html">
        <img src="docs/assets/preview-planner.jpg" alt="Đổi ngoại tệ và chia tiền nhóm" width="100%" />
      </a>
    </td>
  </tr>
</table>

---

## Hướng Dẫn Chạy Thử Tại Máy

```bash
git clone https://github.com/duynguyen1012/vietnam-travel-planner.git
cd vietnam-travel-planner
npm install
npx playwright install chromium

npm test                # Chạy kiểm thử các hàm tính toán & liên kết trang HTML
npm run test:e2e        # Chạy kịch bản kiểm thử trình duyệt Playwright
npm start               # Mở local server tại http://127.0.0.1:4173
```

---

## Đóng Góp & Giấy Phép

- **Phát triển tính năng JavaScript mô-đun, chia tiền nhóm, an toàn dữ liệu & kiểm thử tự động (`v2.0 -> v4.5`):** Thực hiện bởi **Nguyễn Đức Duy** (*Thực tập sinh Phát triển Ứng dụng / Application Development Intern* · [@duynguyen1012](https://github.com/duynguyen1012) · [LinkedIn](https://www.linkedin.com/in/ducduynguyen1012) · [duyndpht@gmail.com](mailto:duyndpht@gmail.com)).
- **Nền tảng giao diện môn học ban đầu (`v1.0`):** Thực hiện cùng nhóm *Team Sivi* (Hoàng Bảo Long, Nguyễn Đức Duy, Phan Lê Hải Đăng, Bùi Anh Quân, Đỗ Minh Quân).
- Phát hành theo giấy phép [MIT License](LICENSE).
