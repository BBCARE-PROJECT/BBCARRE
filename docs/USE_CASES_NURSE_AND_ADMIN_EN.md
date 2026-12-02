# BBCare Healthcare System
## Concise Use Case Specification (2-Word Verb Phrases)
### Target Actors: Nurse & Admin (Strictly Atomic, No Generic "Manage")

All Use Case names are formatted strictly as **concise 2-word verb phrases** (`[Verb] + [Noun]`, e.g., `Accept Shift`, `Reject Shift`, `Record Vitals`, `Approve Nurse`, `Create Service`), designed specifically for UML Use Case Diagrams and academic grading rubrics.

---

## 1. ACTOR: NURSE (CLINICAL & HOMECARE STAFF)

| UC ID | Use Case Name (2 Words) | Action Description | Database Entity |
|---|---|---|---|
| **UC-NUR-01** | **Login Nurse** | Authenticate credentials with clinical nurse portal permissions. | `users` / `nurses` |
| **UC-NUR-02** | **View Timetable** | View weekly schedule matrix across shifts (Morning, Afternoon, Evening, Night). | `nurse_busy_schedules` / `appointments` |
| **UC-NUR-03** | **Lock Slot** | Register personal busy hours/days to prevent conflicting dispatch. | `nurse_busy_schedules` |
| **UC-NUR-04** | **Unlock Slot** | Remove locked schedule hours to indicate availability for dispatch. | `nurse_busy_schedules` |
| **UC-NUR-05** | **View Request** | Inspect newly incoming booking request modal with patient condition. | `appointments` |
| **UC-NUR-06** | **Accept Shift** | Click "Accept & Confirm Shift" to officially commit to scheduled shift. | `appointments` |
| **UC-NUR-07** | **Reject Shift** | Click "Reject", select specific reason (out-of-area, personal emergency). | `appointments` |
| **UC-NUR-08** | **Send Message** | Chat in real-time with family to confirm address and clinical preparation. | `chat_messages` |
| **UC-NUR-09** | **Confirm Reschedule** | Approve customer's proposed new date/time slot for upcoming shift. | `appointments` |
| **UC-NUR-10** | **Decline Reschedule** | Reject customer's proposed new shift time due to schedule conflicts. | `appointments` |
| **UC-NUR-11** | **Checkin Shift** | Mark clinical arrival and transition status to active nursing. | `appointments` |
| **UC-NUR-12** | **Record Vitals** | Input physiological indicators (Blood Pressure, Heart Rate, SpO2, Temp). | `appointments` (`schedule_days_json`) |
| **UC-NUR-13** | **Attach Photos** | Upload wound recovery pictures and sterilization clinical notes. | `appointments` |
| **UC-NUR-14** | **Complete Shift** | Finalize visit, save patient diary, and trigger automatic shift settlement. | `appointments` |
| **UC-NUR-15** | **View Earnings** | Check completed shift count, monthly commission, and payout history. | `appointments` |
| **UC-NUR-16** | **View Feedback** | Read customer reviews and average star rating breakdown. | `reviews` |

---

## 2. ACTOR: ADMIN (SYSTEM & BUSINESS ADMINISTRATOR)

| UC ID | Use Case Name (2 Words) | Action Description | Database Entity |
|---|---|---|---|
| **UC-ADM-01** | **Login Admin** | Authenticate with root super-administrative security clearance. | `users` |
| **UC-ADM-02** | **Create User** | Provision new account with designated system role (Staff, Nurse, Client). | `users` |
| **UC-ADM-03** | **Update User** | Modify user identity credentials, role permissions, or email address. | `users` |
| **UC-ADM-04** | **Lock Account** | Deactivate delinquent or compromised user accounts from system. | `users` |
| **UC-ADM-05** | **Unlock Account** | Re-enable suspended user or nurse accounts back to active state. | `users` |
| **UC-ADM-06** | **Reset Password** | Issue direct administrative password overrides or reset tokens. | `users` |
| **UC-ADM-07** | **Approve Nurse** | Verify nursing practice certificates, diplomas, and activate license. | `nurses` |
| **UC-ADM-08** | **Suspend Nurse** | Revoke clinical practice privileges following severe medical incidents. | `nurses` |
| **UC-ADM-09** | **Create Service** | Add new clinical homecare service offering with description & icon. | `services` |
| **UC-ADM-10** | **Update Service** | Edit clinical service descriptions, banners, categories, or tags. | `services` |
| **UC-ADM-11** | **Adjust Pricing** | Update base pricing tariffs, hourly rates, and multi-day packages. | `services` |
| **UC-ADM-12** | **Delete Service** | Decommission obsolete clinical procedures from active booking roster. | `services` |
| **UC-ADM-13** | **Configure Refund** | Set dynamic refund percentage policies (100% vs 70% threshold). | `system_configs` |
| **UC-ADM-14** | **Configure PayOS** | Update PayOS gateway Client ID, API Key, and Checksum Secret. | `system_configs` |
| **UC-ADM-15** | **View Revenue** | Inspect financial chart reports by service, equipment, and date. | `appointments` / `orders` |
| **UC-ADM-16** | **Export Reports** | Download consolidated monthly operational and financial Excel sheets. | `appointments` / `orders` |
| **UC-ADM-17** | **View Auditlogs** | Audit administrative system activities, IP logins, and critical errors. | `audit_logs` |

