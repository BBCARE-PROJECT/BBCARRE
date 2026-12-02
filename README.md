# BBCare — Nền Tảng Chăm Sóc Y Tế Tại Nhà & Điều Phối Điều Dưỡng

![Java](https://img.shields.io/badge/Java-21_LTS-ED8B00?style=flat&logo=openjdk&logoColor=white)
![Spring Boot](https://img.shields.io/badge/Spring_Boot-3.3.4-6DB33F?style=flat&logo=springboot&logoColor=white)
![SQL Server](https://img.shields.io/badge/SQL_Server-Database-CC2927?style=flat&logo=microsoftsqlserver&logoColor=white)
![Selenium](https://img.shields.io/badge/Selenium-4.21.0-43B02A?style=flat&logo=selenium&logoColor=white)
![CI](https://github.com/BBCARE-PROJECT/BBCARRE/actions/workflows/ci.yml/badge.svg)

**BBCare Homecare** là nền tảng y tế số hỗ trợ đặt lịch điều dưỡng chăm sóc tại nhà theo ca/đa ngày, quản lý hồ sơ sức khỏe bệnh nhân, mua/thuê thiết bị y tế kèm hoàn cọc, tích hợp thanh toán **PayOS VietQR**, đăng nhập **Google OAuth2**, và **Trợ lý sức khỏe AI (BBAI - Gemini)**.

---

## Tính năng chính

| Cổng vận hành | Đường dẫn | Chức năng nổi bật |
| :--- | :--- | :--- |
| **Khách hàng (Customer)** | `/` | Đặt lịch điều dưỡng đơn/đa ngày, chọn điều dưỡng theo kỹ năng & lịch rảnh, xem hồ sơ sinh hiệu, cửa hàng mua/thuê thiết bị y tế, thanh toán PayOS VietQR, tư vấn & đặt ca với Trợ lý AI BBAI, đánh giá & khiếu nại. |
| **Điều dưỡng (Nurse)** | `/nurse` | Xem & nhận ca trực pending theo từng buổi lẻ/gói nhiều ngày, chống trùng lịch tự động, cập nhật sinh hiệu & ghi chú chăm sóc, hoàn thành ca trực, quản lý hồ sơ chuyên môn. |
| **Nhân viên vận hành (Staff)** | `/staff` | Điều phối ca trực, xử lý yêu cầu đổi ca/hủy ca & hoàn tiền, quản lý kho thiết bị y tế, duyệt đơn mua/thuê & gia hạn thuê, tiếp nhận khiếu nại và chat hỗ trợ. |
| **Quản trị viên (Admin)** | `/admin` | Tổng quan doanh thu & vận hành, quản lý tài khoản người dùng/điều dưỡng, giám sát dịch vụ & thiết bị. |
| **Xác thực (Auth)** | `/login` | Đăng nhập/đăng ký tài khoản chuẩn & tích hợp Google OAuth2 (Google Identity Services). |

---

## Công nghệ sử dụng

* **Backend:** Java 21, Spring Boot 3.3.4 (Web, Thymeleaf, Spring Data JPA / Hibernate)
* **Cơ sở dữ liệu:** Microsoft SQL Server (`bbcare_db`)
* **Frontend:** HTML5, Vanilla CSS3, Vanilla JavaScript (multi-portal architecture)
* **Tích hợp bên thứ ba:** PayOS (VietQR & Webhook), Google Gemini AI API, Google OAuth2
* **Kiểm thử tự động:** JUnit 5, Selenium 4.21.0 (Page Object Model + Data-Driven CSV), WebDriverManager

---

## Cấu trúc dự án

```text
.
├── .github/
│   ├── ISSUE_TEMPLATE/         # Mẫu báo lỗi (Bug Report)
│   ├── workflows/ci.yml        # GitHub Actions CI (Maven compile check)
│   └── pull_request_template.md
├── docs/                       # Tài liệu nghiệp vụ, kiểm thử & phân công
│   ├── BM01..BM09*.md          # Bộ tài liệu Test Plan, Business Rules, Defect/Summary Reports
│   ├── specs/                  # Đặc tả Use Case, DFD, Sequence Diagrams
│   ├── testing/                # Danh sách Test Cases & hướng dẫn Selenium Automation
│   └── team/                   # Kế hoạch phân công nhóm
├── src/
│   ├── main/
│   │   ├── java/com/example/demo/
│   │   │   ├── config/         # WebConfig, DataInitializer (tự động seed dữ liệu mẫu)
│   │   │   ├── controller/     # WebView & REST APIs (Auth, Appointment, Nurse, Order, PayOS, AI...)
│   │   │   ├── model/          # JPA Entities & DTOs
│   │   │   ├── repository/     # Spring Data JPA Repositories
│   │   │   └── service/        # Xử lý nghiệp vụ & PayOS HMAC signature
│   │   └── resources/
│   │       ├── static/         # CSS, JS, hình ảnh theo từng portal
│   │       ├── templates/      # Giao diện Thymeleaf (index, login, nurse, staff, admin)
│   │       ├── application.properties
│   │       └── application-local.properties.example
│   └── test/
│       ├── java/com/bbcare/automation/  # Selenium POM (base, pages, tests, utils)
│       └── resources/                   # config.properties & dữ liệu CSV testdata/
└── pom.xml
```

---

## Hướng dẫn cài đặt & khởi chạy nhanh

### Yêu cầu môi trường
* **JDK 21** trở lên *(không cần cài sẵn Maven — dự án đã tích hợp sẵn Maven Wrapper `mvnw` / `mvnw.cmd`)*
* *(Tùy chọn)* **Microsoft SQL Server** chạy trên cổng `1433` nếu chạy chế độ lưu dữ liệu bền vững.

---

### Cách 1: Chạy ngay trong 1 lệnh — KHÔNG cần cài SQL Server *(Chế độ Demo H2)*
Phù hợp khi mới `git clone` về muốn xem/test toàn bộ hệ thống ngay lập tức (dữ liệu mẫu gồm tài khoản, điều dưỡng, dịch vụ, thiết bị y tế, lịch hẹn sẽ tự động được nạp):

```bash
git clone https://github.com/BBCARE-PROJECT/BBCARRE.git
cd BBCARRE

# Windows
mvnw.cmd spring-boot:run -Dspring-boot.run.profiles=demo

# Linux / macOS
./mvnw spring-boot:run -Dspring-boot.run.profiles=demo
```

---

### Cách 2: Chạy đầy đủ với Microsoft SQL Server *(Mặc định)*
Ứng dụng sẽ **tự động tạo cơ sở dữ liệu `bbcare_db`** nếu chưa tồn tại và tự seed toàn bộ dữ liệu ban đầu.

1. Nếu mật khẩu `sa` trên máy bạn khác `sa`, sao chép file mẫu để cấu hình riêng (file này đã nằm trong `.gitignore`, không bị push lên Git):
   ```bash
   cp src/main/resources/application-local.properties.example src/main/resources/application-local.properties
   ```
   *(Các khóa PayOS, Gemini AI, Google OAuth2 là tùy chọn — nếu để trống, hệ thống tự động chạy chế độ Mock Sandbox VietQR và Trợ lý tư vấn nội bộ để vẫn trải nghiệm đầy đủ không lỗi.)*
2. Khởi chạy:
   ```bash
   # Windows
   mvnw.cmd spring-boot:run

   # Linux / macOS
   ./mvnw spring-boot:run
   ```

---

### Cổng truy cập & Tài khoản mẫu có sẵn

| Cổng | Đường dẫn | Email đăng nhập | Mật khẩu |
| :--- | :--- | :--- | :--- |
| **Khách hàng (Customer)** | `http://localhost:8080` | `khachhang@gmail.com` | `BBCare@2026` |
| **Điều dưỡng (Nurse)** | `http://localhost:8080/nurse` | `anhhong.nurse@bbcare.vn` *(hoặc `minh@bbcare.vn`)* | `BBCare@2026` |
| **Nhân viên (Staff)** | `http://localhost:8080/staff` | `ha.nguyen@bbcare.vn` | `BBCare@2026` |
| **Quản trị (Admin)** | `http://localhost:8080/admin` | `admin@bbcare.vn` | `BBCare@2026` |
| **Đăng nhập chung** | `http://localhost:8080/login` | — | — |

---

## Kiểm thử tự động (Selenium & JUnit 5)

Đảm bảo ứng dụng đang chạy tại `http://localhost:8080`, sau đó chạy:

```bash
# Biên dịch toàn bộ source & test
mvn test-compile

# Chạy toàn bộ bộ test Selenium
mvn test

# Chạy riêng một test class (ví dụ LoginTest)
mvn test -Dtest=LoginTest

# Xuất báo cáo HTML Surefire (target/site/surefire-report.html)
mvn surefire-report:report-only
```

---

## Quy trình Git & Đóng góp (Branching Strategy)

Dự án áp dụng mô hình **Feature Branch Workflow** với 2 nhánh chính cố định:

* `main` — Nhánh ổn định (Production / Release), **không push trực tiếp**.
* `develop` — Nhánh tích hợp chung cho toàn nhóm.
* `feature/<tên>`, `fix/<tên>`, `chore/<tên>`, `docs/<tên>` — Các nhánh chức năng cắt từ `develop`.

**Luồng làm việc chuẩn:**
1. Cập nhật nhánh tích hợp: `git checkout develop && git pull origin develop`
2. Tạo nhánh chức năng: `git checkout -b feature/<ten-chuc-nang>`
3. Commit theo chuẩn **Conventional Commits** (`feat:`, `fix:`, `refactor:`, `docs:`, `chore:`, `test:`).
4. Push nhánh và mở **Pull Request vào `develop`** (đảm bảo CI build xanh).
5. Khi hoàn tất giai đoạn, mở **Pull Request từ `develop` → `main`** để chốt bản phát hành.

---

## Tài liệu tham khảo

* [Kế hoạch kiểm thử (BM01)](docs/BM01_TestPlan.md) | [Quy tắc nghiệp vụ (BM02)](docs/BM02_BusinessRules.md)
* [Tổng hợp Test Cases](docs/testing/DANH_SACH_TAT_CA_TEST_CASES.md) | [Hướng dẫn Automation Selenium](docs/testing/HuongDan_automation_RBL.md)
* [Đặc tả Use Case & DFD](docs/specs/USE_CASE_AND_DATA_FLOW_SPECIFICATION.md) | [Sequence Diagram Booking](docs/SEQUENCE_DIAGRAM_BOOKING.md)
* [Kế hoạch phân công nhóm 5 người](docs/team/KE_HOACH_PHAN_CONG_5_NGUOI.md)
