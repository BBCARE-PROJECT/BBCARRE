package com.example.demo.controller;

import com.example.demo.model.Complaint;
import com.example.demo.service.ComplaintService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/complaints")
@CrossOrigin(origins = "*")
public class ComplaintApiController {

    @Autowired
    private ComplaintService complaintService;

    // Lấy toàn bộ danh sách khiếu nại (Dành cho Staff / Admin)
    @GetMapping
    public List<Complaint> getAllComplaints() {
        return complaintService.getAllComplaints();
    }

    // Lấy khiếu nại liên quan đến 1 Điều dưỡng cụ thể (Dành cho Nurse Portal)
    @GetMapping("/by-nurse/{nurseId}")
    public List<Complaint> getComplaintsByNurse(@PathVariable String nurseId) {
        return complaintService.getComplaintsByNurse(nurseId);
    }

    // Lấy khiếu nại của 1 khách hàng theo SĐT
    @GetMapping("/by-customer")
    public List<Complaint> getComplaintsByCustomer(@RequestParam String phone) {
        return complaintService.getComplaintsByCustomer(phone);
    }

    // KHÁCH HÀNG GỬI KHIẾU NẠI (Khi ca trực kết thúc hoặc Y tá vắng mặt)
    @PostMapping
    public ResponseEntity<?> submitComplaint(@RequestBody Map<String, Object> payload) {
        try {
            Long appointmentId = payload.get("appointmentId") != null ? Long.valueOf(payload.get("appointmentId").toString()) : null;
            String appointmentCode = (String) payload.getOrDefault("appointmentCode", "#BK-UNKNOWN");
            String customerName = (String) payload.getOrDefault("customerName", "Khách hàng");
            String customerPhone = (String) payload.getOrDefault("customerPhone", "0905 123 456");
            String nurseId = (String) payload.getOrDefault("nurseId", "hong");
            String nurseName = (String) payload.getOrDefault("nurseName", "ĐD. Nguyễn Thị Ánh Hồng");
            String complaintType = (String) payload.getOrDefault("complaintType", "OTHER");
            String content = (String) payload.getOrDefault("content", "Phản ánh về ca trực");

            Complaint created = complaintService.createComplaint(appointmentId, appointmentCode, customerName, customerPhone, nurseId, nurseName, complaintType, content);
            return ResponseEntity.ok(Map.of(
                    "status", "success",
                    "message", "Đã gửi khiếu nại thành công! Bộ phận vận hành và Điều dưỡng phụ trách sẽ xem xét và phản hồi sớm nhất.",
                    "complaint", created
            ));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("status", "error", "message", e.getMessage()));
        }
    }

    // STAFF XỬ LÝ & ĐÓNG KHIẾU NẠI
    @PostMapping("/{id}/resolve")
    public ResponseEntity<?> resolveComplaint(@PathVariable Long id, @RequestBody Map<String, String> payload) {
        try {
            String note = payload.get("staffNote");
            String status = payload.getOrDefault("status", "RESOLVED");
            Complaint updated = complaintService.resolveComplaint(id, note, status);
            return ResponseEntity.ok(Map.of("status", "success", "message", "Đã cập nhật xử lý khiếu nại!", "complaint", updated));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("status", "error", "message", e.getMessage()));
        }
    }

    // ĐIỀU DƯỠNG GHI CHÚ GIẢI TRÌNH
    @PostMapping("/{id}/nurse-note")
    public ResponseEntity<?> addNurseNote(@PathVariable Long id, @RequestBody Map<String, String> payload) {
        try {
            String note = payload.get("nurseNote");
            Complaint updated = complaintService.addNurseNote(id, note);
            return ResponseEntity.ok(Map.of("status", "success", "message", "Đã lưu phản hồi của điều dưỡng!", "complaint", updated));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("status", "error", "message", e.getMessage()));
        }
    }
}
