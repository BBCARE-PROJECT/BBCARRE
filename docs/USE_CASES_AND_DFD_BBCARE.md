# HỆ THỐNG CHĂM SÓC Y TẾ TẠI NHÀ BBCARE
## TÀI LIỆU USE CASE (4 ACTORS) & DATA FLOW DIAGRAM (DFD) ĐỔI LỊCH / HỦY LỊCH

---

## PHẦN 1: TỔNG HỢP USE CASE THEO 4 ACTORS

Hệ thống gồm 4 Actors chính:
1. **Khách hàng (Customer / Patient / Family)**
2. **Điều dưỡng viên (Nurse)**
3. **Nhân viên Điều phối / Vận hành (Staff / Dispatcher)**
4. **Quản trị viên Hệ thống (Admin / Manager)**

---

### 1. Actor: KHÁCH HÀNG (CUSTOMER)

| STT | Mã Use Case | Tên Use Case | Mô tả chi tiết |
|---|---|---|---|
| 1 | **UC-CUS-01** | Đăng ký & Đăng nhập | Đăng nhập bằng Email / SĐT / Mật khẩu hoặc OTP. Phân tách hồ sơ khách hàng riêng biệt. |
| 2 | **UC-CUS-02** | Xem & Tìm kiếm Dịch vụ y tế | Xem danh mục dịch vụ: Thay băng, cắt chỉ, tiêm truyền, chăm sóc mẹ & bé, chăm sóc người già/hậu phẫu. |
| 3 | **UC-CUS-03** | Đặt ca y tế (Quy trình 5 bước) | <br>- **Bước 1**: Nhập thông tin bệnh nhân, địa chỉ, số điện thoại, tình trạng bệnh.<br>- **Bước 2**: Chọn số buổi (gói 1 buổi / nhiều buổi), chọn ngày và khung giờ.<br>- **Bước 3**: Chọn phương thức tìm điều dưỡng (Ghép tự động hoặc Tự chọn theo danh sách). Hệ thống lọc loại trừ điều dưỡng đã trùng lịch.<br>- **Bước 4**: Trao đổi trực tiếp (Chat Real-time) và chờ Điều dưỡng xem xét nhận ca. (Nếu ĐD từ chối -> Quay về B3 chọn ĐD khác).<br>- **Bước 5**: Chốt ca, chọn phương thức thanh toán (VNPay / Chuyển khoản QR / Tiền mặt) và xác nhận thành công. |
| 4 | **UC-CUS-04** | Mua & Thuê thiết bị y tế | Xem kho vật tư/thiết bị (máy tạo oxy, máy đo huyết áp, giường y tế,...). Đặt mua hoặc thuê theo ngày/tuần, thanh toán tiền cọc. |
| 5 | **UC-CUS-05** | Quản lý Sổ Lịch / Nhật Ký Chăm Sóc | Xem lịch trực trực quan theo dạng Lịch tháng (Calendar) & Lịch ngày. Xem thông tin điều dưỡng phụ trách, giờ giấc, nhật ký sinh hiệu. |
| 6 | **UC-CUS-06** | **Yêu cầu Đổi Giờ / Đổi Ngày Trực (1 buổi)** | Đổi ngày hoặc khung giờ cho 1 buổi cụ thể. Gửi thông báo đến Điều dưỡng phụ trách để xác nhận hoặc từ chối. |
| 7 | **UC-CUS-07** | **Yêu cầu Đổi Lịch Toàn Bộ Gói (Multi-shifts)** | Dời lịch bắt đầu hoặc lùi đồng loạt tất cả các buổi còn lại trong gói nhiều buổi. |
| 8 | **UC-CUS-08** | **Yêu cầu Đổi Điều Dưỡng Khác** | Yêu cầu đổi nhân sự điều dưỡng cho ca trực nhưng vẫn giữ nguyên lịch và khung giờ khám (chuyển sang Staff hỗ trợ gán ĐD mới). |
| 9 | **UC-CUS-09** | **Hủy Ca & Yêu cầu Hoàn Tiền (1 buổi)** | Chọn hủy 1 ca lẻ. Điền lý do hủy, nhập thông tin tài khoản ngân hàng nhận tiền hoàn. Hệ thống tính toán % hoàn tiền theo chính sách (100% hoặc 70%). |
| 10 | **UC-CUS-10** | **Hủy Toàn Bộ Gói Dịch Vụ** | Chọn hủy toàn bộ gói dịch vụ. Tính tiền hoàn dựa trên các buổi chưa thực hiện và % phí dịch vụ theo quy định. |
| 11 | **UC-CUS-11** | Theo dõi Tiến độ Hoàn Tiền | Theo dõi trạng thái hoàn tiền (Chờ xử lý, Đã hoàn tiền qua ngân hàng, Bị từ chối). |
| 12 | **UC-CUS-12** | Đánh giá & Phản hồi Ca trực | Đánh giá sao (1 - 5 sao), nhận xét về thái độ và chuyên môn của điều dưỡng sau khi hoàn thành ca trực. |
| 13 | **UC-CUS-13** | Quản lý Hồ sơ & Y bạ Gia đình | Cập nhật hồ sơ bệnh nhân, tiền sử bệnh, thông tin liên hệ khẩn cấp. |

