# TÀI LIỆU SƠ ĐỒ TUẦN TỰ (SEQUENCE DIAGRAM) CHO LUỒNG ĐẶT LỊCH HẸN (BOOKING APPOINTMENT)

Tài liệu này được thiết kế theo đúng chuẩn sơ đồ mẫu kỹ thuật:
- **Phân tách các lớp đối tượng theo chuẩn kiến trúc (Layered Architecture):**
  1. `Actor`: **Customer** (Khách hàng)
  2. `UI/Frontend`: **Website Interface** (Giao diện đặt ca 5 bước)
  3. `Controller Layer`: **AppointmentApiController**
  4. `Service Layer`: **AppointmentService** & **NurseService**
  5. `Repository Layer`: **AppointmentRepository**, **NurseRepository**, **UserRepository**
  6. `Database`: **SQL Server (bbcare_db)**
  7. `Actor phụ / Thông báo`: **Nurse / Live Dispatch System**
- **Đầy đủ các khối rẽ nhánh điều kiện `alt - else`:**
  - `[Invalid Input]` (Dữ liệu bệnh nhân/ngày giờ không hợp lệ) vs `[Valid Input]`
  - `[Nurse Busy / Conflicted]` (Trùng lịch điều dưỡng đã có ca) vs `[Nurse Available]`
  - `[Nurse Confirmed]` (Điều dưỡng nhận ca) vs `[Nurse Rejected]` (Điều dưỡng từ chối ca)
- **Đánh số thứ tự các bước (Autonumbering)** rõ ràng để nhóm vẽ lại trên Visual Paradigm, StarUML, Draw.io, PlantUML hoặc Lucidchart.

---

## 1. CÁC ĐỐI TƯỢNG (PARTICIPANTS) TRONG SƠ ĐỒ

| Tên hiển thị trên sơ đồ | Loại đối tượng | Vai trò / Nhiệm vụ trong hệ thống |
|---|---|---|
| **Customer** | Actor | Khách hàng thao tác đặt ca chăm sóc y tế tại nhà. |
| **Website Interface** | Boundary / UI | Giao diện web 5 bước (`booking.html` / `booking.js`). |
| **AppointmentApiController** | Controller | Tiếp nhận các request HTTP REST API (`/api/appointments/*`). |
| **AppointmentService** | Service | Xử lý logic nghiệp vụ đặt ca, kiểm tra trùng lịch, tính tiền, gán trạng thái. |
| **NurseService** | Service | Lấy danh sách điều dưỡng rảnh, kiểm tra thời khóa biểu điều dưỡng. |
| **AppointmentRepository** | Repository | Tương tác bảng `appointments` qua Spring Data JPA. |
| **NurseRepository** | Repository | Tương tác bảng `nurses` và `nurse_busy_schedules`. |
| **Database (SQL Server)** | Database | Lưu trữ dữ liệu thực tế (`bbcare_db`). |
| **Nurse (Portal)** | External / Actor | Điều dưỡng viên nhận thông báo và bấm Nhận/Từ chối ca trực. |

---

## 2. SƠ ĐỒ TUẦN TỰ (SEQUENCE DIAGRAM - PLANTUML CODE)

