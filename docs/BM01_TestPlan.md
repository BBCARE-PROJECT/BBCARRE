# BM01 – TEST PLAN (KẾ HOẠCH KIỂM THỬ RÚT GỌN)
> **Dự án:** BBCare Homecare Automation Testing | **Môn:** SWT301 — Fall 2026

| Mục | Nội dung |
|-----|---------|
| **1. Test Plan ID** | `TP-BBCARE-G<số>-v1.0` |
| **2. Mục tiêu** | Tự động hóa kiểm thử chức năng 5 module chính (M1–M5) của nền tảng y tế BBCare Homecare |
| **3. Test items (SUT)** | Ứng dụng Web BBCare Homecare (Spring Boot + Thymeleaf + SQL Server) tại `http://localhost:8080` |
| **4. Features to be tested** | M1 Đăng nhập (`/login`), M2 Đăng ký (`/login`), M3 Tìm kiếm & Lọc Cửa hàng Y tế (`storePage`), M4 Giỏ hàng (`cartPage`), M5 Đặt hàng Checkout / Đặt ca Y tá |
| **5. Features not to be tested** | Thanh toán ngân hàng VietQR thật, gửi email SMTP ngoài, hiệu năng (Performance), đa trình duyệt ngoài Chrome |
| **6. Approach** | Black-box (EP, BVA, Decision Table, State Transition, Error Guessing); Selenium 4 POM; Data-driven bằng JUnit 5 `@CsvFileSource` |
| **7. Entry criteria** | SUT khởi động thành công tại `http://localhost:8080`; SQL Server đã tự động seed dữ liệu qua `DataInitializer`; Business Rules (BM02) đã hoàn tất |
| **8. Exit criteria** | 100% TC độ ưu tiên High được thực thi; Pass rate ≥ 85% (các TC Fail đều có Defect Report BM07 kèm ảnh chụp màn hình) |
| **9. Suspension/Resumption** | Tạm dừng nếu server `localhost:8080` ngừng hoạt động hoặc kết nối SQL Server bị gián đoạn |
| **10. Test deliverables** | Bộ tài liệu `BM01` → `BM09`, source code trong `src/test/`, báo cáo HTML Surefire (`target/site/surefire-report.html`) |
| **11. Environment** | Windows 10/11, Google Chrome (bản mới nhất), JDK 21, Maven, Selenium 4.21.0, JUnit 5.10.2 |
| **12. Roles & Schedule** | Xem chi tiết trong `docs/BM09_PhanCong.md` |

## Bảng quản lý rủi ro dự án (Project Risks)
| ID | Rủi ro | Xác suất | Ảnh hưởng | Biện pháp giảm thiểu |
|----|--------|---------|----------|----------------------|
| R1 | Locator thay đổi hoặc trùng lặp | Thấp | Cao | Sử dụng thuộc tính chuẩn `data-testid` đã gắn trên toàn bộ các trang và dùng Explicit Wait trong `BasePage` |
| R2 | Dữ liệu đăng ký bị trùng sau mỗi lần chạy test | Cao | Trung bình | Sử dụng `DataGenerator.resolve()` thay thế `{RANDOM}` bằng timestamp trong CSV |
| R3 | Xung đột code (Merge conflict) khi làm nhóm | Trung bình | Cao | Mỗi thành viên làm trên 1 class Page, 1 class Test và 1 file CSV riêng; chỉ Framework Owner sửa `BaseTest`/`BasePage` |