---

### 2. Actor: ĐIỀU DƯỠNG (NURSE)

| STT | Mã Use Case | Tên Use Case | Mô tả chi tiết |
|---|---|---|---|
| 1 | **UC-NUR-01** | Đăng nhập Cổng Điều dưỡng | Đăng nhập tài khoản điều dưỡng chuyên môn. |
| 2 | **UC-NUR-02** | Xem Tổng quan Lịch trực (Timetable) | Xem Thời khóa biểu trực tuần (Sáng/Chiều/Tối/Khuya), lịch theo ngày, hiển thị trạng thái Rảnh/Bận/Có ca trực. |
| 3 | **UC-NUR-03** | Đăng ký Lịch Rảnh / Khóa Lịch Bận | Khóa các khung giờ bận cá nhân theo tuần để hệ thống không tự động điều phối hoặc khách không chọn nhầm. |
| 4 | **UC-NUR-04** | Tiếp nhận Yêu cầu Đặt ca Mới (Real-time Popup) | Nhận thông báo Popup ca hẹn mới. Xem chi tiết bệnh nhân, địa chỉ, tình trạng, số buổi, ngày giờ. |
| 5 | **UC-NUR-05** | **Xác nhận Nhận Ca (Chốt ca trực)** | Bấm **"Nhận & Chốt ca trực ngay"** để tiếp nhận ca trực. Hệ thống cập nhật trạng thái `confirmed`, đưa vào Thời khóa biểu của ĐD và Sổ Lịch của Khách. |
| 6 | **UC-NUR-06** | **Từ chối Nhận Ca** | Bấm **"Từ chối"**, chọn/nhập lý do từ chối (bận việc đột xuất, ngoài khu vực,...). Hệ thống hủy gán, gửi thông báo popup cho khách hàng và đưa khách về Bước 3 chọn điều dưỡng khác. |
| 7 | **UC-NUR-07** | Chat trao đổi với Khách hàng | Nhắn tin trực tiếp với khách hàng trước khi nhận ca hoặc để hướng dẫn chuẩn bị dụng cụ y tế, xác nhận đường đi. |
| 8 | **UC-NUR-08** | **Xử lý Yêu cầu Đổi Giờ Trực từ Khách** | Khi khách gửi yêu cầu đổi giờ/đổi ngày: Xem popup thông báo -> Bấm **"Đồng ý đổi giờ"** (cập nhật lịch mới) hoặc **"Bận / Từ chối"** (giữ nguyên lịch cũ hoặc chuyển Staff điều phối). |
| 9 | **UC-NUR-09** | Check-in / Bắt đầu & Kết thúc Ca trực | Cập nhật trạng thái ca: Bắt đầu di chuyển -> Đang thực hiện -> Hoàn thành ca trực. |
| 10 | **UC-NUR-10** | Cập nhật Chỉ số Sinh hiệu (Vitals) & Y bạ | Nhập Huyết áp, Nhịp tim, SpO2, Nhiệt độ, Đường huyết, hình ảnh vết thương và ghi chú chăm sóc sau ca trực. |
| 11 | **UC-NUR-11** | Xem Lịch sử Ca khám & Thu nhập | Xem danh sách các ca đã hoàn thành, tổng thu nhập / hoa hồng theo tháng. |

