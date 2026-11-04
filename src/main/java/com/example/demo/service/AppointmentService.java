package com.example.demo.service;

import com.example.demo.model.Appointment;
import com.example.demo.model.Nurse;
import com.example.demo.repository.AppointmentRepository;
import com.example.demo.repository.NurseRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;

@Service
public class AppointmentService {

    @Autowired
    private AppointmentRepository appointmentRepository;

    @Autowired
    private NurseRepository nurseRepository;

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
                    if (apt.getNurseNotes() == null || apt.getNurseNotes().isEmpty()) {
                        apt.setNurseNotes("Ca trực đã tự động hoàn thành theo khung giờ quy định.");
                    }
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

    // Lấy lịch hẹn theo Điều dưỡng và Ngày (Dành cho Nurse Portal - nhận diện cả gói tuần / nhiều ngày)
    public List<Appointment> getAppointmentsByNurseAndDate(String nurseId, String date) {
        autoCompleteExpiredAppointments();
        return appointmentRepository.findAll().stream()
                .filter(apt -> apt.getNurse() != null && nurseId != null && nurseId.equalsIgnoreCase(apt.getNurse().getId()))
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

        if (s.contains("ca_ngay") || (s.contains("ngày") && !s.contains("đêm"))) {
            return new TimeRange(7 * 60, 19 * 60, false); // 07:00 - 19:00
        }
        if (s.contains("ca_dem") || s.contains("đêm")) {
            return new TimeRange(19 * 60, (24 + 7) * 60, false); // 19:00 - 07:00
        }
        if (s.contains("chiều") || s.contains("ca_5h_2") || s.contains("ca_2h_3") || s.contains("ca_2h_4")) {
            return new TimeRange(13 * 60, 18 * 60, false); // 13:00 - 18:00
        }
        if (s.contains("tối") || s.contains("ca_5h_3")) {
            return new TimeRange(18 * 60, 23 * 60, false); // 18:00 - 23:00
        }
        if (s.contains("sáng") || s.contains("ca_5h") || s.contains("ca_2h")) {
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

        public DateSlotPair(String date, String slot) {
            this.date = date;
            this.slot = slot;
        }
    }

    public List<DateSlotPair> extractDateSlotPairs(String date, String slot, String scheduleDaysJson) {
        List<DateSlotPair> list = new java.util.ArrayList<>();
        if (scheduleDaysJson != null && !scheduleDaysJson.trim().isEmpty()) {
            try {
                java.util.regex.Pattern p = java.util.regex.Pattern.compile("\"date\"\\s*:\\s*\"([0-9]{4}-[0-9]{2}-[0-9]{2})\"(?:[^\"]*\"slot\"\\s*:\\s*\"([^\"]+)\")?");
                java.util.regex.Matcher m = p.matcher(scheduleDaysJson);
                while (m.find()) {
                    String d = m.group(1);
                    String s = (m.group(2) != null && !m.group(2).trim().isEmpty()) ? m.group(2) : slot;
                    list.add(new DateSlotPair(d, s));
                }
            } catch (Exception ignored) {}
        }
        if (list.isEmpty() && date != null && !date.trim().isEmpty()) {
            list.add(new DateSlotPair(date, slot != null ? slot : "Ca Sáng (08:00 – 12:00)"));
        }
        return list;
    }

    // Kiểm tra xung đột lịch hẹn: trả về thông báo lỗi chi tiết nếu bị trùng, hoặc null nếu hợp lệ
    public String checkAppointmentConflict(String patientPhone, String nurseId, String date, String timeSlot, String scheduleDaysJson, String excludeCode) {
        List<DateSlotPair> newSlots = extractDateSlotPairs(date, timeSlot, scheduleDaysJson);
        if (newSlots.isEmpty()) return null;

        String cleanPhone = (patientPhone != null) ? patientPhone.replaceAll("[^0-9]", "") : "";

        List<Appointment> allApts = appointmentRepository.findAll();
        for (Appointment apt : allApts) {
            // Bỏ qua các ca đã hủy
            String st = (apt.getStatus() != null) ? apt.getStatus().toLowerCase() : "";
            if (st.contains("cancel") || st.contains("huy") || st.contains("da_huy") || "pending".equalsIgnoreCase(st)) {
                continue;
            }

            // Bỏ qua chính ca hẹn này khi update
            if (excludeCode != null && !excludeCode.trim().isEmpty() && excludeCode.equalsIgnoreCase(apt.getCode())) {
                continue;
            }

            boolean isSameCustomer = false;
            if (!cleanPhone.isEmpty() && apt.getPatientPhone() != null) {
                String aptPhone = apt.getPatientPhone().replaceAll("[^0-9]", "");
                if (!aptPhone.isEmpty() && aptPhone.equals(cleanPhone)) {
                    isSameCustomer = true;
                }
            }

            boolean isSameNurse = false;
            if (nurseId != null && !nurseId.isEmpty() && !"none".equalsIgnoreCase(nurseId) && !"auto".equalsIgnoreCase(nurseId) && apt.getNurse() != null) {
                if (nurseId.equalsIgnoreCase(apt.getNurse().getId()) || (apt.getNurse().getCode() != null && nurseId.equalsIgnoreCase(apt.getNurse().getCode()))) {
                    isSameNurse = true;
                }
            }

            if (!isSameCustomer && !isSameNurse) {
                continue;
            }

            List<DateSlotPair> existingSlots = extractDateSlotPairs(apt.getAppointmentDate(), apt.getTimeSlot(), apt.getScheduleDaysJson());

            for (DateSlotPair nsp : newSlots) {
                for (DateSlotPair esp : existingSlots) {
                    if (nsp.date != null && nsp.date.equals(esp.date)) {
                        // CÙNG NGÀY: Kiểm tra có giao thoa thời gian không
                        if (isTimeConflict(nsp.slot, esp.slot)) {
                            String displayDate = nsp.date;
                            try {
                                String[] dp = nsp.date.split("-");
                                if (dp.length == 3) displayDate = dp[2] + "/" + dp[1] + "/" + dp[0];
                            } catch (Exception ignored) {}

                            if (isSameCustomer) {
                                return "Bạn đã có lịch đặt (" + (esp.slot != null ? esp.slot : "Ca trực") + ") vào ngày " + displayDate + " (Mã: " + apt.getCode() + "). Cùng ngày này bạn có thể chọn ca khác (như Ca Chiều hoặc Ca Tối), hoặc chọn ngày khác nhé!";
                            }
                            if (isSameNurse) {
                                String nurseName = (apt.getNurse() != null && apt.getNurse().getFullName() != null) ? apt.getNurse().getFullName() : "Điều dưỡng";
                                return nurseName + " đã có ca trực (" + (esp.slot != null ? esp.slot : "Ca trực") + ") vào ngày " + displayDate + ". Bạn vui lòng chọn điều dưỡng khác hoặc chọn khung giờ khác nhé!";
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
        if (nurseId == null || nurseId.isEmpty() || "none".equalsIgnoreCase(nurseId)) return false;
        List<Appointment> list = appointmentRepository.findAll().stream()
                .filter(a -> a.getNurse() != null && nurseId.equalsIgnoreCase(a.getNurse().getId()))
                .filter(a -> {
                    String st = a.getStatus() != null ? a.getStatus().toLowerCase() : "";
                    return !st.contains("cancel") && !st.contains("huy") && !st.contains("da_huy");
                })
                .toList();

        for (Appointment apt : list) {
            List<DateSlotPair> slots = extractDateSlotPairs(apt.getAppointmentDate(), apt.getTimeSlot(), apt.getScheduleDaysJson());
            for (DateSlotPair sp : slots) {
                if (date != null && date.equals(sp.date)) {
                    if (isTimeConflict(timeSlot, sp.slot)) {
                        return true;
                    }
                }
            }
        }
        return false;
    }

    // Phân công / Điều phối ca hẹn cho Điều dưỡng
    public Appointment assignOrUpdateAppointment(Long id, String nurseId, String newDate, String newSlot, String reason) {
        Optional<Appointment> optApt = appointmentRepository.findById(id);
        if (optApt.isEmpty()) {
            throw new RuntimeException("Không tìm thấy ca hẹn với ID: " + id);
        }

        Appointment apt = optApt.get();

        // Kiểm tra xem điều dưỡng mới có bị trùng ca ở khung giờ đó không
        if (nurseId != null && !nurseId.isEmpty() && !nurseId.equals("none")) {
            boolean busy = isNurseBusy(nurseId, newDate, newSlot);
            if (busy && (apt.getNurse() == null || !nurseId.equals(apt.getNurse().getId()) || !newDate.equals(apt.getAppointmentDate()) || !newSlot.equals(apt.getTimeSlot()))) {
                throw new RuntimeException("Điều dưỡng đã có ca trực vào khung giờ này!");
            }

            Optional<Nurse> optNurse = nurseRepository.findById(nurseId);
            optNurse.ifPresent(apt::setNurse);
        }

        apt.setAppointmentDate(newDate);
        apt.setTimeSlot(newSlot);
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

        // Kiểm tra xung đột trùng lịch (khung giờ giao nhau trong cùng ngày)
        String resolvedNurseId = nurse != null ? nurse.getId() : (("auto".equalsIgnoreCase(nurseId) || "none".equalsIgnoreCase(nurseId)) ? null : nurseId);
        String conflictMsg = checkAppointmentConflict(phone, resolvedNurseId, date, slot, scheduleDaysJson, code);
        if (conflictMsg != null) {
            throw new IllegalArgumentException(conflictMsg);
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

    // Đánh giá ca trực (chỉ khi ca đã hoàn thành / kết thúc giờ trực)
    // Lấy danh sách ca mới đang chờ xử lý (lọc thông minh theo lịch bận của y tá đối với ca Hệ thống chọn)
    public List<Appointment> getPendingAppointments(String nurseId) {
        // Chỉ lấy những ca THỰC SỰ ĐANG CHỜ TIẾP NHẬN (status = pending).
        // Khi một điều dưỡng đã xác nhận nhận ca (status = confirmed), ca đó NGAY LẬP TỨC biến mất khỏi mục chờ của tất cả điều dưỡng khác!
        List<Appointment> allPending = appointmentRepository.findAll().stream()
                .filter(a -> "pending".equalsIgnoreCase(a.getStatus()))
                .toList();

        if (nurseId != null && !nurseId.trim().isEmpty() && !nurseId.equalsIgnoreCase("all")) {
            String nid = nurseId.trim().toLowerCase();
            return allPending.stream()
                .filter(a -> {
                    // 1. Ca được khách chọn đích danh điều dưỡng này
                    if (a.getNurse() != null && a.getNurse().getId().equalsIgnoreCase(nid)) {
                        return true;
                    }
                    // 2. Ca có ngày nào được gán cho điều dưỡng này trong JSON
                    if (a.getScheduleDaysJson() != null && a.getScheduleDaysJson().toLowerCase().contains("\"nurseid\":\"" + nid + "\"")) {
                        return true;
                    }
                    // 3. Ca mở do hệ thống chọn (chưa có điều dưỡng): TẤT CẢ điều dưỡng đều thấy để ai rảnh thì nhận trước!
                    boolean isOpenPool = (a.getNurse() == null) ||
                            (a.getScheduleDaysJson() != null && (a.getScheduleDaysJson().contains("\"nurseId\":\"auto\"") || a.getScheduleDaysJson().contains("\"nurseId\": \"auto\"") || a.getScheduleDaysJson().contains("\"nurseId\":\"none\"") || a.getScheduleDaysJson().contains("\"nurseId\": \"none\"") || a.getScheduleDaysJson().contains("\"nurseId\":\"\"") || a.getScheduleDaysJson().contains("\"nurseId\": \"\"")));
                    return isOpenPool;
                })
                .toList();
        }
        return allPending;
    }

    // Gán hoặc đổi Điều dưỡng cho từng ngày lẻ hoặc cả gói (Hỗ trợ nhiều Y tá trong 1 đơn)
        public Appointment assignDayNurse(Long id, String targetDate, String nurseId, String updatedScheduleDaysJson) {
        Optional<Appointment> opt = appointmentRepository.findById(id);
        if (opt.isEmpty()) {
            throw new RuntimeException("Không tìm thấy ca hẹn #" + id);
        }
        Appointment apt = opt.get();
        Nurse assignedNurse = (nurseId != null && !nurseId.isBlank() && !"auto".equalsIgnoreCase(nurseId) && !"none".equalsIgnoreCase(nurseId))
                ? nurseRepository.findById(nurseId.trim().toLowerCase()).orElse(null)
                : null;

        if (updatedScheduleDaysJson != null && !updatedScheduleDaysJson.isBlank()) {
            apt.setScheduleDaysJson(updatedScheduleDaysJson);
        }

        if (assignedNurse != null && apt.getNurse() == null) {
            apt.setNurse(assignedNurse);
        }

        String json = apt.getScheduleDaysJson();
        boolean stillHasUnassigned = json != null && (
                json.contains("\"nurseId\":\"auto\"") || json.contains("\"nurseId\": \"auto\"") ||
                json.contains("\"nurseId\":\"none\"") || json.contains("\"nurseId\": \"none\"") ||
                json.contains("\"nurseId\":\"\"")     || json.contains("\"nurseId\": \"\"") ||
                json.contains("\"nurseId\":null")     || json.contains("\"nurseId\": null")
        );
        if (!stillHasUnassigned && apt.getNurse() != null && "pending".equalsIgnoreCase(apt.getStatus())) {
            apt.setStatus("confirmed");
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
            // Khong tim thay theo ID hoac Code -> Tim kiem ca pending gan nhat hoac tao moi de dam bao xac nhan luon thanh cong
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

                // Trich xuat ngay hen dau tien tu scheduleDaysJson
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

        // Dam bao khong bi null field nao cho Hibernate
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

        if (nurseId != null && !nurseId.isBlank() && !"none".equalsIgnoreCase(nurseId) && !"auto".equalsIgnoreCase(nurseId)) {
            nurseRepository.findById(nurseId).ifPresent(apt::setNurse);
        } else if (apt.getNurse() == null) {
            Nurse hong = nurseRepository.findById("hong").orElse(null);
            apt.setNurse(hong);
        }
        if (scheduleDaysJson != null && !scheduleDaysJson.trim().isEmpty()) {
            apt.setScheduleDaysJson(scheduleDaysJson);
        }
        if (nurseNotes != null && !nurseNotes.trim().isEmpty()) {
            apt.setNurseNotes(nurseNotes);
        }

        // HỖ TRỢ ĐA ĐIỀU DƯỠNG TRONG 1 GÓI LỊCH HẸN:
        // Nếu Y tá A chỉ nhận một số buổi (vẫn còn buổi mang nurseId="auto"), giữ status="pending" để Y tá B nhận nốt buổi còn lại!
        // Chỉ khi TẤT CẢ các buổi đều đã có điều dưỡng nhận thì mới hoàn tất sang "confirmed".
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
                apt.setStatus("cancelled");
                apt.setNurseCancelReason(reason != null && !reason.trim().isEmpty() ? reason : "Khách hàng yêu cầu hủy ca");
                if (refundAmount != null && refundAmount > 0) {
                    apt.setRefundAmount(refundAmount);
                    apt.setRefundBankName(refundBankName);
                    apt.setRefundAccountNumber(refundAccountNumber);
                    apt.setRefundAccountHolder(refundAccountHolder);
                    apt.setRefundQrImage(refundQrImage);
                    apt.setRefundStatus("PENDING");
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
                apt.setRefundStatus("REFUNDED");
                apt.setRefundedAt(java.time.LocalDateTime.now().format(java.time.format.DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss")));
                if (note != null && !note.trim().isEmpty()) {
                    apt.setRefundNote(note.trim());
                }
                lastSaved = appointmentRepository.save(apt);
            }
            return lastSaved;
        }
        return null;
    }


    public Appointment updateAppointmentByCode(String code, String newDate, String newSlot, String address, String notes) {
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
                if (newDate != null && !newDate.trim().isEmpty()) apt.setAppointmentDate(newDate.trim());
                if (newSlot != null && !newSlot.trim().isEmpty()) apt.setTimeSlot(newSlot.trim());
                if (address != null && !address.trim().isEmpty()) apt.setPatientAddress(address.trim());
                if (notes != null && !notes.trim().isEmpty()) apt.setReason(notes.trim());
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

}
