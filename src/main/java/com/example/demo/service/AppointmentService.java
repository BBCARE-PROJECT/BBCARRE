package com.example.demo.service;

import com.example.demo.model.Appointment;
import com.example.demo.model.Nurse;
import com.example.demo.model.User;
import com.example.demo.repository.AppointmentRepository;
import com.example.demo.repository.NurseRepository;
import com.example.demo.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.List;
import java.util.Optional;

@Service
public class AppointmentService {

    @Autowired
    private AppointmentRepository appointmentRepository;

    @Autowired
    private NurseRepository nurseRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private NurseService nurseService;

    // Tự động chốt hoàn thành ca trực đã qua thời gian theo thỏa thuận
    @org.springframework.transaction.annotation.Transactional
    public void autoCompleteExpiredAppointments() {
        try {
            java.time.LocalDate today = java.time.LocalDate.now();
            java.time.LocalTime now = java.time.LocalTime.now();

            List<Appointment> all = appointmentRepository.findAll();
            boolean changed = false;
            for (Appointment apt : all) {
                if ("completed".equalsIgnoreCase(apt.getStatus()) || "cancelled".equalsIgnoreCase(apt.getStatus())) {
                    continue;
                }

                boolean allPassed = false;
                if (apt.getScheduleDaysJson() != null && apt.getScheduleDaysJson().contains("date")) {
                    allPassed = isScheduleAllPassed(apt.getScheduleDaysJson(), today, now);
                } else if (apt.getAppointmentDate() != null) {
                    allPassed = isDateTimePassed(apt.getAppointmentDate(), apt.getTimeSlot(), today, now);
                }

                if (allPassed) {
                    apt.setStatus("completed");
                    changed = true;
                }
            }
            if (changed) {
                appointmentRepository.saveAll(all);
            }
        } catch (Exception ignored) {
        }
    }

    private boolean isDateTimePassed(String dateStr, String timeSlot, java.time.LocalDate today, java.time.LocalTime now) {
        try {
            java.time.LocalDate aptDate = java.time.LocalDate.parse(dateStr.trim());
            if (aptDate.isBefore(today)) {
                return true;
            }
            if (aptDate.isEqual(today)) {
                java.time.LocalTime endTime = parseSlotEndTime(timeSlot);
                return now.isAfter(endTime);
            }
            return false;
        } catch (Exception e) {
            return false;
        }
    }

    private java.time.LocalTime parseSlotEndTime(String slot) {
        if (slot == null || slot.isEmpty()) return java.time.LocalTime.of(23, 59);
        String s = slot.toLowerCase();
        if (s.contains("-")) {
            String[] parts = s.split("-");
            if (parts.length > 1) {
                String right = parts[1].replaceAll("[^0-9:]", "").trim();
                if (right.contains(":")) {
                    String[] hm = right.split(":");
                    int h = Integer.parseInt(hm[0]);
                    int m = Integer.parseInt(hm[1]);
                    return java.time.LocalTime.of(h, m);
                }
            }
        }
        if (s.contains("sáng")) return java.time.LocalTime.of(12, 0);
        if (s.contains("chiều")) return java.time.LocalTime.of(17, 30);
        if (s.contains("tối")) return java.time.LocalTime.of(21, 0);
        return java.time.LocalTime.of(23, 59);
    }

    private boolean isScheduleAllPassed(String json, java.time.LocalDate today, java.time.LocalTime now) {
        try {
            java.util.regex.Pattern p = java.util.regex.Pattern.compile("\"date\"\\s*:\\s*\"([0-9]{4}-[0-9]{2}-[0-9]{2})\"");
            java.util.regex.Matcher m = p.matcher(json);
            boolean foundAny = false;
            while (m.find()) {
                foundAny = true;
                String dStr = m.group(1);
                java.time.LocalDate d = java.time.LocalDate.parse(dStr);
                if (d.isAfter(today) || d.isEqual(today)) {
                    return false;
                }
            }
            return foundAny;
        } catch (Exception e) {
            return false;
        }
    }

    private boolean matchesDate(Appointment apt, String date) {
        if (date == null || date.isEmpty() || "all".equalsIgnoreCase(date)) return true;
        if (date.equals(apt.getAppointmentDate())) return true;
        if (apt.getScheduleDaysJson() != null && apt.getScheduleDaysJson().contains(date)) return true;
        return false;
    }

    private boolean isAssignedToNurse(Appointment apt, String nurseId) {
        if (apt == null || nurseId == null || nurseId.isBlank()) return false;
        String nid = nurseId.trim().toLowerCase();
        if (apt.getNurse() != null && nid.equalsIgnoreCase(apt.getNurse().getId())) {
            return true;
        }
        String json = apt.getScheduleDaysJson();
        if (json != null) {
            String lower = json.toLowerCase();
            if (lower.contains("\"nurseid\":\"" + nid + "\"") || lower.contains("\"nurseid\": \"" + nid + "\"")) {
                return true;
            }
        }
        return false;
    }

    // Lấy tất cả lịch hẹn (tự động đồng bộ trạng thái ca đã qua giờ)
    public List<Appointment> getAllAppointments() {
        autoCompleteExpiredAppointments();
        return appointmentRepository.findAll();
    }

    // Lấy lịch hẹn theo ngày (nhận diện cả gói tuần / nhiều ngày)
    public List<Appointment> getAppointmentsByDate(String date) {
        autoCompleteExpiredAppointments();
        if (date == null || date.isEmpty() || "all".equalsIgnoreCase(date)) {
            return appointmentRepository.findAll();
        }
        return appointmentRepository.findAll().stream()
                .filter(apt -> matchesDate(apt, date))
                .toList();
    }

    // Lấy lịch hẹn theo Điều dưỡng và Ngày (Dành cho Nurse Portal - nhận diện cả gói tuần / nhiều ngày & đa điều dưỡng)
    public List<Appointment> getAppointmentsByNurseAndDate(String nurseId, String date) {
        autoCompleteExpiredAppointments();
        return appointmentRepository.findAll().stream()
                .filter(apt -> isAssignedToNurse(apt, nurseId))
                .filter(apt -> matchesDate(apt, date))
                .toList();
    }

    // =========================================================================
    // CƠ CHẾ KIỂM TRA TRÙNG LỊCH (TIME OVERLAP CONFLICT DETECTION)
    // Quy tắc: Cùng ngày nhưng ca khác khung giờ (không giao nhau) -> HOÀN TOÀN ĐƯỢC PHÉP ĐẶT
    // =========================================================================
    public static class TimeRange {
        public final int start;
        public final int end;
        public final boolean is24h;

        public TimeRange(int start, int end, boolean is24h) {
            this.start = start;
            this.end = end;
            this.is24h = is24h;
        }
    }

    public static TimeRange parseSlotToMinutes(String slot) {
        if (slot == null || slot.trim().isEmpty()) {
            return new TimeRange(0, 1440, false);
        }
        String s = slot.trim().toLowerCase();
        if (s.contains("24 giờ") || s.contains("24/24") || s.contains("ca_24h") || s.contains("trọn gói")) {
            return new TimeRange(0, 1440, true);
        }

        java.util.regex.Pattern p = java.util.regex.Pattern.compile("([0-9]{1,2}):([0-9]{2})");
        java.util.regex.Matcher m = p.matcher(s);
        java.util.List<Integer> minutesList = new java.util.ArrayList<>();
        while (m.find()) {
            int h = Integer.parseInt(m.group(1));
            int min = Integer.parseInt(m.group(2));
            minutesList.add(h * 60 + min);
        }

        if (minutesList.size() >= 2) {
            int start = minutesList.get(0);
            int end = minutesList.get(1);
            if (end <= start) {
                // Qua đêm (ví dụ: 19:00 - 07:00 hôm sau)
                end += 1440;
            }
            return new TimeRange(start, end, false);
        }

        if (s.equals("ca_2h")) return new TimeRange(7 * 60, 9 * 60, false);
        if (s.equals("ca_2h_2")) return new TimeRange(9 * 60 + 30, 11 * 60 + 30, false);
        if (s.equals("ca_5h")) return new TimeRange(7 * 60, 12 * 60, false);
        if (s.equals("ca_2h_3")) return new TimeRange(13 * 60 + 30, 15 * 60 + 30, false);
        if (s.equals("ca_2h_4")) return new TimeRange(15 * 60 + 30, 17 * 60 + 30, false);
        if (s.equals("ca_5h_2")) return new TimeRange(13 * 60, 18 * 60, false);
        if (s.equals("ca_5h_3")) return new TimeRange(18 * 60, 23 * 60, false);
        if (s.contains("ca_ngay") || (s.contains("ngày") && !s.contains("đêm"))) {
            return new TimeRange(7 * 60, 19 * 60, false); // 07:00 - 19:00
        }
        if (s.contains("ca_dem") || s.contains("đêm") || s.contains("dem")) {
            return new TimeRange(19 * 60, (24 + 7) * 60, false); // 19:00 - 07:00
        }
        if (s.contains("chiều") || s.contains("chieu")) {
            return new TimeRange(13 * 60, 18 * 60, false); // 13:00 - 18:00
        }
        if (s.contains("tối") || s.contains("toi")) {
            return new TimeRange(18 * 60, 23 * 60, false); // 18:00 - 23:00
        }
        if (s.contains("sáng") || s.contains("sang")) {
            return new TimeRange(7 * 60, 12 * 60, false); // 07:00 - 12:00
        }

        return new TimeRange(8 * 60, 12 * 60, false);
    }

