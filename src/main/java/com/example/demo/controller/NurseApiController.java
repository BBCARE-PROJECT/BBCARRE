package com.example.demo.controller;

import com.example.demo.dto.NurseMatchDto;
import com.example.demo.model.Nurse;
import com.example.demo.model.NurseBusySchedule;
import com.example.demo.service.NurseService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.*;

@RestController
@RequestMapping("/api/nurses")
@CrossOrigin(origins = "*")
public class NurseApiController {

    @Autowired
    private NurseService nurseService;

    // Lấy toàn bộ danh sách điều dưỡng
    @GetMapping
    public List<Nurse> getAllNurses() {
        return nurseService.getAllNurses();
    }

    // THUẬT TOÁN ĐỀ XUẤT ĐIỀU DƯỠNG
    @GetMapping("/matching")
    public List<NurseMatchDto> getMatchingNurses(
            @RequestParam(required = false) String dates,
            @RequestParam(required = false) String shift,
            @RequestParam(required = false) String district) {
        List<String> dateList = (dates != null && !dates.trim().isEmpty())
                ? Arrays.asList(dates.split(","))
                : Collections.singletonList("2026-10-13");
        return nurseService.findMatchingNurses(dateList, shift, district);
    }

    // Gợi ý điều dưỡng cho 1 buổi/ngày cụ thể (phục vụ Staff gán ca & Hệ thống điều phối)
    @GetMapping("/suggest-for-day")
    public List<Map<String, Object>> suggestNursesForDay(
            @RequestParam String date,
            @RequestParam(required = false) String slot,
            @RequestParam(required = false) String timeSlot,
            @RequestParam(required = false) String district,
            @RequestParam(required = false) Long excludeAppointmentId,
            @RequestParam(required = false) String excludeCode) {
        List<Nurse> allNurses = nurseService.getAllNurses();
        List<Map<String, Object>> list = new ArrayList<>();
        String effSlot = (slot != null && !slot.isBlank()) ? slot : timeSlot;
        String distClean = "";
        if (district != null && !district.isBlank() && !"undefined".equalsIgnoreCase(district.trim()) && !"null".equalsIgnoreCase(district.trim())) {
            distClean = district.toLowerCase().replace("quận", "").replace("q.", "").trim();
        }

        for (Nurse n : allNurses) {
            String busyReason = nurseService.getNurseBusyReason(n.getId(), date, effSlot, excludeAppointmentId, excludeCode);
            boolean available = (busyReason == null);
            boolean sameDist = !distClean.isEmpty() && n.getDistrict() != null && n.getDistrict().toLowerCase().contains(distClean);

            Map<String, Object> item = new LinkedHashMap<>();
            item.put("id", n.getId());
            item.put("code", n.getCode());
            item.put("fullName", n.getFullName());
            item.put("avatar", n.getAvatar());
            item.put("specialty", n.getSpecialty());
            item.put("district", n.getDistrict());
            item.put("phone", n.getPhone());
            item.put("ratingAvg", n.getRatingAvg() != null ? n.getRatingAvg() : 5.0);
            item.put("reviewsCount", n.getReviewsCount() != null ? n.getReviewsCount() : 100);
            item.put("available", available);
            item.put("busyReason", busyReason != null ? busyReason : "");
            item.put("sameDistrict", sameDist);
            list.add(item);
        }

        list.sort((a, b) -> {
            boolean avA = (Boolean) a.get("available");
            boolean avB = (Boolean) b.get("available");
            if (avA != avB) return avA ? -1 : 1;
            boolean sdA = (Boolean) a.get("sameDistrict");
            boolean sdB = (Boolean) b.get("sameDistrict");
            if (sdA != sdB) return sdA ? -1 : 1;
            double rA = ((Number) a.get("ratingAvg")).doubleValue();
            double rB = ((Number) b.get("ratingAvg")).doubleValue();
            return Double.compare(rB, rA);
        });

        return list;
    }

    // ==================== API LỊCH BẬN CỐ ĐỊNH TUẦN CỦA Y TÁ ====================
    @GetMapping("/busy-schedules")
    public List<NurseBusySchedule> getBusySchedules(@RequestParam(required = false) String nurseId) {
        return nurseService.getBusySchedules(nurseId);
    }

    @PostMapping("/busy-schedules")
    public ResponseEntity<NurseBusySchedule> createBusySchedule(@RequestBody NurseBusySchedule payload) {
        NurseBusySchedule saved = nurseService.saveBusySchedule(payload);
        return ResponseEntity.ok(saved);
    }

    @DeleteMapping("/busy-schedules/{id}")
    public ResponseEntity<Map<String, Object>> deleteBusySchedule(@PathVariable Long id) {
        nurseService.deleteBusySchedule(id);
        return ResponseEntity.ok(Map.of("status", "success", "deletedId", id));
    }

    // Tìm kiếm điều dưỡng theo tên
    @GetMapping("/search")
    public List<Nurse> searchNurses(@RequestParam(required = false) String q) {
        return nurseService.searchNursesByName(q);
    }

    // Lấy chi tiết hồ sơ điều dưỡng theo ID
    @GetMapping("/{id}")
    public ResponseEntity<Nurse> getNurseById(@PathVariable String id) {
        return nurseService.getNurseById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    // Cập nhật thông tin hồ sơ & ảnh đại diện của điều dưỡng
    @PostMapping("/{id}/update-profile")
    public ResponseEntity<Nurse> updateNurseProfile(@PathVariable String id, @RequestBody Map<String, Object> payload) {
        return nurseService.updateNurseProfile(id, payload)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }
}
