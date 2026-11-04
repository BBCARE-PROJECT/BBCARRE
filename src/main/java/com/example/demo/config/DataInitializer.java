package com.example.demo.config;

import com.example.demo.model.Appointment;
import com.example.demo.model.Nurse;
import com.example.demo.model.Order;
import com.example.demo.model.OrderItem;
import com.example.demo.model.Product;
import com.example.demo.model.User;
import com.example.demo.repository.AppointmentRepository;
import com.example.demo.repository.NurseRepository;
import com.example.demo.repository.OrderItemRepository;
import com.example.demo.repository.OrderRepository;
import com.example.demo.repository.ProductRepository;
import com.example.demo.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

import java.util.List;

@Component
public class DataInitializer implements CommandLineRunner {

    @Autowired
    private NurseRepository nurseRepository;

    @Autowired
    private AppointmentRepository appointmentRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private ProductRepository productRepository;

    @Autowired
    private OrderRepository orderRepository;

    @Autowired
    private OrderItemRepository orderItemRepository;

    @Autowired
    private com.example.demo.repository.MedicalServiceRepository medicalServiceRepository;

    @Autowired
    private com.example.demo.repository.ReviewRepository reviewRepository;

    @Autowired
    private org.springframework.jdbc.core.JdbcTemplate jdbcTemplate;