    public static boolean isTimeConflict(String slot1, String slot2) {
        TimeRange t1 = parseSlotToMinutes(slot1);
        TimeRange t2 = parseSlotToMinutes(slot2);

        if (t1.is24h || t2.is24h) return true;

        // Giao thoa thời gian khi: max(start1, start2) < min(end1, end2)
        return Math.max(t1.start, t2.start) < Math.min(t1.end, t2.end);
    }

    public static class DateSlotPair {
        public String date;
        public String slot;
        public String nurseId;
        public String status;

        public DateSlotPair(String date, String slot) {
            this(date, slot, null, null);
        }

        public DateSlotPair(String date, String slot, String nurseId, String status) {
            this.date = date;
            this.slot = slot;
            this.nurseId = nurseId;
            this.status = status;
        }
    }

    public List<DateSlotPair> extractDateSlotPairs(String date, String slot, String scheduleDaysJson) {
        List<DateSlotPair> list = new java.util.ArrayList<>();
        if (scheduleDaysJson != null && !scheduleDaysJson.trim().isEmpty()) {
            try {
                java.util.regex.Pattern datePat = java.util.regex.Pattern.compile("\"date\"\\s*:\\s*\"([0-9]{4}-[0-9]{2}-[0-9]{2})\"");
                java.util.regex.Matcher m = datePat.matcher(scheduleDaysJson);
                while (m.find()) {
                    String d = m.group(1);
                    int idx = m.start();
                    int startBrace = Math.max(0, scheduleDaysJson.lastIndexOf('{', idx));
                    int nextObj = scheduleDaysJson.indexOf("{\"day", idx + 1);
                    if (nextObj < 0) nextObj = scheduleDaysJson.indexOf("{\"date", idx + 1);
                    int endBrace = nextObj > 0 ? nextObj : scheduleDaysJson.length();
                    String block = scheduleDaysJson.substring(startBrace, endBrace);

                    String s = slot;
                    java.util.regex.Matcher sm = java.util.regex.Pattern.compile("\"slot\"\\s*:\\s*\"([^\"]+)\"").matcher(block);
                    if (sm.find() && !sm.group(1).trim().isEmpty()) {
                        s = sm.group(1).trim()
                                .replace("\\u2013", "-")
                                .replace("\\u2014", "-")
                                .replace("–", "-");
                    }

                    String nid = null;
                    java.util.regex.Matcher nm = java.util.regex.Pattern.compile("(?i)\"nurseid\"\\s*:\\s*\"([^\"]*)\"").matcher(block);
                    if (nm.find()) {
                        nid = nm.group(1).trim().toLowerCase();
                    }

                    String st = null;
                    java.util.regex.Matcher stm = java.util.regex.Pattern.compile("(?i)\"status\"\\s*:\\s*\"([^\"]*)\"").matcher(block);
                    if (stm.find()) {
                        st = stm.group(1).trim().toLowerCase();
                    }
                    if (st != null && (st.contains("cancel") || st.contains("huy") || st.contains("reject"))) {
                        continue;
                    }

                    String rst = null;
                    java.util.regex.Matcher rstm = java.util.regex.Pattern.compile("(?i)\"refundstatus\"\\s*:\\s*\"([^\"]*)\"").matcher(block);
                    if (rstm.find()) {
                        rst = rstm.group(1).trim().toUpperCase();
                    }
                    if (rst != null && (rst.contains("REFUNDED") || rst.contains("PENDING"))) {
                        continue;
                    }

                    list.add(new DateSlotPair(d, s != null ? s : "Ca Sáng (08:00 – 12:00)", nid, st));
                }
            } catch (Exception ignored) {}
        }
        if (list.isEmpty() && date != null && !date.trim().isEmpty()) {
            list.add(new DateSlotPair(date, slot != null ? slot : "Ca Sáng (08:00 – 12:00)", null, null));
        }
        return list;
    }

