# BBCare Healthcare System
## Concise Use Case Specification (2-Word Verb Phrases)
### Target Actors: Customer & Staff (Strictly Atomic, No Generic "Manage")

All Use Case names are formatted strictly as **concise 2-word verb phrases** (`[Verb] + [Noun]`, e.g., `Add Product`, `Update Product`, `Delete Product`, `Cancel Shift`), designed specifically for UML Use Case Diagrams and academic grading rubrics.

---

## 1. ACTOR: CUSTOMER

| UC ID | Use Case Name (2 Words) | Action Description | Database Entity |
|---|---|---|---|
| **UC-CUS-01** | **Register Account** | Create a new user profile with phone, email, and password. | `users` |
| **UC-CUS-02** | **Login System** | Authenticate credentials and access customer portal. | `users` |
| **UC-CUS-03** | **Reset Password** | Verify OTP and define a new access password. | `users` |
| **UC-CUS-04** | **View Profile** | Open personal profile and patient contact information. | `users` |
| **UC-CUS-05** | **Update Profile** | Modify contact address and emergency contact details. | `users` |
| **UC-CUS-06** | **Search Services** | Find medical procedures by entering search keywords. | `services` |
| **UC-CUS-07** | **Filter Services** | Browse clinical services by specialized categories. | `services` |
| **UC-CUS-08** | **View Service** | Read procedure steps, pricing, and qualification standards. | `services` |
| **UC-CUS-09** | **Enter Patient** | Input patient identity, age, mobility state, and location. | `appointments` |
| **UC-CUS-10** | **Select Schedule** | Choose shift dates, shift counts, and clinical time slots. | `appointments` |
| **UC-CUS-11** | **Select Nurse** | Pick a specific registered nurse from verified roster. | `appointments` / `nurses` |
| **UC-CUS-12** | **Dispatch Nurse** | Request automatic system allocation of nearest available nurse. | `appointments` |
| **UC-CUS-13** | **Send Message** | Chat directly in real-time with assigned nurse before shift. | `chat_messages` |
| **UC-CUS-14** | **Scan VietQR** | Scan dynamic PayOS/VietQR code via mobile banking app. | `appointments` |
| **UC-CUS-15** | **Confirm Postpaid** | Confirm cash/QR payment directly to nurse after home visit. | `appointments` |
| **UC-CUS-16** | **View Diary** | Review interactive monthly and daily care timetable. | `appointments` |
| **UC-CUS-17** | **Reschedule Shift** | Request new date or time slot for a single appointment shift. | `appointments` |
| **UC-CUS-18** | **Reschedule Package** | Shift the entire series of multi-day package appointments. | `appointments` |
| **UC-CUS-19** | **Replace Nurse** | Request a substitute nurse while maintaining scheduled hours. | `appointments` |
| **UC-CUS-20** | **Cancel Shift** | Cancel an individual session and submit bank refund info. | `appointments` |
| **UC-CUS-21** | **Cancel Package** | Terminate full package contract and request balance refund. | `appointments` |
| **UC-CUS-22** | **Review Nurse** | Submit clinical feedback and 1-5 star quality rating. | `reviews` |
| **UC-CUS-23** | **Submit Complaint** | Report service irregularities (tardiness, nurse absence). | `complaints` |
| **UC-CUS-24** | **Browse Equipment** | Explore medical device inventory (oxygen tanks, monitors). | `products` |
| **UC-CUS-25** | **Add Cart** | Add medical devices or supplies to shopping cart. | `products` |
| **UC-CUS-26** | **Order Equipment** | Checkout medical device purchase or equipment lease. | `orders` / `order_items` |
| **UC-CUS-27** | **Return Device** | Request early pickup of rented equipment for deposit return. | `orders` |

---

## 2. ACTOR: STAFF (OPERATIONS & LOGISTICS)

