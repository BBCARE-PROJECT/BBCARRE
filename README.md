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

## Hướng dẫn cài đặt & khởi chạy

### 1. Yêu cầu môi trường
* **JDK 21** trở lên
* **Maven 3.9+** (hoặc dùng Maven Wrapper `./mvnw` / `mvnw.cmd`)
* **Microsoft SQL Server** (đang chạy trên cổng `1433`)

### 2. Tạo cơ sở dữ liệu
```sql
CREATE DATABASE bbcare_db;
```
*(Bảng dữ liệu và dữ liệu mẫu ban đầu sẽ được Hibernate & `DataInitializer` tự động khởi tạo khi ứng dụng chạy lần đầu.)*

### 3. Cấu hình bí mật local (Bảo mật)
Không hardcode API key vào `application.properties`. Sao chép file mẫu và điền thông tin của bạn:

```bash
cp src/main/resources/application-local.properties.example src/main/resources/application-local.properties
```

Chỉnh sửa `src/main/resources/application-local.properties` (file này đã nằm trong `.gitignore`):
```properties
spring.datasource.username=sa
spring.datasource.password=YOUR_SQL_SERVER_PASSWORD

# Tùy chọn — bỏ trống nếu chỉ chạy chế độ Mock/Local
payos.client-id=YOUR_PAYOS_CLIENT_ID
payos.api-key=YOUR_PAYOS_API_KEY
payos.checksum-key=YOUR_PAYOS_CHECKSUM_KEY
gemini.api.key=YOUR_GEMINI_API_KEY
google.client.id=YOUR_GOOGLE_CLIENT_ID
google.client.secret=YOUR_GOOGLE_CLIENT_SECRET
```
*(Ngoài ra ứng dụng cũng hỗ trợ nạp trực tiếp qua biến môi trường: `DB_PASSWORD`, `PAYOS_API_KEY`, `GEMINI_API_KEY`, `GOOGLE_CLIENT_SECRET`...)*

### 4. Chạy ứng dụng
```bash
# Linux / macOS
./mvnw spring-boot:run

# Windows
mvnw.cmd spring-boot:run
```
Truy cập ứng dụng tại:
* Trang khách hàng: `http://localhost:8080`
* Đăng nhập: `http://localhost:8080/login`
* Cổng Điều dưỡng: `http://localhost:8080/nurse`
* Cổng Nhân viên: `http://localhost:8080/staff`
* Cổng Quản trị: `http://localhost:8080/admin`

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
