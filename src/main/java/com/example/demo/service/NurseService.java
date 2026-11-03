package com.example.demo.service;

import com.example.demo.dto.NurseMatchDto;
import com.example.demo.model.Appointment;
import com.example.demo.model.Nurse;
import com.example.demo.model.NurseBusySchedule;
import com.example.demo.repository.AppointmentRepository;
import com.example.demo.repository.NurseBusyScheduleRepository;
import com.example.demo.repository.NurseRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.util.*;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Service
public class NurseService {

    @Autowired
    private NurseRepository nurseRepository;

    @Autowired
    private AppointmentRepository appointmentRepository;

    @Autowired
    private NurseBusyScheduleRepository busyScheduleRepository;

    public List<Nurse> getAllNurses() {
        return nurseRepository.findAll();
    }

    public Optional<Nurse> getNurseById(String id) {
        return nurseRepository.findById(id);
    }

    public List<Nurse> searchNursesByName(String query) {
        if (query == null || query.trim().isEmpty()) {
            return nurseRepository.findAll();
        }
        return nurseRepository.findByFullNameContainingIgnoreCase(query.trim());
    }

    // ==================== QUẢN LÝ LỊCH BẬN CỐ ĐỊNH TUẦN ====================
    public List<NurseBusySchedule> getBusySchedules(String nurseId) {
        if (nurseId != null && !nurseId.trim().isEmpty() && !"all".equalsIgnoreCase(nurseId)) {
            return busyScheduleRepository.findByNurseId(nurseId.trim().toLowerCase());
        }
        return busyScheduleRepository.findAll();
    }

    public NurseBusySchedule saveBusySchedule(NurseBusySchedule schedule) {
        if (schedule.getNurseId() != null) {
            schedule.setNurseId(schedule.getNurseId().trim().toLowerCase());
        }
        if ("ALL_SHIFT".equalsIgnoreCase(schedule.getBusyType())) {
            String slot = schedule.getShiftSlot() != null ? schedule.getShiftSlot().toUpperCase() : "MORNING";
            schedule.setShiftSlot(slot);
            switch (slot) {
                case "MORNING" -> { schedule.setStartTime("07:00"); schedule.setEndTime("12:00"); }
                case "AFTERNOON" -> { schedule.setStartTime("13:00"); schedule.setEndTime("18:00"); }
                case "EVENING" -> { schedule.setStartTime("18:00"); schedule.setEndTime("23:00"); }
                case "NIGHT" -> { schedule.setStartTime("00:00"); schedule.setEndTime("05:00"); }
            }
        }
        return busyScheduleRepository.save(schedule);
    }

    public void deleteBusySchedule(Long id) {
        busyScheduleRepository.deleteById(id);
    }

    // Chuyển đổi ngày YYYY-MM-DD sang Thứ trong tuần (2 = Thứ 2, ..., 8 = Chủ Nhật)
    public int getDayOfWeekNumber(String dateStr) {
        try {
            String clean = dateStr.trim();
            if (clean.contains("/")) {
                String[] p = clean.split("/");
                if (p.length == 3) {
                    clean = p[2] + "-" + String.format("%02d", Integer.parseInt(p[1])) + "-" + String.format("%02d", Integer.parseInt(p[0]));
                }
            }
            LocalDate d = LocalDate.parse(clean);
            // java.time.DayOfWeek: MONDAY=1 .. SUNDAY=7 -> +1 thành 2..8
            return d.getDayOfWeek().getValue() + 1;
        } catch (Exception e) {
            return 2;
        }
    }

    // Chuyển đổi chuỗi giờ "HH:mm" thành số phút từ 00:00
    private int parseMinutes(String hhmm, int defaultMin) {
        if (hhmm == null || !hhmm.contains(":")) return defaultMin;
        try {
            String[] p = hhmm.trim().split(":");
            return Integer.parseInt(p[0].replaceAll("\\D", "")) * 60 + Integer.parseInt(p[1].replaceAll("\\D", ""));
        } catch (Exception e) {
            return defaultMin;
        }
    }