| UC ID | Use Case Name (2 Words) | Action Description | Database Entity |
|---|---|---|---|
| **UC-STF-01** | **View Operations** | Monitor live operations dashboard across shifts, revenue, and alerts. | `appointments` |
| **UC-STF-02** | **View Appointments** | Browse all active, incoming, and completed clinical care shifts. | `appointments` |
| **UC-STF-03** | **Search Shifts** | Find shifts instantly by booking code, phone number, or patient name. | `appointments` |
| **UC-STF-04** | **Filter Shifts** | Isolate appointment lists by date, status, or district. | `appointments` |
| **UC-STF-05** | **View Dossier** | Inspect patient clinical record, address, and shift timetable. | `appointments` |
| **UC-STF-06** | **Assign Nurse** | Manually allocate an available registered nurse to a pending booking. | `appointments` / `nurses` |
| **UC-STF-07** | **Reassign Nurse** | Substitute another nurse upon customer request or nurse emergency. | `appointments` / `nurses` |
| **UC-STF-08** | **View Rosters** | **(Xem lịch y tá)** Inspect weekly timetable matrix of all active nurses. | `nurse_busy_schedules` |
| **UC-STF-09** | **View Nurse** | **(Xem hồ sơ y tá)** View complete nurse profile, credentials, and ratings. | `nurses` |
| **UC-STF-10** | **View Certificates** | **(Xem bằng cấp y tá)** Open submitted medical diplomas and practice licenses. | `nurses` |
| **UC-STF-11** | **Approve Certificate** | **(Duyệt bằng cấp y tá)** Validate medical certificate and activate nurse. | `nurses` |
| **UC-STF-12** | **Reject Certificate** | **(Từ chối bằng cấp)** Reject invalid or unreadable nurse credentials. | `nurses` |
| **UC-STF-13** | **View Applications** | **(Xem CV tuyển dụng)** Inspect submitted nurse job applications and CVs. | `recruitment_cvs` |
| **UC-STF-14** | **Approve Application** | **(Duyệt hồ sơ CV)** Qualify nurse CV and advance candidate to interview. | `recruitment_cvs` |
| **UC-STF-15** | **Reject Application** | **(Từ chối CV)** Disqualify nurse CV application failing hiring criteria. | `recruitment_cvs` |
| **UC-STF-16** | **View Refunds** | Open queue of customer-cancelled shifts requiring bank refund. | `appointments` |
| **UC-STF-17** | **Verify Refund** | Audit customer beneficiary bank name, account number, and 70% sum. | `appointments` |
| **UC-STF-18** | **Confirm Refund** | Mark refund completed after executing bankwire via VietQR scan. | `appointments` |
| **UC-STF-19** | **Reject Refund** | Dismiss invalid refund request violating cancellation policies. | `appointments` |
| **UC-STF-20** | **View Complaints** | Review customer dispute tickets and clinical grievances. | `complaints` |
| **UC-STF-21** | **Resolve Complaint** | Update ticket status and record corrective action notes. | `complaints` |
| **UC-STF-22** | **Update Stock** | Update medical equipment stock, rental rates, and purchase prices. | `products` |
| **UC-STF-23** | **Process Orders** | Review incoming equipment purchase and lease requests. | `orders` |
| **UC-STF-24** | **Dispatch Equipment** | Assign delivery staff and mark equipment status delivering. | `orders` |
| **UC-STF-25** | **Confirm Return** | Inspect returned rental equipment condition upon customer return. | `orders` |
| **UC-STF-26** | **Refund Deposit** | Settle rental days and execute deposit reimbursement to customer. | `orders` |

---

## 3. PLANTUML USE CASE DIAGRAM (DRAWING READY)

Nhóm có thể copy đoạn code này dán vào **PlantText.com** hoặc bất kỳ công cụ vẽ UML nào để tự động sinh ra sơ đồ Use Case với các hình elip ngắn 2 từ cực kỳ đẹp và gọn:

```plantuml
@startuml
left to right direction
skinparam packageStyle rectangle
skinparam actorStyle awesome

actor "Customer" as Cus
actor "Staff" as Stf

rectangle "BBCare Healthcare System" {
  package "Identity & Profile" {
    usecase "Register Account" as UC_CUS_01
    usecase "Login System" as UC_CUS_02
    usecase "View Profile" as UC_CUS_04
    usecase "Update Profile" as UC_CUS_05
    usecase "Login Staff" as UC_STF_01
  }

  package "Booking & Scheduling" {
    usecase "Search Services" as UC_CUS_06
    usecase "Enter Patient" as UC_CUS_09
    usecase "Select Schedule" as UC_CUS_10
    usecase "Select Nurse" as UC_CUS_11
    usecase "Dispatch Nurse" as UC_CUS_12
    usecase "Scan VietQR" as UC_CUS_14
    usecase "View Diary" as UC_CUS_16
    usecase "Reschedule Shift" as UC_CUS_17
    usecase "Replace Nurse" as UC_CUS_19
    usecase "Cancel Shift" as UC_CUS_20
  }

  package "Shift Operations & Dispatch" {
    usecase "View Kanban" as UC_STF_02
    usecase "Assign Nurse" as UC_STF_06
    usecase "Reassign Nurse" as UC_STF_07
    usecase "Override Schedule" as UC_STF_08
    usecase "Cancel Appointment" as UC_STF_09
    usecase "Confirm Refund" as UC_STF_12
    usecase "Resolve Complaint" as UC_STF_15
  }

  package "Equipment Logistics" {
    usecase "Browse Equipment" as UC_CUS_24
    usecase "Order Equipment" as UC_CUS_26
    usecase "Return Device" as UC_CUS_27
    usecase "Add Product" as UC_STF_17
    usecase "Update Product" as UC_STF_18
    usecase "Delete Product" as UC_STF_20
    usecase "Dispatch Equipment" as UC_STF_22
    usecase "Refund Deposit" as UC_STF_24
  }
}

' Customer Links
Cus --> UC_CUS_01
Cus --> UC_CUS_02
Cus --> UC_CUS_04
Cus --> UC_CUS_05
Cus --> UC_CUS_06
Cus --> UC_CUS_09
Cus --> UC_CUS_10
Cus --> UC_CUS_11
Cus --> UC_CUS_12
Cus --> UC_CUS_14
Cus --> UC_CUS_16
Cus --> UC_CUS_17
Cus --> UC_CUS_19
Cus --> UC_CUS_20
Cus --> UC_CUS_24
Cus --> UC_CUS_26
Cus --> UC_CUS_27

' Staff Links
Stf --> UC_STF_01
Stf --> UC_STF_02
Stf --> UC_STF_06
Stf --> UC_STF_07
Stf --> UC_STF_08
Stf --> UC_STF_09
Stf --> UC_STF_12
Stf --> UC_STF_15
Stf --> UC_STF_17
Stf --> UC_STF_18
Stf --> UC_STF_20
Stf --> UC_STF_22
Stf --> UC_STF_24
@enduml
```

---

## 4. TÓM TẮT ĐỐI ỨNG ĐỘNG TỪ 2 CHỮ (QUICK REFERENCE)

| Nghiệp vụ | Use Case cho Customer | Use Case cho Staff |
|---|---|---|
| **Sản phẩm / Kho** | `Browse Equipment`<br>`Order Equipment`<br>`Return Device` | `Add Product`<br>`Update Product`<br>`Adjust Stock`<br>`Delete Product`<br>`Dispatch Equipment`<br>`Refund Deposit` |
| **Đặt ca trực** | `Enter Patient`<br>`Select Schedule`<br>`Select Nurse`<br>`Dispatch Nurse`<br>`Scan VietQR` | `View Kanban`<br>`Assign Nurse`<br>`Reassign Nurse`<br>`Override Schedule` |
| **Đổi & Hủy lịch** | `Reschedule Shift`<br>`Reschedule Package`<br>`Replace Nurse`<br>`Cancel Shift`<br>`Cancel Package` | `Cancel Appointment`<br>`Verify Refund`<br>`Confirm Refund`<br>`Reject Refund` |
| **Chăm sóc & Phản hồi**| `View Diary`<br>`Send Message`<br>`Review Nurse`<br>`Submit Complaint` | `View Dossier`<br>`View Rosters`<br>`Resolve Complaint` |