---

### 3. Actor: NHÂN VIÊN ĐIỀU PHỐI / VẬN HÀNH (STAFF / DISPATCHER)

| STT | Mã Use Case | Tên Use Case | Mô tả chi tiết |
|---|---|---|---|
| 1 | **UC-STF-01** | Đăng nhập Cổng Nhân viên | Đăng nhập quyền Staff / Dispatcher. |
| 2 | **UC-STF-02** | Giám sát Tổng quan Vận hành Ca trực | Bảng Kanban / Bảng danh sách theo dõi trạng thái tất cả các ca trực trên địa bàn (Chờ nhận, Đã nhận, Đang trực, Hoàn thành, Sự cố). |
| 3 | **UC-STF-03** | Điều phối & Gán Điều dưỡng Thủ công | Gán điều dưỡng cho các ca đặt tự động hoặc các ca khách yêu cầu đổi điều dưỡng khác. Kiểm tra trùng lịch trực quan. |
| 4 | **UC-STF-04** | **Xử lý Khách Yêu cầu Đổi Giờ / Đổi Ca** | Hỗ trợ can thiệp đổi ngày, dời ca, đổi khung giờ khi khách hàng và điều dưỡng không tự thỏa thuận được. |
| 5 | **UC-STF-05** | **Tiếp nhận & Duyệt Yêu cầu Hủy Ca** | Xem danh sách ca khách yêu cầu hủy. Kiểm tra thời gian báo trước (trước 24h hay sát giờ) để áp dụng chính sách hoàn tiền 100% hay 70%. |
| 6 | **UC-STF-06** | **Xác nhận Hoàn Tiền (Refund Processing)** | Xem thông tin số tiền hoàn, ngân hàng thụ hưởng, STK, tên chủ tài khoản -> Bấm xác nhận hoàn tất hoàn tiền sau khi kế toán/ngân hàng chuyển khoản thành công. |
| 7 | **UC-STF-07** | Quản lý Đơn Thuê & Mua Thiết bị Y tế | Duyệt đơn mua/thuê thiết bị, bàn giao thiết bị cho kỹ thuật viên giao đến nhà khách, tiếp nhận thu hồi thiết bị thuê và hoàn trả cọc. |
| 8 | **UC-STF-08** | Tiếp nhận & Xử lý Khiếu nại / Góp ý | Xem đánh giá xấu, cuộc gọi SOS hoặc sự cố ca trực để liên hệ can thiệp hỗ trợ khẩn cấp. |

---

### 4. Actor: QUẢN TRỊ VIÊN HỆ THỐNG (ADMIN)

