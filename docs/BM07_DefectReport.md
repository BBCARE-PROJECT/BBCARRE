# BM07 – DEFECT REPORT (BÁO CÁO LỖI PHẦN MỀM THEO ISTQB CTFL 5.5)
> Ghi nhận các lỗi thực tế của hệ thống (SUT) phát hiện được khi chạy bộ kiểm thử tự động Selenium.

---

### Defect 01 (Mẫu cho Module M1 – Login)
- **Defect ID:** `BUG-01`
- **Title:** `[Login] Hệ thống tiết lộ thông tin tài khoản tồn tại hay không khi đăng nhập sai (vi phạm RULE-LOGIN-02)`
- **Reporter / Date:** Thành viên 1 / `...`
- **Module / BR / TC:** `M1 Login` / `RULE-LOGIN-02` / `TC-LOGIN-002`
- **Environment:** Chrome, Windows 11, JDK 21, `http://localhost:8080/login`
- **Severity:** `Minor` | **Priority:** `Medium` | **Status:** `New`
- **Pre-condition:** Tài khoản `khachhang@gmail.com` đã tồn tại trong DB.
- **Steps to reproduce:**
  1. Mở trang `http://localhost:8080/login`
  2. Nhập email `khachhang@gmail.com` và mật khẩu sai `Wrong@123`
  3. Bấm nút "ĐĂNG NHẬP HỆ THỐNG"
- **Expected result:** Hiển thị thông báo chung `"Email hoặc mật khẩu không chính xác!"` (không tiết lộ trường nào sai).
- **Actual result:** Hiển thị `"Mật khẩu không chính xác. Vui lòng kiểm tra lại!"` (và khi nhập email không tồn tại thì báo `"Tài khoản hoặc số điện thoại không tồn tại..."`).
- **Evidence:** `target/screenshots/TC-LOGIN-002_....png`
- **Automated test:** `LoginTest#testLoginDataDriven`

---

### Defect 02 (Mẫu cho Module M2 – Register)
- **Defect ID:** `BUG-02`
- **Title:** `[Register] Không giới hạn độ dài tối đa 32 ký tự cho trường Mật khẩu và cho phép nhập chữ số vào Họ tên`
- **Reporter / Date:** Thành viên 2 / `...`
- **Module / BR / TC:** `M2 Register` / `RULE-REG-03, RULE-REG-05` / `TC-REG-...`
- **Severity:** `Major` | **Priority:** `High` | **Status:** `New`
- *(Thành viên 2 điền chi tiết Steps, Expected, Actual và ảnh chụp màn hình sau khi chạy test)*

---

### Defect 03 (Mẫu cho Module M3 – Search)
- **Defect ID:** `BUG-03`
- **Title:** `[Search] Không chuẩn hóa khoảng trắng thừa ở giữa từ khóa khi tìm kiếm thiết bị y tế`
- **Reporter / Date:** Thành viên 3 / `...`
- **Module / BR / TC:** `M3 Search` / `RULE-SEARCH-01` / `TC-SEARCH-...`
- **Severity:** `Minor` | **Priority:** `Low` | **Status:** `New`
- *(Thành viên 3 điền chi tiết Steps, Expected, Actual và ảnh chụp màn hình sau khi chạy test)*

---

### Defect 04 (Mẫu cho Module M4/M5 – Cart & Checkout)
- **Defect ID:** `BUG-04`
- **Title:** `[Checkout] Form xác nhận đặt hàng không kiểm tra định dạng Số điện thoại 10 số bắt đầu bằng 0`
- **Reporter / Date:** Thành viên 4 / 5 / `...`
- **Module / BR / TC:** `M4/M5 Cart & Checkout` / `RULE-CHECKOUT-01` / `TC-CHECKOUT-002`
- **Severity:** `Major` | **Priority:** `High` | **Status:** `New`
- *(Thành viên 4/5 điền chi tiết Steps, Expected, Actual và ảnh chụp màn hình sau khi chạy test)*

