# 📊 TỔNG KẾT HIỆN TRẠNG & LỘ TRÌNH TIẾP THEO CHO NHÓM KIỂM THỬ SELENIUM (SWT301)

> Tài liệu này tóm tắt toàn bộ những phần **đã được thiết lập sẵn trong dự án BBCare** và **danh sách việc từng thành viên trong nhóm cần làm tiếp theo** theo đúng chuẩn `HuongDan_automation_RBL.md` (ISTQB CTFL v4.0 + Selenium 4 POM + CSV).

---

## PHẦN 1: HIỆN TẠI DỰ ÁN ĐÃ CÓ NHỮNG GÌ? (ĐÃ HOÀN TẤT KHUNG NỀN TẢNG)

### 1.1. Cấu hình Maven (`pom.xml`)
Đã tích hợp đầy đủ thư viện và plugin chạy báo cáo tự động:
- `selenium-java` (`4.21.0`)
- `webdrivermanager` (`5.7.0`) — Tự động tải ChromeDriver phù hợp với máy mỗi bạn.
- `spring-boot-starter-test` (bao gồm `junit-jupiter` và `junit-jupiter-params` để đọc `@CsvFileSource`).
- `maven-surefire-plugin` & `maven-surefire-report-plugin` (`3.2.5`) — Hỗ trợ xuất báo cáo HTML tại `target/site/surefire-report.html`.

### 1.2. Khung Framework Selenium POM trong `src/test/`
Đã khởi tạo đầy đủ cấu trúc cây thư mục tại `src/test/java/com/bbcare/automation/` và `src/test/resources/`:

```text
src/test/
├── java/com/bbcare/automation/
│   ├── base/
│   │   ├── BaseTest.java                 # [ĐÃ VIẾT XONG] Tự mở/đóng Chrome, đọc config, gắn chụp ảnh khi fail
│   │   └── BasePage.java                 # [ĐÃ VIẾT XONG] Có sẵn waitVisible, click, type, getText (Explicit Wait)
│   ├── utils/
│   │   ├── ConfigReader.java             # [ĐÃ VIẾT XONG] Đọc config.properties & hỗ trợ biến dòng lệnh -Dheadless
│   │   ├── DataGenerator.java            # [ĐÃ VIẾT XONG] Hàm resolve("{RANDOM}") sinh số ngẫu nhiên tránh trùng Email
│   │   └── ScreenshotOnFailure.java      # [ĐÃ VIẾT XONG] Tự động chụp màn hình lưu vào target/screenshots/ khi TC Fail
│   ├── pages/
│   │   ├── components/NavbarComponent.java # [ĐÃ VIẾT SẴN] Chuyển tab Store / Cart và đọc số lượng badge giỏ hàng
│   │   ├── LoginPage.java                # [KHUNG SƯỜN CHO SV1] Đã có mẫu mở trang & login cơ bản
│   │   ├── RegisterPage.java             # [KHUNG SƯỜN CHO SV2] Có sẵn comment gợi ý data-testid để SV2 code tiếp
│   │   ├── StorePage.java                # [KHUNG SƯỜN CHO SV3] Có sẵn comment gợi ý data-testid để SV3 code tiếp
│   │   ├── CartPage.java                 # [KHUNG SƯỜN CHO SV4] Có sẵn comment gợi ý data-testid để SV4 code tiếp
│   │   ├── BookingPage.java              # [KHUNG SƯỜN CHO SV5] Có sẵn comment gợi ý data-testid Đặt ca & Checkout
│   │   └── ProfileAndFeedbackPage.java   # [KHUNG SƯỜN MỞ RỘNG] Cho chức năng Hủy lịch ca trực & Đánh giá / Khiếu nại
│   └── tests/
│       ├── LoginTest.java                # [KHUNG SƯỜN CHO SV1] Đã gắn sẵn @ParameterizedTest + @CsvFileSource
│       ├── RegisterTest.java             # [KHUNG SƯỜN CHO SV2] Đã gắn sẵn @ParameterizedTest + @CsvFileSource
│       ├── SearchTest.java               # [KHUNG SƯỜN CHO SV3] Đã gắn sẵn @ParameterizedTest + @CsvFileSource
│       ├── CartTest.java                 # [KHUNG SƯỜN CHO SV4] Đã gắn sẵn @ParameterizedTest + @CsvFileSource
│       ├── BookingCheckoutTest.java      # [KHUNG SƯỜN CHO SV5] Kiểm thử Mua hàng Checkout & Đặt ca Y tá
│       ├── CancelAppointmentTest.java    # [KHUNG SƯỜN MỞ RỘNG] Kiểm thử Hủy lịch ca trực & Hoàn tiền 70%
│       └── FeedbackTest.java             # [KHUNG SƯỜN MỞ RỘNG] Kiểm thử Đánh giá sao & Gửi khiếu nại dịch vụ
└── resources/
    ├── config.properties                 # [ĐÃ CẤU HÌNH] base.url=http://localhost:8080, timeout=10s, tài khoản mẫu
    └── testdata/
        ├── login_data.csv                # [FILE MẪU SV1] Có sẵn header + 3 dòng mẫu
        ├── register_data.csv             # [FILE MẪU SV2] Có sẵn header + 2 dòng mẫu
        ├── search_data.csv               # [FILE MẪU SV3] Có sẵn header + 2 dòng mẫu
        ├── cart_data.csv                 # [FILE MẪU SV4] Có sẵn header + 2 dòng mẫu
        ├── booking_checkout_data.csv     # [FILE MẪU SV5] Có sẵn header + 2 dòng mẫu (Mua hàng Checkout)
        ├── cancel_appointment_data.csv   # [FILE MẪU HỦY LỊCH] Có sẵn header + 2 dòng mẫu
        └── feedback_data.csv             # [FILE MẪU ĐÁNH GIÁ] Có sẵn header + 2 dòng mẫu
```

