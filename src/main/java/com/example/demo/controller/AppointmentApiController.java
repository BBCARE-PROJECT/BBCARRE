package com.example.demo.controller;

import com.example.demo.model.Appointment;
import com.example.demo.model.Nurse;
import com.example.demo.service.AppointmentService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/appointments")
@CrossOrigin(origins = "*")
public class AppointmentApiController {

    @Autowired
    private AppointmentService appointmentService;

    @Autowired
    private com.example.demo.repository.AppointmentRepository appointmentRepository;

    @Autowired
    private com.example.demo.service.ChatMessageService chatMessageService;

    @Autowired
    private com.example.demo.repository.UserRepository userRepository;

    // Lấy danh sách lịch hẹn của riêng khách hàng đang đăng nhập từ SQL Server (Backend User Isolation)
    @GetMapping("/my-appointments")
    public List<Appointment> getMyAppointments(
            @RequestParam(value = "email", required = false) String email,
            @RequestParam(value = "phone", required = false) String phone,
            jakarta.servlet.http.HttpSession session) {
        String targetEmail = (email != null && !email.isBlank()) ? email.trim().toLowerCase() : (String) session.getAttribute("userEmail");
        String targetPhone = (phone != null && !phone.isBlank()) ? phone.replaceAll("[^0-9]", "") : "";

        boolean isDemoAn = "khachhang@gmail.com".equalsIgnoreCase(targetEmail) || "nguyenvanan@gmail.com".equalsIgnoreCase(targetEmail);

        java.util.Optional<com.example.demo.model.User> uOpt = (targetEmail != null && !targetEmail.isBlank())
                ? userRepository.findByEmail(targetEmail)
                : java.util.Optional.empty();

        Long userId = uOpt.map(com.example.demo.model.User::getId).orElse(null);
        String userPhone = uOpt.map(u -> u.getPhone() != null ? u.getPhone().replaceAll("[^0-9]", "") : "").orElse(targetPhone);

        return appointmentRepository.findAll().stream()
                .filter(a -> {
                    String pName = (a.getPatientName() != null ? a.getPatientName().toLowerCase() : "");
                    String pPhone = (a.getPatientPhone() != null ? a.getPatientPhone().replaceAll("[^0-9]", "") : "");
                    String aEmail = (a.getUser() != null && a.getUser().getEmail() != null) ? a.getUser().getEmail().toLowerCase() : "";
                    String aCode = (a.getCode() != null ? a.getCode().replace("#", "").trim().toUpperCase() : "");

                    if (isDemoAn) {
                        return (userId != null && a.getUser() != null && a.getUser().getId().equals(userId)) ||
                               ("0908786168".equals(pPhone)) ||
                               (aEmail.equals("khachhang@gmail.com") || aEmail.equals("nguyenvanan@gmail.com"));
                    } else {
                        // Khách hàng khác: loại trừ ca của Nguyễn Văn An
                        if (pName.contains("nguyễn văn an") || pName.contains("nguyen van an")) return false;
                        if ("0908786168".equals(pPhone) && aEmail.isBlank()) return false;
                        if ("APP-101".equals(aCode) || "APP-102".equals(aCode) || "BK-8821".equals(aCode)) return false;

                        // 1. Khớp theo User ID
                        if (userId != null && a.getUser() != null && a.getUser().getId().equals(userId)) return true;
                        // 2. Khớp theo Email
                        if (targetEmail != null && !targetEmail.isBlank() && aEmail.equals(targetEmail)) return true;
                        // 3. Khớp theo SĐT tài khoản
                        if (!userPhone.isBlank() && !"0908786168".equals(userPhone) && pPhone.equals(userPhone)) return true;
                        // 4. Khớp theo SĐT tham số truyền lên
                        if (!targetPhone.isBlank() && !"0908786168".equals(targetPhone) && pPhone.equals(targetPhone)) return true;

                        return false;
                    }
                })
                .toList();
    }

    // Lấy toàn bộ danh sách lịch hẹn (cho Điều Dưỡng / Nhân Viên / Quản Trị)
    @GetMapping
    public List<Appointment> getAllAppointments() {
        return appointmentService.getAllAppointments();
    }

