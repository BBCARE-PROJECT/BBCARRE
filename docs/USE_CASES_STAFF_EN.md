# BBCare Healthcare System
## Specification of Use Cases: ACTOR STAFF (Nhân Viên Vận Hành & Điều Phối)

> **QUY TẮC BẮT BUỘC (CRITICAL RULE)**:
> - **TUYỆT ĐỐI KHÔNG DÙNG TỪ "MANAGE"**: Thay thế toàn bộ bằng các động từ hành động cụ thể nguyên tử (Atomic Verbs) như `View`, `Assign`, `Reassign`, `Verify`, `Approve`, `Reject`, `Confirm`, `Update`, `Dispatch`, `Resolve`.
> - **Định dạng chuẩn 2 từ**: `[Verb] + [Noun]` (Động từ + Danh từ) chuẩn mực cho UML Use Case Diagram trong báo cáo đồ án.
> - **Loại bỏ hoàn toàn `Cancel Appointment` khỏi Staff**: Nhân viên không tự ý hủy ca của khách (Khách hàng mới là người bấm Hủy ca).
> - **Thể hiện rõ ràng các nghiệp vụ Y tá**: Xem lịch trực, Xem hồ sơ, Thẩm định bằng cấp, Duyệt tuyển dụng CV.

---

## 1. BẢNG CHI TIẾT USE CASE CỦA ACTOR: STAFF (KHÔNG DÙNG "MANAGE")

| STT | Use Case ID | Use Case Name (English) | Tên Tiếng Việt | Mô Tả Hành Động Thực Tế | Entity / Bảng DB |
|:---:|:---|:---|:---|:---|:---|
| **I** | **ĐIỀU PHỐI CA & LỊCH TRỰC Y TÁ** | | | | |
| 1 | `UC-STF-01` | **View Operations** | Xem tổng quan vận hành | Theo dõi bảng số liệu ca trực, doanh thu, đơn hàng trong ngày. | `appointments` |
| 2 | `UC-STF-02` | **View Appointments** | Xem danh sách ca hẹn | Xem toàn bộ danh sách đặt ca của khách theo trạng thái. | `appointments` |
| 3 | `UC-STF-03` | **Assign Nurse** | Phân công y tá | Gán một y tá đang rảnh vào ca hẹn mới chưa có người phụ trách. | `appointments`, `nurses` |
| 4 | `UC-STF-04` | **Reassign Nurse** | Điều phối đổi y tá | Đổi sang y tá khác khi y tá cũ bận đột xuất hoặc khách yêu cầu. | `appointments`, `nurses` |
| 5 | `UC-STF-05` | **View Dossier** | Xem hồ sơ bệnh nhân | Xem bệnh án, địa chỉ, tình trạng vận động và lộ trình chăm sóc. | `appointments` |
| 6 | `UC-STF-06` | **View Rosters** | **Xem lịch trực y tá** | Xem ma trận thời khóa biểu làm việc của tất cả y tá điều dưỡng. | `nurse_busy_schedules` |
| 7 | `UC-STF-07` | **View Nurse** | **Xem hồ sơ y tá** | Xem lý lịch chi tiết y tá: chuyên môn, số ca đã làm, đánh giá sao. | `nurses` |
| **II** | **DUYỆT BẰNG CẤP & TUYỂN DỤNG Y TÁ** | | | | |
| 8 | `UC-STF-08` | **View Certificates** | **Xem chứng chỉ y tá** | Mở xem ảnh chụp bằng tốt nghiệp y khoa, chứng chỉ hành nghề. | `nurses` / `users` |
| 9 | `UC-STF-09` | **Approve Certificate** | **Duyệt bằng cấp y tá** | Thẩm định bằng cấp hợp lệ và kích hoạt tài khoản y tá đi làm. | `nurses` (status: ACTIVE) |
| 10 | `UC-STF-10` | **Reject Certificate** | **Từ chối bằng cấp y tá** | Từ chối và yêu cầu gửi lại nếu chứng chỉ mờ hoặc không hợp lệ. | `nurses` |
| 11 | `UC-STF-11` | **View Applications** | **Xem hồ sơ ứng tuyển CV** | Mở xem danh sách hồ sơ ứng viên nộp CV xin việc điều dưỡng. | `recruitment_cvs` |
| 12 | `UC-STF-12` | **Approve Application** | **Duyệt hồ sơ tuyển dụng** | Đánh giá đạt vòng hồ sơ CV và chuyển sang trạng thái phỏng vấn. | `recruitment_cvs` |
| 13 | `UC-STF-13` | **Reject Application** | **Từ chối hồ sơ tuyển dụng** | Đánh trượt hồ sơ ứng viên không đạt tiêu chuẩn tuyển dụng. | `recruitment_cvs` |
| **III** | **TIẾP NHẬN & XỬ LÝ HOÀN TIỀN (DO KHÁCH HỦY)** | | | | |
| 14 | `UC-STF-14` | **View Refunds** | Xem danh sách hoàn tiền | Mở hàng đợi các ca mà khách hàng đã bấm hủy ca / hủy gói. | `appointments` |
| 15 | `UC-STF-15` | **Verify Refund** | Kiểm tra thông tin hoàn tiền | Đối soát số tiền hoàn (70%), STK ngân hàng, tên chủ tài khoản. | `appointments` |
| 16 | `UC-STF-16` | **Confirm Refund** | Xác nhận đã hoàn tiền | Quét mã VietQR chuyển tiền hoàn và ghi nhận trạng thái đã hoàn. | `appointments` |
| 17 | `UC-STF-17` | **Reject Refund** | Từ chối hoàn tiền | Từ chối yêu cầu hoàn tiền nếu khách vi phạm quy định hủy sát giờ. | `appointments` |
| **IV** | **KHO & ĐƠN HÀNG THIẾT BỊ Y TẾ** | | | | |
| 18 | `UC-STF-18` | **Update Stock** | Cập nhật kho thiết bị | Điều chỉnh số lượng tồn kho máy thở, bình oxy, giá bán và giá thuê. | `products` |
| 19 | `UC-STF-19` | **Process Orders** | Xử lý đơn mua / thuê | Tiếp nhận đơn đặt hàng, kiểm tra tồn kho và chuẩn bị xuất kho. | `orders`, `order_items` |
| 20 | `UC-STF-20` | **Dispatch Equipment** | Giao thiết bị cho khách | Điều phối nhân viên giao thiết bị đến tận nhà người bệnh. | `orders` |
| 21 | `UC-STF-21` | **Confirm Return** | Nghiệm thu thu hồi thiết bị | Kiểm tra hiện trạng máy móc nguyên vẹn khi khách trả thiết bị thuê. | `orders` |
| 22 | `UC-STF-22` | **Refund Deposit** | Hoàn tiền cọc thiết bị | Quyết toán số ngày thuê thực tế và chuyển hoàn tiền cọc cho khách. | `orders` |
| **V** | **PHẢN HỒI KHIẾU NẠI & BÁO CÁO** | | | | |
| 23 | `UC-STF-23` | **View Complaints** | Xem phản ánh khiếu nại | Tiếp nhận khiếu nại của khách về thái độ phục vụ hoặc y tá trễ giờ. | `complaints` |
| 24 | `UC-STF-24` | **Resolve Complaint** | Xử lý khiếu nại | Liên hệ hỗ trợ khách hàng, ghi chú phương án xử lý thỏa đáng. | `complaints` |
| 25 | `UC-STF-25` | **View Reports** | Xem báo cáo doanh thu | Xem thống kê số ca hoàn thành, doanh thu dịch vụ và thiết bị. | `appointments`, `orders` |