    // Kiểm tra xung đột lịch hẹn: trả về thông báo lỗi chi tiết nếu bị trùng, hoặc null nếu hợp lệ
    public String checkAppointmentConflict(String patientPhone, String nurseId, String date, String timeSlot, String scheduleDaysJson, String excludeCode) {
        List<DateSlotPair> newSlots = extractDateSlotPairs(date, timeSlot, scheduleDaysJson);
        if (newSlots.isEmpty()) return null;

        String cleanPhone = (patientPhone != null) ? patientPhone.replaceAll("[^0-9]", "") : "";
        String reqNurseClean = (nurseId != null && !nurseId.isBlank() && !"none".equalsIgnoreCase(nurseId) && !"auto".equalsIgnoreCase(nurseId))
                ? nurseId.trim().toLowerCase()
                : "";

        List<Appointment> allApts = appointmentRepository.findAll();
        for (Appointment apt : allApts) {
            // Bỏ qua các ca đã hủy, chờ hoàn tiền hoặc đã hoàn tiền, hoặc đã bị từ chối nhận ca
            String st = (apt.getStatus() != null) ? apt.getStatus().toLowerCase() : "";
            String rst = (apt.getRefundStatus() != null) ? apt.getRefundStatus().toUpperCase() : "";
            String reasonStr = (apt.getReason() != null) ? apt.getReason().toLowerCase() : "";
            if (st.contains("cancel") || st.contains("huy") || st.contains("da_huy") || st.contains("reject") 
                    || rst.contains("REFUNDED") || rst.contains("PENDING") 
                    || reasonStr.contains("từ chối") || reasonStr.contains("reject")) {
                continue;
            }

            // Bỏ qua chính ca hẹn này khi update (so khớp cả code và ID)
            if (excludeCode != null && !excludeCode.trim().isEmpty()) {
                String cleanEx = excludeCode.replace("#", "").trim().toLowerCase();
                String cleanApt = (apt.getCode() != null) ? apt.getCode().replace("#", "").trim().toLowerCase() : "";
                String strId = String.valueOf(apt.getId());
                if ((!cleanApt.isEmpty() && cleanEx.equalsIgnoreCase(cleanApt)) || cleanEx.equals(strId)) {
                    continue;
                }
            }

            boolean isSameCustomer = false;
            if (!cleanPhone.isEmpty() && apt.getPatientPhone() != null) {
                String aptPhone = apt.getPatientPhone().replaceAll("[^0-9]", "");
                if (!aptPhone.isEmpty() && aptPhone.equals(cleanPhone)) {
                    // Chỉ chặn trùng lịch của chính khách hàng nếu ca trước đó ĐÃ ĐƯỢC XÁC NHẬN (confirmed)
                    // Không chặn các ca nháp / chưa thanh toán / pending cũ
                    if ("confirmed".equalsIgnoreCase(st) || "completed".equalsIgnoreCase(st) || "in_progress".equalsIgnoreCase(st)) {
                        isSameCustomer = true;
                    }
                }
            }

            String aptTopNurseId = (apt.getNurse() != null && apt.getNurse().getId() != null)
                    ? apt.getNurse().getId().trim().toLowerCase()
                    : "";
            String aptTopNurseCode = (apt.getNurse() != null && apt.getNurse().getCode() != null)
                    ? apt.getNurse().getCode().trim().toLowerCase()
                    : "";

            // NẾU CA HẸN CHƯA CÓ ĐIỀU DƯỠNG (nurse == null) HOẶC ĐÃ BỊ TỪ CHỐI -> KHÔNG KHÓA LỊCH CỦA ĐIỀU DƯỠNG ĐÓ
            boolean isNurseUnassigned = apt.getNurse() == null || reasonStr.contains("từ chối") || reasonStr.contains("reject");

            List<DateSlotPair> existingSlots = extractDateSlotPairs(apt.getAppointmentDate(), apt.getTimeSlot(), apt.getScheduleDaysJson());

            for (DateSlotPair nsp : newSlots) {
                // Nếu danh sách buổi trực (scheduleDaysJson) được truyền vào, buổi nào chưa gán ("auto", "none") thì không ép là reqNurseClean
                String targetNspNurse = (nsp.nurseId != null && !nsp.nurseId.isEmpty() && !"auto".equals(nsp.nurseId) && !"none".equals(nsp.nurseId))
                        ? nsp.nurseId
                        : ((scheduleDaysJson != null && !scheduleDaysJson.trim().isEmpty()) ? "" : reqNurseClean);

                if (targetNspNurse.isEmpty() && !isSameCustomer) {
                    continue;
                }

                for (DateSlotPair esp : existingSlots) {
                    if (nsp.date != null && nsp.date.equals(esp.date)) {
                        String existingSlotNurse = (esp.nurseId != null && !esp.nurseId.isEmpty() && !"auto".equals(esp.nurseId) && !"none".equals(esp.nurseId))
                                ? esp.nurseId
                                : aptTopNurseId;

                        // Điều dưỡng chỉ bị khóa lịch nếu ca hẹn trước đó ĐÃ ĐƯỢC XÁC NHẬN (confirmed, in_progress, completed)
                        // Các ca pending / nháp không khóa cứng lịch trực của điều dưỡng khi điều phối
                        boolean isAptConfirmed = "confirmed".equalsIgnoreCase(st) || "in_progress".equalsIgnoreCase(st) || "completed".equalsIgnoreCase(st);
                        if (isNurseUnassigned || !isAptConfirmed) {
                            existingSlotNurse = "";
                        }

                        boolean isSameNurseOnDay = !targetNspNurse.isEmpty() && !existingSlotNurse.isEmpty() && (
                                targetNspNurse.equalsIgnoreCase(existingSlotNurse) ||
                                (!aptTopNurseCode.isEmpty() && targetNspNurse.equalsIgnoreCase(aptTopNurseCode))
                        );

                        if (!isSameCustomer && !isSameNurseOnDay) {
                            continue;
                        }

                        // CÙNG NGÀY: Kiểm tra có giao thoa thời gian không
                        if (isTimeConflict(nsp.slot, esp.slot)) {
                            String displayDate = nsp.date;
                            try {
                                String[] dp = nsp.date.split("-");
                                if (dp.length == 3) displayDate = dp[2] + "/" + dp[1] + "/" + dp[0];
                            } catch (Exception ignored) {}

                            String cleanEspSlot = (esp.slot != null ? esp.slot : "Ca trực")
                                    .replace("\\u2013", "-")
                                    .replace("\\u2014", "-")
                                    .replace("–", "-");
                            if (isSameCustomer) {
                                return "Bạn đã có lịch đặt (" + cleanEspSlot + ") vào ngày " + displayDate + " (Mã: " + apt.getCode() + "). Cùng ngày này bạn có thể chọn ca khác (như Ca Chiều hoặc Ca Tối), hoặc chọn ngày khác nhé!";
                            }
                            if (isSameNurseOnDay) {
                                String nurseName = (apt.getNurse() != null && apt.getNurse().getFullName() != null) ? apt.getNurse().getFullName() : "Điều dưỡng";
                                return nurseName + " đã có ca trực (" + cleanEspSlot + ") vào ngày " + displayDate + ". Bạn vui lòng chọn điều dưỡng khác hoặc chọn khung giờ khác nhé!";
                            }
                        }
                    }
                }
            }
        }
        return null;
    }

    // Kiểm tra trùng ca (chuẩn hóa overlap thời gian & bỏ qua ca đã hủy)
    public boolean isNurseBusy(String nurseId, String date, String timeSlot) {
        if (nurseId == null || nurseId.isEmpty() || "none".equalsIgnoreCase(nurseId) || "auto".equalsIgnoreCase(nurseId)) return false;
        return nurseService.isNurseBusy(nurseId, date, timeSlot);
    }

    // Phân công / Điều phối ca hẹn cho Điều dưỡng (hoặc gỡ gán khi điều dưỡng từ chối)
    public Appointment assignOrUpdateAppointment(Long id, String nurseId, String newDate, String newSlot, String reason) {
        Optional<Appointment> optApt = appointmentRepository.findById(id);
        if (optApt.isEmpty()) {
            throw new RuntimeException("Không tìm thấy ca hẹn với ID: " + id);
        }

        Appointment apt = optApt.get();

        if (nurseId == null || nurseId.isEmpty() || "none".equalsIgnoreCase(nurseId) || "rejected".equalsIgnoreCase(nurseId) || "auto".equalsIgnoreCase(nurseId)) {
            apt.setNurse(null);
            if ("rejected".equalsIgnoreCase(nurseId) || (reason != null && reason.toLowerCase().contains("từ chối"))) {
                apt.setStatus("rejected");
            } else {
                apt.setStatus("pending");
            }
            if (reason != null && !reason.trim().isEmpty()) {
                apt.setReason(reason);
            }
            // Đồng bộ xóa nurseId trong scheduleDaysJson nếu có để tránh khóa nhầm lịch điều dưỡng
            if (apt.getScheduleDaysJson() != null && !apt.getScheduleDaysJson().isBlank()) {
                try {
                    String cleanJson = apt.getScheduleDaysJson()
                            .replaceAll("\"nurseId\"\\s*:\\s*\"[^\"]+\"", "\"nurseId\":\"auto\"")
                            .replaceAll("\"nurseName\"\\s*:\\s*\"[^\"]+\"", "\"nurseName\":\"Chờ hệ thống điều phối\"");
                    apt.setScheduleDaysJson(cleanJson);
                } catch (Exception ignored) {}
            }
            return appointmentRepository.save(apt);
        }

        // Kiểm tra xem điều dưỡng mới có bị trùng ca ở khung giờ đó không
        String checkDate = (newDate != null && !newDate.isBlank()) ? newDate : apt.getAppointmentDate();
        String checkSlot = (newSlot != null && !newSlot.isBlank()) ? newSlot : apt.getTimeSlot();
        boolean busy = nurseService.isNurseBusy(nurseId, checkDate, checkSlot, apt.getId());
        if (busy) {
            throw new RuntimeException("Điều dưỡng đã có ca trực hoặc lịch bận vào khung giờ này!");
        }

        Optional<Nurse> optNurse = nurseRepository.findById(nurseId);
        optNurse.ifPresent(apt::setNurse);

        if (newDate != null && !newDate.isBlank()) apt.setAppointmentDate(newDate);
        if (newSlot != null && !newSlot.isBlank()) apt.setTimeSlot(newSlot);
        if (reason != null && !reason.trim().isEmpty()) {
            apt.setReason(reason);
        }
        apt.setStatus("confirmed");

        return appointmentRepository.save(apt);
    }

    // Tạo mới ca hẹn từ Khách Hàng
    public Appointment createAppointment(String code, String patientName, String phone, String address, String serviceType, String nurseId, String date, String slot, String status, Double amount) {
        return createAppointment(code, patientName, phone, address, serviceType, nurseId, date, slot, status, amount, null, null, null);
    }

    public Appointment createAppointment(String code, String patientName, String phone, String address, String serviceType, String nurseId, String date, String slot, String status, Double amount, String contactPerson, String patientAge, String reason) {
        return createAppointment(code, patientName, phone, address, serviceType, nurseId, date, slot, status, amount, contactPerson, patientAge, reason, null, null, null);
    }

