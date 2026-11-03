package com.example.demo.controller;

import com.example.demo.model.Appointment;
import com.example.demo.model.ChatMessage;
import com.example.demo.service.AppointmentService;
import com.example.demo.service.ChatMessageService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/chat")
@CrossOrigin(origins = "*")
public class ChatMessageApiController {

    @Autowired
    private ChatMessageService chatMessageService;

    @Autowired
    private AppointmentService appointmentService;

    // Lấy lịch sử tin nhắn giữa 1 Điều dưỡng và 1 Khách hàng
    @GetMapping
    public List<ChatMessage> getMessages(
            @RequestParam String nurseId,
            @RequestParam String customerPhone) {
        return chatMessageService.getMessages(nurseId, customerPhone);
    }

    // Lấy tin nhắn theo mã ca hẹn
    @GetMapping("/by-appointment/{appointmentId}")
    public List<ChatMessage> getMessagesByAppointment(@PathVariable Long appointmentId) {
        return chatMessageService.getMessagesByAppointment(appointmentId);
    }

    // Lấy danh sách hội thoại của 1 điều dưỡng
    @GetMapping("/nurse-conversations/{nurseId}")
    public List<ChatMessage> getNurseConversations(@PathVariable String nurseId) {
        return chatMessageService.getNurseConversations(nurseId);
    }

    // Gửi tin nhắn thông thường
    @PostMapping
    public ResponseEntity<?> sendMessage(@RequestBody Map<String, Object> payload) {
        try {
            String senderType = (String) payload.getOrDefault("senderType", "CUSTOMER");
            String senderName = (String) payload.getOrDefault("senderName", "Khách hàng");
            String senderPhone = (String) payload.getOrDefault("senderPhone", "");
            String nurseId = (String) payload.getOrDefault("nurseId", "hong");
            String customerPhone = (String) payload.getOrDefault("customerPhone", senderPhone);
            String message = (String) payload.getOrDefault("message", "");
            String messageType = (String) payload.getOrDefault("messageType", "TEXT");
            String schedulePayload = (String) payload.getOrDefault("schedulePayload", null);
            Long appointmentId = payload.get("appointmentId") != null ? Long.valueOf(payload.get("appointmentId").toString()) : null;

            ChatMessage saved = chatMessageService.sendMessage(senderType, senderName, senderPhone, nurseId, customerPhone, message, messageType, schedulePayload, appointmentId);
            return ResponseEntity.ok(saved);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("status", "error", "message", e.getMessage()));
        }
    }

    // Y TÁ CHỐT VÀ GỬI LỊCH CHÍNH THỨC
    @PostMapping("/confirm-schedule")
    public ResponseEntity<?> confirmOfficialSchedule(@RequestBody Map<String, Object> payload) {
        try {
            String nurseId = (String) payload.getOrDefault("nurseId", "hong");
            String nurseName = (String) payload.getOrDefault("nurseName", "ĐD. Nguyễn Thị Ánh Hồng");
            String customerPhone = (String) payload.getOrDefault("customerPhone", "0905 123 456");
            String patientName = (String) payload.getOrDefault("patientName", "Bệnh nhân");
            String address = (String) payload.getOrDefault("address", "TP. Đà Nẵng");
            String serviceType = (String) payload.getOrDefault("serviceType", "Chăm sóc y tế tại nhà");
            String appointmentDate = (String) payload.getOrDefault("appointmentDate", "2026-10-13");
            String timeSlot = (String) payload.getOrDefault("timeSlot", "08:00 - 12:00 (Sáng)");
            Double totalAmount = payload.get("totalAmount") != null ? Double.valueOf(payload.get("totalAmount").toString()) : 350000.0;
            Double pricePerShift = payload.get("pricePerShift") != null ? Double.valueOf(payload.get("pricePerShift").toString()) : totalAmount;
            Integer shiftCount = payload.get("shiftCount") != null ? Integer.valueOf(payload.get("shiftCount").toString()) : 1;
            String scheduleDaysJson = (String) payload.getOrDefault("scheduleDaysJson", "");
            String code = (String) payload.getOrDefault("appointmentCode", "#BK-" + (System.currentTimeMillis() % 10000));

            // 1. Tạo hoặc kích hoạt ca hẹn chính thức vào SQL Server
            Appointment createdApt = appointmentService.createOfficialAppointment(code, patientName, customerPhone, address, serviceType, nurseId, appointmentDate, timeSlot, "confirmed", totalAmount, pricePerShift, shiftCount, scheduleDaysJson);

            // 2. Tự động gửi tin nhắn thẻ Lịch Hẹn Chính Thức vào Khung Chat
            String message = "ĐIỀU DƯỠNG ĐÃ GỬI LỊCH CHÍNH THỨC: Ca hẹn " + code + " đã được xác nhận. Quý khách vui lòng kiểm tra trong Hồ Sơ Đặt Ca.";
            ChatMessage chatMsg = chatMessageService.sendMessage("NURSE", nurseName, "", nurseId, customerPhone, message, "OFFICIAL_SCHEDULE", scheduleDaysJson, createdApt.getId());

            return ResponseEntity.ok(Map.of(
                    "status", "success",
                    "message", "Đã gửi Lịch Chính Thức thành công và kích hoạt ca hẹn vào hồ sơ!",
                    "appointment", createdApt,
                    "chatMessage", chatMsg
            ));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("status", "error", "message", e.getMessage()));
        }
    }
}
