# TÀI LIỆU ĐẶC TẢ USE CASE VÀ LUỒNG DỮ LIỆU HỆ THỐNG (BBCARE)

> **Tài liệu phục vụ thiết kế sơ đồ:** Use Case Diagram, Sơ đồ luồng dữ liệu (DFD), Sơ đồ tuần tự (Sequence Diagram), và Sơ đồ hoạt động (Activity Diagram).

---

## MỤC LỤC
1. [Phần 1: Đặc Tả Use Case Phân Hệ Đặt Lịch Y Tế (Booking)](#phần-1-đặc-tả-use-case-phân-hệ-đặt-lịch-y-tế-booking)
2. [Phần 2: Đặc Tả Use Case Phân Hệ Mua Hàng & Thuê Thiết Bị Y Tế (Shop & Rental)](#phần-2-đặc-tả-use-case-phân-hệ-mua-hàng--thuê-thiết-bị-y-tế-shop--rental)
3. [Phần 3: Vai Trò Cụ Thể Của 4 Tác Nhân Trong Hệ Thống](#phần-3-vai-trò-cụ-thể-của-4-tác-nhân-trong-hệ-thống)
4. [Phần 4: Đường Đi Dữ Liệu Toàn Hệ Thống (Data Flow & System Interaction)](#phần-4-đường-đi-dữ-liệu-toàn-hệ-thống-data-flow--system-interaction)
5. [Phần 5: Sơ Đồ Tuần Tự Tương Tác Giữa Các Actor (Sequence Diagram)](#phần-5-sơ-đồ-tuần-tự-tương-tác-giữa-các-actor-sequence-diagram)

---

# PHẦN 1: ĐẶC TẢ USE CASE PHÂN HỆ ĐẶT LỊCH Y TẾ (BOOKING)

### 👥 Các Actor Tham Gia:
1. **Khách hàng (Customer)**: Người có nhu cầu chăm sóc y tế tại nhà.
2. **Điều dưỡng (Nurse)**: Cán bộ y tế trực tiếp nhận ca và đến nhà thực hiện dịch vụ.
3. **Nhân viên Điều phối (Staff / Dispatcher)**: Giám sát lịch trực, can thiệp phân bổ ca khi cần.
4. **Cổng thanh toán (VNPay / Payment Gateway)**: Actor hệ thống xử lý giao dịch tiền tệ.

### 📌 Danh Sách Use Case Theo Actor:

| Actor | Mã UC | Tên Use Case | Chi tiết nghiệp vụ & Quan hệ |
| :--- | :--- | :--- | :--- |
| **Khách hàng** | **UC-B01** | **Đặt lịch dịch vụ chăm sóc** *(Main UC)* | Bao gồm toàn bộ quy trình đặt ca hẹn từ chọn dịch vụ đến chốt đơn. |
| | UC-B01.1 | *Chọn Dịch vụ & Gói khám* | Chọn loại dịch vụ (vết mổ, mẹ và bé, người già...), số buổi (buổi lẻ / gói tuần / tháng). `<<include>>` vào UC-B01 |
| | UC-B01.2 | *Chọn Thời gian & Địa điểm* | Chọn ngày khám, khung giờ trực (Sáng/Chiều/Tối), nhập địa chỉ và Quận/Huyện. `<<include>>` vào UC-B01 |
| | UC-B01.3 | *Tự chọn Điều dưỡng* | Xem danh sách hồ sơ y tá, số sao, kinh nghiệm $\rightarrow$ Khách tự chỉ định 1 y tá cụ thể. `<<extend>>` vào UC-B01 |
| | UC-B01.4 | *Yêu cầu Ghép ca tự động* | Bấm nút ghép ca ngay $\rightarrow$ Hệ thống tự động phát ca đến các y tá rảnh trong khu vực. `<<extend>>` vào UC-B01 |
| | **UC-B02** | **Theo dõi & Quản lý lịch hẹn** | Xem thông tin chi tiết từng buổi trực, tên điều dưỡng phụ trách từng ngày trong gói. |
| | **UC-B03** | **Hủy ca hẹn** | Khách chủ động hủy ca khi có việc đột xuất (trước giờ trực quy định). |
| **Điều dưỡng** | **UC-N01** | **Đăng ký lịch bận/rảnh cá nhân** | Quản lý lịch cố định tuần trên ma trận 7 ngày x 4 ca trực để hệ thống không ghép ca vào giờ bận. |
| | **UC-N02** | **Xem danh sách ca chờ tiếp nhận** | Cổng y tá hiển thị các ca mới phù hợp với Quận phụ trách và Khung giờ rảnh của y tá. |
| | **UC-N03** | **Tiếp nhận trọn gói ca trực** | Đồng ý nhận tất cả các buổi trực trong gói dịch vụ của khách. |
| | **UC-N04** | **Tiếp nhận ca lẻ theo ngày** | Tích chọn nhận các buổi rảnh (ví dụ chỉ nhận Thứ 2), các buổi còn lại để y tá khác nhận. `<<extend>>` vào UC-N02 |
| | **UC-N05** | **Cập nhật tiến độ ca trực** | Check-in khi đến nhà bệnh nhân, bấm hoàn thành buổi khám và ghi chú kết quả chăm sóc. |
| **Nhân viên Điều phối** | **UC-S01** | **Xem toàn bộ danh sách ca hẹn & Lịch trực** | Bảng tổng quan thời gian thực toàn thành phố, xem ca nào đã có người nhận, ca nào đang chờ. |
| | **UC-S02** | **Gán / Đổi điều dưỡng cho từng buổi lẻ** | Can thiệp thủ công: chỉ định điều dưỡng cho các ca khó hoặc ca gần đến giờ mà chưa có y tá tự nhận. |
| | **UC-S03** | **Can thiệp Hủy / Dời lịch trực** | Xử lý yêu cầu đổi giờ khẩn cấp từ khách hàng hoặc khi điều dưỡng gặp sự cố sức khỏe. |
| **Cổng thanh toán** | **UC-P01** | **Xử lý giao dịch thanh toán đặt cọc / trả trước** | Xử lý thanh toán qua VNPay QR/Thẻ ATM và trả về trạng thái giao dịch (`PAID`). |

---

# PHẦN 2: ĐẶC TẢ USE CASE PHÂN HỆ MUA HÀNG & THUÊ THIẾT BỊ Y TẾ (SHOP & RENTAL)

### 👥 Các Actor Tham Gia:
1. **Khách hàng (Customer)**: Mua vật tư y tế, thuốc hoặc thuê máy y tế về nhà sử dụng.
2. **Nhân viên Bán hàng & Kho (Staff / Inventory)**: Quản lý hàng tồn, duyệt đơn, xuất kho, xử lý hoàn cọc.
3. **Cổng thanh toán (VNPay / Payment Gateway)**: Xử lý giao dịch thanh toán mua hàng hoặc cọc tiền thiết bị.

### 📌 Danh Sách Use Case Theo Actor:

| Actor | Mã UC | Tên Use Case | Chi tiết nghiệp vụ & Quan hệ |
| :--- | :--- | :--- | :--- |
| **Khách hàng** | **UC-E01** | **Tìm kiếm & Xem sản phẩm / thiết bị** | Tìm theo tên, lọc theo danh mục: Thuốc, Vật tư tiêu hao, Máy tạo oxy, Xe lăn, Giường y tế. |
| | **UC-E02** | **Quản lý giỏ hàng** | Thêm sản phẩm, tăng giảm số lượng, xóa khỏi giỏ hàng. |
| | **UC-E03** | **Chọn hình thức Thuê thiết bị (Rental)** | Chọn số ngày/tháng thuê thiết bị y tế $\rightarrow$ Hệ thống tự động tính tiền thuê + tiền đặt cọc. `<<extend>>` vào UC-E05 |
| | **UC-E04** | **Áp dụng mã giảm giá (Voucher)** | Nhập mã coupon để giảm trừ tiền hàng trước khi thanh toán. `<<include>>` vào UC-E05 |
| | **UC-E05** | **Tiến hành Đặt hàng & Thanh toán (Checkout)** *(Main UC)* | Điền địa chỉ giao hàng, chọn COD hoặc thanh toán online qua VNPay. |
| | **UC-E06** | **Tra cứu & Theo dõi đơn hàng** | Xem trạng thái đơn: Chờ xác nhận $\rightarrow$ Đang đóng gói $\rightarrow$ Đang giao $\rightarrow$ Đã nhận. |
| | **UC-E07** | **Yêu cầu trả thiết bị & Nhận hoàn tiền cọc** | Gửi yêu cầu hoàn tất hợp đồng thuê, bàn giao lại máy móc để nhận lại tiền cọc. |
| **Nhân viên Bán hàng / Kho** | **UC-S04** | **Quản lý kho hàng & Danh mục thiết bị** | Cập nhật số lượng tồn kho máy móc, tình trạng thiết bị (sẵn sàng, đang thuê, bảo trì). |
| | **UC-S05** | **Tiếp nhận & Xác nhận đơn hàng** | Kiểm tra thông tin đơn hàng, kiểm tra tính hợp lệ của đơn thuê trước khi đóng gói. |
| | **UC-S06** | **Cập nhật trạng thái giao hàng** | Cập nhật các mốc giao vận: Đang xuất kho $\rightarrow$ Đang giao $\rightarrow$ Đã giao thành công. |
| | **UC-S07** | **Kiểm tra thu hồi thiết bị & Hoàn cọc** | Nhận lại máy từ khách, kiểm tra độ nguyên vẹn $\rightarrow$ Bấm xác nhận hoàn trả tiền cọc cho khách. |
| **Cổng thanh toán** | **UC-P02** | **Xử lý thanh toán tiền đơn hàng & Tiền cọc** | Thu tiền qua VNPay và hỗ trợ luồng đối soát chuyển trả tiền cọc lại tài khoản khách. |

---

# PHẦN 3: VAI TRÒ CỤ THỂ CỦA 4 TÁC NHÂN TRONG HỆ THỐNG

| Actor | Phạm vi quyền hạn thực tế trong hệ thống | Giao diện tương tác chính |
| :--- | :--- | :--- |
| **1. Khách hàng (Customer)** | Khách hàng là người dùng cuối: Đặt lịch khám, chọn y tá, gửi đơn ghép ca, mua sắm vật tư, thanh toán tiền, theo dõi trạng thái ca trực và đơn hàng. | Trang chủ (`/`), Đặt lịch (`booking.html`), Gian hàng (`shop.html`), Hồ sơ cá nhân (`profile.html`). |
| **2. Điều dưỡng (Nurse)** | Nhân sự chuyên môn: Đăng ký lịch bận/rảnh cố định tuần, theo dõi ca trực sắp tới, bấm nhận ca mới (nhận cả gói hoặc nhận từng ngày lẻ), check-in thực hiện nhiệm vụ. | Cổng Điều Dưỡng (`nurse.html` / `nurse.js`). |
| **3. Nhân viên Điều phối / Kho (Staff)** | Nhân sự vận hành trung tâm: Theo dõi toàn bộ ca hẹn, phân bổ y tá cho các ca lẻ chưa có người nhận (`assign-day-nurse`), xử lý đơn mua hàng, xuất nhập kho thiết bị, kiểm định máy móc và duyệt hoàn tiền đặt cọc cho khách. | Cổng Quản Lý Vận Hành (`staff.html` / `portal.js`). |
| **4. Quản trị viên (Admin)** | **Đúng chuẩn theo yêu cầu dự án:** Admin tập trung vào quản lý nền tảng: **(1)** Quản lý tài khoản (khóa/mở hoặc tạo tài khoản mới cho nhân viên/điều dưỡng), **(2)** Quản lý danh mục dịch vụ y tế & quy định bảng giá tiền dịch vụ/sản phẩm, cấu hình chính sách hệ thống. | Cổng Quản Trị Hệ Thống (`admin.html` / `AdminApiController`). |

---

# PHẦN 4: ĐƯỜNG ĐI DỮ LIỆU TOÀN HỆ THỐNG (DATA FLOW & SYSTEM INTERACTION)

### 1. Luồng dữ liệu Đặt ca & Điều phối Y tế (Booking Flow)
1. **Khách hàng phát yêu cầu:** Khách chọn Dịch vụ, Ngày, Giờ, Địa chỉ $\rightarrow$ Frontend gửi `POST /api/appointments`.
2. **Lưu trữ dữ liệu:** Backend lưu ca hẹn vào bảng `appointments` với trạng thái ban đầu là `pending` (nếu ghép tự động thì `nurse_id = null`).
3. **Phát ca & Lọc thông minh:** 
   - Backend quét bảng `nurse_busy_schedules` (Lịch bận y tá) và `appointments` (Ca đã nhận).
   - Ca trực được phát đến Cổng Điều dưỡng (`GET /api/appointments/pending`) của những y tá phụ trách quận đó và đang rảnh đúng khung giờ đó.
4. **Điều dưỡng nhận ca:** Y tá bấm nhận buổi trực $\rightarrow$ Gọi `POST /api/appointments/{id}/confirm-schedule` hoặc `/assign-day-nurse`.
5. **Đồng bộ về Khách hàng:** Hệ thống chuyển trạng thái ca sang `confirmed`. Màn hình khách tự động cập nhật thông tin y tá phụ trách từng ngày.
6. **Can thiệp của Staff (nếu có):** Nếu gần đến giờ trực mà còn buổi lẻ chưa có ai nhận, Staff dùng cổng `staff.html` để gán chỉ định y tá thay thế.

### 2. Luồng dữ liệu Mua hàng & Thuê thiết bị (Shop & Rental Flow)
1. **Khách hàng tạo đơn:** Khách chọn sản phẩm/thiết bị, chọn số ngày thuê + tiền cọc $\rightarrow$ Gửi `POST /api/orders`.
2. **Thanh toán:** Khách chuyển sang cổng VNPay $\rightarrow$ Thanh toán thành công $\rightarrow$ VNPay IPN gọi webhook cập nhật `order.payment_status = 'PAID'`.
3. **Xử lý kho (Staff):** Nhân viên kho nhận thông báo đơn hàng $\rightarrow$ Xuất kho, đổi trạng thái sang `SHIPPED` $\rightarrow$ Giao hàng đến khách.
4. **Thu hồi thiết bị & Hoàn cọc:** Khi hết hạn thuê, Staff nhận lại máy, kiểm tra thiết bị $\rightarrow$ Bấm "Xác nhận hoàn cọc" trên `staff.html` $\rightarrow$ Kích hoạt giao dịch hoàn tiền cọc về tài khoản khách hàng.

### 3. Luồng cấu hình nền tảng (Admin Flow)
1. **Quản lý Dịch vụ & Giá:** Admin tạo/sửa dịch vụ y tế và quy định giá $\rightarrow$ Dữ liệu lưu vào bảng `services` $\rightarrow$ Hiển thị trực tiếp ở Bước 1 trang đặt lịch của Khách hàng.
2. **Quản lý Tài khoản:** Admin tạo tài khoản nhân sự mới cho Staff và Điều dưỡng $\rightarrow$ Cấp mã định danh (ví dụ `DD-0808`, `NV-104`) $\rightarrow$ Nhân viên đăng nhập vào hệ thống làm việc.

---

# PHẦN 5: SƠ ĐỒ TUẦN TỰ TƯƠNG TÁC GIỮA CÁC ACTOR (SEQUENCE DIAGRAM)

Nhóm bạn có thể copy trực tiếp đoạn code Mermaid dưới đây để dán vào công cụ vẽ sơ đồ hoặc xem trực quan:

```mermaid
sequenceDiagram
    autonumber
    actor C as Khách Hàng (Customer)
    actor N as Điều Dưỡng (Nurse)
    actor S as Nhân Viên Vận Hành (Staff)
    actor A as Quản Trị Viên (Admin)
    participant SYS as Hệ Thống BBCare (Backend)
    participant PAY as Cổng VNPay

    %% Admin Flow
    Note over A,SYS: 1. ADMIN CẤU HÌNH HỆ THỐNG BAN ĐẦU
    A->>SYS: Khởi tạo/Khóa tài khoản Staff & Điều dưỡng
    A->>SYS: Cấu hình danh mục dịch vụ y tế & Bảng giá quy định

    %% Booking Flow
    Note over C,SYS: 2. LUỒNG ĐẶT CA CHĂM SÓC Y TẾ
    C->>SYS: Xem dịch vụ, chọn Ngày + Giờ + Địa chỉ
    alt Khách tự chọn Điều dưỡng
        SYS-->>C: Trả về danh sách Y tá rảnh xếp theo độ phù hợp
        C->>SYS: Chọn đích danh 1 Y tá & Xác nhận đặt
    else Khách chọn Ghép ca tự động
        C->>SYS: Gửi yêu cầu ghép ca tự động (status: pending)
        SYS->>N: Bắn ca chờ đến Y tá rảnh trong khu vực
        N->>SYS: Bấm nhận ca (trọn gói hoặc nhận ngày lẻ)
    end
    
    opt Xử lý trường hợp có ngày lẻ chưa có Y tá nhận
        S->>SYS: Staff mở bảng điều phối, gán Y tá cho ngày lẻ
    end
    SYS-->>C: Cập nhật ca 'confirmed' & Hiển thị thông tin Y tá từng buổi
    N->>SYS: Đến nhà chăm sóc -> Hoàn thành ca trực

    %% Shop & Rental Flow
    Note over C,PAY: 3. LUỒNG MUA HÀNG & THUÊ THIẾT BỊ
    C->>SYS: Thêm sản phẩm / Chọn thuê thiết bị (Số ngày thuê + Tiền cọc)
    C->>PAY: Thanh toán tiền đơn hàng & Tiền cọc qua VNPay
    PAY-->>SYS: Báo thanh toán thành công (PAID)
    SYS->>S: Thông báo đơn hàng mới cho Nhân viên kho
    S->>SYS: Đóng gói, xuất kho & Cập nhật 'Đang giao hàng'
    C->>SYS: Nhận hàng / Nhận thiết bị thuê
    
    opt Khi hết hạn thuê thiết bị
        C->>S: Trả lại thiết bị y tế
        S->>SYS: Kiểm tra máy móc đạt chuẩn -> Xác nhận Hoàn tiền cọc
        SYS->>C: Hoàn trả tiền cọc về tài khoản khách hàng
    end
```