    public Appointment createAppointment(String code, String patientName, String phone, String address, String serviceType, String nurseId, String date, String slot, String status, Double amount, String contactPerson, String patientAge, String reason, String scheduleDaysJson, Integer shiftCount, Double pricePerShift) {
        Nurse nurse = null;
        if (nurseId != null && !nurseId.isBlank() && !"none".equalsIgnoreCase(nurseId) && !"auto".equalsIgnoreCase(nurseId)) {
            nurse = nurseRepository.findById(nurseId).orElse(null);
            if (nurse == null) {
                nurse = nurseRepository.findAll().stream()
                        .filter(n -> n.getId().equalsIgnoreCase(nurseId)
                                || n.getCode().equalsIgnoreCase(nurseId)
                                || (n.getFullName() != null && n.getFullName().toLowerCase().contains(nurseId.toLowerCase())))
                        .findFirst().orElse(null);
            }
        }
        String finalReason = (reason != null && !reason.trim().isEmpty()) ? reason : "Đặt trực tuyến";

        // Kiểm tra xung đột trùng lịch (khung giờ giao nhau trong cùng ngày) - Không chặn nếu là ca ghép tự động (pending + auto)
        String resolvedNurseId = nurse != null ? nurse.getId() : (("auto".equalsIgnoreCase(nurseId) || "none".equalsIgnoreCase(nurseId)) ? null : nurseId);
        if (resolvedNurseId != null && !resolvedNurseId.isBlank()) {
            String conflictMsg = checkAppointmentConflict(phone, resolvedNurseId, date, slot, scheduleDaysJson, code);
            if (conflictMsg != null) {
                throw new IllegalArgumentException(conflictMsg);
            }
        }

        // Kiểm tra xem đã có ca hẹn nào mang mã này chưa (Tránh sinh trùng lặp bản ghi khi gọi 2 lần)
        List<Appointment> existingList = appointmentRepository.findAllByCode(code);
        if (!existingList.isEmpty()) {
            Appointment apt = existingList.get(0);
            apt.setPatientName(patientName);
            apt.setPatientPhone(phone);
            apt.setPatientAddress(address);
            apt.setServiceName(serviceType);
            if (nurse != null) apt.setNurse(nurse);
            apt.setAppointmentDate(date);
            apt.setTimeSlot(slot);
            apt.setStatus(status);
            apt.setReason(finalReason);
            apt.setPrice(amount);
            if (contactPerson != null && !contactPerson.trim().isEmpty()) apt.setContactPerson(contactPerson);
            if (patientAge != null && !patientAge.trim().isEmpty()) apt.setPatientAge(patientAge);
            if (scheduleDaysJson != null && !scheduleDaysJson.trim().isEmpty()) apt.setScheduleDaysJson(scheduleDaysJson);
            if (shiftCount != null) apt.setShiftCount(shiftCount);
            if (pricePerShift != null) apt.setPricePerShift(pricePerShift);
            return appointmentRepository.save(apt);
        }

        Appointment apt = new Appointment(code, patientName, phone, address, serviceType, nurse, date, slot, status, finalReason, amount);
        if (contactPerson != null && !contactPerson.trim().isEmpty()) apt.setContactPerson(contactPerson);
        if (patientAge != null && !patientAge.trim().isEmpty()) apt.setPatientAge(patientAge);
        if (scheduleDaysJson != null && !scheduleDaysJson.trim().isEmpty()) apt.setScheduleDaysJson(scheduleDaysJson);
        if (shiftCount != null) apt.setShiftCount(shiftCount);
        if (pricePerShift != null) apt.setPricePerShift(pricePerShift);
        return appointmentRepository.save(apt);
    }

    // Tạo ca hẹn chính thức có đầy đủ đơn giá từng buổi và danh sách ngày
    public Appointment createOfficialAppointment(String code, String patientName, String phone, String address, String serviceType, String nurseId, String date, String slot, String status, Double totalAmount, Double pricePerShift, Integer shiftCount, String scheduleDaysJson) {
        Nurse nurse = null;
        if (nurseId != null && !nurseId.isBlank() && !"none".equalsIgnoreCase(nurseId) && !"auto".equalsIgnoreCase(nurseId)) {
            nurse = nurseRepository.findById(nurseId).orElse(null);
            if (nurse == null) {
                nurse = nurseRepository.findAll().stream()
                        .filter(n -> n.getId().equalsIgnoreCase(nurseId)
                                || n.getCode().equalsIgnoreCase(nurseId)
                                || (n.getFullName() != null && n.getFullName().toLowerCase().contains(nurseId.toLowerCase())))
                        .findFirst().orElse(null);
            }
        }
        // Kiểm tra xung đột trùng lịch
        String resolvedNurseId = nurse != null ? nurse.getId() : (("auto".equalsIgnoreCase(nurseId) || "none".equalsIgnoreCase(nurseId)) ? null : nurseId);
        String conflictMsg = checkAppointmentConflict(phone, resolvedNurseId, date, slot, scheduleDaysJson, code);
        if (conflictMsg != null) {
            throw new IllegalArgumentException(conflictMsg);
        }

        // Kiểm tra xem đã có ca hẹn nào mang mã này chưa
        List<Appointment> existingList = appointmentRepository.findAllByCode(code);
        if (!existingList.isEmpty()) {
            Appointment apt = existingList.get(0);
            apt.setPatientName(patientName);
            apt.setPatientPhone(phone);
            apt.setPatientAddress(address);
            apt.setServiceName(serviceType);
            if (nurse != null) apt.setNurse(nurse);
            apt.setAppointmentDate(date);
            apt.setTimeSlot(slot);
            apt.setStatus(status);
            apt.setPrice(totalAmount);
            apt.setPricePerShift(pricePerShift);
            apt.setShiftCount(shiftCount);
            apt.setScheduleDaysJson(scheduleDaysJson);
            return appointmentRepository.save(apt);
        }

        Appointment apt = new Appointment(code, patientName, phone, address, serviceType, nurse, date, slot, status, "Lịch trực chính thức từ Điều dưỡng", totalAmount);
        apt.setPricePerShift(pricePerShift);
        apt.setShiftCount(shiftCount);
        apt.setScheduleDaysJson(scheduleDaysJson);
        return appointmentRepository.save(apt);
    }

    // Lấy danh sách ca mới đang chờ xử lý (lọc thông minh theo lịch bận & ca đã đặt của điều dưỡng)
    public List<Appointment> getPendingAppointments(String nurseId) {
        List<Appointment> allPending = appointmentRepository.findAll().stream()
                .filter(a -> "pending".equalsIgnoreCase(a.getStatus()))
                .toList();

        if (nurseId != null && !nurseId.trim().isEmpty() && !nurseId.equalsIgnoreCase("all")) {
            String nid = nurseId.trim().toLowerCase();
            return allPending.stream()
                .filter(a -> {
                    String topNurseId = (a.getNurse() != null && a.getNurse().getId() != null)
                            ? a.getNurse().getId().trim().toLowerCase()
                            : "";
                    List<DateSlotPair> slots = extractDateSlotPairs(a.getAppointmentDate(), a.getTimeSlot(), a.getScheduleDaysJson());

                    boolean hasUnassignedAutoDay = slots.stream().anyMatch(sp ->
                            sp.nurseId == null || sp.nurseId.isEmpty() || "auto".equals(sp.nurseId) || "none".equals(sp.nurseId)
                    );

                    // 1. Nếu là ca ghép tự động (chưa có điều dưỡng nhận) -> Luôn hiển thị để các điều dưỡng đang trực nhận thông báo
                    if (topNurseId.isEmpty() || "auto".equals(topNurseId) || "none".equals(topNurseId) || hasUnassignedAutoDay) {
                        return true;
                    }

                    // 2. Nếu ca đã được chỉ định đích danh cho điều dưỡng khác -> Loại bỏ!
                    if (!topNurseId.equals(nid)) {
                        return false;
                    }

                    // 3. Ca được khách chọn đích danh điều dưỡng này
                    return true;
                })
                .toList();
        }
        return allPending;
    }

    public Appointment assignDayNurse(Long id, String targetDate, String nurseId, String updatedScheduleDaysJson) {
        return assignDayNurse(id, null, targetDate, nurseId, updatedScheduleDaysJson);
    }

