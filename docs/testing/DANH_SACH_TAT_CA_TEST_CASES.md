# TỔNG HỢP DANH SÁCH TẤT CẢ TEST CASES DỰ ÁN KIỂM THỬ TỰ ĐỘNG BBCare

> **Dự án**: BBCare Homecare Automation Testing (Selenium WebDriver + JUnit 5 + POM + Data-Driven Testing)  
> **Tổng số Test Cases**: **50 Test Cases**  
> **Tổng số Test Classes**: **7 Classes**  
> **Thời gian cập nhật**: Tháng 11/2026  

---

## 📊 BẢNG TỔNG HỢP THEO MODULE KIỂM THỬ

| STT | Module | Test Class | File Dữ Liệu CSV | Số lượng TC | Trạng thái |
| :---: | :--- | :--- | :--- | :---: | :---: |
| 1 | **M1: Đăng Nhập** | [`LoginTest.java`](file:///d:/BBCARE_PROJECT/src/test/java/com/bbcare/automation/tests/LoginTest.java) | `login_data.csv` | **8** | Passed 100% |
| 2 | **M2: Đăng Ký Tài Khoản** | [`RegisterTest.java`](file:///d:/BBCARE_PROJECT/src/test/java/com/bbcare/automation/tests/RegisterTest.java) | `register_data.csv` | **12** | Passed 100% |
| 3 | **M3: Tìm Kiếm & Lọc Cửa Hàng** | [`SearchTest.java`](file:///d:/BBCARE_PROJECT/src/test/java/com/bbcare/automation/tests/SearchTest.java) | `search_data.csv` | **9** | Passed 100% |
| 4 | **M4: Giỏ Hàng Thiết Bị Y Tế** | [`CartTest.java`](file:///d:/BBCARE_PROJECT/src/test/java/com/bbcare/automation/tests/CartTest.java) | `cart_data.csv` | **7** | Passed 100% |
| 5 | **M5: Đặt Ca Y Tá (Booking Wizard)** | [`BookingCheckoutTest.java`](file:///d:/BBCARE_PROJECT/src/test/java/com/bbcare/automation/tests/BookingCheckoutTest.java) | `nurse_booking_data.csv` | **3** | Passed 100% |
| 6 | **M5: Thanh Toán Giỏ Hàng (Checkout)** | [`BookingCheckoutTest.java`](file:///d:/BBCARE_PROJECT/src/test/java/com/bbcare/automation/tests/BookingCheckoutTest.java) | `booking_checkout_data.csv` | **5** | Passed 100% |
| 7 | **M6: Hủy Lịch Ca Trực & Hoàn Tiền** | [`CancelAppointmentTest.java`](file:///d:/BBCARE_PROJECT/src/test/java/com/bbcare/automation/tests/CancelAppointmentTest.java) | `cancel_appointment_data.csv` | **3** | Passed 100% |
| 8 | **M7: Đánh Giá Điều Dưỡng Ca Trực Kết Thúc** | [`FeedbackTest.java`](file:///d:/BBCARE_PROJECT/src/test/java/com/bbcare/automation/tests/FeedbackTest.java) | `feedback_data.csv` | **3** | Passed 100% |
| **TỔNG CỘNG** | | | | **50 Test Cases** | **100% Ready** |

---

## 1. MODULE M1: KIỂM THỬ ĐĂNG NHẬP (`LoginTest.java`)
* **Lớp kiểm thử**: [`LoginTest.java`](file:///d:/BBCARE_PROJECT/src/test/java/com/bbcare/automation/tests/LoginTest.java)
* **File dữ liệu**: [`login_data.csv`](file:///d:/BBCARE_PROJECT/src/test/resources/testdata/login_data.csv)
* **Số lượng**: 8 Test Cases

| Mã TC | Tên / Mô tả kịch bản | Dữ liệu đầu vào (Email / Password) | Loại Test | Kết quả mong đợi |
| :--- | :--- | :--- | :---: | :--- |
| **TC-LOGIN-001** | Đăng nhập tài khoản Khách hàng hợp lệ | `khachhang@gmail.com` / `BBCare@2026` | Positive | Rời khỏi `/login`, chuyển về trang chủ có session khách hàng |
| **TC-LOGIN-002** | Đăng nhập tài khoản Quản trị viên (Admin) | `admin@bbcare.vn` / `BBCare@2026` | Positive | Rời khỏi `/login`, chuyển hướng sang Cổng Quản Trị `/admin` |
| **TC-LOGIN-003** | Đăng nhập tài khoản Nhân viên điều phối | `ha.nguyen@bbcare.vn` / `BBCare@2026` | Positive | Rời khỏi `/login`, chuyển hướng sang Cổng Nhân Viên `/staff` |
| **TC-LOGIN-004** | Nhập sai mật khẩu | `khachhang@gmail.com` / `Wrong@123` | Negative | Hiển thị thông báo lỗi: *"Mật khẩu không chính xác. Vui lòng kiểm tra lại!"* |
| **TC-LOGIN-005** | Nhập Email không tồn tại trong CSDL | `notexist999@gmail.com` / `BBCare@2026` | Negative | Hiển thị thông báo lỗi: *"Tài khoản hoặc số điện thoại không tồn tại trong hệ thống BBCare!"* |
| **TC-LOGIN-006** | Đăng nhập tài khoản chưa kích hoạt | `inactive@bbcare.vn` / `BBCare@2026` | Negative | Hiển thị thông báo lỗi: *"Tài khoản chưa được kích hoạt"* |
| **TC-LOGIN-007** | Bỏ trống ô Email / Tên đăng nhập | `[Trống]` / `BBCare@2026` | Validation | Không cho submit, giữ nguyên trang `/login` (HTML5 required) |
| **TC-LOGIN-008** | Bỏ trống ô Mật khẩu | `khachhang@gmail.com` / `[Trống]` | Validation | Không cho submit, giữ nguyên trang `/login` (HTML5 required) |

---

## 2. MODULE M2: KIỂM THỬ ĐĂNG KÝ TÀI KHOẢN (`RegisterTest.java`)
* **Lớp kiểm thử**: [`RegisterTest.java`](file:///d:/BBCARE_PROJECT/src/test/java/com/bbcare/automation/tests/RegisterTest.java)
* **File dữ liệu**: [`register_data.csv`](file:///d:/BBCARE_PROJECT/src/test/resources/testdata/register_data.csv)
* **Số lượng**: 12 Test Cases

| Mã TC | Tên / Mô tả kịch bản | Dữ liệu đầu vào (Email, Password, Name, Phone, Addr) | Loại Test | Kết quả mong đợi |
| :--- | :--- | :--- | :---: | :--- |
| **TC-REG-001** | Đăng ký tài khoản hợp lệ chuẩn | `user{RANDOM}@gmail.com`, `BBCare@123`, `Nguyễn Văn An`, `0905123456`, `123 Lê Duẩn Đà Nẵng` | Positive | Hiển thị thông báo *"Đăng ký tài khoản thành công"* |
| **TC-REG-002** | Đăng ký tài khoản với họ tên nữ | `user{RANDOM}@gmail.com`, `Abcd@123`, `Trần Thị Bình`, `0912345678`, `45 Điện Biên Phủ Đà Nẵng` | Positive | Hiển thị thông báo *"Đăng ký tài khoản thành công"* |
| **TC-REG-003** | Mật khẩu ngắn dưới 8 ký tự | `user{RANDOM}@gmail.com`, `Abc@123` (7 ký tự) | Negative | Báo lỗi: *"Mật khẩu phải có ít nhất 8 ký tự!"* |
| **TC-REG-004** | Mật khẩu đủ chuẩn 9 ký tự | `user{RANDOM}@gmail.com`, `Abcd@1234` (9 ký tự) | Positive | Hiển thị thông báo *"Đăng ký tài khoản thành công"* |
| **TC-REG-005** | Số điện thoại thiếu số (9 số) | `090512345` (9 chữ số) | Negative | Báo lỗi: *"Số điện thoại phải gồm 10 số và bắt đầu bằng số 0!"* |
| **TC-REG-006** | Số điện thoại thừa số (11 số) | `09051234567` (11 chữ số) | Negative | Báo lỗi: *"Số điện thoại phải gồm 10 số và bắt đầu bằng số 0!"* |
| **TC-REG-007** | Số điện thoại không bắt đầu bằng số 0 | `8490512345` (bắt đầu bằng 84) | Negative | Báo lỗi: *"Số điện thoại phải gồm 10 số và bắt đầu bằng số 0!"* |
| **TC-REG-008** | Email đã tồn tại trong CSDL | `khachhang@gmail.com` | Negative | Báo lỗi: *"Email này đã được sử dụng. Vui lòng chọn email khác hoặc đăng nhập!"* |
| **TC-REG-009** | Mật khẩu vượt quá 32 ký tự | Mật khẩu 33 ký tự | Negative | Báo lỗi: *"Mật khẩu không được vượt quá 32 ký tự!"* |
| **TC-REG-010** | Họ và tên chứa chữ số | Họ tên: `Nguyen Van 123` | Negative | Báo lỗi: *"Họ và tên chỉ được chứa chữ cái!"* |
| **TC-REG-011** | Bỏ trống ô Email | Email: `[Trống]` | Validation | Form chặn submit (HTML5 validation required) |
| **TC-REG-012** | Bỏ trống ô Địa chỉ | Địa chỉ: `[Trống]` | Validation | Form chặn submit (HTML5 validation required) |

---

## 3. MODULE M3: TÌM KIẾM & LỌC CỬA HÀNG Y TẾ (`SearchTest.java`)
* **Lớp kiểm thử**: [`SearchTest.java`](file:///d:/BBCARE_PROJECT/src/test/java/com/bbcare/automation/tests/SearchTest.java)
* **File dữ liệu**: [`search_data.csv`](file:///d:/BBCARE_PROJECT/src/test/resources/testdata/search_data.csv)
* **Số lượng**: 9 Test Cases

| Mã TC | Tên / Mô tả kịch bản | Từ khóa tìm kiếm | Danh mục (Category) | Kết quả mong đợi |
| :--- | :--- | :--- | :--- | :--- |
| **TC-SEARCH-001** | Tìm kiếm từ khóa chữ thường | `oxy` | Tất cả (`all`) | Tìm thấy $\ge 1$ sản phẩm chứa từ khóa oxy |
| **TC-SEARCH-002** | Tìm kiếm từ khóa chữ HOA (Case-insensitive) | `OXY` | Tất cả (`all`) | Tìm thấy $\ge 1$ sản phẩm chứa từ khóa oxy |
| **TC-SEARCH-003** | Tìm kiếm kết hợp theo danh mục | `xe lăn` | Hỗ trợ di chuyển (`dichuyen`) | Tìm thấy sản phẩm xe lăn đúng danh mục |
| **TC-SEARCH-004** | Lọc theo danh mục Hô hấp | `[Trống]` | Thiết bị hô hấp (`hohap`) | Danh sách chỉ hiện các máy hỗ trợ thở / oxy |
| **TC-SEARCH-005** | Lọc theo danh mục TPCN | `[Trống]` | Thực phẩm chức năng (`tpcn`) | Danh sách chỉ hiện TPCN |
| **TC-SEARCH-006** | Tìm từ khóa không tồn tại | `zzzxxyy999` | Tất cả (`all`) | Hiển thị thông báo *"Không tìm thấy thiết bị y tế phù hợp"*, số lượng = 0 |
| **TC-SEARCH-007** | Kiểm thử an toàn mã độc XSS | `<script>alert(1)</script>` | Tất cả (`all`) | Xử lý an toàn, không sinh pop-up mã độc, báo không tìm thấy |
| **TC-SEARCH-008** | Kiểm thử an toàn chèn câu lệnh SQLi | `' OR 1=1 --` | Tất cả (`all`) | Xử lý an toàn, không lỗi server, báo không tìm thấy |
| **TC-SEARCH-009** | Từ khóa chứa nhiều khoảng trắng thừa | `máy    oxy` | Tất cả (`all`) | Tự động chuẩn hóa khoảng trắng và tìm thấy sản phẩm |

---

## 4. MODULE M4: GIỎ HÀNG THIẾT BỊ Y TẾ (`CartTest.java`)
* **Lớp kiểm thử**: [`CartTest.java`](file:///d:/BBCARE_PROJECT/src/test/java/com/bbcare/automation/tests/CartTest.java)
* **File dữ liệu**: [`cart_data.csv`](file:///d:/BBCARE_PROJECT/src/test/resources/testdata/cart_data.csv)
* **Số lượng**: 7 Test Cases

| Mã TC | Tên / Mô tả kịch bản | Mã Sản Phẩm | Loại mua (Action) | Số lần click | SL Mong đợi | Kết quả kiểm chứng |
| :--- | :--- | :--- | :---: | :---: | :---: | :--- |
| **TC-CART-001** | Thêm 1 sản phẩm Mua mới vào giỏ | `p_cpap_bipap` | Mua (`buy`) | 1 | 1 | Số lượng trong giỏ = 1, Badge Navbar = 1 |
| **TC-CART-002** | Bấm Mua 2 lần để cộng dồn số lượng | `p_cpap_bipap` | Mua (`buy`) | 2 | 2 | Số lượng trong giỏ tự cộng dồn = 2 |
| **TC-CART-003** | Thêm sản phẩm theo hình thức Thuê | `p_cpap_bipap` | Thuê (`rent`) | 1 | 1 | Hiển thị dòng sản phẩm dịch vụ thuê |
| **TC-CART-004** | Thêm nhiều lần sản phẩm Xe lăn | `p_wheelchair` | Mua (`buy`) | 3 | 3 | Số lượng trong giỏ = 3, Badge Navbar = 3 |
| **TC-CART-005** | Thêm TPCN vào giỏ hàng | `p_tpcn1` | Mua (`buy`) | 2 | 2 | Số lượng trong giỏ = 2, Badge Navbar = 2 |
| **TC-CART-006** | Xóa sản phẩm khỏi giỏ hàng | `p_cpap_bipap` | Xóa (`REMOVE`) | 1 | 0 | Giỏ hàng trống, Badge Navbar hiển thị về 0 |
| **TC-CART-007** | Kiểm tra sản phẩm đã hết hàng | `p_out_of_stock` | Mua (`buy`) | 1 | 0 | Nút mua bị vô hiệu hóa (disabled), hiển thị chữ *"Hết Hàng"* |

---

## 5. MODULE M5: ĐẶT CA Y TÁ 5 BƯỚC & THANH TOÁN (`BookingCheckoutTest.java`)
* **Lớp kiểm thử**: [`BookingCheckoutTest.java`](file:///d:/BBCARE_PROJECT/src/test/java/com/bbcare/automation/tests/BookingCheckoutTest.java)
* **File dữ liệu 1**: [`nurse_booking_data.csv`](file:///d:/BBCARE_PROJECT/src/test/resources/testdata/nurse_booking_data.csv) (3 Test Cases)
* **File dữ liệu 2**: [`booking_checkout_data.csv`](file:///d:/BBCARE_PROJECT/src/test/resources/testdata/booking_checkout_data.csv) (5 Test Cases)
* **Tổng số lượng**: **8 Test Cases**

### A. Quy Trình Đặt Ca Y Tá Trọn Vẹn 5 Bước (Booking Wizard)
*Quy trình thực tế*: Đăng nhập $\rightarrow$ B1: Nhu cầu dịch vụ & Bệnh án $\rightarrow$ B2: Chọn khung giờ & Ngày trên sổ lịch $\rightarrow$ B3: Chọn Điều dưỡng phụ trách $\rightarrow$ B4: Trao đổi chat & Y tá mở cổng `/nurse` bấm "Gửi & Chốt ca" $\rightarrow$ B5: Chọn thanh toán & Hoàn tất.

| Mã TC | Dịch vụ (Skill) | Người bệnh | Tuổi | Khung giờ (Shift) | Y tá phụ trách | Thanh toán | Kết quả mong đợi |
| :--- | :--- | :--- | :---: | :--- | :--- | :---: | :--- |
| **TC-BOOK-001** | Thay băng & Vết thương (`thay_bang`) | Nguyễn Văn An | 70 | Ca Sáng 5h (`CA_5H`) | ĐD. Nguyễn Thị Ánh Hồng (`hong`) | VIETQR | Hoàn tất Bước 5, tiêu đề *"Đặt Ca Thành Công!"*, sinh mã `#BK-...` |
| **TC-BOOK-002** | Hỗ trợ thở oxy (`ho_tro_oxy`) | Trần Thị Bích | 65 | Ca Chiều 5h (`CA_5H_2`) | ĐD. Nguyễn Văn Minh (`minh`) | COD | Hoàn tất Bước 5, tiêu đề *"Đặt Ca Thành Công!"*, sinh mã `#BK-...` |
| **TC-BOOK-003** | `[Bỏ trống không chọn]` | Nguyễn Văn An | 70 | Ca Sáng 5h (`CA_5H`) | ĐD. Nguyễn Thị Ánh Hồng (`hong`) | VIETQR | Bị chặn tại Bước 1, báo lỗi: *"Vui lòng chọn ít nhất 1 nhu cầu dịch vụ y tế cho người bệnh."* |

### B. Quy Trình Thanh Toán Giỏ Hàng Thiết Bị Y Tế (Checkout Modal)
*Quy trình*: Thêm sản phẩm $\rightarrow$ Mở giỏ hàng $\rightarrow$ Bấm "Đặt Hàng Ngay" $\rightarrow$ Điền thông tin người nhận $\rightarrow$ Bấm Xác nhận.

| Mã TC | Người nhận hàng | Số điện thoại | Địa chỉ giao hàng | Loại Test | Kết quả mong đợi |
| :--- | :--- | :--- | :--- | :---: | :--- |
| **TC-CHECKOUT-001** | Nguyễn Văn An | `0908786168` | Lô 02 Hoàng Trung Thông Đà Nẵng | Positive | Toast hiển thị đặt hàng *"THÀNH CÔNG"* |
| **TC-CHECKOUT-002** | `[Trống]` | `0908786168` | Lô 02 Hoàng Trung Thông Đà Nẵng | Negative | Báo lỗi modal: *"Vui lòng nhập Họ và tên người nhận hàng!"* |
| **TC-CHECKOUT-003** | Nguyễn Văn An | `[Trống]` | Lô 02 Hoàng Trung Thông Đà Nẵng | Negative | Báo lỗi modal: *"Vui lòng nhập Số điện thoại nhận hàng!"* |
| **TC-CHECKOUT-004** | Nguyễn Văn An | `0908786168` | `[Trống]` | Negative | Báo lỗi modal: *"Vui lòng nhập Địa chỉ giao hàng tận nơi!"* |
| **TC-CHECKOUT-005** | Nguyễn Văn An | `123` | Lô 02 Hoàng Trung Thông Đà Nẵng | Negative | Báo lỗi modal: *"Số điện thoại phải gồm 10 số và bắt đầu bằng số 0!"* |

---

## 6. MODULE M6: HỦY LỊCH CA TRỰC & HOÀN TIỀN 70% (`CancelAppointmentTest.java`)
* **Lớp kiểm thử**: [`CancelAppointmentTest.java`](file:///d:/BBCARE_PROJECT/src/test/java/com/bbcare/automation/tests/CancelAppointmentTest.java)
* **File dữ liệu**: [`cancel_appointment_data.csv`](file:///d:/BBCARE_PROJECT/src/test/resources/testdata/cancel_appointment_data.csv)
* **Số lượng**: 3 Test Cases

| Mã TC | Mã ca trực | Ngân hàng hoàn tiền | Số tài khoản | Chủ tài khoản | Lý do hủy | Kết quả mong đợi |
| :--- | :--- | :---: | :---: | :--- | :--- | :--- |
| **TC-CANCEL-001** | `#BK-9650` | VCB | `[Trống]` | `[Trống]` | Đổi giờ (`doi_gio`) | Người dùng đổi ý bấm *"Giữ lại ca"* $\rightarrow$ Modal đóng, ca trực không bị hủy |
| **TC-CANCEL-002** | `#BK-9650` | Quân Đội (`MB`) | `0908786168` | NGUYEN VAN AN | Đột xuất (`thay_doi_dot_xuat`) | Bấm *"Xác nhận hủy lịch"* $\rightarrow$ Toast báo: *"Đã hủy ca [#BK-9650] thành công. Tiền hoàn 70%..."* |
| **TC-CANCEL-003** | `#BK-8825` | Techcombank (`TCB`) | `1903456789` | LE GIA HUY | Bệnh nhân khỏi (`khoi_benh`) | Bấm *"Xác nhận hủy lịch"* $\rightarrow$ Toast báo: *"Đã hủy ca [#BK-8825] thành công. Tiền hoàn 70%..."* |

---

## 7. MODULE M7: ĐÁNH GIÁ ĐIỀU DƯỠNG CA TRỰC ĐÃ KẾT THÚC (`FeedbackTest.java`)
* **Lớp kiểm thử**: [`FeedbackTest.java`](file:///d:/BBCARE_PROJECT/src/test/java/com/bbcare/automation/tests/FeedbackTest.java)
* **File dữ liệu**: [`feedback_data.csv`](file:///d:/BBCARE_PROJECT/src/test/resources/testdata/feedback_data.csv)
* **Số lượng**: 3 Test Cases

| Mã TC | Phân loại đánh giá | Số sao | Người gửi & SĐT | Nội dung đánh giá / nhận xét | Kết quả mong đợi |
| :--- | :--- | :---: | :--- | :--- | :--- |
| **TC-FB-001** | Khen ngợi điều dưỡng | ⭐⭐⭐⭐⭐ (5) | Nguyễn Văn An (`0908786168`) | *"Điều dưỡng chăm sóc rất tận tình và chu đáo!"* | Toast thông báo *"Đã gửi đánh giá"*; Mở lại mục *Ca trực đã kết thúc* thấy hiển thị nội dung nhận xét |
| **TC-FB-002** | Góp ý dịch vụ | ⭐⭐⭐⭐ (4) | Nguyễn Văn An (`0908786168`) | *"Điều dưỡng đúng giờ và theo dõi sinh hiệu kỹ lưỡng."* | Toast thông báo *"Đã gửi đánh giá"*; Mở lại mục *Ca trực đã kết thúc* thấy hiển thị nội dung nhận xét |
| **TC-FB-003** | Khiếu nại giờ giấc | ⭐⭐ (2) | Nguyễn Văn An (`0908786168`) | `[Bỏ trống nội dung]` | Hiển thị khung cảnh báo lỗi: *"Vui lòng nhập nội dung đánh giá hoặc góp ý của bạn!"* |

---

## 🚀 HƯỚNG DẪN CHẠY KIỂM THỬ BẰNG MAVEN CLI

Có thể chạy trực tiếp từng module hoặc toàn bộ test suite từ terminal / command prompt:

### Chạy từng Module riêng biệt:
```powershell
# 1. Chạy Module M1: Đăng nhập
mvn test -Dtest=LoginTest

# 2. Chạy Module M2: Đăng ký
mvn test -Dtest=RegisterTest

# 3. Chạy Module M3: Tìm kiếm & Lọc
mvn test -Dtest=SearchTest

# 4. Chạy Module M4: Giỏ hàng
mvn test -Dtest=CartTest

# 5. Chạy Module M5: Đặt ca Y tá & Thanh toán Checkout
mvn test -Dtest=BookingCheckoutTest

# 6. Chạy Module M6: Hủy lịch ca trực & Hoàn tiền
mvn test -Dtest=CancelAppointmentTest

# 7. Chạy Module M7: Đánh giá điều dưỡng ca kết thúc
mvn test -Dtest=FeedbackTest
```

### Chạy toàn bộ 50 Test Cases:
```powershell
mvn test
```
*(Cơ chế `ensureServerStarted()` trong `BaseTest.java` sẽ tự động khởi động server Spring Boot ngầm nếu server chưa chạy trước đó).*