| STT | Mã Use Case | Tên Use Case | Mô tả chi tiết |
|---|---|---|---|
| 1 | **UC-ADM-01** | Quản lý Người dùng & Phân quyền | Quản lý tài khoản Khách hàng, Điều dưỡng, Nhân viên điều phối, Quản trị viên (Khóa, mở khóa, reset pass, phân quyền). |
| 2 | **UC-ADM-02** | Quản lý Hồ sơ & Chứng chỉ Điều dưỡng | Duyệt hồ sơ điều dưỡng mới đăng ký: Bằng cấp, chứng chỉ hành nghề y tế, chuyên khoa, số năm kinh nghiệm. |
| 3 | **UC-ADM-03** | Quản lý Dịch vụ & Bảng giá Y tế | Thêm/sửa/xóa gói dịch vụ y tế, cấu hình đơn giá theo ca lẻ, giá theo gói nhiều buổi, cấu hình kỹ thuật y tế bổ sung. |
| 4 | **UC-ADM-04** | Quản lý Kho Dược phẩm & Thiết bị Y tế | Thêm/sửa/xóa sản phẩm, cấu hình giá bán, giá thuê theo ngày, số lượng tồn kho, giá cọc thiết bị. |
| 5 | **UC-ADM-05** | Quản lý Chính sách Hủy Ca & Hoàn tiền | Cấu hình quy tắc hoàn tiền (% hoàn trước 24h, % hoàn sát giờ, phí phạt hủy gói). |
| 6 | **UC-ADM-06** | Thống kê Báo cáo & Doanh thu | Xem biểu đồ doanh thu theo dịch vụ, doanh thu bán/cho thuê thiết bị, tỷ lệ hủy ca, năng suất điều dưỡng. |
| 7 | **UC-ADM-07** | Quản lý Cấu hình Hệ thống & Nhật ký (Audit Logs) | Cấu hình cổng thanh toán VNPay, SMS OTP, Email, xem nhật ký truy cập và hoạt động hệ thống. |

---

## PHẦN 2: SƠ ĐỒ USE CASE TỔNG THỂ (MERMAID)

```mermaid
flowchart LR
  subgraph KhachHang["Khách Hàng (Customer)"]
    direction TB
    C1["UC-CUS-03: Đặt ca trực (5 bước)"]
    C2["UC-CUS-05: Quản lý Sổ Lịch / Nhật Ký"]
    C3["UC-CUS-06: Đổi giờ / Đổi ngày ca trực"]
    C4["UC-CUS-08: Đổi Điều Dưỡng khác"]
    C5["UC-CUS-09: Hủy Ca & Hoàn tiền"]
    C6["UC-CUS-04: Mua / Thuê thiết bị y tế"]
    C7["UC-CUS-12: Đánh giá & Phản hồi"]
  end

  subgraph DieuDuong["Điều Dưỡng (Nurse)"]
    direction TB
    N1["UC-NUR-02: Xem Thời khóa biểu tuần"]
    N2["UC-NUR-03: Đăng ký lịch Rảnh / Bận"]
    N3["UC-NUR-05: Chốt nhận ca trực"]
    N4["UC-NUR-06: Từ chối ca trực"]
    N5["UC-NUR-08: Đồng ý / Từ chối đổi giờ"]
    N6["UC-NUR-10: Nhập Sinh hiệu & Nhật ký"]
  end

  subgraph NhanVien["Staff / Điều Phối (Dispatcher)"]
    direction TB
    S1["UC-STF-02: Giám sát bảng điều phối ca"]
    S2["UC-STF-03: Điều phối / Gán ĐD thủ công"]
    S3["UC-STF-05: Duyệt yêu cầu Hủy ca"]
    S4["UC-STF-06: Xác nhận hoàn tiền (Bank)"]
    S5["UC-STF-07: Xử lý kho thiết bị & cọc"]
  end

  subgraph QuanTri["Admin (Quản Trị Viên)"]
    direction TB
    A1["UC-ADM-01: Quản trị User & Quyền"]
    A2["UC-ADM-02: Duyệt CCHN Điều dưỡng"]
    A3["UC-ADM-03: Quản lý Dịch vụ & Đơn giá"]
    A4["UC-ADM-05: Cấu hình quy tắc hoàn tiền"]
    A5["UC-ADM-06: Báo cáo Doanh thu & Thống kê"]
  end

  C1 -.->|"Tạo ca hẹn chờ duyệt"| N3
  C3 -.->|"Gửi yêu cầu đổi lịch"| N5
  C4 -.->|"Cần gán ĐD mới"| S2
  C5 -.->|"Tạo đơn hủy ca"| S3
  S3 -->|"Thực hiện"| S4
  N3 -->|"Cập nhật lịch"| C2
  N6 -->|"Hiển thị kết quả"| C2
```