### 1.3. Giao diện Web (`src/main/`) & Dữ liệu Seed (`DataInitializer.java`)
1. **Đã gắn 100% thuộc tính `data-testid` ổn định và loại bỏ các hộp thoại `window.alert()` gây chặn Selenium** trên toàn bộ các màn hình:
   - **Trang `/login`:** Đăng nhập, Đăng ký, Quên mật khẩu, Thông báo lỗi/thành công (`auth-alert-message`).
   - **Trang Cửa hàng Y tế (`storePage`):** Ô tìm kiếm (`store-search-input`), các nút lọc danh mục (`store-cat-all`, `store-cat-hohap`...), từng thẻ sản phẩm (`store-card-${id}`), nút Mua/Thuê (`store-btn-buy-${id}`, `store-btn-rent-${id}`), thông báo không tìm thấy (`store-empty-msg`).
   - **Trang Giỏ hàng (`cartPage`):** Khung giỏ hàng trống (`cart-empty-msg`), từng dòng sản phẩm (`cart-item-row-${idx}`), số lượng (`cart-item-qty-${idx}`), nút tăng/giảm (`cart-btn-inc-${idx}`, `cart-btn-dec-${idx}`), nút xóa (`cart-btn-remove-${idx}`), tổng tiền (`cart-total-price`).
   - **Chức năng Mua hàng (`checkoutOrderModal`):** Nút mở (`btn-open-checkout`), Họ tên (`checkout-name-input`), SĐT (`checkout-phone-input`), Địa chỉ (`checkout-address-input`), COD/VietQR (`checkout-pay-cod`, `checkout-pay-bank`), Nút xác nhận (`checkout-submit-btn`), Thông báo lỗi trên DOM (`checkout-error-msg`), Thông báo thành công (`toast-message`).
   - **Chức năng Hủy lịch ca trực (`profilePage` & `cancelApptModal`):** Nút mở Hồ sơ đặt ca (`nav-profile-btn`), Thẻ lịch hẹn (`appt-card-${cleanCode}`), Nút mở popup Hủy ca (`btn-open-cancel-${cleanCode}`), Tiền hoàn 70% (`cancel-refund-amount`), Ngân hàng/STK/Chủ TK (`cancel-bank-select`, `cancel-account-number`, `cancel-account-holder`), Lý do hủy (`cancel-reason-select`), Nút xác nhận hủy (`btn-confirm-cancel`).
   - **Chức năng Đánh giá & Khiếu nại (`feedbackCustomerModal`):** Nút mở đánh giá (`btn-rate-shift-${cleanCode}`, `footer-open-feedback`, `btn-account-open-feedback`), Chọn loại phản ánh (`feedback-category-select`), Chọn 1–5 sao (`star-rating-1`..`5`), Ô nội dung (`feedback-content-input`), Báo lỗi thiếu nội dung (`feedback-error-msg`), Nút gửi (`feedback-submit-btn`) và Toast thành công (`toast-message`).
   - **Luồng Đặt ca Y tá Wizard 5 bước:** Đầy đủ `wz-step-1-indicator`..`5`, `wz-btn-next`, `wz-btn-back`, `wz-error-msg`.