    public Appointment assignDayNurse(Long id, String code, String targetDate, String nurseId, String updatedScheduleDaysJson) {
        Appointment apt = null;
        if (id != null) {
            apt = appointmentRepository.findById(id).orElse(null);
        }
        if (apt == null && code != null && !code.isBlank()) {
            String cleanCode = code.trim();
            List<Appointment> list = appointmentRepository.findAllByCode(cleanCode);
            if (list.isEmpty()) {
                list = appointmentRepository.findAllByCode(cleanCode.startsWith("#") ? cleanCode : "#" + cleanCode);
            }
            if (list.isEmpty()) {
                list = appointmentRepository.findAllByCode(cleanCode.replace("#", ""));
            }
            if (!list.isEmpty()) {
                apt = list.get(0);
            }
        }
        if (apt == null) {
            throw new RuntimeException("Không tìm thấy ca hẹn " + (id != null ? ("#" + id) : code));
        }
        Nurse assignedNurse = (nurseId != null && !nurseId.isBlank() && !"auto".equalsIgnoreCase(nurseId) && !"none".equalsIgnoreCase(nurseId))
                ? nurseRepository.findById(nurseId.trim().toLowerCase()).orElse(null)
                : null;

        if (updatedScheduleDaysJson != null && !updatedScheduleDaysJson.isBlank()) {
            apt.setScheduleDaysJson(updatedScheduleDaysJson);
            try {
                java.util.regex.Matcher dm = java.util.regex.Pattern.compile("\"date\"\\s*:\\s*\"([0-9]{4}-[0-9]{2}-[0-9]{2})\"").matcher(updatedScheduleDaysJson);
                if (dm.find()) {
                    apt.setAppointmentDate(dm.group(1));
                }
                java.util.regex.Matcher sm = java.util.regex.Pattern.compile("\"slot\"\\s*:\\s*\"([^\"]+)\"").matcher(updatedScheduleDaysJson);
                if (sm.find() && !sm.group(1).trim().isEmpty()) {
                    apt.setTimeSlot(sm.group(1).trim());
                }
            } catch (Exception ignored) {}
        }

        if (assignedNurse != null) {
            String effCode = (apt.getCode() != null && !apt.getCode().isBlank()) ? apt.getCode() : String.valueOf(apt.getId());
            String conflict = checkAppointmentConflict(apt.getPatientPhone(), assignedNurse.getId(), targetDate, null, updatedScheduleDaysJson, effCode);
            if (conflict != null) {
                throw new IllegalArgumentException(conflict);
            }
            // Cho phép Staff cập nhật điều dưỡng chính kể cả khi ca đang pending hoặc can thiệp đổi y tá
            String curSt = apt.getStatus() != null ? apt.getStatus().trim().toLowerCase() : "";
            if (apt.getNurse() == null || "pending".equals(curSt) || "pending_staff_reassign".equals(curSt) || "unassigned".equals(curSt)) {
                apt.setNurse(assignedNurse);
            }
        }

        String json = apt.getScheduleDaysJson();
        boolean stillHasUnassigned = json != null && (
                json.contains("\"nurseId\":\"auto\"") || json.contains("\"nurseId\": \"auto\"") ||
                json.contains("\"nurseId\":\"none\"") || json.contains("\"nurseId\": \"none\"") ||
                json.contains("\"nurseId\":\"\"")     || json.contains("\"nurseId\": \"\"") ||
                json.contains("\"nurseId\":null")     || json.contains("\"nurseId\": null")
        );
        String finalSt = apt.getStatus() != null ? apt.getStatus().trim().toLowerCase() : "";
        if (!stillHasUnassigned && apt.getNurse() != null && ("pending".equals(finalSt) || "pending_staff_reassign".equals(finalSt) || "unassigned".equals(finalSt))) {
            apt.setStatus("confirmed");
            apt.setReason("Đã phân công điều dưỡng");
        }
        return appointmentRepository.save(apt);
    }

    // Y tá xác nhận lịch trực chính thức cho ca hẹn
    public Appointment confirmOfficialSchedule(Long id, String scheduleDaysJson, String nurseNotes, String nurseId) {
        return confirmOfficialSchedule(id, scheduleDaysJson, nurseNotes, nurseId, null, null, null, null, null, null);
    }

    public Appointment confirmOfficialSchedule(Long id, String scheduleDaysJson, String nurseNotes, String nurseId, String code) {
        return confirmOfficialSchedule(id, scheduleDaysJson, nurseNotes, nurseId, code, null, null, null, null, null);
    }