---

## PHẦN 3: DATA FLOW DIAGRAM (DFD) CHO LUỒNG ĐỔI LỊCH & HỦY LỊCH

### 1. DFD Mức 0 (Context Diagram - Sơ đồ Ngữ cảnh)

```mermaid
flowchart TD
  subgraph OutsideEntities["Các Thực Thể Bên Ngoài (External Entities)"]
    KH["Khách Hàng (Customer)"]
    DD["Điều Dưỡng (Nurse)"]
    NV["Nhân Viên / Staff"]
    NH["Hệ Thống Ngân Hàng / Ví"]
  end

  SYS["HỆ THỐNG BBCare<br>(Phân Hệ Quản Lý Đổi Lịch, Hủy Lịch & Hoàn Tiền)"]

  %% Khách hàng luồng dữ liệu
  KH -->|"1. Yêu cầu đổi ngày/giờ ca trực<br>2. Yêu cầu hủy ca + TT Ngân hàng hoàn tiền"| SYS
  SYS -->|"3. Thông báo kết quả đổi lịch<br>4. Trạng thái & Biên lai hoàn tiền"| KH

  %% Điều dưỡng luồng dữ liệu
  SYS -->|"5. Thông báo yêu cầu đổi giờ ca trực"| DD
  DD -->|"6. Quyết định (Đồng ý đổi / Từ chối đổi)"| SYS

  %% Nhân viên luồng dữ liệu
  SYS -->|"7. Danh sách ca hủy & yêu cầu hoàn tiền"| NV
  NV -->|"8. Lệnh xác nhận hoàn tiền đã chuyển khoản"| SYS

  %% Ngân hàng
  NV -->|"9. Lệnh chuyển khoản hoàn tiền"| NH
  NH -->|"10. Báo Có tiền hoàn"| KH
```

---

### 2. DFD Mức 1: Phân Rã Chi Tiết Luồng Đổi Lịch & Hủy Lịch

Hệ sinh thái dữ liệu bao gồm 3 kho dữ liệu chính:
- **`D1: Lịch Hẹn & Ca Trực (Appointments Store)`**
- **`D2: Yêu Cầu Đổi Lịch (Shift Change Requests)`**
- **`D3: Yêu Cầu Hủy & Hoàn Tiền (Refunds Store)`**

