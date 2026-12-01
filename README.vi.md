# Cổng Khám Phá Du Lịch Việt Nam & Lập Kế Hoạch Ngân Sách Thông Minh (`v2.0`)

<p align="left">
  <a href="README.md">🇬🇧 English</a> ·
  <a href="README.vi.md"><strong>🇻🇳 Tiếng Việt</strong></a> ·
  <a href="https://duynguyen1012.github.io/vietnam-travel-planner/"><strong>🌐 Trải nghiệm Web Trực tiếp (Live Demo)</strong></a> ·
  <a href="docs/PRODUCT_SPEC_AND_TEST_CASES.md"><strong>📐 Tài liệu Phân tích Nghiệp vụ BA &amp; Ma trận QA</strong></a>
</p>

[![QA & Static Integrity CI](https://github.com/duynguyen1012/vietnam-travel-planner/actions/workflows/ci.yml/badge.svg)](https://github.com/duynguyen1012/vietnam-travel-planner/actions/workflows/ci.yml)
[![Live Demo](https://img.shields.io/badge/GitHub%20Pages-Live%20Demo-0f766e?logo=github)](https://duynguyen1012.github.io/vietnam-travel-planner/)
[![Node.js QA](https://img.shields.io/badge/Node.js-20%2B%20%7C%2011%2F11%20Tests%20Passing-2ea043?logo=nodedotjs&logoColor=white)](tests/)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

<p align="center">
  <img src="docs/assets/travel-hero.svg" alt="Tổng quan Kiến trúc Vietnam Travel Discovery & Smart Budget Planner" width="100%" />
</p>

## 1. Giới thiệu dễ hiểu: Dự án này giải quyết vấn đề gì?

Khi tự lên kế hoạch đi du lịch nhiều tỉnh thành tại Việt Nam, người dùng thường phải mở hàng chục tab bài viết review rời rạc, ghi chú giờ giấc ra ứng dụng nhắc việc và mở thêm một file Excel riêng để cộng nhẩm chi phí.

**Vietnam Travel Discovery & Smart Trip/Budget Planner (`Phiên bản Portfolio v2.0`)** kết hợp trọn vẹn **Cẩm nang Khám phá Điểm đến** và **Bảng Điều khiển Lịch trình & Ngân sách** ngay trên một ứng dụng web mượt mà, không cần cài đặt máy chủ:

1. **Khám phá 6 điểm đến biểu tượng Bắc – Trung – Nam:** Lọc tức thì theo vùng miền (*Miền Bắc, Miền Trung, Miền Nam*) hoặc gõ tìm kiếm tiếng Việt **có dấu / không dấu** (`"ha long"`, `"hoi an"`, `"fansipan"`, `"bai sao"`). Mỗi trang điểm đến cung cấp lịch trình mẫu 4 ngày 3 đêm, vật dụng cần chuẩn bị, chi phí tham khảo và **36 thẻ địa danh chi tiết** có nút chuyển thẳng sang công cụ lập kế hoạch chỉ với **1 cú nhấp chuột**.
2. **Quản lý Lịch trình Full CRUD & Thống kê Ngân sách (VNĐ) Trực quan:** Thêm mới, **chỉnh sửa trực tiếp**, đánh dấu hoàn thành, lọc đa tiêu chí, sắp xếp theo thời gian/chi phí/độ ưu tiên, tự động nạp sẵn **5 lịch trình mẫu đa thành phố** ngay lần mở đầu tiên và cập nhật tức thì **4 thẻ KPI** cùng **2 biểu đồ `Chart.js`** (Biểu đồ tròn tiến độ hoàn thành & Biểu đồ cột phân bổ ngân sách theo 5 nhóm chi tiêu).
3. **Xuất Báo cáo Excel An toàn & Kiểm thử Tự động Chuẩn QA:** Hỗ trợ tải lịch trình đang lọc ra file `.csv` chuẩn mã hóa **UTF-8 BOM** (mở trực tiếp bằng Microsoft Excel không lỗi phông tiếng Việt, tích hợp lớp chặn lỗ hổng CSV Formula Injection) và được bảo vệ bởi **11 bài kiểm thử tự động (`11/11 PASS`)** trên GitHub Actions CI.

---

## 2. Điểm nhấn Kỹ thuật (Góc nhìn Technical BA • QA Automation • Product)

- **Tách biệt tầng Nghiệp vụ Thuần khiết ([`assets/js/planner-core.mjs`](assets/js/planner-core.mjs)):** Toàn bộ quy tắc kiểm tra dữ liệu đầu vào (`validatePlanInput`), chuẩn hóa tiếng Việt không dấu (`stripVietnameseAccents`), tính toán chỉ số tài chính (`computePlannerKpis`), chống XSS (`escapeHtml`) và xuất CSV (`buildPlansCsv`) được tách thành ES Module độc lập — dùng chung giữa trình duyệt và bộ test tự động `node:test` mà không phụ thuộc thư viện ngoài.
- **Quy tắc Nghiệp vụ Thông minh (Create vs. Edit):** Chặn việc tạo mới hoạt động có thời gian khởi hành trong quá khứ (`PAST_DATETIME`), nhưng tự động cho phép giữ nguyên mốc thời gian cũ khi người dùng bật chế độ **Chỉnh sửa (`allowPastDate: true`)** để cập nhật lại chi phí thực tế hoặc ghi chú cho các điểm đã đi qua.
- **Quản lý Vòng đời Biểu đồ `Chart.js` Chuẩn xác:** Khắc phục triệt để lỗi crash `Canvas is already in use` và lỗi dữ liệu tĩnh `[2, 5]` của phiên bản môn học cũ bằng cơ chế hủy instance (`.destroy()`) trước khi vẽ lại dữ liệu động.
- **An toàn Bảo mật & Độ bền Dữ liệu:**
  - Chặn tấn công **DOM XSS** qua hàm `escapeHtml()` trên toàn bộ dữ liệu người dùng nhập.
  - Chặn tấn công **CSV Formula Injection** (`=`, `+`, `-`, `@`) khi xuất báo cáo Excel.
  - Tự động chuyển sang ảnh bìa nội bộ (`onerror` fallback) trên cả 36 thẻ địa danh nếu mạng chập chờn.
- **Tài liệu BA & Kiểm thử Tĩnh/Động Toàn diện:** Đính kèm tài liệu đặc tả [`docs/PRODUCT_SPEC_AND_TEST_CASES.md`](docs/PRODUCT_SPEC_AND_TEST_CASES.md) định nghĩa rõ hợp đồng dữ liệu (`TravelPlanItem`), 7 quy tắc nghiệp vụ (`BR-01..BR-07`) và ma trận truy vết 11 test case tự động (`TC-TRV-01..TC-TRV-11`).

---

## 3. Bảng So sánh Nâng cấp: Bản gốc Nhóm Môn học (`v1.0`) vs. Bản Portfolio (`v2.0`)

| Hạng mục | Bản gốc Môn học (`v1.0`) | Bản Nâng cấp Toàn diện (`v2.0 Portfolio`) |
| :--- | :--- | :--- |
| **Trải nghiệm mở trang** | Bấm *Lập kế hoạch* bị chặn bởi `alert('Vui lòng đăng nhập!')`; mở ra trang trắng trống rỗng | Truy cập mượt ngay lập tức, có bộ lọc vùng miền + tìm kiếm không dấu, tự nạp sẵn 5 hoạt động mẫu |
| **Liên kết Khám phá → Kế hoạch** | Các trang điểm đến tách rời hoàn toàn với trang Lập kế hoạch | Kết nối khép kín qua URL Deep-link (`planner.html?dest=...&title=...`) từ cả 6 sidebar và 36 hộp thoại địa danh |
| **Quản lý Hoạt động** | Thiếu chức năng **Sửa (Update)**; không có quản lý chi phí hay hạng mục | **Full CRUD (Thêm / Xem / Lọc / Sửa / Xóa)** + Điểm đến, 5 nhóm chi tiêu, ngân sách VNĐ & sắp xếp đa chiều |
| **Biểu đồ Thống kê** | Crash `Canvas is already in use` ở thao tác thứ 2 và gắn cứng số liệu giả `[2, 5]` | Quản lý `.destroy()` chuẩn xác + **2 biểu đồ động** (Tiến độ & Ngân sách theo nhóm) + 4 thẻ KPI thời gian thực |
| **Xuất dữ liệu & Bảo mật** | Không xuất được file; nối chuỗi trực tiếp vào `innerHTML` gây nguy cơ XSS | Chống XSS bằng `escapeHtml()` + **Xuất CSV chuẩn Excel (UTF-8 BOM)** kèm chống Formula Injection |
| **Chất lượng Ảnh & Kiểm thử** | Lẫn nhiều link ảnh ngoài sai địa danh, lưới 6 thẻ chia 4 cột lệch bố cục, 0 bài test | Chuẩn hóa 36/36 ảnh địa danh thật + fallback ảnh nội bộ, lưới `3×2` cân đối, **11/11 test tự động chạy trên CI** |

---

## 4. Hướng dẫn Trải nghiệm & Chạy Kiểm thử Tại máy

### Cách 1: Dùng thử trực tiếp trên Web (Không cần cài đặt)

- **Trang Khám phá Điểm đến:** https://duynguyen1012.github.io/vietnam-travel-planner/
- **Bảng Điều khiển Lịch trình & Ngân sách:** https://duynguyen1012.github.io/vietnam-travel-planner/planner.html

### Cách 2: Chạy dưới máy cá nhân & Kiểm tra Bộ Test QA (Yêu cầu Node.js 20+)

```bash
git clone https://github.com/duynguyen1012/vietnam-travel-planner.git
cd vietnam-travel-planner

# Chạy toàn bộ 11 bài kiểm thử nghiệp vụ, bảo mật XSS/CSV & toàn vẹn liên kết HTML (~180ms)
npm test

# Khởi động máy chủ tĩnh cục bộ (do trình duyệt yêu cầu giao thức HTTP cho ES Modules)
npx --yes serve . -l 3000
```

Sau đó mở trình duyệt tại địa chỉ `http://localhost:3000`.

---

## 5. Ghi nhận Đóng góp (Credits)

- **Kiến trúc Phiên bản Portfolio `v2.0` (Module nghiệp vụ & ngân sách, Full CRUD, bộ đôi biểu đồ Chart.js, bảo mật XSS/CSV, chuẩn hóa dữ liệu, tài liệu BA Spec & bộ kiểm thử CI):** Thiết kế và phát triển độc lập bởi **Nguyễn Đức Duy** ([@duynguyen1012](https://github.com/duynguyen1012)).
- **Nền tảng Giao diện Môn học Ban đầu (`v1.0`):** Thực hiện cùng nhóm sinh viên *Team Sivi* (Hoàng Bảo Long, Nguyễn Đức Duy, Phan Lê Hải Đăng, Bùi Anh Quân, Đỗ Minh Quân). Kho mã nguồn gốc của nhóm được giữ nguyên vẹn; kho lưu trữ này là phiên bản nâng cấp độc lập phục vụ hồ sơ năng lực kỹ thuật cá nhân.

## Giấy phép

Phát hành theo giấy phép [MIT License](LICENSE).