    // Giải mã khung giờ ca trực thành [startMinutes, endMinutes]
    public int[] resolveSlotMinutes(String shiftSlotStr) {
        if (shiftSlotStr == null || shiftSlotStr.isBlank()) {
            return new int[]{7 * 60, 12 * 60};
        }
        String s = shiftSlotStr.toLowerCase();
        Matcher m = Pattern.compile("(\\d{1,2}:\\d{2})\\s*[-–—~tođến]+\\s*(\\d{1,2}:\\d{2})").matcher(s);
        if (m.find()) {
            int st = parseMinutes(m.group(1), 7 * 60);
            int et = parseMinutes(m.group(2), 12 * 60);
            if (et <= st) et += 24 * 60;
            return new int[]{st, et};
        }
        if (s.contains("24h") || s.contains("24/24")) return new int[]{0, 24 * 60};
        if (s.contains("khuya") || s.contains("night") || s.contains("00:00") || s.contains("0h")) return new int[]{0, 5 * 60};
        if (s.contains("đêm")) return new int[]{19 * 60, 31 * 60};
        if (s.contains("tối") || s.contains("evening") || s.contains("ca_3")) return new int[]{18 * 60, 23 * 60};
        if (s.contains("chiều") || s.contains("afternoon") || s.contains("ca_5h_2") || s.contains("ca_2")) return new int[]{13 * 60, 18 * 60};
        return new int[]{7 * 60, 12 * 60};
    }

    // Kiểm tra xem điều dưỡng có bận vào ngày + khung giờ này không (Trả về lý do bận hoặc null nếu rảnh)
    public String getNurseBusyReason(String nurseId, String dateStr, String shiftSlotStr) {
        if (nurseId == null || dateStr == null) return null;
        String nid = nurseId.trim().toLowerCase();
        int[] reqRange = resolveSlotMinutes(shiftSlotStr);
        int reqStart = reqRange[0];
        int reqEnd = reqRange[1];

        // 1. Kiểm tra bảng Lịch Bận Cố Định Tuần (nurse_busy_schedules)
        int dow = getDayOfWeekNumber(dateStr);
        List<NurseBusySchedule> busyList = busyScheduleRepository.findByNurseIdAndDayOfWeek(nid, dow);
        for (NurseBusySchedule b : busyList) {
            int bStart = parseMinutes(b.getStartTime(), 7 * 60);
            int bEnd = parseMinutes(b.getEndTime(), 12 * 60);
            if ("ALL_SHIFT".equalsIgnoreCase(b.getBusyType())) {
                String slot = b.getShiftSlot() != null ? b.getShiftSlot().toUpperCase() : "";
                if ("MORNING".equals(slot)) { bStart = 7 * 60; bEnd = 12 * 60; }
                else if ("AFTERNOON".equals(slot)) { bStart = 13 * 60; bEnd = 18 * 60; }
                else if ("EVENING".equals(slot)) { bStart = 18 * 60; bEnd = 23 * 60; }
                else if ("NIGHT".equals(slot)) { bStart = 0; bEnd = 5 * 60; }
            }
            if (Math.max(reqStart, bStart) < Math.min(reqEnd, bEnd)) {
                String reasonNote = (b.getNote() != null && !b.getNote().isBlank()) ? b.getNote() : "Bận lịch cá nhân";
                String timeDesc = (b.getStartTime() != null && b.getEndTime() != null && !b.getStartTime().isBlank())
                        ? (b.getStartTime() + " - " + b.getEndTime())
                        : ("ALL_SHIFT".equalsIgnoreCase(b.getBusyType()) ? ("Buổi " + (b.getShiftSlot() != null ? b.getShiftSlot() : "")) : "Khung giờ bận");
                return "Báo bận (" + timeDesc + ": " + reasonNote + ")";
            }
        }

        // 2. Kiểm tra các Ca Trực Đã Xác Nhận (confirmed / in_progress)
        List<Appointment> allAppts = appointmentRepository.findAll();
        for (Appointment apt : allAppts) {
            if ("cancelled".equalsIgnoreCase(apt.getStatus()) || "rejected".equalsIgnoreCase(apt.getStatus()) || "pending".equalsIgnoreCase(apt.getStatus())) {
                continue;
            }
            String aptNurseId = (apt.getNurse() != null && apt.getNurse().getId() != null) ? apt.getNurse().getId().toLowerCase() : "";
            String json = apt.getScheduleDaysJson();

            if (json != null && json.contains(dateStr)) {
                // Kiểm tra xem ngày này trong JSON có gán cho nurseId này không
                boolean assignedToThisNurseOnDate = false;
                // Nếu trong JSON có gán riêng từng ngày
                int idx = json.indexOf(dateStr);
                if (idx >= 0) {
                    int startBrace = Math.max(0, json.lastIndexOf('{', idx));
                    int endBrace = json.indexOf('}', idx);
                    if (endBrace < 0) endBrace = json.length();
                    String dayObjStr = json.substring(startBrace, endBrace).toLowerCase();
                    if (dayObjStr.contains("\"nurseid\":\"" + nid + "\"") || dayObjStr.contains("\"nurseid\": \"" + nid + "\"")) {
                        assignedToThisNurseOnDate = true;
                    } else if (!dayObjStr.contains("\"nurseid\"") && nid.equals(aptNurseId)) {
                        assignedToThisNurseOnDate = true;
                    }
                }
                if (assignedToThisNurseOnDate) {
                    int[] aptRange = resolveSlotMinutes(apt.getTimeSlot());
                    if (Math.max(reqStart, aptRange[0]) < Math.min(reqEnd, aptRange[1])) {
                        return "Đang trực ca " + apt.getCode() + " (" + apt.getPatientName() + ")";
                    }
                }
            } else if (dateStr.equals(apt.getAppointmentDate()) && nid.equals(aptNurseId)) {
                int[] aptRange = resolveSlotMinutes(apt.getTimeSlot());
                if (Math.max(reqStart, aptRange[0]) < Math.min(reqEnd, aptRange[1])) {
                    return "Đang trực ca " + apt.getCode() + " (" + apt.getPatientName() + ")";
                }
            }
        }
        return null;
    }