    public Appointment confirmOfficialSchedule(Long id, String scheduleDaysJson, String nurseNotes, String nurseId, String code,
                                            String patientName, String patientPhone, String patientAddress, String serviceName, Double price) {
        Optional<Appointment> opt = (id != null) ? appointmentRepository.findById(id) : Optional.empty();
        Appointment apt = null;
        if (opt.isPresent()) {
            apt = opt.get();
        } else if (code != null && !code.isBlank()) {
            String cleanCode = code.trim();
            List<Appointment> byCode = appointmentRepository.findAllByCode(cleanCode);
            if (byCode.isEmpty()) byCode = appointmentRepository.findAllByCode(cleanCode.startsWith("#") ? cleanCode.substring(1) : "#" + cleanCode);
            if (!byCode.isEmpty()) {
                apt = byCode.get(0);
            }
        }
        if (apt == null) {
            List<Appointment> allPending = appointmentRepository.findAll().stream().filter(a -> "pending".equalsIgnoreCase(a.getStatus())).toList();
            if (!allPending.isEmpty()) {
                apt = allPending.get(allPending.size() - 1);
            } else {
                apt = new Appointment();
                apt.setCode(code != null && !code.isBlank() ? code : ("#BK-" + (System.currentTimeMillis() % 10000)));
                apt.setPatientName((patientName != null && !patientName.isBlank()) ? patientName : "Bệnh nhân");
                apt.setPatientPhone((patientPhone != null && !patientPhone.isBlank()) ? patientPhone : "0908786168");
                apt.setPatientAddress((patientAddress != null && !patientAddress.isBlank()) ? patientAddress : "Lô 02-B2-05 Hoàng Trung Thông, Q. Liên Chiểu, Đà Nẵng");
                apt.setServiceName((serviceName != null && !serviceName.isBlank()) ? serviceName : "Chăm sóc sức khỏe tại nhà");
                apt.setPrice(price != null ? price : 350000.0);

                String initialDate = java.time.LocalDate.now().toString();
                String initialSlot = "Ca Sáng (08:00 – 12:00)";
                if (scheduleDaysJson != null && scheduleDaysJson.contains("\"date\"")) {
                    try {
                        int dIdx = scheduleDaysJson.indexOf("\"date\":\"");
                        if (dIdx >= 0) {
                            int dEnd = scheduleDaysJson.indexOf("\"", dIdx + 8);
                            if (dEnd > dIdx + 8) initialDate = scheduleDaysJson.substring(dIdx + 8, dEnd);
                        }
                    } catch(Exception ignored) {}
                }
                apt.setAppointmentDate(initialDate);
                apt.setTimeSlot(initialSlot);
                apt.setStatus("confirmed");
            }
        }

        if (apt.getAppointmentDate() == null || apt.getAppointmentDate().isBlank()) {
            apt.setAppointmentDate(java.time.LocalDate.now().toString());
        }
        if (apt.getTimeSlot() == null || apt.getTimeSlot().isBlank()) {
            apt.setTimeSlot("Ca Sáng (08:00 – 12:00)");
        }
        if (apt.getPatientName() == null || apt.getPatientName().isBlank()) {
            apt.setPatientName((patientName != null && !patientName.isBlank()) ? patientName : "Bệnh nhân");
        }
        if (apt.getPatientPhone() == null || apt.getPatientPhone().isBlank()) {
            apt.setPatientPhone((patientPhone != null && !patientPhone.isBlank()) ? patientPhone : "0908786168");
        }
        if (apt.getPatientAddress() == null || apt.getPatientAddress().isBlank()) {
            apt.setPatientAddress((patientAddress != null && !patientAddress.isBlank()) ? patientAddress : "Lô 02-B2-05 Hoàng Trung Thông, Q. Liên Chiểu, Đà Nẵng");
        }
        if (apt.getServiceName() == null || apt.getServiceName().isBlank()) {
            apt.setServiceName((serviceName != null && !serviceName.isBlank()) ? serviceName : "Chăm sóc sức khỏe tại nhà");
        }
        if (apt.getPrice() == null) {
            apt.setPrice(price != null ? price : 350000.0);
        }

        // Gán Điều dưỡng xác nhận nhận ca hẹn (xử lý tranh chấp đa Tab: ai bấm trước thì ca thuộc về người đó)
        if (nurseId != null && !nurseId.isBlank() && !"none".equalsIgnoreCase(nurseId) && !"auto".equalsIgnoreCase(nurseId)) {
            String incomingNurseId = nurseId.trim().toLowerCase();
            // Nếu ca này đã được điều dưỡng khác xác nhận (confirmed) trước đó
            if ("confirmed".equalsIgnoreCase(apt.getStatus()) && apt.getNurse() != null
                    && !apt.getNurse().getId().equalsIgnoreCase(incomingNurseId)) {
                throw new IllegalStateException("Ca trực này đã được Điều dưỡng " + apt.getNurse().getFullName() + " nhận trước đó!");
            }
            nurseRepository.findById(incomingNurseId).ifPresent(apt::setNurse);
        }
        if (scheduleDaysJson != null && !scheduleDaysJson.trim().isEmpty()) {
            apt.setScheduleDaysJson(scheduleDaysJson);
            // TRÍCH XUẤT VÀ CẬP NHẬT appointmentDate & timeSlot THEO BUỔI ĐẦU TIÊN CỦA LỊCH ĐÃ SỬA
            try {
                java.util.regex.Matcher dm = java.util.regex.Pattern.compile("\"date\"\\s*:\\s*\"([0-9]{4}-[0-9]{2}-[0-9]{2})\"").matcher(scheduleDaysJson);
                if (dm.find()) {
                    apt.setAppointmentDate(dm.group(1));
                }
                java.util.regex.Matcher sm = java.util.regex.Pattern.compile("\"slot\"\\s*:\\s*\"([^\"]+)\"").matcher(scheduleDaysJson);
                if (sm.find() && !sm.group(1).trim().isEmpty()) {
                    apt.setTimeSlot(sm.group(1).trim());
                }
            } catch (Exception ignored) {}
        }
        // Kiểm tra xung đột trước khi xác nhận lịch chính thức
        String nurseIdToCheck = (nurseId != null && !nurseId.isBlank() && !"none".equalsIgnoreCase(nurseId) && !"auto".equalsIgnoreCase(nurseId))
                ? nurseId.trim().toLowerCase()
                : (apt.getNurse() != null ? apt.getNurse().getId() : null);
        String conflict = checkAppointmentConflict(apt.getPatientPhone(), nurseIdToCheck, apt.getAppointmentDate(), apt.getTimeSlot(), scheduleDaysJson, apt.getCode());
        if (conflict != null) {
            throw new IllegalArgumentException(conflict);
        }

        // HỖ TRỢ ĐA ĐIỀU DƯỠNG TRONG 1 GÓI LỊCH HẸN:
        // Nếu Y tá A chỉ nhận một số buổi (vẫn còn buổi mang nurseId="auto"), giữ status="pending" để Y tá B nhận nốt buổi còn lại!
        boolean stillHasUnassigned = scheduleDaysJson != null && (
                scheduleDaysJson.contains("\"nurseId\":\"auto\"") || scheduleDaysJson.contains("\"nurseId\": \"auto\"") ||
                scheduleDaysJson.contains("\"nurseId\":\"none\"") || scheduleDaysJson.contains("\"nurseId\": \"none\"") ||
                scheduleDaysJson.contains("\"nurseId\":\"\"")     || scheduleDaysJson.contains("\"nurseId\": \"\"") ||
                scheduleDaysJson.contains("\"nurseId\":null")     || scheduleDaysJson.contains("\"nurseId\": null")
        );
        if (stillHasUnassigned) {
            apt.setStatus("pending");
        } else {
            apt.setStatus("confirmed");
        }
        return appointmentRepository.save(apt);
    }

    public Appointment confirmOfficialSchedule(Long id, String scheduleDaysJson, String nurseNotes) {
        return confirmOfficialSchedule(id, scheduleDaysJson, nurseNotes, null);
    }

    public Appointment rateAppointment(Long id, Double rating, String review) {
        Optional<Appointment> opt = appointmentRepository.findById(id);
        if (opt.isEmpty()) {
            throw new RuntimeException("Không tìm thấy ca hẹn #" + id);
        }
        Appointment apt = opt.get();
        apt.setRating(rating);
        apt.setReview(review);
        apt.setReviewDate(java.time.LocalDate.now().toString());
        return appointmentRepository.save(apt);
    }

    public Appointment rateAppointmentByCode(String code, Double rating, String review) {
        if (code == null || code.trim().isEmpty()) return null;
        String cleanCode = code.trim();
        String withHash = cleanCode.startsWith("#") ? cleanCode : "#" + cleanCode;
        String withoutHash = cleanCode.replace("#", "");

        List<Appointment> list = appointmentRepository.findAllByCode(withHash);
        if (list.isEmpty()) {
            list = appointmentRepository.findAllByCode(withoutHash);
        }
        if (!list.isEmpty()) {
            Appointment lastSaved = null;
            for (Appointment apt : list) {
                apt.setRating(rating);
                apt.setReview(review);
                apt.setReviewDate(java.time.LocalDate.now().toString());
                lastSaved = appointmentRepository.save(apt);
            }
            return lastSaved;
        }
        return null;
    }

    public Appointment cancelAppointmentByCode(String code, String reason) {
        return cancelAppointmentByCode(code, reason, null, null, null, null, null);
    }

    public Appointment cancelAppointmentByCode(String code, String reason, Double refundAmount, String refundBankName, String refundAccountNumber, String refundAccountHolder, String refundQrImage) {
        return cancelAppointmentByCode(code, reason, refundAmount, refundBankName, refundAccountNumber, refundAccountHolder, refundQrImage, "FULL_PACKAGE", null);
    }

    public Appointment cancelAppointmentByCode(String code, String reason, Double refundAmount, String refundBankName, String refundAccountNumber, String refundAccountHolder, String refundQrImage, String cancelType, String scheduleDaysJson) {
        return cancelAppointmentByCode(code, reason, refundAmount, refundBankName, refundAccountNumber, refundAccountHolder, refundQrImage, cancelType, scheduleDaysJson, null, null);
    }