    @Override
    public void run(String... args) throws Exception {
        // Tự động nâng cấp các cột bảng appointments sang NVARCHAR và sửa dữ liệu bị lỗi dấu ?
        try {
            jdbcTemplate.execute("ALTER TABLE appointments ALTER COLUMN refund_bank_name NVARCHAR(150)");
            jdbcTemplate.execute("ALTER TABLE appointments ALTER COLUMN refund_account_holder NVARCHAR(150)");
            jdbcTemplate.execute("ALTER TABLE appointments ALTER COLUMN refund_account_number NVARCHAR(100)");
            jdbcTemplate.execute("ALTER TABLE appointments ALTER COLUMN refund_note NVARCHAR(500)");
            jdbcTemplate.execute("ALTER TABLE appointments ALTER COLUMN nurse_cancel_reason NVARCHAR(500)");
            jdbcTemplate.execute("ALTER TABLE appointments ALTER COLUMN staff_cancel_note NVARCHAR(500)");

            // Khôi phục các chuỗi bị lỗi dấu ? sang tiếng Việt chuẩn
            jdbcTemplate.execute("UPDATE appointments SET refund_bank_name = N'Chờ khách cung cấp' WHERE refund_bank_name LIKE '%Ch?%'");
            jdbcTemplate.execute("UPDATE appointments SET refund_account_number = REPLACE(refund_account_number, 'Liên h?', N'Liên hệ') WHERE refund_account_number LIKE '%Liên h?%'");
            jdbcTemplate.execute("UPDATE appointments SET refund_account_holder = N'BỆNH NHÂN' WHERE refund_account_holder LIKE '%B?NH%'");
            System.out.println(">> Đã nâng cấp các cột bảng appointments sang NVARCHAR và chuẩn hóa tiếng Việt thành công!");
        } catch (Exception ex) {
            System.out.println(">> Ghi chú nâng cấp NVARCHAR: " + ex.getMessage());
        }

        // 1. Tự động khởi tạo 5 tài khoản mẫu cho 4 Actor
        if (userRepository.count() == 0) {
            User uAdmin = new User("admin@bbcare.vn", "BBCare@2026", "Quản Trị Viên BBCare", "0901 000 999", "ADMIN");
            User uStaff = new User("ha.nguyen@bbcare.vn", "BBCare@2026" +
                    "", "Nguyễn Thu Hà", "0905 888 999", "STAFF");
            User uNurseHong = new User("anhhong.nurse@bbcare.vn", "BBCare@2026", "ĐD. Nguyễn Thị Ánh Hồng", "0905 678 899", "NURSE");
            User uNurseMinh = new User("minh@bbcare.vn", "BBCare@2026", "ĐD. Nguyễn Văn Minh", "0905 111 222", "NURSE");
            User uCustomer = new User("khachhang@gmail.com", "BBCare@2026", "Nguyễn Văn An", "0908 786 168", "CUSTOMER");

            uAdmin.setIsVerified(true);
            uStaff.setIsVerified(true);
            uNurseHong.setIsVerified(true);
            uNurseMinh.setIsVerified(true);
            uCustomer.setIsVerified(true);

            userRepository.saveAll(List.of(uAdmin, uStaff, uNurseHong, uNurseMinh, uCustomer));
            System.out.println(">> Đã khởi tạo dữ liệu mẫu cho 5 Tài khoản (Admin, Staff, Nurse Ánh Hồng, Nurse Minh, Customer) vào SQL Server!");
        }

        // Tự động kiểm tra và tạo tài khoản đăng nhập (role NURSE) cho TOÀN BỘ 8 Điều dưỡng
        String[][] allNursesAccounts = {
            {"mai@bbcare.vn", "0905 222 333", "ĐD. Trần Thị Mai"},
            {"lan@bbcare.vn", "0905 333 444", "ĐD. Trần Thị Lan"},
            {"quan@bbcare.vn", "0905 444 555", "BS. Lê Hoàng Quân"},
            {"ha@bbcare.vn", "0905 555 666", "ĐD. Phạm Thanh Hà"},
            {"thao@bbcare.vn", "0905 666 777", "ĐD. Hoàng Thu Thảo"},
            {"bao@bbcare.vn", "0905 777 888", "ĐD. Đặng Quốc Bảo"},
            {"minh@bbcare.vn", "0905 111 222", "ĐD. Nguyễn Văn Minh"},
            {"anhhong.nurse@bbcare.vn", "0905 678 899", "ĐD. Nguyễn Thị Ánh Hồng"}
        };

        for (String[] acc : allNursesAccounts) {
            String email = acc[0];
            String phone = acc[1];
            String fullName = acc[2];
            java.util.Optional<User> uOpt = userRepository.findByEmail(email);
            if (uOpt.isEmpty()) {
                User nurseUser = new User(email, "BBCare@2026", fullName, phone, "NURSE");
                nurseUser.setIsVerified(true);
                userRepository.save(nurseUser);
            } else {
                User u = uOpt.get();
                u.setRole("NURSE");
                u.setIsVerified(true);
                if (u.getPhone() == null || u.getPhone().isBlank()) u.setPhone(phone);
                u.setFullName(fullName);
                userRepository.save(u);
            }
        }

        // Đảm bảo có tài khoản chưa kích hoạt (inactive) để phục vụ RULE-LOGIN-05 trong kiểm thử tự động
        if (userRepository.findByEmail("inactive@bbcare.vn").isEmpty()) {
            User uInactive = new User("inactive@bbcare.vn", "BBCare@2026", "Tài Khoản Chưa Kích Hoạt", "0909 000 111", "CUSTOMER");
            uInactive.setIsVerified(false);
            userRepository.save(uInactive);
            System.out.println(">> Đã tạo tài khoản mẫu chưa kích hoạt (inactive@bbcare.vn) để kiểm thử RULE-LOGIN-05!");
        }

        // Tự động kiểm tra và chữa lỗi font Unicode tiếng Việt '?' cho các tài khoản
        try {
            userRepository.findByEmail("khachhang@gmail.com").ifPresent(u -> {
                if (u.getFullName() == null || u.getFullName().contains("?") || !u.getFullName().equals("Nguyễn Văn An")) {
                    u.setFullName("Nguyễn Văn An");
                    u.setAddress("Lô 02-B2-05 Hoàng Trung Thông, Q. Liên Chiểu, Đà Nẵng");
                    userRepository.save(u);
                }
            });
            userRepository.findByEmail("admin@bbcare.vn").ifPresent(u -> {
                if (u.getFullName() == null || u.getFullName().contains("?")) {
                    u.setFullName("Quản Trị Viên BBCare");
                    userRepository.save(u);
                }
            });
            userRepository.findByEmail("ha.nguyen@bbcare.vn").ifPresent(u -> {
                if (u.getFullName() == null || u.getFullName().contains("?")) {
                    u.setFullName("Nguyễn Thu Hà");
                    userRepository.save(u);
                }
            });
            userRepository.findByEmail("anhhong.nurse@bbcare.vn").ifPresent(u -> {
                if (u.getFullName() == null || u.getFullName().contains("?")) {
                    u.setFullName("ĐD. Nguyễn Thị Ánh Hồng");
                    userRepository.save(u);
                }
            });
            userRepository.findByEmail("minh@bbcare.vn").ifPresent(u -> {
                if (u.getFullName() == null || u.getFullName().contains("?")) {
                    u.setFullName("ĐD. Nguyễn Văn Minh");
                    userRepository.save(u);
                }
            });
            userRepository.findAll().forEach(u -> {
                if (u.getEmail() != null && u.getEmail().toLowerCase().contains("bao") && u.getFullName() != null && (u.getFullName().contains("?") || u.getFullName().equalsIgnoreCase("Dinh Gia B?o") || u.getFullName().equalsIgnoreCase("Dinh GIA B?O"))) {
                    u.setFullName("Đinh Gia Bảo");
                    u.setAddress("Đà Nẵng");
                    userRepository.save(u);
                }
            });
        } catch (Exception ex) {
            System.err.println(">> Bỏ qua bước kiểm tra Unicode tài khoản: " + ex.getMessage());
        }

        // 2. Tự động khởi tạo 8 điều dưỡng mẫu (đảm bảo luôn đầy đủ cả 8 điều dưỡng)
        List<Nurse> defaultNurses = List.of(
            new Nurse("minh", "DD01", "ĐD. Nguyễn Văn Minh", "Chuyên Khoa Ngoại & Vết Thương Mổ", "Hải Châu & Thanh Khê", "0905 111 222", "https://images.unsplash.com/photo-1622253692010-333f2da6031d?auto=format&fit=crop&q=80&w=300", 4.9, 128, "ACTIVE"),
            new Nurse("mai", "DD02", "ĐD. Trần Thị Mai", "Chăm Sóc Hậu Phẫu & Người Già Liệt Giường", "Hải Châu & Cẩm Lệ", "0905 222 333", "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&q=80&w=300", 5.0, 95, "ACTIVE"),
            new Nurse("lan", "DD03", "ĐD. Trần Thị Lan", "Nhi Khoa & Chăm Sóc Sơ Sinh Tại Nhà", "Hải Châu & Thanh Khê", "0905 333 444", "https://images.unsplash.com/photo-1584515979956-d9f6e5d09982?auto=format&fit=crop&q=80&w=300", 4.8, 87, "ACTIVE"),
            new Nurse("quan", "DD04", "BS. Lê Hoàng Quân", "Phục Hồi Chức Năng & Vật Lý Trị Liệu", "Sơn Trà & Ngũ Hành Sơn", "0905 444 555", "https://images.unsplash.com/photo-1537368910025-700350fe46c7?auto=format&fit=crop&q=80&w=300", 4.9, 110, "ACTIVE"),
            new Nurse("ha", "DD05", "ĐD. Phạm Thanh Hà", "Hồi Sức Cấp Cứu & Trực Đêm Oxy", "Liên Chiểu & Cẩm Lệ", "0905 555 666", "https://images.unsplash.com/photo-1582750433449-648ed127bb54?auto=format&fit=crop&q=80&w=300", 4.8, 82, "ACTIVE"),
            new Nurse("thao", "DD06", "ĐD. Hoàng Thu Thảo", "Chăm Sóc Người Già & Hộ Lý Tại Chỗ", "Ngũ Hành Sơn & Sơn Trà", "0905 666 777", "https://images.unsplash.com/photo-1551836022-d5d88e9218df?auto=format&fit=crop&q=80&w=300", 4.9, 78, "ACTIVE"),
            new Nurse("bao", "DD07", "ĐD. Đặng Quốc Bảo", "Điều Dưỡng Ngoại Viện & Cấp Cứu Ban Đêm", "Cẩm Lệ & Hải Châu", "0905 777 888", "https://images.unsplash.com/photo-1579684385127-1ef15d508118?auto=format&fit=crop&q=80&w=300", 4.8, 104, "ACTIVE"),
            new Nurse("hong", "DD08", "ĐD. Nguyễn Thị Ánh Hồng", "Hồi Sức Cấp Cứu & Chăm Sóc Người Cao Tuổi", "Liên Chiểu & Hải Châu", "0905 678 899", "anhhong.nurse@bbcare.vn", "https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&q=80&w=300", 5.0, 156, "ACTIVE")
        );
        for (Nurse dn : defaultNurses) {
            if (!nurseRepository.existsById(dn.getId())) {
                nurseRepository.save(dn);
            } else {
                nurseRepository.findById(dn.getId()).ifPresent(n -> {
                    n.setFullName(dn.getFullName());
                    n.setSpecialty(dn.getSpecialty());
                    n.setPhone(dn.getPhone());
                    nurseRepository.save(n);
                });
            }
        }
        nurseRepository.findById("hong").ifPresent(n -> {
            n.setFullName("ĐD. Nguyễn Thị Ánh Hồng");
            n.setSpecialty("Hồi Sức Cấp Cứu & Chăm Sóc Người Cao Tuổi");
            n.setPhone("0905 678 899");
            n.setAvatar("https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&q=80&w=300");
            nurseRepository.save(n);
        });
        nurseRepository.findById("lan").ifPresent(n -> {
            n.setAvatar("https://images.unsplash.com/photo-1584515979956-d9f6e5d09982?auto=format&fit=crop&q=80&w=300");
            nurseRepository.save(n);
        });
        System.out.println(">> Đã kiểm tra và đồng bộ đầy đủ 8 Điều dưỡng (bao gồm ĐD. Nguyễn Thị Ánh Hồng) vào SQL Server!");

        // 3. Tự động khởi tạo danh mục Thiết bị y tế trong kho (Sử dụng đúng ảnh thực tế đã upload từ staff)
        if (productRepository.count() == 0) {
            Product p1 = new Product("p_oxy_machine", "Máy Tạo Oxy (5L / 10L)", "hohap", 12500000.0, 350000.0, 3000000.0, "/uploads/may_tho.png", 12, "AVAILABLE");
            p1.setDescription("Tự lọc oxy tinh khiết từ không khí, cắm điện dùng liên tục 24/7.");

            Product p2 = new Product("p_cpap_bipap", "Bình OXI Y Tế 40L", "hohap", 18000000.0, 400000.0, 4000000.0, "/uploads/Screenshot_2026-10-14_090043_1791943286228.png", 10, "AVAILABLE");
            p2.setDescription("Bình oxy y tế tinh khiết 99.5%, có van điều áp và mặt nạ thở tại nhà.");

            Product p3 = new Product("p_ventilator", "Máy Thở Đa Năng Ventilator", "hohap", 45000000.0, 850000.0, 10000000.0, "/uploads/Screenshot_2026-10-14_085901_1791943175245.png", 5, "AVAILABLE");
            p3.setDescription("Máy thở xâm nhập và không xâm nhập điều trị hồi sức tích cực tại nhà.");

            Product p4 = new Product("p_suction_machine", "Máy Hút Dịch Y Tế Yuwell", "hohap", 2200000.0, 120000.0, 1000000.0, "/uploads/Screenshot_2026-10-14_083105_1791941547792.png", 15, "AVAILABLE");
            p4.setDescription("Máy hút dịch mũi họng và đờm nhớt Yuwell giúp thông thoáng đường thở.");

            Product p5 = new Product("p_hospital_bed", "Giường Bệnh Nhân Y Tế Đa Năng", "dichuyen", 9500000.0, 250000.0, 3000000.0, "/uploads/p_hospital_bed.jpg", 10, "AVAILABLE");
            p5.setDescription("Nâng hạ đầu, nâng hạ chân, tích hợp bô vệ sinh và thành chắn an toàn.");

            Product p6 = new Product("p_wheelchair", "Xe Lăn Y Tế Gấp Gọn", "dichuyen", 2800000.0, 100000.0, 1000000.0, "/uploads/Screenshot_2026-10-14_085630_1791943067184.png", 20, "AVAILABLE");
            p6.setDescription("Xe lăn tay y tế gấp gọn có đệm tựa đầu và phanh an toàn cho người bệnh.");

            Product p7 = new Product("p_anti_bedsore_mat", "Đệm Hơi Chống Loét Y Khoa", "dichuyen", 1150000.0, 80000.0, 500000.0, "/uploads/p_anti_bedsore_mat.jpg", 25, "AVAILABLE");
            p7.setDescription("Cơ chế đảo múi khí tự động chống hoại tử da cho người nằm liệt lâu ngày.");

            Product p8 = new Product("p_spo2_monitor", "Máy Đo SpO2 Cầm Tay uPM50", "hohap", 850000.0, 50000.0, 500000.0, "/uploads/Screenshot_2026-10-14_083300_1791941608938.png", 30, "AVAILABLE");
            Product p9 = new Product("p_commode_walker", "Ghế Bô Vệ Sinh & Khung Tập Đi", "dichuyen", 650000.0, 50000.0, 500000.0, "/uploads/p_commode_walker.jpg", 20, "AVAILABLE");
            Product p10 = new Product("p_syringe_pump", "Bơm Tiêm Điện Terumo TE-SS700", "dieutri", 14000000.0, 200000.0, 2000000.0, "/uploads/Screenshot_2026-10-14_085150_1791942745173.png", 10, "AVAILABLE");
            Product p11 = new Product("p_infrared_lamp", "Đèn Hồng Ngoại / Máy Vật Lý Trị Liệu", "dieutri", 1200000.0, 70000.0, 500000.0, "/uploads/p_infrared_lamp.jpg", 15, "AVAILABLE");
            Product p12 = new Product("p_jaundice_lamp", "Máy Chiếu Đèn Trị Vàng Da Trẻ Sơ Sinh", "dieutri", 7200000.0, 200000.0, 2000000.0, "/uploads/p_jaundice_lamp.jpg", 6, "AVAILABLE");
            Product p13 = new Product("p_tpcn1", "TPCN Bổ Khớp Blackmores Glucosamine 1500mg", "tpcn", 480000.0, 0.0, 0.0, "/uploads/Screenshot_2026-10-14_084650_1791942441805.png", 50, "AVAILABLE");
            Product p14 = new Product("p_tpcn3", "Viên Uống Hoạt Huyết Bổ Não Ginkgo Natto TTF", "tpcn", 360000.0, 0.0, 0.0, "/uploads/Screenshot_2026-10-14_085356_1791942877833.png", 40, "AVAILABLE");
            Product p15 = new Product("p_tpcn_omega", "Dầu Cá Tinh Khiết Omega-3 Tim Mạch", "tpcn", 420000.0, 0.0, 0.0, "/uploads/p_tpcn_omega.jpg", 45, "AVAILABLE");
            Product p16 = new Product("p_tpcn_calci", "Canxi Nano & Vitamin D3 Chống Loãng Xương", "tpcn", 250000.0, 0.0, 0.0, "/uploads/p_tpcn_calci.jpg", 60, "AVAILABLE");
            Product p17 = new Product("p_gac", "Nước Muối Sinh Lý Vĩnh Phúc 500ml & Gạc Y Tế", "vattu", 85000.0, 0.0, 0.0, "/uploads/Screenshot_2026-10-14_074909_1791941518066.png", 99, "AVAILABLE");
            Product p18 = new Product("p_bang", "Băng Dán Vô Trùng Urgo Waterproof Chống Nước", "vattu", 95000.0, 0.0, 0.0, "/uploads/Screenshot_2026-10-14_074443_1791938730848.png", 75, "AVAILABLE");

            productRepository.saveAll(List.of(p1, p2, p3, p4, p5, p6, p7, p8, p9, p10, p11, p12, p13, p14, p15, p16, p17, p18));
            System.out.println(">> Đã khởi tạo đủ 18 Thiết bị y tế với hình ảnh thực tế vào SQL Server!");
        }

        // Đảm bảo có sản phẩm hết hàng (stock = 0) để kiểm thử RULE-CART-07
        if (!productRepository.existsById("p_out_of_stock")) {
            Product pOut = new Product("p_out_of_stock", "Nhiệt Kế Hồng Ngoại Điện Tử Omron MC-720", "vattu", 650000.0, 0.0, 0.0, "/uploads/Screenshot_2026-10-14_083300_1791941608938.png", 0, "OUT_OF_STOCK");
            pOut.setDescription("Nhiệt kế đo trán hồng ngoại không tiếp xúc Omron chính hãng (Hiện đang tạm hết hàng).");
            productRepository.save(pOut);
            System.out.println(">> Đã tạo sản phẩm mẫu hết hàng (p_out_of_stock, stock=0) để kiểm thử RULE-CART-07!");
        }

        // 4. Khởi tạo Ca hẹn mẫu có liên kết User (Đảm bảo khách hàng Nguyễn Văn An luôn có dữ liệu đầy đủ)
        User cust = userRepository.findAll().stream().filter(u -> "CUSTOMER".equals(u.getRole())).findFirst().orElse(null);
        Nurse quan = nurseRepository.findById("quan").orElse(null);
        Nurse mai = nurseRepository.findById("mai").orElse(null);
        Nurse hong = nurseRepository.findById("hong").orElse(null);
        Nurse ha = nurseRepository.findById("ha").orElse(null);

        // Tự động dọn dẹp các bản ghi trùng mã ca (ví dụ 2 bản ghi #BK-9481) nếu có trong SQL Server
        List<String> knownCodes = List.of("#BK-9481", "#BK-8821", "#BK-8819", "#BK-8825", "APP-101", "APP-102", "#BK-9520", "#BK-9650");
        for (String c : knownCodes) {
            List<Appointment> dupes = appointmentRepository.findAllByCode(c);
            if (dupes.size() > 1) {
                for (int i = 1; i < dupes.size(); i++) {
                    appointmentRepository.delete(dupes.get(i));
                }
                System.out.println(">> Đã dọn dẹp bản ghi trùng lặp của mã ca: " + c);
            }
        }

        if (appointmentRepository.findAllByCode("#BK-8821").isEmpty()) {
            Appointment a1 = new Appointment("#BK-8821", "Nguyễn Văn An", "0908 786 168", "Lô 02-B2-05 Hoàng Trung Thông, Q. Liên Chiểu, TP. Đà Nẵng", "Chăm sóc phục hồi sau phẫu thuật", quan, "2026-10-11", "08:00 - 10:30 (Sáng)", "completed", "Bệnh nhân cần tập đi", 350000.0);
            a1.setUser(cust);
            a1.setRating(5.0);
            a1.setReview("Bác sĩ Quân xoa bóp và tập phục hồi rất ân cần, tôi đỡ mỏi nhiều.");
            appointmentRepository.save(a1);
        }

        if (appointmentRepository.findAllByCode("#BK-8819").isEmpty()) {
            Appointment a2 = new Appointment("#BK-8819", "Bà Trần Ánh Nguyệt (72 tuổi)", "0912 345 678", "88 Lê Lợi, Hải Châu, Đà Nẵng", "Rửa vết thương & Thay băng cắt chỉ", mai, "2026-10-11", "14:00 - 16:30 (Chiều)", "completed", "Chăm sóc định kỳ", 280000.0);
            a2.setUser(cust);
            a2.setRating(5.0);
            a2.setReview("Chị Mai làm rất nhẹ nhàng, vết thương không bị đau rát, chu đáo 10/10.");
            appointmentRepository.save(a2);
        }

        if (appointmentRepository.findAllByCode("#BK-8825").isEmpty()) {
            Appointment a3 = new Appointment("#BK-8825", "Bé Lê Gia Huy (5 tuổi)", "0934 567 890", "45 Điện Biên Phủ, Thanh Khê, Đà Nẵng", "Tiêm thuốc & Theo dõi sốt co giật", null, "2026-10-12", "11:00 - 13:00 (Trưa)", "pending", "Chờ phân công điều dưỡng", 300000.0);
            a3.setUser(cust);
            appointmentRepository.save(a3);
        }

        if (appointmentRepository.findAllByCode("APP-101").isEmpty()) {
            Appointment an1 = new Appointment("APP-101", "Nguyễn Văn An", "0908 786 168", "Lô 02-B2-05 Hoàng Trung Thông, Q. Liên Chiểu, TP. Đà Nẵng", "Thay băng & Rửa vết thương mổ", quan, "2026-10-10", "08:00 - 10:00 (Sáng)", "completed", "Rửa vết mổ vô trùng, thay băng sạch sẽ", 250000.0);
            an1.setUser(cust);
            an1.setBloodPressure("120/80 mmHg");
            an1.setHeartRate("75");
            an1.setSpo2("98");
            an1.setRating(5.0);
            an1.setReview("Điều dưỡng thao tác vô khuẩn rất chuẩn, vết mổ khô ráo mau lành.");
            appointmentRepository.save(an1);
        }

        if (appointmentRepository.findAllByCode("APP-102").isEmpty()) {
            Appointment an2 = new Appointment("APP-102", "Nguyễn Văn An", "0908 786 168", "Lô 02-B2-05 Hoàng Trung Thông, Q. Liên Chiểu, TP. Đà Nẵng", "Theo dõi sinh hiệu & Thở Oxy tại nhà (Gói 3 ngày)", mai, "2026-10-10", "14:00 - 16:00 (Chiều)", "completed", "Theo dõi huyết áp và SpO2 định kỳ", 960000.0);
            an2.setUser(cust);
            an2.setShiftCount(3);
            an2.setPricePerShift(320000.0);
            an2.setScheduleDaysJson("[{\"dayIndex\":1,\"date\":\"2026-10-10\",\"slot\":\"14:00 - 16:00 (Chiều)\",\"label\":\"Ngày 1 - 10/10 (Chiều 14:00 - 16:00)\",\"status\":\"COMPLETED\",\"statusText\":\"Đã kết thúc\",\"vitals\":{\"bp\":\"125/82 mmHg\",\"hr\":\"76 nhịp/phút\",\"spo2\":\"97%\"}},{\"dayIndex\":2,\"date\":\"2026-10-11\",\"slot\":\"14:00 - 16:00 (Chiều)\",\"label\":\"Ngày 2 - 11/10 (Chiều 14:00 - 16:00)\",\"status\":\"COMPLETED\",\"statusText\":\"Đã kết thúc\",\"vitals\":{\"bp\":\"122/80 mmHg\",\"hr\":\"74 nhịp/phút\",\"spo2\":\"98%\"}},{\"dayIndex\":3,\"date\":\"2026-10-12\",\"slot\":\"14:00 - 16:00 (Chiều)\",\"label\":\"Ngày 3 - 12/10 (Chiều 14:00 - 16:00)\",\"status\":\"COMPLETED\",\"statusText\":\"Đã kết thúc\",\"vitals\":{\"bp\":\"120/80 mmHg\",\"hr\":\"72 nhịp/phút\",\"spo2\":\"99%\"}}]");
            appointmentRepository.save(an2);
        }

        if (appointmentRepository.findAllByCode("#BK-9481").isEmpty()) {
            Appointment an3 = new Appointment("#BK-9481", "Nguyễn Văn An", "0908 786 168", "Lô 02-B2-05 Hoàng Trung Thông, Q. Liên Chiểu, TP. Đà Nẵng", "Chăm sóc y tế tại nhà & theo dõi sức khỏe", hong, "2026-10-28", "07:00 – 12:00", "completed", "Theo dõi chỉ số sinh hiệu định kỳ", 400000.0);
            an3.setUser(cust);
            an3.setBloodPressure("120/80 mmHg");
            an3.setHeartRate("76");
            an3.setSpo2("99");
            appointmentRepository.save(an3);
        }

        if (appointmentRepository.findAllByCode("#BK-9520").isEmpty()) {
            Appointment an4 = new Appointment("#BK-9520", "Nguyễn Văn An", "0908 786 168", "Lô 02-B2-05 Hoàng Trung Thông, Q. Liên Chiểu, TP. Đà Nẵng", "Chăm sóc người bệnh & vật lý trị liệu", ha, "2026-10-27", "13:00 – 18:00", "completed", "Hỗ trợ xoa bóp và tập cử động chân", 400000.0);
            an4.setUser(cust);
            an4.setRating(5.0);
            appointmentRepository.save(an4);
        }

        if (appointmentRepository.findAllByCode("#BK-9650").isEmpty()) {
            Appointment an5 = new Appointment("#BK-9650", "Nguyễn Văn An", "0908 786 168", "Lô 02-B2-05 Hoàng Trung Thông, Q. Liên Chiểu, TP. Đà Nẵng", "Theo dõi sinh hiệu & Chăm sóc tận nhà", hong, "2026-10-30", "07:00 – 12:00", "confirmed", "Chăm sóc sức khỏe định kỳ", 400000.0);
            an5.setUser(cust);
            appointmentRepository.save(an5);
        }
        System.out.println(">> Đã kiểm tra và đảm bảo toàn bộ Ca hẹn của Nguyễn Văn An có mặt trong SQL Server!");

        // 5. Khởi tạo Đơn hàng: Để trống để người dùng tạo đơn hàng thật từ giỏ hàng / Store
        System.out.println(">> Đơn hàng: Sẵn sàng đồng bộ trực tiếp từ giao dịch của khách hàng!");

        // 6. Khởi tạo Dịch vụ Y tế mẫu (Medical Services & Skills)
        if (medicalServiceRepository.count() == 0) {
            com.example.demo.model.MedicalService s1 = new com.example.demo.model.MedicalService(
                "xecuuThuong",
                "Dịch Vụ Xe Cứu Thương Chuyển Viện Khẩn Cấp",
                "<i class=\"fa-solid fa-truck-medical\"></i> ĐẶT XE CẤP CỨU CHUYỂN VIỆN KHẨN CẤP 24/7",
                "fa-truck-medical",
                500000.0,
                "Có mặt sau 10 - 15 phút gọi điện, trang bị máy thở, bình oxy y tế, máy Monitor theo dõi nhịp tim.",
                "<p><strong>Homecare BBCare</strong> cung cấp dịch vụ xe cấp cứu và chuyển viện khẩn cấp 24/7 tại TP. Đà Nẵng và các tỉnh lân cận với trang thiết bị hồi sức hiện đại trên xe.</p><h3>Ưu Điểm Của Đội Xe Cấp Cứu BBCare:</h3><ul><li>Có mặt sau 10 - 15 phút gọi điện.</li><li>Trang bị máy thở, bình oxy y tế, máy Monitor theo dõi nhịp tim và cáng cứu thương chống xóc.</li><li>Có Y tá / Điều dưỡng đi kèm chăm sóc bệnh nhân suốt lộ trình.</li><li>Đưa đón bệnh nhân chuyển viện hoặc xuất viện về nhà an toàn.</li></ul>",
                "MAIN_SERVICE",
                true
            );

            com.example.demo.model.MedicalService s2 = new com.example.demo.model.MedicalService(
                "binhoxy",
                "Dịch Vụ Cho Thuê Bình Oxy & Máy Tạo Oxy Tận Nhà",
                "<i class=\"fa-solid fa-cloud\"></i> THUÊ BÌNH OXY & MÁY TẠO OXY TẬN NHÀ 24/7",
                "fa-cloud",
                120000.0,
                "Cung cấp giải pháp cho thuê bình oxy 10L - 40L tận nhà 24/7 tại Đà Nẵng, oxy tinh khiết 99.5%.",
                "<p>Cung cấp giải pháp cho thuê bình oxy 10L - 40L tận nhà 24/7 tại Đà Nẵng.</p><h3>Ưu Điểm Dịch Vụ:</h3><ul><li>Oxy tinh khiết 99.5% chuẩn Bộ Y Tế.</li><li>Giao nhanh 15-30 phút tận nhà.</li><li>Lắp đặt và hướng dẫn vận hành chu đáo bởi Kỹ thuật viên y tế.</li></ul>",
                "MAIN_SERVICE",
                true
            );

            com.example.demo.model.MedicalService s3 = new com.example.demo.model.MedicalService(
                "dieuduong",
                "Dịch Vụ Đặt Ca Điều Dưỡng & Hộ Lý Chăm Sóc Tại Nhà",
                "<i class=\"fa-solid fa-user-nurse\"></i> ĐẶT CA Y TÁ TẠI NHÀ",
                "fa-user-nurse",
                220000.0,
                "Chăm sóc người bệnh tại nhà chuyên nghiệp chuẩn y khoa, trực ca ngày, ca đêm hoặc trọn gói 24/24.",
                "<p>Chăm sóc người bệnh tại nhà chuyên nghiệp chuẩn y khoa với đội ngũ Điều dưỡng tốt nghiệp chính quy, giàu kinh nghiệm.</p><h3>Các Hạng Mục Chăm Sóc:</h3><ul><li>Thay băng rửa vết mổ vô trùng, cắt chỉ sau phẫu thuật.</li><li>Tiêm thuốc, truyền dịch y khoa theo y lệnh bác sĩ.</li><li>Cho ăn qua ống sonde, vệ sinh và thay ống sonde định kỳ.</li><li>Tập phục hồi chức năng, vật lý trị liệu, xoa bóp vận động.</li><li>Hộ lý sinh hoạt: Tắm rửa, thay tã, dìu đi lại và chăm sóc dinh dưỡng.</li></ul>",
                "MAIN_SERVICE",
                true
            );

            com.example.demo.model.MedicalService s4 = new com.example.demo.model.MedicalService(
                "tuVanSucKhoe",
                "Dịch Vụ Tư Vấn Sức Khỏe & Chăm Sóc Y Tế Tận Nhà",
                "<i class=\"fa-solid fa-comments\"></i> TƯ VẤN SỨC KHỎE BỆNH NHÂN TRỰC TUYẾN",
                "fa-comments",
                0.0,
                "Đội ngũ Bác sĩ / Y tá tư vấn sức khỏe miễn phí 24/7 qua tổng đài và chat trực tuyến.",
                "<p>Đội ngũ Bác sĩ/Y tá tư vấn sức khỏe miễn phí 24/7 qua tổng đài và chat trực tuyến. Hỗ trợ giải đáp các thắc mắc về đơn thuốc, chỉ số sinh hiệu và phác đồ chăm sóc người thân tại nhà.</p>",
                "MAIN_SERVICE",
                true
            );

            // Kỹ năng điều dưỡng wizard (Skills)
            com.example.demo.model.MedicalService sk1 = new com.example.demo.model.MedicalService("thay_bang", "Thay băng & cắt chỉ", "Thay băng & cắt chỉ", "fa-bandage", 120000.0, "Rửa vết mổ, vết loét, cắt chỉ vô trùng", "", "NURSE_SKILL", true);
            com.example.demo.model.MedicalService sk2 = new com.example.demo.model.MedicalService("truyen_dich", "Tiêm & truyền dịch", "Tiêm & truyền dịch", "fa-syringe", 150000.0, "Truyền nước, đạm, vitamin theo đơn bác sĩ", "", "NURSE_SKILL", true);
            com.example.demo.model.MedicalService sk3 = new com.example.demo.model.MedicalService("cho_an_sonde", "Cho ăn qua ống Sonde", "Cho ăn qua ống Sonde", "fa-utensils", 130000.0, "Bơm thức ăn, rửa & vệ sinh ống sonde", "", "NURSE_SKILL", true);
            com.example.demo.model.MedicalService sk4 = new com.example.demo.model.MedicalService("phuc_hoi", "Phục hồi chức năng", "Phục hồi chức năng", "fa-child-reaching", 180000.0, "Tập đi lại, vật lý trị liệu, xoa bóp cơ", "", "NURSE_SKILL", true);
            com.example.demo.model.MedicalService sk5 = new com.example.demo.model.MedicalService("ho_tro_oxy", "Theo dõi sinh hiệu & thở Oxy", "Theo dõi sinh hiệu & thở Oxy", "fa-lungs", 160000.0, "Canh monitor, SpO2, huyết áp liên tục", "", "NURSE_SKILL", true);
            com.example.demo.model.MedicalService sk6 = new com.example.demo.model.MedicalService("ho_ly_sinh_hoat", "Hộ lý sinh hoạt", "Hộ lý sinh hoạt", "fa-hands-holding-child", 130000.0, "Tắm rửa, thay tã, dìu đi lại & cho ăn", "", "NURSE_SKILL", true);

            medicalServiceRepository.saveAll(List.of(s1, s2, s3, s4, sk1, sk2, sk3, sk4, sk5, sk6));
            System.out.println(">> Đã khởi tạo 10 Dịch vụ Y tế & Kỹ năng điều dưỡng vào SQL Server!");
        }

        // 7. Khởi tạo Đánh giá khách hàng mẫu (Customer Reviews / Testimonials)
        if (reviewRepository.count() == 0) {
            com.example.demo.model.Review r1 = new com.example.demo.model.Review(
                "Bác Nguyễn Văn An (70 tuổi)",
                "Bệnh nhân theo dõi thở Oxy tại nhà",
                "Theo dõi sinh hiệu & Thở Oxy tại nhà",
                "ĐD. Nguyễn Thị Ánh Hồng",
                "hong",
                5.0,
                "Cô Hồng chăm sóc tôi rất ân cần, kiểm tra máy đo SpO2 và bình oxy liên tục suốt ca trực. Gia đình tôi rất yên tâm khi có cô bên cạnh.",
                "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=200",
                "10/10/2026",
                true
            );

            com.example.demo.model.Review r2 = new com.example.demo.model.Review(
                "Chị Lê Thị Thu Hà",
                "Người nhà bệnh nhân sau mổ",
                "Thay băng & Rửa vết thương mổ",
                "ĐD. Nguyễn Văn Minh",
                "minh",
                5.0,
                "Anh Minh làm rất mát tay, rửa vết mổ vô trùng mà bố tôi không hề đau rát. Hướng dẫn gia đình cách kiêng khem rất tận tình.",
                "https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&q=80&w=200",
                "09/10/2026",
                true
            );

            com.example.demo.model.Review r3 = new com.example.demo.model.Review(
                "Anh Trần Quốc Bảo",
                "Gia đình cụ 85 tuổi",
                "Hộ lý sinh hoạt & Tập phục hồi chức năng",
                "BS. Lê Hoàng Quân",
                "quan",
                4.9,
                "Bài tập vận động của bác sĩ Quân đã giúp cụ tự đứng dậy và đi lại được sau 2 tuần điều trị tại nhà. Dịch vụ BBCare rất đáng tin cậy!",
                "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80&w=200",
                "08/10/2026",
                true
            );

            com.example.demo.model.Review r4 = new com.example.demo.model.Review(
                "Chị Hoàng Yến Nhi",
                "Mẹ bé 8 tháng tuổi",
                "Chăm sóc trẻ sơ sinh & Cho ăn Sonde",
                "ĐD. Trần Thị Lan",
                "lan",
                5.0,
                "Chị Lan cực kỳ kiên nhẫn khi cho bé ăn qua sonde, thao tác vệ sinh vô trùng cẩn thận từng chút một. Cảm ơn BBCare nhiều!",
                "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200",
                "07/10/2026",
                true
            );

            reviewRepository.saveAll(List.of(r1, r2, r3, r4));
            System.out.println(">> Đã khởi tạo Đánh giá khách hàng mẫu vào SQL Server!");
        }
        // Chuan hoa ten tieng Viet cho cac appointment mau trong SQL Server
        try {
            List<Appointment> allAppts = appointmentRepository.findAll();
            for (Appointment a : allAppts) {
                boolean mod = false;
                if ("#BK-8821".equalsIgnoreCase(a.getCode())) {
                    a.setPatientName("Nguy\u1EC5n V\u0103n An");
                    a.setPatientAddress("124 Nguy\u1EC5n Tri Ph\u01B0\u01A1ng, Thanh Kh\u00EA, \u0110\u00E0 N\u1EB5ng");
                    a.setServiceName("Ch\u0103m s\u00F3c ph\u1EE5c h\u1ED3i sau ph\u1EABu thu\u1EADt");
                    mod = true;
                } else if ("#BK-8819".equalsIgnoreCase(a.getCode())) {
                    a.setPatientName("B\u00E0 L\u00EA Th\u1ECB H\u00F2a (72 tu\u1ED5i)");
                    a.setPatientAddress("88 L\u00EA L\u1EE3i, H\u1EA3i Ch\u00E2u, \u0110\u00E0 N\u1EB5ng");
                    a.setServiceName("R\u1EEDa v\u1EBFt th\u01B0\u01A1ng & Thay b\u0103ng c\u1EAFt ch\u1EC9");
                    mod = true;
                } else if ("#BK-8825".equalsIgnoreCase(a.getCode())) {
                    a.setPatientName("B\u00E9 Tr\u1EA7n Gia Huy (3 tu\u1ED5i)");
                    a.setPatientAddress("45 \u0110i\u1EC7n Bi\u00EAn Ph\u1EE7, Thanh Kh\u00EA, \u0110\u00E0 N\u1EB5ng");
                    a.setServiceName("Ti\u00EAm thu\u1ED1c & Theo d\u00F5i s\u1ED1t co gi\u1EADt");
                    mod = true;
                } else if (a.getPatientName() != null && (a.getPatientName().contains("NguyA") || a.getPatientName().contains("VA?") || a.getPatientName().contains("Nguy?n") || a.getPatientName().contains("Nguy\u00E1\u00BB"))) {
                    a.setPatientName("Nguy\u1EC5n V\u0103n An");
                    mod = true;
                }
                if (mod) appointmentRepository.save(a);
            }
        } catch(Exception ignored) {}
    }
}