    public boolean isNurseBusy(String nurseId, String dateStr, String shiftSlotStr) {
        return getNurseBusyReason(nurseId, dateStr, shiftSlotStr) != null;
    }

    // THUẬT TOÁN ĐỀ XUẤT ĐIỀU DƯỠNG THÔNG MINH
    public List<NurseMatchDto> findMatchingNurses(List<String> dates, String shiftSlot, String district) {
        List<Nurse> allNurses = nurseRepository.findAll();
        List<NurseMatchDto> result = new ArrayList<>();

        if (dates == null || dates.isEmpty()) {
            dates = List.of(LocalDate.now().toString());
        }

        String targetDistrictClean = district != null ? district.toLowerCase().replace("quận", "").replace("q.", "").trim() : "";

        for (Nurse nurse : allNurses) {
            List<String> busyDates = new ArrayList<>();
            List<String> freeDates = new ArrayList<>();

            for (String date : dates) {
                String cleanDate = date.trim();
                if (isNurseBusy(nurse.getId(), cleanDate, shiftSlot)) {
                    busyDates.add(cleanDate);
                } else {
                    freeDates.add(cleanDate);
                }
            }

            boolean fullyAvailable = busyDates.isEmpty();
            String matchBadge;
            if (fullyAvailable) {
                matchBadge = "🟢 Sẵn sàng (" + freeDates.size() + "/" + dates.size() + " buổi trống)";
            } else if (freeDates.isEmpty()) {
                matchBadge = "🔴 Bận khung giờ này (" + String.join(", ", busyDates) + ")";
            } else {
                matchBadge = "🟡 Rảnh " + freeDates.size() + "/" + dates.size() + " buổi (Bận: " + String.join(", ", busyDates) + ")";
            }

            boolean isSameDistrict = false;
            String proximityText = "TP. Đà Nẵng";
            if (!targetDistrictClean.isEmpty() && nurse.getDistrict() != null && nurse.getDistrict().toLowerCase().contains(targetDistrictClean)) {
                isSameDistrict = true;
                proximityText = "Cùng khu vực " + district;
            } else if (nurse.getDistrict() != null) {
                proximityText = nurse.getDistrict();
            }

            result.add(new NurseMatchDto(nurse, fullyAvailable, dates.size(), freeDates.size(), busyDates, freeDates, matchBadge, isSameDistrict, proximityText));
        }

        result.sort(Comparator
                .comparing(NurseMatchDto::isFullyAvailable).reversed()
                .thenComparing(NurseMatchDto::getFreeDatesCount).reversed()
                .thenComparing(NurseMatchDto::isSameDistrict).reversed()
                .thenComparing((NurseMatchDto m) -> m.getNurse().getRatingAvg() != null ? m.getNurse().getRatingAvg() : 0.0).reversed()
        );

        return result;
    }
}