    public Appointment cancelAppointmentByCode(String code, String reason, Double refundAmount, String refundBankName, String refundAccountNumber, String refundAccountHolder, String refundQrImage, String cancelType, String scheduleDaysJson, String requesterName, String userEmail) {
        if (code == null || code.trim().isEmpty()) return null;
        String cleanCode = code.trim();
        String withHash = cleanCode.startsWith("#") ? cleanCode : "#" + cleanCode;
        String withoutHash = cleanCode.replace("#", "");

        List<Appointment> list = appointmentRepository.findAllByCode(withHash);
        if (list.isEmpty()) {
            list = appointmentRepository.findAllByCode(withoutHash);
        }
        if (list.isEmpty()) {
            list = appointmentRepository.findAll().stream()
                    .filter(a -> a.getCode() != null &&
                            (a.getCode().trim().equalsIgnoreCase(withHash) || a.getCode().trim().equalsIgnoreCase(withoutHash)))
                    .toList();
        }
        if (!list.isEmpty()) {
            Appointment lastUpdated = null;
            for (Appointment apt : list) {
                if (requesterName != null && !requesterName.trim().isEmpty()) {
                    apt.setContactPerson(requesterName.trim());
                    if (refundAccountHolder == null || refundAccountHolder.trim().isEmpty()) {
                        refundAccountHolder = requesterName.trim();
                    }
                }
                if (userEmail != null && !userEmail.trim().isEmpty()) {
                    userRepository.findByEmail(userEmail.trim().toLowerCase()).ifPresent(apt::setUser);
                }
                if (scheduleDaysJson != null && !scheduleDaysJson.trim().isEmpty()) {
                    apt.setScheduleDaysJson(scheduleDaysJson);
                }

                boolean isSessionOnly = "SESSION".equalsIgnoreCase(cancelType);
                if (isSessionOnly) {
                    // HỦY BUỔI LẺ: Giữ nguyên trạng thái gói nếu vẫn còn buổi khác chưa hủy
                    boolean stillHasActive = false;
                    if (scheduleDaysJson != null && !scheduleDaysJson.trim().isEmpty()) {
                        try {
                            com.fasterxml.jackson.databind.ObjectMapper mapper = new com.fasterxml.jackson.databind.ObjectMapper();
                            java.util.List<java.util.Map<String, Object>> days = mapper.readValue(scheduleDaysJson, java.util.List.class);
                            int activeCount = 0;
                            String firstActiveDate = null;
                            String firstActiveSlot = null;
                            for (java.util.Map<String, Object> day : days) {
                                String st = (String) day.get("status");
                                boolean isDayCancelled = st != null && (st.equalsIgnoreCase("CANCELLED") || st.equalsIgnoreCase("cancelled") || st.equalsIgnoreCase("da_huy"));
                                if (!isDayCancelled) {
                                    stillHasActive = true;
                                    activeCount++;
                                    if (firstActiveDate == null && day.get("date") != null) {
                                        firstActiveDate = (String) day.get("date");
                                        firstActiveSlot = (String) day.get("slot");
                                    }
                                } else {
                                    if (refundAmount != null && refundAmount > 0 && day.get("refundStatus") == null) {
                                        day.put("refundStatus", "PENDING");
                                        day.put("refundAmount", refundAmount);
                                    }
                                    if (reason != null && !reason.trim().isEmpty() && day.get("cancelReason") == null) {
                                        day.put("cancelReason", reason.trim());
                                    }
                                }
                            }
                            apt.setScheduleDaysJson(mapper.writeValueAsString(days));
                            if (activeCount > 0) {
                                apt.setShiftCount(activeCount);
                            }
                            if (firstActiveDate != null) {
                                apt.setAppointmentDate(firstActiveDate);
                            }
                            if (firstActiveSlot != null) {
                                apt.setTimeSlot(firstActiveSlot);
                            }
                        } catch (Exception e) {
                            stillHasActive = true;
                        }
                    } else {
                        stillHasActive = true;
                    }
                    if (stillHasActive) {
                        apt.setStatus("confirmed");
                    } else {
                        apt.setStatus("cancelled");
                    }
                    apt.setNurseCancelReason("Hủy buổi lẻ: " + (reason != null ? reason : ""));
                } else {
                    // HỦY TOÀN BỘ GÓI: Chuyển toàn bộ hợp đồng thành CANCELLED
                    apt.setStatus("cancelled");
                    apt.setNurseCancelReason(reason != null && !reason.trim().isEmpty() ? reason : "Khách hàng yêu cầu hủy toàn bộ hợp đồng");
                }

                if (refundAmount != null && refundAmount > 0) {
                    apt.setRefundAmount(refundAmount);
                    apt.setRefundBankName(refundBankName);
                    apt.setRefundAccountNumber(refundAccountNumber);
                    apt.setRefundAccountHolder(refundAccountHolder);
                    apt.setRefundQrImage(refundQrImage);
                    apt.setRefundStatus("PENDING");
                    apt.setRefundNote(isSessionOnly ? ("Hoàn tiền buổi lẻ: " + reason) : ("Hoàn tiền cả gói: " + reason));
                }
                lastUpdated = appointmentRepository.save(apt);
            }
            return lastUpdated;
        }
        return null;
    }

    public Appointment cancelAppointment(Long id, String reason) {
        Optional<Appointment> opt = appointmentRepository.findById(id);
        if (opt.isPresent()) {
            Appointment apt = opt.get();
            apt.setStatus("cancelled");
            apt.setNurseCancelReason(reason != null && !reason.trim().isEmpty() ? reason : "Khách hàng yêu cầu hủy ca");
            return appointmentRepository.save(apt);
        }
        return null;
    }