2. **Dữ liệu mẫu chuẩn hóa trong SQL Server (`DataInitializer.java`):**
   - Tài khoản khách hàng hợp lệ: `khachhang@gmail.com` / `BBCare@2026`
   - Tài khoản **chưa kích hoạt** (để test `RULE-LOGIN-05`): `inactive@bbcare.vn` / `BBCare@2026`
   - Tài khoản Admin: `admin@bbcare.vn` / `BBCare@2026`
   - Sản phẩm **hết hàng (`stock = 0`)** (để test `RULE-CART-07`): Mã `p_out_of_stock` (*Nhiệt Kế Hồng Ngoại Điện Tử Omron MC-720*).
   - Độ dài mật khẩu tối thiểu khi đăng ký đã chuẩn hóa thành **≥ 8 ký tự** (để test BVA `7` Fail, `8` Pass).

### 1.4. Các lỗi hệ thống có chủ đích (Known Bugs) được giữ lại để nhóm viết Defect Report (`BM07`)
Để khi chạy `mvn clean test` nhóm có sẵn các Test Case Fail thực tế (chụp ảnh tự động vào `target/screenshots/`) và có chất liệu báo cáo Bug trong `docs/BM07_DefectReport.md`:

| Mã Bug | Module | Nội dung Bug trên hệ thống hiện tại | Thành viên phụ trách báo Bug |
|:---:|---|---|---|
| **BUG-01** | **M1 – Login** | Khi nhập sai Email vs sai Mật khẩu, hệ thống trả về 2 câu thông báo riêng biệt thay vì 1 câu chung `"Email hoặc mật khẩu không chính xác!"` (vi phạm `RULE-LOGIN-02`). | **Thành viên 1** |
| **BUG-02** | **M2 – Register** | Form đăng ký đã chặn mật khẩu `< 8` ký tự nhưng **chưa chặn biên trên `> 32` ký tự** (nhập 33 ký tự vẫn đăng ký thành công — vi phạm `RULE-REG-03`). | **Thành viên 2** |
| **BUG-03** | **M2 – Register** | Trường *Họ và tên* (`reg-name`) chưa chặn ký tự số hoặc ký tự đặc biệt (ví dụ nhập `Nguyen Van 123` vẫn cho phép đăng ký — vi phạm `RULE-REG-05`). | **Thành viên 2** |
| **BUG-04** | **M3 – Search** | Ô tìm kiếm Cửa hàng Y tế chỉ cắt khoảng trắng 2 đầu (`.trim()`) mà chưa gộp khoảng trắng thừa ở giữa từ khóa (ví dụ gõ `"máy    oxy"` sẽ báo không tìm thấy). | **Thành viên 3** |
| **BUG-05** | **M4/M5 – Checkout** | Ở popup Xác nhận đặt hàng (`checkoutOrderModal`), ô Số điện thoại người nhận (`checkout-phone-input`) chỉ kiểm tra không rỗng chứ chưa kiểm tra đúng định dạng 10 chữ số bắt đầu bằng số 0. | **Thành viên 4 / 5** |