---

## 3. PLANTUML USE CASE DIAGRAM (NURSE & ADMIN)

Nhóm có thể copy đoạn mã bên dưới dán vào **[PlantText.com](https://www.planttext.com/)** để xuất ra ảnh Diagram cho Nurse & Admin với các hình elip 2 chữ chuẩn xác:

```plantuml
@startuml
left to right direction
skinparam packageStyle rectangle
skinparam actorStyle awesome

actor "Nurse" as Nur
actor "Admin" as Adm

rectangle "BBCare Healthcare System" {
  package "Clinical Shift Execution" {
    usecase "Login Nurse" as UC_NUR_01
    usecase "View Timetable" as UC_NUR_02
    usecase "Lock Slot" as UC_NUR_03
    usecase "Accept Shift" as UC_NUR_06
    usecase "Reject Shift" as UC_NUR_07
    usecase "Send Message" as UC_NUR_08
    usecase "Confirm Reschedule" as UC_NUR_09
    usecase "Checkin Shift" as UC_NUR_11
    usecase "Record Vitals" as UC_NUR_12
    usecase "Complete Shift" as UC_NUR_14
    usecase "View Earnings" as UC_NUR_15
  }

  package "User & Nurse Governance" {
    usecase "Login Admin" as UC_ADM_01
    usecase "Create User" as UC_ADM_02
    usecase "Update User" as UC_ADM_03
    usecase "Lock Account" as UC_ADM_04
    usecase "Approve Nurse" as UC_ADM_07
    usecase "Suspend Nurse" as UC_ADM_08
  }

  package "Service & Financial Configuration" {
    usecase "Create Service" as UC_ADM_09
    usecase "Update Service" as UC_ADM_10
    usecase "Adjust Pricing" as UC_ADM_11
    usecase "Delete Service" as UC_ADM_12
    usecase "Configure Refund" as UC_ADM_13
    usecase "Configure PayOS" as UC_ADM_14
    usecase "View Revenue" as UC_ADM_15
    usecase "Export Reports" as UC_ADM_16
  }
}

' Nurse Links
Nur --> UC_NUR_01
Nur --> UC_NUR_02
Nur --> UC_NUR_03
Nur --> UC_NUR_06
Nur --> UC_NUR_07
Nur --> UC_NUR_08
Nur --> UC_NUR_09
Nur --> UC_NUR_11
Nur --> UC_NUR_12
Nur --> UC_NUR_14
Nur --> UC_NUR_15

' Admin Links
Adm --> UC_ADM_01
Adm --> UC_ADM_02
Adm --> UC_ADM_03
Adm --> UC_ADM_04
Adm --> UC_ADM_07
Adm --> UC_ADM_08
Adm --> UC_ADM_09
Adm --> UC_ADM_10
Adm --> UC_ADM_11
Adm --> UC_ADM_12
Adm --> UC_ADM_13
Adm --> UC_ADM_14
Adm --> UC_ADM_15
Adm --> UC_ADM_16
@enduml
```

---

## 4. BẢNG TỔNG KẾT TOÀN BỘ HỆ THỐNG 4 ACTORS (CONCISE 2-WORD PHRASES)

| Nghiệp vụ chính | Customer | Staff | Nurse | Admin |
|---|---|---|---|---|
| **Người dùng / Phân quyền** | `Register Account`<br>`Login System`<br>`Update Profile` | `Login Staff` | `Login Nurse` | `Login Admin`<br>`Create User`<br>`Update User`<br>`Lock Account` |
| **Điều dưỡng & Chứng chỉ** | `Select Nurse`<br>`Replace Nurse` | `Assign Nurse`<br>`Reassign Nurse` | `Lock Slot`<br>`Unlock Slot` | `Approve Nurse`<br>`Suspend Nurse` |
| **Ca trực & Khám bệnh** | `Enter Patient`<br>`Select Schedule`<br>`View Diary` | `View Kanban`<br>`View Dossier`<br>`Override Schedule` | `View Timetable`<br>`Accept Shift`<br>`Reject Shift`<br>`Checkin Shift`<br>`Record Vitals`<br>`Complete Shift` | - |
| **Dịch vụ & Bảng giá** | `Search Services`<br>`View Service` | - | - | `Create Service`<br>`Update Service`<br>`Adjust Pricing`<br>`Delete Service` |
| **Thanh toán & Hoàn tiền** | `Scan VietQR`<br>`Confirm Postpaid`<br>`Cancel Shift` | `Verify Refund`<br>`Confirm Refund`<br>`Reject Refund` | `View Earnings` | `Configure Refund`<br>`Configure PayOS`<br>`View Revenue` |
| **Thiết bị & Kho hàng** | `Browse Equipment`<br>`Order Equipment`<br>`Return Device` | `Add Product`<br>`Update Product`<br>`Adjust Stock`<br>`Delete Product`<br>`Dispatch Equipment`<br>`Refund Deposit` | - | - |
| **Khiếu nại & Đánh giá** | `Review Nurse`<br>`Submit Complaint` | `Resolve Complaint` | `View Feedback` | `View Auditlogs`<br>`Export Reports` |