    public Appointment confirmRefund(String code, String note) {
        if (code == null || code.trim().isEmpty()) return null;
        String cleanCode = code.replaceAll("\\s*\\(.*?\\)", "").trim();
        String withHash = cleanCode.startsWith("#") ? cleanCode : "#" + cleanCode;
        String withoutHash = cleanCode.replace("#", "");

        List<Appointment> list = appointmentRepository.findAllByCode(withHash);
        if (list.isEmpty()) {
            list = appointmentRepository.findAllByCode(withoutHash);
        }
        if (list.isEmpty()) {
            list = appointmentRepository.findAll().stream()
                    .filter(a -> a.getCode() != null &&
                            (a.getCode().trim().equalsIgnoreCase(withHash) || 
                             a.getCode().trim().equalsIgnoreCase(withoutHash) ||
                             a.getCode().replaceAll("\\s*\\(.*?\\)", "").trim().equalsIgnoreCase(withHash) ||
                             a.getCode().replaceAll("\\s*\\(.*?\\)", "").trim().equalsIgnoreCase(withoutHash)))
                    .toList();
        }
        if (!list.isEmpty()) {
            Appointment lastSaved = null;
            for (Appointment apt : list) {
                apt.setRefundStatus("REFUNDED");
                apt.setRefundedAt(java.time.LocalDateTime.now().format(java.time.format.DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss")));
                if (note != null && !note.trim().isEmpty()) {
                    apt.setRefundNote(note.trim());
                }

                boolean stillHasActive = false;
                if (apt.getScheduleDaysJson() != null && !apt.getScheduleDaysJson().trim().isEmpty()) {
                    try {
                        com.fasterxml.jackson.databind.ObjectMapper mapper = new com.fasterxml.jackson.databind.ObjectMapper();
                        java.util.List<java.util.Map<String, Object>> days = mapper.readValue(apt.getScheduleDaysJson(), java.util.List.class);
                        int activeCount = 0;
                        for (java.util.Map<String, Object> day : days) {
                            String st = (String) day.get("status");
                            String rst = (String) day.get("refundStatus");
                            boolean isDayCancelled = st != null && (st.equalsIgnoreCase("CANCELLED") || st.equalsIgnoreCase("cancelled") || st.equalsIgnoreCase("da_huy"));
                            boolean isDayRefunded = "REFUNDED".equalsIgnoreCase(rst);
                            if (!isDayCancelled && !isDayRefunded) {
                                stillHasActive = true;
                                activeCount++;
                            }
                        }

                        // CHỈ KHI KHÔNG CÒN BUỔI NÀO HOẠT ĐỘNG (Tức là đã hủy toàn bộ gói):
                        // mới đánh dấu tất cả các ngày là CANCELLED & REFUNDED
                        if (!stillHasActive) {
                            for (java.util.Map<String, Object> day : days) {
                                day.put("status", "CANCELLED");
                                day.put("refundStatus", "REFUNDED");
                                day.put("statusText", "Đã hoàn tiền (Kế toán đã CK)");
                                if (note != null && !note.trim().isEmpty()) {
                                    day.put("refundNote", note.trim());
                                }
                            }
                        } else {
                            for (java.util.Map<String, Object> day : days) {
                                String st = (String) day.get("status");
                                String rst = (String) day.get("refundStatus");
                                boolean isDayCancelled = st != null && (st.equalsIgnoreCase("CANCELLED") || st.equalsIgnoreCase("cancelled") || st.equalsIgnoreCase("da_huy"));
                                if (isDayCancelled || "PENDING".equalsIgnoreCase(rst)) {
                                    day.put("refundStatus", "REFUNDED");
                                    day.put("statusText", "Đã hoàn tiền (Kế toán đã CK)");
                                    if (note != null && !note.trim().isEmpty()) {
                                        day.put("refundNote", note.trim());
                                    }
                                }
                            }
                            apt.setShiftCount(activeCount);
                        }
                        apt.setScheduleDaysJson(mapper.writeValueAsString(days));
                    } catch (Exception ignored) {}
                }

                // Nếu ca vẫn còn các buổi hoạt động trong gói -> Trạng thái gói PHẢI LÀ "confirmed", KHÔNG ĐƯỢC set "cancelled"!
                if (stillHasActive) {
                    apt.setStatus("confirmed");
                } else {
                    apt.setStatus("cancelled");
                }

                lastSaved = appointmentRepository.save(apt);
            }
            return lastSaved;
        }
        return null;
    }

    public Appointment updateAppointmentByCode(String code, String newDate, String newSlot, String address, String notes) {
        return updateAppointmentByCode(code, newDate, newSlot, address, notes, null, null);
    }

    public Appointment updateAppointmentByCode(String code, String newDate, String newSlot, String address, String notes, String scheduleDaysJson, String changeShiftRequestJson) {
        return updateAppointmentByCode(code, newDate, newSlot, address, notes, scheduleDaysJson, changeShiftRequestJson, null);
    }

    public Appointment updateAppointmentByCode(String code, String newDate, String newSlot, String address, String notes, String scheduleDaysJson, String changeShiftRequestJson, String status) {
        return updateAppointmentByCode(code, newDate, newSlot, address, notes, scheduleDaysJson, changeShiftRequestJson, status, false);
    }

    public Appointment updateAppointmentByCode(String code, String newDate, String newSlot, String address, String notes, String scheduleDaysJson, String changeShiftRequestJson, String status, boolean hasChangeShiftKey) {
        if (code == null || code.trim().isEmpty()) return null;
        String cleanCode = code.replaceAll("(?i)\\s*\\(Buổi.*?\\)", "").trim();
        String withHash = cleanCode.startsWith("#") ? cleanCode : "#" + cleanCode;
        String withoutHash = cleanCode.replace("#", "");

        List<Appointment> list = appointmentRepository.findAllByCode(withHash);
        if (list.isEmpty()) {
            list = appointmentRepository.findAllByCode(withoutHash);
        }
        if (list.isEmpty()) {
            list = appointmentRepository.findAll().stream()
                    .filter(a -> a.getCode() != null &&
                            (a.getCode().trim().equalsIgnoreCase(withHash) || a.getCode().trim().equalsIgnoreCase(withoutHash)))
                    .toList();
        }
        if (!list.isEmpty()) {
            Appointment lastSaved = null;
            for (Appointment apt : list) {
                // Ngăn chặn đổi lịch nếu ca hẹn đã hoàn thành hoặc đã bị hủy
                boolean isRescheduleAttempt = (newDate != null && !newDate.trim().isEmpty()) || (hasChangeShiftKey && changeShiftRequestJson != null && !changeShiftRequestJson.trim().isEmpty());
                if (isRescheduleAttempt && ("COMPLETED".equalsIgnoreCase(apt.getStatus()) || "shift_ended".equalsIgnoreCase(apt.getStatus()) || "CANCELLED".equalsIgnoreCase(apt.getStatus()))) {
                    throw new IllegalStateException("Ca trực đã kết thúc hoặc đã hủy, không thể thay đổi lịch!");
                }

                // Ngăn chặn chọn ngày hẹn mới trong quá khứ so với hôm nay
                if (newDate != null && !newDate.trim().isEmpty()) {
                    try {
                        LocalDate targetDate = LocalDate.parse(newDate.trim());
                        if (targetDate.isBefore(LocalDate.now())) {
                            throw new IllegalArgumentException("Ngày hẹn mới không thể ở trong quá khứ!");
                        }
                    } catch (DateTimeParseException ignored) {}
                }

                if (newDate != null && !newDate.trim().isEmpty()) apt.setAppointmentDate(newDate.trim());
                if (newSlot != null && !newSlot.trim().isEmpty()) apt.setTimeSlot(newSlot.trim());
                if (address != null && !address.trim().isEmpty()) apt.setPatientAddress(address.trim());
                if (notes != null && !notes.trim().isEmpty()) apt.setReason(notes.trim());
                if (status != null && !status.trim().isEmpty()) apt.setStatus(status.trim());
                if (scheduleDaysJson != null && !scheduleDaysJson.trim().isEmpty()) apt.setScheduleDaysJson(scheduleDaysJson.trim());
                if (hasChangeShiftKey) {
                    apt.setChangeShiftRequestJson(changeShiftRequestJson != null && !changeShiftRequestJson.trim().isEmpty() ? changeShiftRequestJson.trim() : null);
                } else if (changeShiftRequestJson != null) {
                    apt.setChangeShiftRequestJson(changeShiftRequestJson.trim());
                }
                lastSaved = appointmentRepository.save(apt);
            }
            return lastSaved;
        }
        return null;
    }

    public Nurse getNurseByIdOrAny(String nurseId) {
        if (nurseId != null && !nurseId.isEmpty() && !nurseId.equalsIgnoreCase("none")) {
            Nurse n = nurseRepository.findById(nurseId).orElse(null);
            if (n != null) return n;
            n = nurseRepository.findAll().stream()
                    .filter(x -> x.getId().equalsIgnoreCase(nurseId)
                            || x.getCode().equalsIgnoreCase(nurseId)
                            || (x.getFullName() != null && x.getFullName().toLowerCase().contains(nurseId.toLowerCase())))
                    .findFirst().orElse(null);
            if (n != null) return n;
        }
        Nurse hong = nurseRepository.findById("hong").orElse(null);
        if (hong != null) return hong;
        return nurseRepository.findAll().stream().findFirst().orElse(null);
    }

    // Xóa ca trực theo ID
    public boolean deleteAppointment(Long id) {
        if (id != null && appointmentRepository.existsById(id)) {
            appointmentRepository.deleteById(id);
            return true;
        }
        return false;
    }

    // Xóa ca trực theo mã lịch (#BK-...)
    public boolean deleteAppointmentByCode(String code) {
        if (code == null || code.isBlank()) return false;
        String cleanCode = code.trim();
        String withHash = cleanCode.startsWith("#") ? cleanCode : "#" + cleanCode;
        String withoutHash = cleanCode.replace("#", "");

        List<Appointment> list = appointmentRepository.findAllByCode(withHash);
        if (list.isEmpty()) {
            list = appointmentRepository.findAllByCode(withoutHash);
        }
        if (!list.isEmpty()) {
            appointmentRepository.deleteAll(list);
            return true;
        }
        return false;
    }

    // Tái tạo lại dữ liệu mẫu sạch sẽ, chuẩn mực, không có bất kỳ xung đột nào
    public void seedDefaultAppointments() {
        appointmentRepository.deleteAll();
        User cust = userRepository.findAll().stream().filter(u -> "CUSTOMER".equals(u.getRole())).findFirst().orElse(null);
        Nurse quan = nurseRepository.findById("quan").orElse(null);
        Nurse hong = nurseRepository.findById("hong").orElse(null);

        Appointment a1 = new Appointment("#BK-8821", "Nguyễn Văn An", "0908 786 168", "Lô 02-B2-05 Hoàng Trung Thông, Q. Liên Chiểu, TP. Đà Nẵng", "Chăm sóc phục hồi sau phẫu thuật", quan, "2026-11-04", "08:00 - 10:30 (Sáng)", "completed", "Bệnh nhân cần tập đi", 350000.0);
        a1.setUser(cust);
        a1.setContactPerson("Nguyễn Văn An");
        a1.setRating(5.0);
        a1.setReview("Bác sĩ Quân xoa bóp và tập phục hồi rất ân cần, tôi đỡ mỏi nhiều.");
        a1.setReviewDate("2026-11-04");
        appointmentRepository.save(a1);

        Appointment a2 = new Appointment("#BK-9481", "Nguyễn Văn An", "0908 786 168", "Lô 02-B2-05 Hoàng Trung Thông, Q. Liên Chiểu, TP. Đà Nẵng", "Chăm sóc y tế tại nhà & theo dõi sức khỏe", hong, "2026-11-08", "07:00 – 12:00", "confirmed", "Theo dõi chỉ số sinh hiệu định kỳ", 400000.0);
        a2.setUser(cust);
        a2.setContactPerson("Nguyễn Văn An");
        a2.setScheduleDaysJson("[{\"date\":\"2026-11-08\",\"slot\":\"07:00 – 12:00\",\"nurseId\":\"hong\",\"nurseName\":\"ĐD. Nguyễn Thị Ánh Hồng\",\"status\":\"confirmed\",\"statusText\":\"Đã nhận ca\",\"selected\":true}]");
        appointmentRepository.save(a2);
    }
}