```mermaid
flowchart TD
  %% Khách thể
  CUS["Khách Hàng"]
  NUR["Điều Dưỡng"]
  STF["Nhân Viên / Staff"]

  %% Kho dữ liệu
  D1[("D1: CSDL Ca Trực (Appointments)")]
  D2[("D2: CSDL Đổi Giờ (Shift Changes)")]
  D3[("D3: CSDL Hủy & Hoàn Tiền (Refunds)")]

  %% Các tiến trình
  subgraph TienTrinhDoiLich["TIẾN TRÌNH 1.0: ĐỔI LỊCH CA TRỰC"]
    P11["1.1 Tiếp nhận Yêu cầu Đổi ngày/giờ"]
    P12["1.2 Kiểm tra Trùng lịch Điều dưỡng"]
    P13["1.3 Gửi Thông báo đến Điều Dưỡng"]
    P14["1.4 Xử lý Quyết định của Điều dưỡng"]
    P15["1.5 Cập nhật Lịch trực Mới"]
  end

  subgraph TienTrinhHuyLich["TIẾN TRÌNH 2.0: HỦY LỊCH & HOÀN TIỀN"]
    P21["2.1 Tiếp nhận Yêu cầu Hủy Ca (1 buổi hoặc Cả gói)"]
    P22["2.2 Tính toán % Hoàn tiền theo Quy định"]
    P23["2.3 Ghi nhận Yêu cầu Hủy & Khóa Ca"]
    P24["2.4 Staff Thẩm định & Duyệt Hoàn Tiền"]
    P25["2.5 Cập nhật Trạng thái & Thông báo Khách hàng"]
  end

  %% Luồng Đổi Lịch
  CUS -->|"Mã ca, Ngày/Giờ mới đề xuất"| P11
  P11 --> P12
  P12 <-->|"Đọc lịch hiện tại của ĐD"| D1
  P12 -->|"Tạo bản ghi yêu cầu đổi"| D2
  D2 --> P13
  P13 -->|"Popup Yêu cầu Đổi Giờ Mới"| NUR
  NUR -->|"Đồng ý / Từ chối"| P14
  P14 -->|"Cập nhật kết quả"| D2
  P14 -->|"Nếu Đồng ý: Cập nhật ca"| P15
  P15 -->|"Ghi đè ngày/giờ mới"| D1
  P15 -->|"Cập nhật Sổ Lịch"| CUS

  %% Luồng Hủy Lịch
  CUS -->|"Mã ca, Lý do hủy, STK/Ngân hàng"| P21
  P21 --> P22
  P22 <-->|"Kiểm tra thời gian ca vs hiện tại"| D1
  P22 -->|"Số tiền hoàn (70% hoặc 100%)"| P23
  P23 -->|"Cập nhật status = cancelled"| D1
  P23 -->|"Tạo đơn hoàn tiền (status: pending)"| D3
  D3 -->|"Hiển thị tab Hủy Ca & Hoàn Tiền"| STF
  STF -->|"Bấm 'Xác nhận hoàn tiền'"| P24
  P24 -->|"Cập nhật status: completed"| D3
  P24 --> P25
  P25 -->|"Thông báo đã hoàn tất tiền vào tài khoản"| CUS
```

---

### 3. Sơ đồ Tuần Tự (Sequence Diagram) Luồng Nghiệp Vụ Thực Tế

#### A. Luồng Đổi Giờ Trực (Customer $\rightarrow$ Nurse $\rightarrow$ System)
```mermaid
sequenceDiagram
  autonumber
  actor KH as Khách Hàng
  participant FE as Web Khách Hàng
  participant BE as Backend API / CSDL
  participant ND as Web Điều Dưỡng
  actor DD as Điều Dưỡng

  KH->>FE: Bấm "Đổi Buổi Này" trên Sổ Lịch
  FE->>KH: Mở Popup chọn Ngày mới & Khung giờ mới
  KH->>FE: Chọn ngày, giờ và bấm "Gửi yêu cầu đổi lịch"
  FE->>BE: POST /api/appointments/{id}/reschedule-request
  BE->>BE: Lưu yêu cầu đổi giờ vào CSDL & Cập nhật storage event
  BE-->>ND: Kích hoạt Popup thông báo "Yêu cầu đổi giờ trực mới #BK-xxxx"
  ND->>DD: Hiển thị banner cam + Nút "Đồng ý đổi giờ" / "Bận / Từ chối"
  alt Điều dưỡng Đồng ý
    DD->>ND: Bấm "Đồng ý đổi giờ"
    ND->>BE: POST /api/appointments/{id}/reschedule-confirm (accept=true)
    BE->>BE: Cập nhật ngày giờ mới vào bảng Appointments
    BE-->>FE: Thông báo "Điều dưỡng đã đồng ý đổi lịch"
    FE->>KH: Cập nhật ngày giờ mới trên Sổ Lịch & Cuốn lịch tháng
  else Điều dưỡng Bận / Từ chối
    DD->>ND: Bấm "Bận / Từ chối"
    ND->>BE: POST /api/appointments/{id}/reschedule-confirm (accept=false)
    BE-->>FE: Thông báo "Điều dưỡng bận, giữ nguyên lịch cũ hoặc đổi ĐD khác"
    FE->>KH: Hiển thị thông báo để khách chọn giữ lịch hoặc đổi điều dưỡng
  end
```