---

## 2. QUAN HỆ `<<include>>` VÀ `<<extend>>` CHUẨN ĐỂ VẼ VÀO SƠ ĐỒ

### Nhóm Xử lý Hoàn tiền:
- `View Refunds` ──<<include>>──> `Verify Refund`
- `Verify Refund` ──<<extend>>──> `Confirm Refund`
- `Verify Refund` ──<<extend>>──> `Reject Refund`

### Nhóm Duyệt Bằng cấp Y tá:
- `View Certificates` ──<<extend>>──> `Approve Certificate`
- `View Certificates` ──<<extend>>──> `Reject Certificate`

### Nhóm Duyệt CV Tuyển dụng:
- `View Applications` ──<<extend>>──> `Approve Application`
- `View Applications` ──<<extend>>──> `Reject Application`

---

## 3. MÃ PLANTUML USE CASE DIAGRAM (KHÔNG CÓ TỪ "MANAGE")

Bạn có thể copy mã dưới đây dán vào **[PlantText.com](https://www.planttext.com/)** để xuất ảnh:

```plantuml
@startuml
left to right direction
skinparam packageStyle rectangle
skinparam actorStyle awesome
skinparam defaultFontSize 12

actor "Staff\n(Operations)" as Stf

rectangle "BBCare System - Staff Portal" {

  package "Nurse Scheduling & Dispatching" {
    usecase "View Operations" as UC_01
    usecase "View Appointments" as UC_02
    usecase "Assign Nurse" as UC_03
    usecase "Reassign Nurse" as UC_04
    usecase "View Dossier" as UC_05
    usecase "View Rosters" as UC_06
    usecase "View Nurse" as UC_07
  }

  package "Nurse Verification & Recruitment" {
    usecase "View Certificates" as UC_08
    usecase "Approve Certificate" as UC_09
    usecase "Reject Certificate" as UC_10
    usecase "View Applications" as UC_11
    usecase "Approve Application" as UC_12
    usecase "Reject Application" as UC_13

    UC_09 .> UC_08 : <<extend>>
    UC_10 .> UC_08 : <<extend>>
    UC_12 .> UC_11 : <<extend>>
    UC_13 .> UC_11 : <<extend>>
  }

  package "Refund Processing (Customer Cancellation)" {
    usecase "View Refunds" as UC_14
    usecase "Verify Refund" as UC_15
    usecase "Confirm Refund" as UC_16
    usecase "Reject Refund" as UC_17

    UC_15 .> UC_14 : <<include>>
    UC_16 .> UC_15 : <<extend>>
    UC_17 .> UC_15 : <<extend>>
  }

  package "Medical Equipment & Warehouse" {
    usecase "Update Stock" as UC_18
    usecase "Process Orders" as UC_19
    usecase "Dispatch Equipment" as UC_20
    usecase "Confirm Return" as UC_21
    usecase "Refund Deposit" as UC_22
  }

  package "Customer Grievances & Analytics" {
    usecase "View Complaints" as UC_23
    usecase "Resolve Complaint" as UC_24
    usecase "View Reports" as UC_25
  }
}

' Links
Stf --> UC_01
Stf --> UC_02
Stf --> UC_03
Stf --> UC_04
Stf --> UC_05
Stf --> UC_06
Stf --> UC_07

Stf --> UC_08
Stf --> UC_11

Stf --> UC_14
Stf --> UC_15

Stf --> UC_18
Stf --> UC_19
Stf --> UC_20
Stf --> UC_21
Stf --> UC_22

Stf --> UC_23
Stf --> UC_24
Stf --> UC_25

@enduml
```