### 1.5. Bộ khung tài liệu ISTQB trong `docs/` và `.github/`
Đã tạo sẵn file sườn tại:
- `docs/BM01_TestPlan.md`
- `docs/BM02_BusinessRules.md`
- `docs/BM07_DefectReport.md`
- `docs/BM08_TestSummaryReport.md`
- `docs/BM09_PhanCong.md`
- `.github/pull_request_template.md` và `.github/ISSUE_TEMPLATE/bug_report.md`

---

## PHẦN 2: KIẾN TRÚC TRANG WEB BBCARE (ĐƠN TRANG HAY ĐA TRANG?) & CÁCH XỬ LÝ WAIT TRONG SELENIUM

> **Câu trả lời ngắn gọn (để hiểu khi code và trả lời vấn đáp giảng viên):**
> Dự án BBCare có kiến trúc **Hybrid (Lai giữa Đa trang MPA và Đơn trang SPA)**:
> - **Đa trang (Multi-Page) giữa các cổng vai trò:** Tách riêng trang `/login` (`login.html`), cổng Khách hàng `/` (`index.html`), `/staff`, `/nurse`, `/admin`.
> - **Đơn trang (Single-Page - SPA) bên trong cổng Khách hàng (`index.html`):** Toàn bộ các chức năng **Trang chủ, Cửa hàng Y tế (`#storePage`), Giỏ hàng (`#cartPage`), Đặt ca Y tá (`#serviceDetailPage`), Hồ sơ đặt ca (`#profilePage`)** đều nằm chung trong **1 file `index.html` duy nhất**, chuyển đổi qua lại bằng JavaScript (`navigateTo(...)`) và gọi dữ liệu ngầm qua `fetch()` mà **KHÔNG reload trang** và **KHÔNG đổi URL**.

### Bảng phân loại cách xử lý Wait (`WebDriverWait`) cho từng Module