#### B. Luồng Hủy Ca & Hoàn Tiền (Customer $\rightarrow$ Staff $\rightarrow$ Bank)
```mermaid
sequenceDiagram
  autonumber
  actor KH as Khách Hàng
  participant FE as Web Khách Hàng
  participant BE as Backend API / CSDL
  participant ST as Web Staff
  actor NV as Staff / Điều Phối
  participant NH as Ngân Hàng

  KH->>FE: Bấm "Hủy Buổi Này" hoặc "Hủy Toàn Bộ Gói"
  FE->>KH: Mở Popup: Cảnh báo chính sách hoàn tiền (70% - 100%) + Form nhập STK, Tên Ngân Hàng, Tên Chủ TK, Lý do hủy
  KH->>FE: Điền thông tin ngân hàng & Bấm "Xác nhận Hủy Ca"
  FE->>BE: POST /api/appointments/{id}/cancel (Lý do + Thông tin Bank + Số tiền hoàn)
  BE->>BE: 1. Đổi trạng thái ca hẹn thành "cancelled" (giải phóng lịch cho ĐD)<br/>2. Ghi bản ghi vào bảng Refund Requests (trạng thái: Chờ hoàn tiền)
  BE-->>FE: Trả kết quả thành công, ca lập tức biến mất khỏi Sổ Lịch
  FE->>KH: Thông báo "Đã gửi yêu cầu hủy ca và đang chờ kế toán hoàn tiền"
  
  BE-->>ST: Hiển thị đơn hủy mới trong Tab "Hủy Ca & Hoàn Tiền"
  NV->>ST: Kiểm tra mã đơn, số tiền hoàn, ngân hàng thụ hưởng
  NV->>NH: Thực hiện lệnh chuyển khoản hoàn tiền qua App Ngân hàng
  NV->>ST: Bấm "Xác nhận hoàn tiền" trên giao diện Staff
  ST->>BE: POST /api/refunds/{id}/confirm
  BE->>BE: Cập nhật trạng thái hoàn tiền = "completed"
  BE-->>FE: Cập nhật trạng thái trong Lịch sử giao dịch của Khách
```

---

## PHẦN 4: MA TRẬN PHÂN QUYỀN TRUY CẬP (RACI / CRUD MATRIX)

| Thực thể / Tính năng | Khách Hàng (Customer) | Điều Dưỡng (Nurse) | Nhân Viên (Staff) | Quản Trị (Admin) |
|---|:---:|:---:|:---:|:---:|
| **Đặt ca trực y tế** | C, R, U | R (nhận ca) | C, R, U | Full |
| **Hủy ca trực & Hoàn tiền** | C, R (yêu cầu) | R (xem ca bị hủy) | R, U (duyệt hoàn) | Full |
| **Đổi giờ / Dời ngày trực** | C, R, U (đề xuất) | R, U (duyệt/từ chối) | R, U (can thiệp) | Full |
| **Đổi Điều dưỡng phụ trách** | C, R (yêu cầu) | R | C, R, U (gán ĐD mới) | Full |
| **Nhập chỉ số sinh hiệu y bạ** | R | C, R, U (nhập sau ca) | R | Full |
| **Lịch rảnh / bận điều dưỡng** | R (chỉ xem lúc đặt) | C, R, U (tự đăng ký) | R, U | Full |
| **Quản trị dịch vụ, đơn giá** | R | R | R | C, R, U, D |
| **Kho vật tư & Thiết bị y tế** | R (mua/thuê) | R | R, U (xuất/nhập kho) | C, R, U, D |

*(Ghi chú: **C**: Create, **R**: Read, **U**: Update, **D**: Delete)*