Nhóm có thể copy toàn bộ đoạn mã bên dưới dán vào trang web [PlantText](https://www.planttext.com/) hoặc Visual Studio Code (PlantUML plugin) để xuất ra file ảnh PNG / PDF độ nét cao:

```plantuml
@startuml
autonumber
skinparam style strictuml
skinparam SequenceMessageAlignment center
skinparam BoxPadding 10
skinparam ParticipantPadding 10

title Sequence Diagram: Booking Appointment Process (BBCare System)

actor "Customer" as Cus
participant "Website Interface" as UI
participant "AppointmentApiController" as Controller
participant "AppointmentService" as AptService
participant "NurseService" as NurseService
participant "AppointmentRepository" as AptRepo
participant "NurseRepository" as NurseRepo
database "Database (SQL Server)" as DB
actor "Nurse (Portal)" as Nurse

== BƯỚC 1 & 2: NHẬP THÔNG TIN BỆNH NHÂN & CHỌN KHUNG GIỜ LỊCH HẸN ==
Cus -> UI: 1. Điền thông tin bệnh nhân, chọn dịch vụ & ngày giờ khám
UI -> Controller: 2. POST /api/appointments/validate (patientInfo, dates, slot)
Controller -> AptService: 3. validateBookingInfo(payload)

alt [Invalid Input: Thiếu thông tin hoặc số điện thoại không hợp lệ]
    AptService --> Controller: 4. Throw IllegalArgumentException("Thông tin không hợp lệ")
    Controller --> UI: 5. 400 Bad Request (Error response)
    UI --> Cus: 6. Hiển thị thông báo lỗi trên form
else [Valid Input]
    AptService --> Controller: 7. Validation Success
    Controller --> UI: 8. 200 OK (Validated)
    UI --> Cus: 9. Chuyển sang Bước 3: Chọn Điều Dưỡng
end

== BƯỚC 3: KIỂM TRA LỊCH RẢNH & XUNG ĐỘT ĐIỀU DƯỠNG ==
Cus -> UI: 10. Chọn điều dưỡng (hoặc chọn Ghép tự động)
UI -> Controller: 11. GET /api/nurses/available?dates=...&slot=...
Controller -> NurseService: 12. getAvailableNurses(dates, slot)
NurseService -> NurseRepo: 13. findBusySchedules(slot, dayOfWeek)
NurseRepo -> DB: 14. SELECT * FROM nurse_busy_schedules
DB --> NurseRepo: 15. Return busy schedules
NurseRepo --> NurseService: 16. Return busy list

NurseService -> AptRepo: 17. findConflictingAppointments(dates, slot)
AptRepo -> DB: 18. SELECT * FROM appointments WHERE dates IN (...) AND slot = ...
DB --> AptRepo: 19. Return confirmed appointments
AptRepo --> NurseService: 20. Return conflicting list

NurseService --> Controller: 21. Danh sách điều dưỡng rảnh phù hợp
Controller --> UI: 22. 200 OK (Available nurses list)
UI --> Cus: 23. Hiển thị danh sách điều dưỡng không bị trùng lịch

== BƯỚC 4: TẠO CA HẸN TẠM & TRAO ĐỔI VỚI ĐIỀU DƯỠNG ==
Cus -> UI: 24. Bấm "Đặt ca y tá & Trao đổi lịch"
UI -> Controller: 25. POST /api/appointments (bookingData, status="pending")
Controller -> AptService: 26. createPendingAppointment(bookingData)

AptService -> AptService: 27. checkAppointmentConflict(patientPhone, nurseId, dates, slot)
alt [Conflict Detected: Điều dưỡng đã bị trùng lịch vừa phát sinh]
    AptService --> Controller: 28. Throw IllegalArgumentException("Trùng lịch điều dưỡng")
    Controller --> UI: 29. 409 Conflict / Error message
    UI --> Cus: 30. Hiển thị cảnh báo: "Điều dưỡng đã bận khung giờ này, vui lòng chọn lại"
else [No Conflict: Lịch trống]
    AptService -> AptRepo: 31. save(Appointment entity)
    AptRepo -> DB: 32. INSERT INTO appointments (code, status="pending", ...)
    DB --> AptRepo: 33. Saved Appointment
    AptRepo --> AptService: 34. Return saved entity
    AptService --> Controller: 35. AppointmentDTO (id, code, status="pending")
    Controller --> UI: 36. 201 Created (appointmentId, code)

    UI ->> Nurse: 37. Kích hoạt Popup "Yêu cầu đặt ca trực mới" (Real-time storage/SSE)
    UI --> Cus: 38. Mở màn hình Trao đổi trực tiếp (Bước 4)

    alt [Nurse Rejected: Điều dưỡng bấm Từ Chối]
        Nurse -> Controller: 39. POST /api/appointments/{id}/assign (nurseId="rejected", reason)
        Controller -> AptService: 40. assignOrUpdateAppointment(id, "rejected", reason)
        AptService -> AptRepo: 41. update status="rejected", nurse_id=NULL
        AptRepo -> DB: 42. UPDATE appointments SET status='rejected', nurse_id=NULL WHERE id=...
        DB --> AptRepo: 43. Updated
        AptRepo --> AptService: 44. Success
        AptService --> Controller: 45. Response rejected
        Controller -->> UI: 46. Thông báo ca bị từ chối
        UI --> Cus: 47. Bật Popup "ĐIỀU DƯỠNG ĐÃ TỪ CHỐI" & Đưa về Bước 3 chọn ĐD khác
    else [Nurse Confirmed: Điều dưỡng bấm Nhận & Chốt Ca]
        Nurse -> Controller: 48. POST /api/appointments/{id}/assign (nurseId, nurseNotes, officialConfirm=true)
        Controller -> AptService: 49. assignOrUpdateAppointment(id, nurseId, notes, "confirmed")
        AptService -> AptRepo: 50. update status="confirmed"
        AptRepo -> DB: 51. UPDATE appointments SET status='confirmed' WHERE id=...
        DB --> AptRepo: 52. Updated
        AptRepo --> AptService: 53. Success
        AptService --> Controller: 54. 200 OK (Confirmed)
        Controller -->> UI: 55. Real-time Event: Điều dưỡng đã xác nhận nhận ca

        == BƯỚC 5: XÁC NHẬN THANH TOÁN & HOÀN TẤT ĐẶT CA ==
        UI --> Cus: 56. Tự động chuyển sang Bước 5 (Thanh toán & Hoàn tất)
        Cus -> UI: 57. Chọn hình thức thanh toán (Tiền mặt / Chuyển khoản QR / VNPay)
        UI -> Controller: 58. POST /api/appointments/{id}/finalize-payment (paymentMethod)
        Controller -> AptService: 59. finalizeBooking(id, paymentMethod)
        AptService -> AptRepo: 60. save finalized info
        AptRepo -> DB: 61. UPDATE appointments SET payment_status='PAID' / 'PENDING_CASH'
        DB --> AptRepo: 62. Saved
        AptRepo --> AptService: 63. Return finalized appointment
        AptService --> Controller: 64. Finalized Appointment details
        Controller --> UI: 65. 200 OK (Success result)
        UI --> Cus: 66. Hiển thị màn hình "Đặt ca thành công" + Cập nhật Sổ Lịch Chăm Sóc
    end
end

@enduml
```

---

## 3. SƠ ĐỒ DẠNG MERMAID (XEM TRỰC TIẾP TRÊN MARKDOWN / GITHUB)

```mermaid
sequenceDiagram
  autonumber
  actor Cus as Khách Hàng (Customer)
  participant UI as Website Interface
  participant Ctrl as AppointmentApiController
  participant Svc as AppointmentService
  participant NSvc as NurseService
  participant Repo as AppointmentRepository
  participant DB as SQL Server (bbcare_db)
  actor Nur as Điều Dưỡng (Nurse)

  Note over Cus, DB: BƯỚC 1 & 2: NHẬP THÔNG TIN VÀ CHỌN KHUNG GIỜ
  Cus->>UI: 1. Nhập thông tin bệnh nhân, chọn dịch vụ & số buổi, ngày giờ
  UI->>Ctrl: 2. POST /api/appointments/validate
  Ctrl->>Svc: 3. validateBookingInfo(payload)
  
  alt Dữ liệu không hợp lệ (Invalid Input)
    Svc-->>Ctrl: 4. Throw IllegalArgumentException
    Ctrl-->>UI: 5. 400 Bad Request
    UI-->>Cus: 6. Báo lỗi trường nhập liệu
  else Dữ liệu hợp lệ (Valid Input)
    Svc-->>Ctrl: 7. Hợp lệ
    Ctrl-->>UI: 8. 200 OK
    UI-->>Cus: 9. Sang Bước 3 (Chọn Điều dưỡng)
  end

  Note over Cus, DB: BƯỚC 3: LỌC DANH SÁCH ĐIỀU DƯỠNG TRỐNG LỊCH
  Cus->>UI: 10. Mở danh sách điều dưỡng phù hợp
  UI->>Ctrl: 11. GET /api/nurses/available?dates=...&slot=...
  Ctrl->>NSvc: 12. getAvailableNurses(dates, slot)
  NSvc->>DB: 13. Query lịch bận & ca trực hiện có
  DB-->>NSvc: 14. Trả về kết quả đã bận
  NSvc-->>Ctrl: 15. Danh sách ĐD rảnh (loại trừ ĐD trùng lịch)
  Ctrl-->>UI: 16. 200 OK (Danh sách ĐD)
  UI-->>Cus: 17. Hiển thị card điều dưỡng khả dụng

  Note over Cus, DB: BƯỚC 4: TẠO CA HẸN TẠM & TRAO ĐỔI NHẬN CA
  Cus->>UI: 18. Chọn ĐD và bấm "Đặt ca y tá & Trao đổi lịch"
  UI->>Ctrl: 19. POST /api/appointments (status='pending')
  Ctrl->>Svc: 20. createPendingAppointment()
  
  alt Trùng lịch phát sinh (Conflict)
    Svc-->>Ctrl: 21. Throw ConflictException
    Ctrl-->>UI: 22. 409 Conflict
    UI-->>Cus: 23. Báo điều dưỡng vừa bận ca khác
  else Không trùng lịch (No Conflict)
    Svc->>Repo: 24. save(Appointment)
    Repo->>DB: 25. INSERT INTO appointments
    DB-->>Repo: 26. Saved
    Repo-->>Svc: 27. Appointment entity
    Svc-->>Ctrl: 28. 201 Created (id, code)
    Ctrl-->>UI: 29. Chuyển sang Bước 4 (Chat & Chờ xác nhận)
    UI-->>Nur: 30. Popup "Yêu cầu đặt ca mới #BK-xxxx"
    
    alt Điều Dưỡng Từ Chối (Nurse Rejected)
      Nur->>Ctrl: 31. POST /api/appointments/{id}/assign (nurseId='rejected')
      Ctrl->>Svc: 32. Cập nhật status='rejected', nurse_id=NULL
      Svc->>DB: 33. UPDATE appointments SET status='rejected'
      DB-->>Svc: 34. Updated
      Svc-->>Ctrl: 35. Rejected response
      Ctrl-->>UI: 36. Báo Điều dưỡng đã từ chối
      UI-->>Cus: 37. Popup "ĐIỀU DƯỠNG TỪ CHỐI" & Quay lại Bước 3
    else Điều Dưỡng Đồng Ý Nhận Ca (Nurse Confirmed)
      Nur->>Ctrl: 38. POST /api/appointments/{id}/assign (nurseId, status='confirmed')
      Ctrl->>Svc: 39. Cập nhật status='confirmed'
      Svc->>DB: 40. UPDATE appointments SET status='confirmed'
      DB-->>Svc: 41. Updated
      Svc-->>Ctrl: 42. Confirmed response
      Ctrl-->>UI: 43. Event: Điều dưỡng đã chốt nhận ca
      
      Note over Cus, DB: BƯỚC 5: THANH TOÁN & HOÀN TẤT
      UI-->>Cus: 44. Tự động chuyển sang Bước 5 (Thanh toán)
      Cus->>UI: 45. Chọn phương thức thanh toán & Bấm Xác nhận
      UI->>Ctrl: 46. POST /api/appointments/{id}/finalize-payment
      Ctrl->>Svc: 47. finalizeBooking()
      Svc->>DB: 48. UPDATE payment_status, status
      DB-->>Svc: 49. Updated
      Svc-->>Ctrl: 50. 200 OK (Thành công)
      Ctrl-->>UI: 51. Đặt ca thành công
      UI-->>Cus: 52. Màn hình Thành công & Hiển thị trên Sổ Lịch
    end
  end
```

---

## 4. BẢNG MÔ TẢ CÁC BƯỚC CHI TIẾT (ĐỂ NHÓM THUYẾT MINH BÁO CÁO)

| Bước | Người gửi | Người nhận | Tên thông điệp / Hành động | Ý nghĩa nghiệp vụ |
|:---:|---|---|---|---|
| **1 - 9** | Customer | UI / Controller | Validate thông tin bệnh nhân | Kiểm tra số điện thoại, địa chỉ, người liên hệ trước khi qua bước tiếp theo. Nếu sai báo lỗi `400 Bad Request`. |
| **10 - 23** | Customer | UI / NurseService | Lọc điều dưỡng rảnh | Hệ thống quét CSDL bảng `nurse_busy_schedules` và `appointments` để loại bỏ các điều dưỡng đã bận vào ngày/khung giờ đó. |
| **24 - 36** | Customer | Controller / Database | Tạo ca hẹn tạm thời | Tạo bản ghi với trạng thái `pending` trong SQL Server. Nếu bị trùng lịch thì trả mã `409 Conflict`. |
| **37 - 47** | Nurse | Controller / Customer | Nhánh rẽ: Điều dưỡng từ chối | Điều dưỡng bận đột xuất bấm **Từ chối** $\rightarrow$ Hệ thống cập nhật `status = 'rejected'`, huỷ gán y tá và đưa khách hàng quay lại Bước 3 chọn điều dưỡng khác. |
| **48 - 55** | Nurse | Controller / Customer | Nhánh rẽ: Điều dưỡng nhận ca | Điều dưỡng bấm **Nhận & Chốt ca ngay** $\rightarrow$ Hệ thống cập nhật `status = 'confirmed'`. Web khách hàng tự động chuyển sang Bước 5. |
| **56 - 66** | Customer | Controller / Database | Thanh toán & Hoàn tất | Khách hàng chọn hình thức thanh toán (Tiền mặt / QR Chuyển khoản / VNPay). Lưu trạng thái hoàn tất và hiển thị ca trong Sổ Lịch Chăm Sóc. |