| Module | Loại thao tác (Reload hay `fetch()` không reload?) | Cách hoạt động thực tế trên BBCare | Cách viết Wait đúng chuẩn trong Selenium |
|:---:|---|---|---|
| **M1 – Login (Khi ĐÚNG)** | **Có gọi `fetch()` + Có chuyển trang (Đổi URL)** | Gọi `fetch('/api/auth/login')`, hiện thông báo thành công rồi sau `700ms` chuyển hướng từ `/login` sang `/?account=true` (hoặc `/staff`, `/nurse`, `/admin`). | Dùng `wait.until(ExpectedConditions.not(ExpectedConditions.urlContains("/login")))` để đợi qua `700ms` cho trình duyệt kịp rời khỏi trang `/login`. |
| **M1 – Login (Khi SAI) & M2 – Register** | **Không reload trang (Dùng `fetch()` tại `/login`)** | Cả tab Đăng nhập và Đăng ký đều nằm chung trong `/login`. Khi bấm submit, JS gọi `fetch('/api/auth/...')` rồi hiển thị thẻ `<div id="authAlert">` lên DOM mà không tải lại trang. | Dùng hàm `waitVisible(alertMessage)` (có sẵn trong `BasePage`) để đợi thông báo `[data-testid='auth-alert-message']` hiện lên DOM rồi mới gọi `.getText()`. |
| **M3 – Search & Store (`storePage`)** | **100% Đơn trang SPA (Không reload, URL giữ nguyên là `/`)** | Khi bấm nút `"CỬA HÀNG Y TẾ"`, hàm `navigateTo('storePage')` chỉ ẩn/hiện thẻ `<div>` ngay trên `index.html` và lọc/render danh sách sản phẩm vào `#storeProductGrid`. | **Tuyệt đối không kiểm tra đổi URL.** Dùng `waitVisible(By.cssSelector("[data-testid='store-search-input']"))` hoặc đợi các thẻ `.store-card-item` / `[data-testid='store-empty-msg']` xuất hiện trên DOM. |
| **M4 – Cart (`cartPage`)** | **100% Đơn trang SPA (Không reload, URL giữ nguyên là `/`)** | Khi bấm thêm vào giỏ hoặc mở tab `"GIỎ HÀNG"`, JS gọi `renderCartPage()` vẽ lại HTML bên trong `#cartContentArea` mà không tải lại trang. | Dùng `waitVisible(...)` đợi các phần tử trong giỏ hàng như `[data-testid='cart-item-qty-0']` hoặc `[data-testid='cart-empty-msg']` xuất hiện trên DOM. |
| **M5 – Checkout / Booking** | **100% Đơn trang SPA (Mở Modal / Chuyển Step + gọi `fetch()`)** | Khi bấm `"XÁC NHẬN ĐẶT HÀNG"` hoặc chuyển bước đặt ca, JS gọi API `fetch()` ngầm và cập nhật thông báo ngay trên giao diện hiện tại. | Dùng `waitVisible(...)` đợi thông báo lỗi `[data-testid='checkout-error-msg']`, `[data-testid='wz-error-msg']` hoặc thông báo `[data-testid='toast-message']` hiện lên DOM. |

> 💡 **Lưu ý quan trọng cho cả nhóm:** Vì `BasePage.java` đã bọc sẵn `WebDriverWait` (10 giây) bên trong các hàm `click(By)`, `type(By, text)`, `getText(By)`, `isDisplayed(By)`, `waitVisible(By)`, nên các thành viên **chỉ cần gọi các hàm của `BasePage`** (không gọi trực tiếp `driver.findElement`) là Selenium sẽ tự động chờ API `fetch()` và DOM render xong!

---

## PHẦN 3: TIẾP THEO CẢ NHÓM CẦN LÀM GÌ? (HƯỚNG DẪN TỪNG BƯỚC)

### Bước 1: Phân công 5 thành viên theo chiều dọc (Mỗi người sở hữu 1 Module)

