<div align="center">

# Vietnam Travel & Smart Budget Planner (`v5.0`)

**Ứng Dụng Web JavaScript Lập Lịch Trình Du Lịch Thực Tế Tại Việt Nam, Ước Tính Di Chuyển Liên Tỉnh, Cảnh Báo Khung Giờ Địa Phương Và Chia Tiền Nhóm Từng Khoản Kèm Mã Chuyển Khoản VietQR**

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

`Vietnam Travel & Smart Budget Planner` là ứng dụng web hỗ trợ hoạt động offline cho **6 điểm đến tại Việt Nam (`36` địa danh)**. Thay vì chỉ dừng ở thêm/sửa/xóa lịch trình và chia đều hóa đơn, phiên bản `v5.0` tập trung giải quyết **các tình huống sát thực tế của nhóm bạn đi du lịch Việt Nam**: chọn đúng từng thành viên tham gia từng bữa ăn/vé tham quan rồi xuất ngay **mã QR chuyển khoản ngân hàng (`VietQR Napas 247`)**, ước tính **thời gian & phương tiện di chuyển thực tế liên tỉnh** (*Xe Limousine, Xe Cabin giường nằm, Máy bay nội địa / Tàu cao tốc đảo*), và tự động cảnh báo **các "bẫy" khung giờ địa phương** (như xếp lịch xem Cầu Rồng phun lửa vào tối ngày thường hay xếp Hạ Long 09:00 → Ninh Bình 10:00).

### Tính năng nổi bật & Cách tổ chức mã nguồn

| Nhóm chức năng | Nội dung triển khai | Mã nguồn |
| :--- | :--- | :--- |
| **Chia tiền theo người tham gia & Mã VietQR** | Cho phép tích chọn đúng thành viên thực tế tham gia từng khoản chi (ăn riêng, vé lẻ, phòng đôi), phân bổ phần dư chính xác không lệch `1đ` và tạo ngay mã **VietQR Napas 247** (`VCB, MB, TCB, BIDV, ACB...`) điền sẵn số tiền + nội dung chuyển khoản không dấu. | [`assets/js/core/finance-and-split.mjs`](assets/js/core/finance-and-split.mjs) · [`assets/js/core/vietnam-travel-intel.mjs`](assets/js/core/vietnam-travel-intel.mjs) |
| **Ước tính di chuyển liên tỉnh & Tự lùi lịch** | Quy đổi khoảng cách sang thời gian đi đường thực tế tại Việt Nam kèm gợi ý phương tiện & chi phí nhóm (`+ Thêm vé/xe vào chi phí` 1 chạm); phát hiện chặng nối tỉnh bất khả thi và hỗ trợ **Tự động lùi giờ hợp lý** (có hoàn tác `Ctrl+Z`). | [`assets/js/core/vietnam-travel-intel.mjs`](assets/js/core/vietnam-travel-intel.mjs) · [`assets/js/planner/route-and-packing.js`](assets/js/planner/route-and-packing.js) |
| **Cố vấn khung giờ địa phương & Thời tiết** | Cảnh báo các lỗi xếp lịch phổ biến ở Việt Nam (*Cầu Rồng Đà Nẵng chỉ phun lửa tối Thứ 6/7/CN lúc 21:00*, *Phố cổ Hội An đi giữa trưa không có đèn lồng*, *leo Hang Múa / Sơn Trà giữa nắng gắt 11:30–14:00*, *săn mây Fansipan buổi trưa*) kết hợp cảnh báo mưa từ **Open-Meteo**. | [`assets/js/core/vietnam-travel-intel.mjs`](assets/js/core/vietnam-travel-intel.mjs) · [`planner.html`](planner.html) |
| **Bản đồ, Đa ngoại tệ & Chia sẻ Link / Zalo** | Bản đồ **Leaflet**, tìm kiếm tiếng Việt không dấu, quy đổi `5` tiền tệ (`VND, USD, EUR, JPY, KRW`), sao chép lịch trình gửi Zalo và tạo đường link chia sẻ bảo toàn cả danh sách người tham gia từng khoản chi. | [`index.html`](index.html) · [`assets/js/core/itinerary-and-io.mjs`](assets/js/core/itinerary-and-io.mjs) |
| **An toàn dữ liệu, Offline & Kiểm thử tự động** | Mã hóa ký tự đặc biệt trên form web, chặn công thức nguy hiểm (`=`, `+`, `-`, `@`) khi xuất **CSV / Excel**, lưu đệm qua Service Worker (`vn-travel-v5.0`), kiểm chứng bởi **27 bài test Node.js** (`>99%` core coverage) và **13 kịch bản Playwright** trên **GitHub Actions**. | [`tests/plannerCore.test.mjs`](tests/plannerCore.test.mjs) · [`tests/e2e/travelPlanner.spec.mjs`](tests/e2e/travelPlanner.spec.mjs) |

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

- **Phát triển tính năng JavaScript mô-đun, cố vấn lộ trình/khung giờ Việt Nam, chia tiền chọn lọc VietQR & kiểm thử tự động (`v2.0 -> v5.0`):** Thực hiện bởi **Nguyễn Đức Duy** (*Thực tập sinh Phát triển Ứng dụng / Application Development Intern* · [@duynguyen1012](https://github.com/duynguyen1012) · [LinkedIn](https://www.linkedin.com/in/ducduynguyen1012) · [duyndpht@gmail.com](mailto:duyndpht@gmail.com)).
- **Nền tảng giao diện môn học ban đầu (`v1.0`):** Thực hiện cùng nhóm *Team Sivi* (Hoàng Bảo Long, Nguyễn Đức Duy, Phan Lê Hải Đăng, Bùi Anh Quân, Đỗ Minh Quân).
- Phát hành theo giấy phép [MIT License](LICENSE).