    // Lấy lịch hẹn theo ngày
    @GetMapping("/by-date")
    public List<Appointment> getAppointmentsByDate(@RequestParam String date) {
        return appointmentService.getAppointmentsByDate(date);
    }

    // Lay danh sach ca moi cho tiep nhan (cho lau nhat len dau)
    @GetMapping("/pending")
    public List<Appointment> getPendingAppointments(@RequestParam(required = false) String nurseId) {
        return appointmentService.getPendingAppointments(nurseId);
    }

    // Y ta bam xac nhan va gui lich chinh thuc cho ca hen
    @PostMapping("/{id}/confirm-schedule")
    public ResponseEntity<?> confirmOfficialSchedule(@PathVariable Long id, @RequestBody Map<String, Object> payload) {
        try {
            String scheduleDaysJson = (String) payload.getOrDefault("scheduleDaysJson", "");
            String nurseNotes = (String) payload.getOrDefault("nurseNotes", "Điều dưỡng đã xác nhận lịch trực chính thức");
            String nurseName = (String) payload.getOrDefault("nurseName", "ĐD. Nguyễn Thị Ánh Hồng");
            String nurseId = (String) payload.getOrDefault("nurseId", "hong");
            String code = (String) payload.get("code");
            String patientName = (String) payload.get("patientName");
            String patientPhone = (String) payload.get("patientPhone");
            String patientAddress = (String) payload.get("patientAddress");
            String serviceName = (String) payload.get("serviceName");
            Double price = payload.get("price") != null ? Double.valueOf(payload.get("price").toString()) : null;

            Appointment updated = appointmentService.confirmOfficialSchedule(id, scheduleDaysJson, nurseNotes, nurseId, code, patientName, patientPhone, patientAddress, serviceName, price);
            String customerPhone = updated.getPatientPhone() != null ? updated.getPatientPhone() : "0908786168";
            String msg = "ĐIỀU DƯỠNG ĐÃ GỬI LỊCH CHÍNH THỨC: Ca hẹn " + updated.getCode() + " đã được xác nhận. Quý khách vui lòng kiểm tra trong Hồ Sơ Đặt Ca.";
            chatMessageService.sendMessage("NURSE", nurseName, "", nurseId, customerPhone, msg, "OFFICIAL_SCHEDULE", scheduleDaysJson, updated.getId());
            return ResponseEntity.ok(Map.of("status", "success", "message", "Đã gửi Lịch chính thức thành công!", "appointment", updated));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("status", "error", "message", e.getMessage()));
        }
    }

    // Lấy ca trực của 1 điều dưỡng theo ngày
    @GetMapping("/by-nurse")
    public List<Appointment> getAppointmentsByNurse(
            @RequestParam String nurseId,
            @RequestParam String date) {
        return appointmentService.getAppointmentsByNurseAndDate(nurseId, date);
    }

    // API Phân công / Điều phối ca hẹn (Được gọi khi bấm "Xác Nhận & Đồng Bộ Lịch" trên staff.html)
    @PostMapping("/{id}/assign")
    public ResponseEntity<?> assignAppointment(
            @PathVariable Long id,
            @RequestBody Map<String, String> payload) {
        try {
            String nurseId = payload.get("nurseId");
            String newDate = payload.get("newDate");
            String newSlot = payload.get("newSlot");
            String reason = payload.get("reason");

            Appointment updated = appointmentService.assignOrUpdateAppointment(id, nurseId, newDate, newSlot, reason);
            return ResponseEntity.ok(Map.of(
                    "status", "success",
                    "message", "Đã phân công và đồng bộ ca trực thành công!",
                    "appointment", updated
            ));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of(
                    "status", "error",
                    "message", e.getMessage()
            ));
        }
    }

    // API Gán / Đổi Điều dưỡng cho từng buổi lẻ trong gói lịch hẹn (Phục vụ Staff & Y tá nhận ca lẻ)
    @PostMapping("/{id}/assign-day-nurse")
    public ResponseEntity<?> assignDayNurse(
            @PathVariable Long id,
            @RequestBody Map<String, Object> payload) {
        try {
            String targetDate = (String) payload.get("date");
            String nurseId = (String) payload.get("nurseId");
            String scheduleDaysJson = (String) payload.get("scheduleDaysJson");

            Appointment updated = appointmentService.assignDayNurse(id, targetDate, nurseId, scheduleDaysJson);
            return ResponseEntity.ok(Map.of(
                    "status", "success",
                    "message", "Đã cập nhật điều dưỡng phụ trách buổi trực thành công!",
                    "appointment", updated
            ));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of(
                    "status", "error",
                    "message", e.getMessage()
            ));
        }
    }

    // Kiểm tra xung đột lịch hẹn (Conflict Check Endpoint)
    @PostMapping("/check-conflict")
    public ResponseEntity<?> checkAppointmentConflict(@RequestBody Map<String, Object> payload) {
        try {
            String phone = (String) payload.get("patientPhone");
            String nurseId = (String) payload.get("nurseId");
            if ("none".equalsIgnoreCase(nurseId) || "".equals(nurseId)) nurseId = null;
            String date = (String) payload.get("appointmentDate");
            String timeSlot = (String) payload.get("timeSlot");
            String scheduleDaysJson = (String) payload.get("scheduleDaysJson");
            String excludeCode = (String) payload.get("excludeCode");

            String conflictMessage = appointmentService.checkAppointmentConflict(phone, nurseId, date, timeSlot, scheduleDaysJson, excludeCode);
            if (conflictMessage != null) {
                return ResponseEntity.ok(Map.of(
                        "status", "conflict",
                        "hasConflict", true,
                        "message", conflictMessage
                ));
            }

            return ResponseEntity.ok(Map.of(
                    "status", "success",
                    "hasConflict", false,
                    "message", "Khung giờ hoàn toàn khả dụng!"
            ));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of(
                    "status", "error",
                    "message", e.getMessage()
            ));
        }
    }

    // Tạo ca hẹn mới từ Khách Hàng (Customer Booking)
    @PostMapping
    public ResponseEntity<?> createAppointment(@RequestBody Map<String, Object> payload) {
        try {
            String code = (String) payload.getOrDefault("appointmentCode", "#BK-" + (System.currentTimeMillis() % 10000));
            String patientName = (String) payload.getOrDefault("patientName", "Khách hàng BBCare");
            String phone = (String) payload.getOrDefault("patientPhone", "0905 123 456");
            String address = (String) payload.getOrDefault("address", "Đà Nẵng");
            String serviceType = (String) payload.getOrDefault("serviceType", "Chăm sóc y tế tại nhà");
            String nurseId = (String) payload.get("nurseId");
            if ("none".equalsIgnoreCase(nurseId) || "".equals(nurseId)) nurseId = null;
            String date = (String) payload.getOrDefault("appointmentDate", java.time.LocalDate.now().toString());
            String timeSlot = (String) payload.getOrDefault("timeSlot", "07:00 - 12:00");
            String status = (String) payload.getOrDefault("status", "pending");
            Double amount = payload.get("totalAmount") != null ? Double.valueOf(payload.get("totalAmount").toString()) : 340000.0;
            String contactPerson = (String) payload.getOrDefault("contactPerson", "Gia đình bệnh nhân");
            String patientAge = (String) payload.getOrDefault("patientAge", "");
            String reason = (String) payload.getOrDefault("reason", "Chăm sóc sức khỏe tại nhà");
            String scheduleDaysJson = (String) payload.getOrDefault("scheduleDaysJson", "");
            Integer shiftCount = payload.get("shiftCount") != null ? Integer.valueOf(payload.get("shiftCount").toString()) : 1;
            Double pricePerShift = payload.get("pricePerShift") != null ? Double.valueOf(payload.get("pricePerShift").toString()) : null;

            Appointment created = appointmentService.createAppointment(code, patientName, phone, address, serviceType, nurseId, date, timeSlot, status, amount, contactPerson, patientAge, reason, scheduleDaysJson, shiftCount, pricePerShift);
            String userEmail = (String) payload.get("userEmail");
            if (userEmail != null && !userEmail.isBlank()) {
                userRepository.findByEmail(userEmail.trim().toLowerCase()).ifPresent(u -> {
                    created.setUser(u);
                    appointmentRepository.save(created);
                });
            }
            return ResponseEntity.ok(Map.of(
                    "status", "success",
                    "message", "Đã tạo ca hẹn thành công và đồng bộ tới Điều dưỡng!",
                    "appointment", created
            ));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of(
                    "status", "conflict",
                    "message", e.getMessage()
            ));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of(
                    "status", "error",
                    "message", e.getMessage()
            ));
        }
    }

    // Đánh giá dịch vụ ca trực sau khi kết thúc giờ trực
    @PostMapping("/{id}/rate")
    public ResponseEntity<?> rateAppointment(@PathVariable Long id, @RequestBody Map<String, Object> payload) {
        try {
            Double rating = payload.get("rating") != null ? Double.valueOf(payload.get("rating").toString()) : 5.0;
            String review = (String) payload.getOrDefault("review", "");
            Appointment updated = appointmentService.rateAppointment(id, rating, review);
            return ResponseEntity.ok(Map.of("status", "success", "message", "Đã gửi đánh giá thành công! Cảm ơn phản hồi của bạn.", "appointment", updated));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("status", "error", "message", e.getMessage()));
        }
    }

    // Đánh giá ca trực theo mã lịch (#BK-...)
    @PostMapping("/rate-by-code")
    public ResponseEntity<?> rateAppointmentByCode(@RequestBody Map<String, Object> payload) {
        try {
            String code = (String) payload.getOrDefault("code", "");
            Double rating = payload.get("rating") != null ? Double.valueOf(payload.get("rating").toString()) : 5.0;
            String review = (String) payload.getOrDefault("review", "");
            Appointment updated = appointmentService.rateAppointmentByCode(code, rating, review);
            if (updated != null) {
                return ResponseEntity.ok(Map.of("status", "success", "message", "Đã gửi đánh giá thành công!", "appointment", updated));
            }
            return ResponseEntity.ok(Map.of("status", "not_found", "message", "Không tìm thấy ca hẹn trong SQL"));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("status", "error", "message", e.getMessage()));
        }
    }

    // Khách hàng hoàn tất thanh toán / chốt ca hẹn theo mã (#BK-...)
    @PostMapping("/confirm-by-code")
    public ResponseEntity<?> confirmAppointmentByCode(@RequestBody Map<String, Object> payload) {
        try {
            String code = (String) payload.getOrDefault("code", "");
            Appointment apt = appointmentRepository.findAllByCode(code).stream().findFirst().orElse(null);
            if (apt != null) {
                apt.setStatus("confirmed");
                String reqNurseId = payload.get("nurseId") != null ? payload.get("nurseId").toString() : "";
                boolean isAutoMode = "auto".equalsIgnoreCase(reqNurseId) || "none".equalsIgnoreCase(reqNurseId);
                if (!reqNurseId.isEmpty() && !isAutoMode) {
                    Nurse n = appointmentService.getNurseByIdOrAny(reqNurseId);
                    if (n != null) apt.setNurse(n);
                }
                if (apt.getNurse() == null && !isAutoMode) {
                    Nurse hong = appointmentService.getNurseByIdOrAny("hong");
                    if (hong != null) apt.setNurse(hong);
                }
                if (isAutoMode && apt.getNurse() == null) {
                    apt.setStatus("pending");
                }
                if (payload.get("scheduleDaysJson") != null) {
                    apt.setScheduleDaysJson(payload.get("scheduleDaysJson").toString());
                }
                Appointment saved = appointmentRepository.save(apt);
                return ResponseEntity.ok(Map.of("status", "success", "message", "Đã chốt ca hẹn thành công!", "appointment", saved));
            }
            return ResponseEntity.ok(Map.of("status", "not_found", "message", "Không tìm thấy ca hẹn trong SQL"));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("status", "error", "message", e.getMessage()));
        }
    }

    // Hủy ca trực theo mã lịch (#BK-...) kèm thông tin hoàn tiền 70% (nếu có)
    @PostMapping("/cancel-by-code")
    public ResponseEntity<?> cancelAppointmentByCode(@RequestBody Map<String, Object> payload) {
        try {
            String code = (String) payload.get("code");
            String reason = (String) payload.getOrDefault("reason", "Khách hàng yêu cầu hủy ca");

            Double refundAmount = null;
            if (payload.get("refundAmount") != null) {
                try {
                    refundAmount = Double.valueOf(payload.get("refundAmount").toString());
                } catch(Exception ignored) {}
            }
            String refundBankName = (String) payload.get("refundBankName");
            String refundAccountNumber = (String) payload.get("refundAccountNumber");
            String refundAccountHolder = (String) payload.get("refundAccountHolder");
            String refundQrImage = (String) payload.get("refundQrImage");

            Appointment updated = appointmentService.cancelAppointmentByCode(code, reason, refundAmount, refundBankName, refundAccountNumber, refundAccountHolder, refundQrImage);
            if (updated != null) {
                return ResponseEntity.ok(Map.of("status", "success", "message", "Đã hủy ca trực thành công!", "appointment", updated));
            }
            return ResponseEntity.ok(Map.of("status", "not_found", "message", "Không tìm thấy ca hẹn trong SQL"));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("status", "error", "message", e.getMessage()));
        }
    }

    // Xác nhận đã hoàn tiền 70% cho khách hàng (Dành cho Nhân viên / Kế toán)
    @PostMapping("/confirm-refund")
    public ResponseEntity<?> confirmRefund(@RequestBody Map<String, String> payload) {
        try {
            String code = payload.get("code");
            String note = payload.getOrDefault("note", "Kế toán đã hoàn tất chuyển khoản hoàn tiền 70%");
            Appointment updated = appointmentService.confirmRefund(code, note);
            if (updated != null) {
                return ResponseEntity.ok(Map.of("status", "success", "message", "Đã xác nhận hoàn tiền thành công!", "appointment", updated));
            }
            return ResponseEntity.ok(Map.of("status", "not_found", "message", "Không tìm thấy ca hẹn trong SQL"));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("status", "error", "message", e.getMessage()));
        }
    }


    // Hủy ca trực theo ID
    @PostMapping("/{id}/cancel")
    public ResponseEntity<?> cancelAppointmentById(@PathVariable Long id, @RequestBody(required = false) Map<String, String> payload) {
        try {
            String reason = (payload != null) ? payload.getOrDefault("reason", "Khách hàng yêu cầu hủy ca") : "Khách hàng yêu cầu hủy ca";
            Appointment updated = appointmentService.cancelAppointment(id, reason);
            if (updated != null) {
                return ResponseEntity.ok(Map.of("status", "success", "message", "Đã hủy ca trực thành công!", "appointment", updated));
            }
            return ResponseEntity.notFound().build();
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("status", "error", "message", e.getMessage()));
        }
    }

    // Cập nhật thông tin ca trực theo mã lịch (#BK-...)
    @PostMapping("/update-by-code")
    public ResponseEntity<?> updateAppointmentByCode(@RequestBody Map<String, String> payload) {
        try {
            String code = payload.get("code");
            String newDate = payload.get("newDate");
            String newSlot = payload.get("newSlot");
            String address = payload.get("address");
            String notes = payload.get("notes");
            Appointment updated = appointmentService.updateAppointmentByCode(code, newDate, newSlot, address, notes);
            if (updated != null) {
                return ResponseEntity.ok(Map.of("status", "success", "message", "Đã cập nhật ca trực thành công!", "appointment", updated));
            }
            return ResponseEntity.ok(Map.of("status", "not_found", "message", "Không tìm thấy ca hẹn trong SQL"));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("status", "error", "message", e.getMessage()));
        }
    }

    // Xóa sạch toàn bộ lịch sử ca trực (Clear all) để đặt lại từ đầu
    @DeleteMapping("/clear-all")
    public ResponseEntity<?> clearAllAppointments() {
        try {
            appointmentRepository.deleteAll();
            return ResponseEntity.ok(Map.of("status", "success", "message", "Đã xóa toàn bộ lịch sử ca hẹn thành công!"));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("status", "error", "message", e.getMessage()));
        }
    }

}
