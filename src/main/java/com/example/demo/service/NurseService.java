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

    public Optional<Nurse> updateNurseProfile(String id, Map<String, Object> payload) {
        if (id == null || id.trim().isEmpty()) return Optional.empty();
        String cleanId = id.trim().toLowerCase();
        Nurse nurse = nurseRepository.findById(cleanId).orElseGet(() -> {
            Nurse n = new Nurse();
            n.setId(cleanId);
            n.setCode("DD-" + String.format("%04d", Math.abs(cleanId.hashCode() % 9000) + 1000));
            n.setRatingAvg(5.0);
            n.setReviewsCount(1);
            n.setStatus("ACTIVE");
            n.setAvatar("/images/nurses/nurse_hong.jpg");
            return n;
        });
        if (payload.get("fullName") instanceof String fn && !fn.isBlank()) nurse.setFullName(fn.trim());
        if (payload.get("code") instanceof String cd && !cd.isBlank()) nurse.setCode(cd.trim());
        if (payload.get("phone") instanceof String ph && !ph.isBlank()) nurse.setPhone(ph.trim());
        if (payload.get("email") instanceof String em && !em.isBlank()) nurse.setEmail(em.trim());
        if (payload.get("specialty") instanceof String sp && !sp.isBlank()) nurse.setSpecialty(sp.trim());
        if (payload.get("district") instanceof String dt && !dt.isBlank()) nurse.setDistrict(dt.trim());
        if (payload.get("avatar") instanceof String av && !av.isBlank()) nurse.setAvatar(av.trim());
        nurse.setStatus("ACTIVE");
        return Optional.of(nurseRepository.save(nurse));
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
        String s = shiftSlotStr.trim().toLowerCase()
                .replace("\\u2013", "-")
                .replace("\\u2014", "-")
                .replace("–", "-");
        Matcher timeMatcher = Pattern.compile("(\\d{1,2}:\\d{2})").matcher(s);
        List<String> foundTimes = new ArrayList<>();
        while (timeMatcher.find()) {
            foundTimes.add(timeMatcher.group(1));
        }
        if (foundTimes.size() >= 2) {
            int st = parseMinutes(foundTimes.get(0), 7 * 60);
            int et = parseMinutes(foundTimes.get(1), 12 * 60);
            if (et <= st) et += 24 * 60;
            return new int[]{st, et};
        }
        if (s.equals("ca_2h")) return new int[]{7 * 60, 9 * 60};
        if (s.equals("ca_2h_2")) return new int[]{9 * 60 + 30, 11 * 60 + 30};
        if (s.equals("ca_5h")) return new int[]{7 * 60, 12 * 60};
        if (s.equals("ca_2h_3")) return new int[]{13 * 60 + 30, 15 * 60 + 30};
        if (s.equals("ca_2h_4")) return new int[]{15 * 60 + 30, 17 * 60 + 30};
        if (s.equals("ca_5h_2")) return new int[]{13 * 60, 18 * 60};
        if (s.equals("ca_5h_3")) return new int[]{18 * 60, 23 * 60};
        if (s.equals("ca_ngay")) return new int[]{7 * 60, 19 * 60};
        if (s.equals("ca_dem")) return new int[]{19 * 60, 31 * 60};
        if (s.contains("24h") || s.contains("24/24") || s.contains("trọn gói")) return new int[]{0, 24 * 60};
        if (s.contains("khuya") || s.contains("night") || s.contains("00:00") || s.contains("0h")) return new int[]{0, 5 * 60};
        if (s.contains("đêm") || s.contains("dem")) return new int[]{19 * 60, 31 * 60};
        if (s.contains("ngày") && !s.contains("đêm")) return new int[]{7 * 60, 19 * 60};
        if (s.contains("tối") || s.contains("toi") || s.contains("evening") || s.contains("ca_3")) return new int[]{18 * 60, 23 * 60};
        if (s.contains("chiều") || s.contains("chieu") || s.contains("afternoon")) return new int[]{13 * 60, 18 * 60};
        return new int[]{7 * 60, 12 * 60};
    }

    // Kiểm tra xem điều dưỡng có bận vào ngày + khung giờ này không (Trả về lý do bận hoặc null nếu rảnh)
    public String getNurseBusyReason(String nurseId, String dateStr, String shiftSlotStr) {
        return getNurseBusyReason(nurseId, dateStr, shiftSlotStr, null, null);
    }

    public String getNurseBusyReason(String nurseId, String dateStr, String shiftSlotStr, Long excludeAppointmentId) {
        return getNurseBusyReason(nurseId, dateStr, shiftSlotStr, excludeAppointmentId, null);
    }

    public String getNurseBusyReason(String nurseId, String dateStr, String shiftSlotStr, Long excludeAppointmentId, String excludeCode) {
        if (nurseId == null || dateStr == null) return null;
        String nid = nurseId.trim().toLowerCase();
        String cleanDate = dateStr.trim();
        int[] reqRange = resolveSlotMinutes(shiftSlotStr);
        int reqStart = reqRange[0];
        int reqEnd = reqRange[1];

        // 1. Kiem tra bang Lich Ban Co Dinh Tuan (nurse_busy_schedules)
        int dow = getDayOfWeekNumber(cleanDate);
        List<NurseBusySchedule> busyList = busyScheduleRepository.findByNurseIdAndDayOfWeek(nid, dow);
        for (NurseBusySchedule b : busyList) {
            int bStart = parseMinutes(b.getStartTime(), 7 * 60);
            int bEnd = parseMinutes(b.getEndTime(), 12 * 60);
            if ("ALL_DAY".equalsIgnoreCase(b.getBusyType()) || "ALL_DAY".equalsIgnoreCase(b.getShiftSlot())) {
                bStart = 0;
                bEnd = 24 * 60;
            } else if ("ALL_SHIFT".equalsIgnoreCase(b.getBusyType())) {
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

        // 2. Kiem tra tat ca cac Ca Truc trong SQL Server (Chi khoa lich neu da CONFIRMED, loai tru ca dang xu ly)
        List<Appointment> allAppts = appointmentRepository.findAll();
        for (Appointment apt : allAppts) {
            if (excludeAppointmentId != null && excludeAppointmentId.equals(apt.getId())) {
                continue;
            }
            if (excludeCode != null && !excludeCode.trim().isEmpty()) {
                String cleanEx = excludeCode.replace("#", "").trim().toLowerCase();
                String cleanApt = (apt.getCode() != null) ? apt.getCode().replace("#", "").trim().toLowerCase() : "";
                String strId = String.valueOf(apt.getId());
                if ((!cleanApt.isEmpty() && cleanEx.equalsIgnoreCase(cleanApt)) || cleanEx.equals(strId)) {
                    continue;
                }
            }
            String st = apt.getStatus() != null ? apt.getStatus().toLowerCase() : "";
            // Chi khoa lich neu ca da xac nhan (confirmed, completed, in_progress). Bo qua ca nhap/pending/huy
            if (st.contains("cancel") || st.contains("huy") || st.contains("da_huy") || st.contains("reject") || st.equals("pending")) {
                continue;
            }

            String aptNurseId = (apt.getNurse() != null && apt.getNurse().getId() != null) ? apt.getNurse().getId().trim().toLowerCase() : "";
            String json = apt.getScheduleDaysJson();

            // TH1: Co danh sach ngay chi tiet trong scheduleDaysJson
            if (json != null && json.contains(cleanDate)) {
                boolean assignedToThisNurseOnDate = false;
                String daySlot = apt.getTimeSlot();

                int idx = json.indexOf(cleanDate);
                while (idx >= 0) {
                    int startBrace = Math.max(0, json.lastIndexOf('{', idx));
                    int nextDateObj = json.indexOf("{\"day", idx + 1);
                    if (nextDateObj < 0) nextDateObj = json.indexOf("{\"date", idx + 1);
                    int endBrace = nextDateObj > 0 ? nextDateObj : json.length();
                    String dayBlock = json.substring(startBrace, endBrace).toLowerCase();

                    Matcher stm = Pattern.compile("\"status\"\\s*:\\s*\"([^\"]*)\"").matcher(dayBlock);
                    String daySt = stm.find() ? stm.group(1).trim().toLowerCase() : "";
                    if (daySt.contains("cancel") || daySt.contains("huy") || daySt.contains("reject")) {
                        idx = json.indexOf(cleanDate, idx + cleanDate.length());
                        continue;
                    }

                    Matcher nm = Pattern.compile("\"nurseid\"\\s*:\\s*\"([^\"]*)\"").matcher(dayBlock);
                    String dayNurseId = nm.find() ? nm.group(1).trim().toLowerCase() : "";

                    if (nid.equals(dayNurseId)) {
                        assignedToThisNurseOnDate = true;
                    } else if (nid.equals(aptNurseId) && (dayNurseId.isEmpty() || "auto".equals(dayNurseId) || "none".equals(dayNurseId))) {
                        assignedToThisNurseOnDate = true;
                    }

                    if (assignedToThisNurseOnDate) {
                        Matcher sm = Pattern.compile("\"slot\"\\s*:\\s*\"([^\"]+)\"").matcher(dayBlock);
                        if (sm.find()) daySlot = sm.group(1);
                        break;
                    }

                    idx = json.indexOf(cleanDate, idx + cleanDate.length());
                }

                if (assignedToThisNurseOnDate) {
                    int[] aptRange = resolveSlotMinutes(daySlot);
                    if (Math.max(reqStart, aptRange[0]) < Math.min(reqEnd, aptRange[1])) {
                        return "Đã có ca trực #" + (apt.getCode() != null ? apt.getCode() : apt.getId()) + " (tài khoản khác đã đặt)";
                    }
                }
            }
            // TH2: Ca truc don le 1 ngay appointmentDate
            else if (cleanDate.equals(apt.getAppointmentDate()) && nid.equals(aptNurseId)) {
                int[] aptRange = resolveSlotMinutes(apt.getTimeSlot());
                if (Math.max(reqStart, aptRange[0]) < Math.min(reqEnd, aptRange[1])) {
                    return "Đã có ca trực #" + (apt.getCode() != null ? apt.getCode() : apt.getId()) + " (tài khoản khác đã đặt)";
                }
            }
        }
        return null;
    }

    public boolean isNurseBusy(String nurseId, String dateStr, String shiftSlotStr) {
        return getNurseBusyReason(nurseId, dateStr, shiftSlotStr, null) != null;
    }

    public boolean isNurseBusy(String nurseId, String dateStr, String shiftSlotStr, Long excludeAppointmentId) {
        return getNurseBusyReason(nurseId, dateStr, shiftSlotStr, excludeAppointmentId) != null;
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
            // Nếu điều dưỡng đã bận / trùng lịch trong khung giờ khách chọn thì KHÔNG đề xuất vào danh sách
            if (!fullyAvailable) {
                continue;
            }
            String matchBadge = "🟢 Sẵn sàng (" + freeDates.size() + "/" + dates.size() + " buổi trống)";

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

        result.sort((a, b) -> {
            // 1. Ưu tiên rảnh 100% các buổi
            if (a.isFullyAvailable() != b.isFullyAvailable()) {
                return a.isFullyAvailable() ? -1 : 1;
            }

            // 2. Ưu tiên cùng quận / gần địa bàn khách hàng
            if (a.isSameDistrict() != b.isSameDistrict()) {
                return a.isSameDistrict() ? -1 : 1;
            }

            // 3. Số buổi rảnh nhiều hơn
            if (a.getFreeDatesCount() != b.getFreeDatesCount()) {
                return Integer.compare(b.getFreeDatesCount(), a.getFreeDatesCount());
            }

            // 4. Điểm đánh giá sao cao hơn
            double rA = a.getNurse().getRatingAvg() != null ? a.getNurse().getRatingAvg() : 5.0;
            double rB = b.getNurse().getRatingAvg() != null ? b.getNurse().getRatingAvg() : 5.0;
            return Double.compare(rB, rA);
        });

        return result;
    }
}