| Thành viên | Module sở hữu | Việc cần làm trong Code (`src/test/`) | Việc cần làm trong Tài liệu (`docs/`) |
|:---:|---|---|---|
| **Thành viên 1** *(Test Lead)* | **M1 – Đăng nhập** | 1. Hoàn thiện `LoginPage.java`<br>2. Viết logic `assert` cho các nhánh `SUCCESS`, `FAIL`, `REQUIRED` trong `LoginTest.java`<br>3. Bổ sung đủ **≥ 8 dòng** vào `login_data.csv` | Hoàn thiện `BM01_TestPlan.md`, viết `BUG-01` vào `BM07`, tổng hợp `BM08_TestSummaryReport.md` ở tuần cuối |
| **Thành viên 2** *(Framework Owner)* | **M2 – Đăng ký** | 1. Khai báo locator và hàm `register(...)` trong `RegisterPage.java`<br>2. Viết kịch bản kiểm thử dùng `DataGenerator.resolve(email)` trong `RegisterTest.java`<br>3. Bổ sung đủ **≥ 12 dòng** (EP + BVA 7,8,9,32,33 ký tự) vào `register_data.csv` | Viết Business Rules M2 trong `BM02`, báo cáo `BUG-02` & `BUG-03` vào `BM07` |
| **Thành viên 3** *(Doc Owner)* | **M3 – Tìm kiếm & Lọc** | 1. Khai báo locator và hàm tìm kiếm/lọc trong `StorePage.java`<br>2. Viết kịch bản kiểm tra kết quả `FOUND`, `NOT_FOUND`, `SAFE` (XSS/SQLi) trong `SearchTest.java`<br>3. Bổ sung đủ **≥ 8 dòng** vào `search_data.csv` | Gom Test Case của cả nhóm vào file Excel `docs/BM03_TestCases.xlsx` (kèm sheet `BM04 - RTM` và `BM06 - Execution Log`), báo cáo `BUG-04` |
| **Thành viên 4** *(Defect Manager)* | **M4 – Giỏ hàng** | 1. Hoàn thiện các locator và hàm thao tác giỏ hàng trong `CartPage.java`<br>2. Viết kịch bản cộng dồn số lượng, tính tổng tiền, xóa sp, sp hết hàng trong `CartTest.java`<br>3. Bổ sung đủ **≥ 10 dòng** vào `cart_data.csv` | Quản lý GitHub Issues, kiểm tra định dạng các bug report trong `BM07_DefectReport.md` |
| **Thành viên 5** *(CI/QA Reviewer)* | **M5 – Đặt hàng Checkout / Đặt ca** | 1. Hoàn thiện `BookingPage.java` (hoặc Checkout Modal)<br>2. Viết kịch bản kiểm thử đặt hàng / đặt ca y tá trong `BookingCheckoutTest.java`<br>3. Bổ sung dữ liệu vào `booking_checkout_data.csv` | Review Pull Request chéo cho các thành viên, báo cáo `BUG-05` vào `BM07` |

---

### Bước 2: Quy tắc vàng khi code POM (Bắt buộc tuân thủ để không bị trừ điểm)
Khi các thành viên code vào file `*Page.java` và `*Test.java` của mình, **tuyệt đối nhớ 4 quy tắc chấm điểm ở mục 6.2**:
1. **Không dùng `Thread.sleep()`** ở bất kỳ đâu (bị trừ `-0.5đ`). Luôn dùng các hàm `waitVisible()`, `click()`, `type()`, `getText()` đã viết sẵn trong `BasePage`.
2. **Trong `*Page.java` KHÔNG được viết `assertEquals` / `assertTrue`** (bị trừ `-0.5đ`). Class Page chỉ làm nhiệm vụ thao tác UI và trả về `String` / `boolean` / `int`.
3. **Trong `*Test.java` KHÔNG được viết `By.id` / `By.cssSelector` hay `driver.findElement`**. Mọi locator phải để `private final By` bên trong class Page.
4. **Không sửa `expectedMessage` trong file CSV cho khớp với lỗi của web** (bị trừ `-1.0đ`). Nếu web báo khác với Rule chuẩn, cứ để Test Case đó **Fail** để nó tự chụp màn hình vào `target/screenshots/` và lấy ảnh đó viết vào `BM07_DefectReport.md`.

---

### Bước 3: Cách chạy ứng dụng và chạy kiểm thử tự động trên máy của từng thành viên

1. **Khởi động server BBCare trước khi chạy test (Terminal 1):**
   ```bash
   mvn spring-boot:run
   ```
   *(Đảm bảo web đã lên tại `http://localhost:8080`)*

2. **Chạy thử riêng class Test của mình khi đang code (Terminal 2):**
   ```bash
   mvn test -Dtest=LoginTest
   mvn test -Dtest=RegisterTest
   mvn test -Dtest=SearchTest
   mvn test -Dtest=CartTest
   mvn test -Dtest=BookingCheckoutTest
   ```

3. **Chạy toàn bộ Regression Test và xuất báo cáo HTML Surefire (Tuần 3):**
   ```bash
   mvn clean test
   mvn surefire-report:report
   ```
   - File báo cáo HTML sẽ được tạo tại: `target/site/surefire-report.html`
   - Ảnh chụp màn hình các Test Case bị Fail sẽ tự động nằm tại: `target/screenshots/*.png`

