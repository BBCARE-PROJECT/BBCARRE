# BBCare Healthcare System
## Ultra-Minimalist Sequence Diagrams for Canva Slides (English Only)

> **Cập nhật tinh gọn tối đa (Đạt chuẩn 16:9 cho 1 trang Canva)**:
> 1. **Tuyệt đối không có ô riêng / ô kỹ thuật**: Gộp toàn bộ (Website, Backend, Database) thành **1 lifeline duy nhất: `System`** (hoặc `BBCareSystem`).
> 2. **Tuyệt đối không có dấu ngoặc kép `"` trong tên ô**: Tên hiển thị sạch sẽ 100% không bị dính ký tự lạ.
> 3. **Chỉ đúng 3 cột tương tác chính**:
>    - **Slide 1 (Booking)**: `Customer` ─── `BBCareSystem` ─── `Nurse`
>    - **Slide 2 (Equipment)**: `Customer` ─── `BBCareSystem` ─── `Staff`
> 4. **Số bước cực gọn (8 - 9 bước)**: Vừa vặn 1 slide Canva với cỡ chữ to rõ, không bị tràn màn hình.

---

## SLIDE 1: APPOINTMENT BOOKING PROCESS (3 PARTICIPANTS ONLY)

### 1. PlantUML Code (Dán vào [PlantText.com](https://www.planttext.com/) -> Tải ảnh PNG/SVG thả vào Canva)

```plantuml
@startuml
autonumber
skinparam style strictuml
skinparam SequenceMessageAlignment center
skinparam defaultFontSize 13
skinparam ParticipantPadding 40
skinparam BoxPadding 20
skinparam Shadowing false
skinparam RoundCorner 8

actor Customer
participant BBCareSystem
actor Nurse

Customer -> BBCareSystem: 1. Select service, time slot & nurse
BBCareSystem -> Nurse: 2. Send shift request notification

alt Nurse Rejects Shift
    Nurse -> BBCareSystem: 3. Reject shift
    BBCareSystem -> Customer: 4. Prompt to pick another nurse
else Nurse Accepts Shift
    Nurse -> BBCareSystem: 5. Accept & confirm shift
    BBCareSystem -> Customer: 6. Display PayOS VietQR payment code
    
    Customer -> BBCareSystem: 7. Complete payment via PayOS
    BBCareSystem -> Customer: 8. Confirm booking & update care diary
end
@enduml
```

### 2. Mermaid Code (Dán trực tiếp vào App Mermaid của Canva hoặc [Mermaid.live](https://mermaid.live))

```mermaid
sequenceDiagram
  autonumber
  actor Customer
  participant BBCareSystem
  actor Nurse

  Customer->>BBCareSystem: 1. Select service, time slot & nurse
  BBCareSystem->>Nurse: 2. Send shift request notification

  alt Nurse Rejects Shift
    Nurse->>BBCareSystem: 3. Reject shift
    BBCareSystem->>Customer: 4. Prompt to pick another nurse
  else Nurse Accepts Shift
    Nurse->>BBCareSystem: 5. Accept & confirm shift
    BBCareSystem->>Customer: 6. Display PayOS VietQR payment code

    Customer->>BBCareSystem: 7. Complete payment via PayOS
    BBCareSystem->>Customer: 8. Confirm booking & update care diary
  end
```

---

## SLIDE 2: MEDICAL EQUIPMENT ORDER PROCESS (BUY & RENT)

### 1. PlantUML Code (Dán vào [PlantText.com](https://www.planttext.com/) -> Tải ảnh PNG/SVG thả vào Canva)

```plantuml
@startuml
autonumber
skinparam style strictuml
skinparam SequenceMessageAlignment center
skinparam defaultFontSize 13
skinparam ParticipantPadding 40
skinparam BoxPadding 20
skinparam Shadowing false
skinparam RoundCorner 8

actor Customer
participant BBCareSystem
actor Staff

Customer -> BBCareSystem: 1. Browse & order equipment (Buy or Rent)

alt Out Of Stock
    BBCareSystem -> Customer: 2. Show out-of-stock notification
else In Stock
    BBCareSystem -> Customer: 3. Display PayOS VietQR payment code
    Customer -> BBCareSystem: 4. Complete payment & rental deposit
    
    BBCareSystem -> Staff: 5. Dispatch equipment for delivery
    Staff -> Customer: 6. Deliver device & complete handover
end

opt Early Return & Deposit Refund
    Customer -> BBCareSystem: 7. Request device return
    Staff -> BBCareSystem: 8. Inspect device & confirm return
    BBCareSystem -> Customer: 9. Settle rental fee & refund deposit
end
@enduml
```

### 2. Mermaid Code (Dán trực tiếp vào App Mermaid của Canva hoặc [Mermaid.live](https://mermaid.live))

```mermaid
sequenceDiagram
  autonumber
  actor Customer
  participant BBCareSystem
  actor Staff

  Customer->>BBCareSystem: 1. Browse & order equipment (Buy or Rent)

  alt Out Of Stock
    BBCareSystem->>Customer: 2. Show out-of-stock notification
  else In Stock
    BBCareSystem->>Customer: 3. Display PayOS VietQR payment code
    Customer->>BBCareSystem: 4. Complete payment & rental deposit

    BBCareSystem->>Staff: 5. Dispatch equipment for delivery
    Staff->>Customer: 6. Deliver device & complete handover
  end

  opt Early Return & Deposit Refund
    Customer->>BBCareSystem: 7. Request device return
    Staff->>BBCareSystem: 8. Inspect device & confirm return
    BBCareSystem->>Customer: 9. Settle rental fee & refund deposit
  end
```

---

## HƯỚNG DẪN DÙNG TRÊN CANVA ĐỂ CÓ TỶ LỆ 16:9 ĐẸP NHẤT:
1. **Cách 1 (Nhanh nhất & Đẹp nhất)**: Trong slide Canva của bạn ➔ Chọn mục **Apps** ở thanh công cụ bên trái ➔ Gõ tìm **Mermaid** ➔ Dán toàn bộ mã Mermaid ở trên vào ➔ Nhấn **Add to presentation**. Biểu đồ sẽ tự căn chỉnh vừa in khung hình 16:9, chữ to rõ ràng, không bao giờ bị vỡ hạt.
2. **Cách 2**: Dán mã PlantUML vào [PlantText.com](https://www.planttext.com/) ➔ Tải file **SVG** hoặc **PNG** ➔ Kéo thả vào Canva.
