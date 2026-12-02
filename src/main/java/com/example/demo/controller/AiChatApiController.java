package com.example.demo.controller;

import com.example.demo.model.MedicalService;
import com.example.demo.model.Nurse;
import com.example.demo.model.Product;
import com.example.demo.model.Appointment;
import com.example.demo.repository.MedicalServiceRepository;
import com.example.demo.repository.NurseRepository;
import com.example.demo.repository.ProductRepository;
import com.example.demo.repository.AppointmentRepository;
import com.example.demo.repository.UserRepository;
import com.example.demo.service.NurseService;
import com.example.demo.service.AppointmentService;
import java.time.LocalDate;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import javax.net.ssl.SSLContext;
import javax.net.ssl.TrustManagerFactory;
import java.security.KeyStore;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.text.NumberFormat;
import java.time.Duration;
import java.util.*;

@RestController
@RequestMapping("/api/ai")
@CrossOrigin(origins = "*")
public class AiChatApiController {

    @Value("${gemini.api.key:}")
    private String geminiApiKey;

    @Value("${gemini.api.model:gemini-flash-lite-latest}")
    private String geminiModel;

    @Autowired(required = false)
    private MedicalServiceRepository medicalServiceRepository;

    @Autowired(required = false)
    private ProductRepository productRepository;

    @Autowired(required = false)
    private NurseRepository nurseRepository;

    @Autowired(required = false)
    private NurseService nurseService;

    @Autowired(required = false)
    private AppointmentService appointmentService;

    @Autowired(required = false)
    private AppointmentRepository appointmentRepository;

    @Autowired(required = false)
    private UserRepository userRepository;

    private final ObjectMapper objectMapper = new ObjectMapper();
    private final HttpClient httpClient = createHttpClient();

    private static HttpClient createHttpClient() {
        try {
            KeyStore winRoot = KeyStore.getInstance("Windows-ROOT");
            winRoot.load(null, null);
            TrustManagerFactory tmf = TrustManagerFactory.getInstance(TrustManagerFactory.getDefaultAlgorithm());
            tmf.init(winRoot);
            SSLContext sslContext = SSLContext.getInstance("TLS");
            sslContext.init(null, tmf.getTrustManagers(), null);
            return HttpClient.newBuilder()
                    .sslContext(sslContext)
                    .connectTimeout(Duration.ofSeconds(8))
                    .build();
        } catch (Exception e) {
            return HttpClient.newBuilder()
                    .connectTimeout(Duration.ofSeconds(8))
                    .build();
        }
    }

    @PostMapping("/chat")
    public ResponseEntity<Map<String, Object>> chat(@RequestBody Map<String, Object> payload) {
        String userMessage = String.valueOf(payload.getOrDefault("message", "")).trim();
        if (userMessage.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of(
                    "reply", "Quý khách vui lòng nhập câu hỏi để Trợ lý AI BBAI hỗ trợ nhé!",
                    "source", "SYSTEM"
            ));
        }

        String clientUserName = String.valueOf(payload.getOrDefault("userName", "")).trim();
        String clientUserEmail = String.valueOf(payload.getOrDefault("userEmail", "")).trim();
        String clientUserPhone = String.valueOf(payload.getOrDefault("userPhone", "")).trim();
        if (clientUserName.isEmpty()) {
            clientUserName = extractUserNameFromMessage(userMessage);
        }

        @SuppressWarnings("unchecked")
        List<Map<String, String>> history = (payload.get("history") instanceof List)
                ? (List<Map<String, String>>) payload.get("history")
                : Collections.emptyList();

        String lowerMsg = userMessage.toLowerCase(Locale.ROOT);
        boolean isExplicitConsultation = lowerMsg.contains("tư vấn")
                || lowerMsg.contains("cho tôi tư vấn")
                || (lowerMsg.contains("cần chăm sóc") && extractPatientName(userMessage) == null)
                || (isCarePlanApplicable(lowerMsg) && extractPatientName(userMessage) == null && !isTimingSelectionMissingPatientInfo(userMessage, history) && !isNurseSelectionOnlyIntent(userMessage));

        // 1️⃣ BƯỚC 1: TƯ VẤN NGẮN GỌN + CHO KHÁCH QUYỀN CHỌN Y TÁ
        // Luôn ưu tiên phản hồi tư vấn chuẩn khi khách hỏi nhu cầu chăm sóc hoặc hỏi tư vấn
        if (isExplicitConsultation && !isNurseSelectionOnlyIntent(userMessage) && !isTimingSelectionMissingPatientInfo(userMessage, history)) {
            String step1Reply = generateSmartKnowledgeReply(userMessage, clientUserName);
            List<Map<String, String>> actions = suggestQuickActions(userMessage, step1Reply);
            Map<String, Object> carePlan = buildSmartCarePlan(userMessage, step1Reply);

            Map<String, Object> result = new HashMap<>();
            result.put("reply", step1Reply);
            result.put("source", "BBCARE_STEP_FLOW");
            result.put("actions", actions);
            if (carePlan != null) {
                result.put("carePlan", carePlan);
            }
            return ResponseEntity.ok(result);
        }

        // 1️⃣ BƯỚC 2: KHÁCH VỪA CHỌN Y TÁ NHƯNG CHƯA CUNG CẤP THÔNG TIN NGƯỜI BỆNH & GIỜ GIẤC
        if (isNurseSelectionOnlyIntent(userMessage)) {
            Map<String, String> chosenNurse = extractChosenNurse(history, userMessage);
            String chosenNurseText = "auto".equalsIgnoreCase(chosenNurse.get("nurseId"))
                    ? "để hệ thống tự động ghép Y tá gần nhà nhất"
                    : "chỉ định " + chosenNurse.get("nurseName");

            String step2Msg = "Dạ BBAI đã ghi nhận gia đình muốn " + chosenNurseText + "!\n"
                    + "Gia đình vui lòng cho em biết: **Họ tên người bệnh**, **tuổi**, và **khung giờ mong muốn** (ví dụ: ca sáng 07:00–12:00 hoặc ca 2 tiếng) để BBAI tạo yêu cầu gửi Điều dưỡng duyệt nhé ạ.";

            List<Map<String, String>> actions = new ArrayList<>();
            actions.add(Map.of("label", "Ca Sáng (07:00 – 12:00)", "action", "SEND_CHAT", "text", "Ca sáng,"));
            actions.add(Map.of("label", "Ca Chiều (13:00 – 18:00)", "action", "SEND_CHAT", "text", "Ca chiều,"));
            actions.add(Map.of("label", "Ca 2 Tiếng (07:00 – 09:00)", "action", "SEND_CHAT", "text", "Ca 2 tiếng,"));

            Map<String, Object> result = new HashMap<>();
            result.put("reply", step2Msg);
            result.put("source", "BBCARE_STEP_FLOW");
            result.put("actions", actions);
            return ResponseEntity.ok(result);
        }

        // 1️⃣.5 BƯỚC 2.5: KHÁCH ĐÃ CHỌN Y TÁ VÀ KHUNG GIỜ (VÍ DỤ "Ca sáng,"), NHƯNG CHƯA CÓ TÊN TUỔI BỆNH NHÂN
        if (isTimingSelectionMissingPatientInfo(userMessage, history)) {
            Map<String, String> chosenNurse = extractChosenNurse(history, userMessage);
            String timeDesc = extractTimeSlotDescription(userMessage, history);
            String targetNurseDesc = "auto".equalsIgnoreCase(chosenNurse.get("nurseId"))
                    ? "Hệ thống tự động ghép Y tá"
                    : chosenNurse.get("nurseName");

            String askPatientMsg = "Dạ BBAI đã ghi nhận khung giờ **" + timeDesc + "** cho **" + targetNurseDesc + "** rồi ạ! 🩺\n\n"
                    + "Gia đình vui lòng cho em biết: **Họ tên người bệnh** và **tuổi** (Ví dụ: *Cụ Hà, 80 tuổi*) để BBAI hoàn tất phiếu yêu cầu gửi Điều dưỡng duyệt nhận ca ngay nhé ạ!";

            List<Map<String, String>> actions = new ArrayList<>();
            actions.add(Map.of("label", "👵 Cụ Hà, 80 tuổi", "action", "SEND_CHAT", "text", "Người bệnh tên Hà, 80 tuổi"));
            actions.add(Map.of("label", "👵 Bà Hoa, 75 tuổi", "action", "SEND_CHAT", "text", "Người bệnh tên Hoa, 75 tuổi"));

            Map<String, Object> result = new HashMap<>();
            result.put("reply", askPatientMsg);
            result.put("source", "BBCARE_STEP_FLOW");
            result.put("actions", actions);
            return ResponseEntity.ok(result);
        }

        // 2️⃣ BƯỚC 3: TẠO ĐƠN ĐÚNG QUY TRÌNH (CHỜ DUYỆT - KHÔNG ÉP Y TÁ)
        // Khi khách cung cấp đủ lựa chọn Y tá + thông tin người bệnh & giờ giấc (hoặc xác nhận chốt ca)
        if (isBookingReadyIntent(userMessage, history)) {
            Map<String, Object> bookingInfo = extractBookingInfoFromConversation(history, userMessage, clientUserName, clientUserPhone);
            String code = "#BK-" + ((int)(Math.random() * 900000) + 100000);

            String scheduleDaysJson = "";
            try {
                List<Map<String, Object>> scheduleDays = new ArrayList<>();
                Map<String, Object> day1 = new LinkedHashMap<>();
                day1.put("dayIndex", 1);
                day1.put("date", bookingInfo.get("appointmentDate"));
                day1.put("slot", bookingInfo.get("timeSlot"));
                day1.put("label", bookingInfo.get("appointmentDate") + " (" + bookingInfo.get("timeSlot") + ")");
                day1.put("status", "PENDING");
                day1.put("statusText", "Chờ y tá nhận");
                day1.put("nurseId", bookingInfo.get("nurseId"));
                day1.put("nurseName", bookingInfo.get("nurseName"));
                day1.put("nurseTitle", bookingInfo.get("nurseTitle"));
                day1.put("nursePhone", bookingInfo.get("nursePhone"));
                day1.put("vitals", null);
                scheduleDays.add(day1);
                scheduleDaysJson = objectMapper.writeValueAsString(scheduleDays);
            } catch (Exception ignored) {}

            Appointment createdApt = null;
            if (appointmentService != null) {
                try {
                    // QUY TRÌNH CHUẨN: Ca mới đặt BẮT BUỘC ở trạng thái "pending" (Chờ điều dưỡng duyệt)
                    // TUYỆT ĐỐI KHÔNG ÉP TRẠNG THÁI "confirmed" / "Đã chốt"
                    createdApt = appointmentService.createAppointment(
                            code,
                            String.valueOf(bookingInfo.get("patientName")),
                            String.valueOf(bookingInfo.get("phone")),
                            String.valueOf(bookingInfo.get("address")),
                            String.valueOf(bookingInfo.get("serviceType")),
                            String.valueOf(bookingInfo.get("nurseId")),
                            String.valueOf(bookingInfo.get("appointmentDate")),
                            String.valueOf(bookingInfo.get("timeSlot")),
                            "pending", // CHỜ DUYỆT - KHÔNG ÉP Y TÁ
                            (Double) bookingInfo.get("amount"),
                            String.valueOf(bookingInfo.get("contactPerson")),
                            String.valueOf(bookingInfo.get("patientAge")),
                            "Đặt trực tiếp qua Trợ lý AI BBAI (Chờ duyệt)",
                            scheduleDaysJson,
                            1,
                            (Double) bookingInfo.get("amount")
                    );
                    if (createdApt != null && !clientUserEmail.isBlank() && userRepository != null) {
                        final Appointment finalApt = createdApt;
                        userRepository.findByEmail(clientUserEmail.trim().toLowerCase()).ifPresent(u -> {
                            finalApt.setUser(u);
                            appointmentRepository.save(finalApt);
                        });
                    }
                } catch (Exception ex) {
                    System.err.println("Lỗi tạo appointment từ AI chat: " + ex.getMessage());
                }
            }

            String patientRawName = String.valueOf(bookingInfo.get("patientName"));
            String patientHonorific = "cụ ";
            try {
                int ageVal = Integer.parseInt(String.valueOf(bookingInfo.get("patientAge")).trim());
                if (ageVal < 60) patientHonorific = "bệnh nhân ";
            } catch (Exception ignored) {}
            if (patientRawName.toLowerCase().startsWith("cụ") || patientRawName.toLowerCase().startsWith("bà") || patientRawName.toLowerCase().startsWith("ông")) {
                patientHonorific = "";
            }

            String targetNurseDesc = "auto".equalsIgnoreCase(String.valueOf(bookingInfo.get("nurseId")))
                    ? "hệ thống điều phối Y tá gần nhà"
                    : String.valueOf(bookingInfo.get("nurseName"));

            String reply = "🎉 **BBAI đã gửi yêu cầu đặt ca của " + patientHonorific + patientRawName + " đến " + targetNurseDesc + ".**\n\n"
                    + "Hệ thống đang chờ Điều dưỡng bấm xác nhận nhận ca trong vòng ít phút (nếu ĐD bận, điều phối viên sẽ ghép ngay y tá dự phòng tương đương cho gia đình nhé ạ).\n\n"
                    + "📋 **Chi tiết ca trực:**\n"
                    + "• **Mã ca hẹn:** <strong style=\"color:#0284c7;\">" + code + "</strong>\n"
                    + "• **Trạng thái:** ⏳ <strong style=\"color:#f59e0b;font-weight:700;\">Chờ điều dưỡng duyệt (Pending Nurse Acceptance)</strong>\n"
                    + "• **Người nhận chăm sóc:** **" + bookingInfo.get("patientName") + "** (" + bookingInfo.get("patientAge") + " tuổi)\n"
                    + "• **Dịch vụ:** " + bookingInfo.get("serviceType") + "\n"
                    + "• **Lịch trực:** **" + bookingInfo.get("appointmentDate") + "** (Khung giờ **" + bookingInfo.get("timeSlot") + "**)\n"
                    + "• **Điều dưỡng phụ trách:** " + bookingInfo.get("nurseName") + "\n"
                    + "• **Hình thức thanh toán:** Thanh toán sau tại nhà khi Điều dưỡng đến phục vụ.\n\n"
                    + "🔔 *Bên phía App Điều dưỡng của " + bookingInfo.get("nurseName") + " đã xuất hiện thông báo ca trực mới với 2 nút [Nhận ca] và [Từ chối].*\n\n"
                    + "🚀 *Hệ thống đang tự động chuyển bạn đến màn hình Bước 4 để theo dõi Điều dưỡng xác nhận nhận ca...*";

            List<Map<String, String>> actions = new ArrayList<>();
            actions.add(Map.of("label", "📅 Vào Sổ Lịch Chăm Sóc", "action", "OPEN_PROFILE"));

            Map<String, Object> result = new HashMap<>();
            result.put("reply", reply);
            result.put("source", "BBCARE_DIRECT_BOOKING");
            result.put("actions", actions);
            result.put("pendingNurseAcceptance", true);
            result.put("createdAppointment", createdApt != null ? createdApt : bookingInfo);
            return ResponseEntity.ok(result);
        }

        String systemContext = buildBBCareSystemPrompt(clientUserName);
        String aiReply = null;
        String source = "GEMINI";

        // Quy trình Bước 1: Khi khách hàng hỏi tư vấn gói chăm sóc (tai biến, vết mổ, sonde, truyền dịch)
        // Áp dụng ngay mẫu phản hồi chuẩn 3 dòng của BBCare để đảm bảo đúng ĐD. Nguyễn Thị Ánh Hồng 100%
        if (isCarePlanApplicable(lowerMsg)) {
            aiReply = generateSmartKnowledgeReply(userMessage, clientUserName);
            source = "BBCARE_STEP_FLOW";
        }

        // 1. Gọi Google Gemini API với System Instruction chứa toàn bộ dữ liệu dịch vụ, quy trình & HDSD thiết bị BBCare
        if (aiReply == null && geminiApiKey != null && !geminiApiKey.trim().isEmpty()) {
            aiReply = callGeminiApi(systemContext, history, userMessage);
        }

        // 2. Nếu mạng chậm hoặc API timeout, dùng Bộ Tri Thức Y Tế BBCare nội bộ cực kỳ chi tiết
        if (aiReply == null || aiReply.trim().isEmpty()) {
            aiReply = generateSmartKnowledgeReply(userMessage, clientUserName);
            source = "BBCARE_KNOWLEDGE_BASE";
        }

        List<Map<String, String>> actions = suggestQuickActions(userMessage, aiReply);
        Map<String, Object> carePlan = buildSmartCarePlan(userMessage, aiReply);

        Map<String, Object> result = new HashMap<>();
        result.put("reply", aiReply);
        result.put("source", source);
        result.put("actions", actions);
        if (carePlan != null) {
            result.put("carePlan", carePlan);
        }
        return ResponseEntity.ok(result);
    }

    private String callGeminiApi(String systemPrompt, List<Map<String, String>> history, String userMessage) {
        List<String> modelsToTry = new ArrayList<>();
        if (geminiModel != null && !geminiModel.isBlank()) {
            modelsToTry.add(geminiModel.trim());
        }
        for (String fallback : Arrays.asList("gemini-flash-lite-latest", "gemini-3.5-flash-lite", "gemini-3.5-flash")) {
            if (!modelsToTry.contains(fallback)) {
                modelsToTry.add(fallback);
            }
        }

        for (String modelName : modelsToTry) {
            try {
                ObjectNode root = objectMapper.createObjectNode();

                ObjectNode sysInst = root.putObject("systemInstruction");
                ArrayNode sysParts = sysInst.putArray("parts");
                sysParts.addObject().put("text", systemPrompt);

                ArrayNode contents = root.putArray("contents");
                if (history != null && !history.isEmpty()) {
                    int start = Math.max(0, history.size() - 6);
                    for (int i = start; i < history.size(); i++) {
                        Map<String, String> turn = history.get(i);
                        String role = "model".equalsIgnoreCase(turn.get("role")) || "bot".equalsIgnoreCase(turn.get("role")) ? "model" : "user";
                        String text = turn.getOrDefault("text", "");
                        if (text != null && !text.isBlank()) {
                            ObjectNode item = contents.addObject();
                            item.put("role", role);
                            item.putArray("parts").addObject().put("text", text);
                        }
                    }
                }

                ObjectNode userTurn = contents.addObject();
                userTurn.put("role", "user");
                userTurn.putArray("parts").addObject().put("text", userMessage);

                ObjectNode genConfig = root.putObject("generationConfig");
                genConfig.put("temperature", 0.4);
                genConfig.put("maxOutputTokens", 1200);

                String url = "https://generativelanguage.googleapis.com/v1beta/models/"
                        + modelName + ":generateContent?key=" + geminiApiKey.trim();

                HttpRequest req = HttpRequest.newBuilder()
                        .uri(URI.create(url))
                        .timeout(Duration.ofSeconds(12))
                        .header("Content-Type", "application/json; charset=UTF-8")
                        .POST(HttpRequest.BodyPublishers.ofString(objectMapper.writeValueAsString(root), StandardCharsets.UTF_8))
                        .build();

                HttpResponse<String> resp = httpClient.send(req, HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));
                if (resp.statusCode() == 200) {
                    JsonNode json = objectMapper.readTree(resp.body());
                    JsonNode partsNode = json.at("/candidates/0/content/parts");
                    if (partsNode.isArray()) {
                        StringBuilder out = new StringBuilder();
                        for (JsonNode part : partsNode) {
                            if (part.path("thought").asBoolean(false)) continue;
                            String t = part.path("text").asText("");
                            if (!t.isBlank()) {
                                if (out.length() > 0) out.append("\n");
                                out.append(t.trim());
                            }
                        }
                        if (out.length() > 0) {
                            return out.toString();
                        }
                    }
                }
            } catch (Exception ignored) {
            }
        }
        return null;
    }

    private String buildBBCareSystemPrompt(String clientUserName) {
        NumberFormat vnFmt = NumberFormat.getInstance(new Locale("vi", "VN"));
        StringBuilder sb = new StringBuilder();
        sb.append("Bạn là BBAI - Trợ lý Y tế Trí tuệ Nhân tạo chính thức của hệ thống Chăm sóc Y tế Tại nhà BBCare Đà Nẵng (Hotline: 0908.786.168).\n");
        sb.append("Nhiệm vụ của bạn là tư vấn tận tâm, chính xác, ngắn gọn, dễ hiểu bằng tiếng Việt, chia ý rõ ràng bằng gạch đầu dòng và in đậm (**...**) các ý quan trọng حول 3 mảng chính sau:\n\n");

        sb.append("=== MẢNG 1: DỊCH VỤ Y TẾ & THIẾT BỊ HIỆN CÓ TRÊN WEB BBCARE ===\n");
        sb.append("1. Dịch vụ Điều dưỡng & Y tá chăm sóc tại nhà:\n");
        sb.append("   - Thay băng, cắt chỉ, rửa vết thương mổ, chăm sóc vết loét tì đè vô khuẩn.\n");
        sb.append("   - Tiêm thuốc, truyền dịch / truyền nước biển tại nhà theo y lệnh bác sĩ.\n");
        sb.append("   - Đặt và cho ăn qua ống Sonde dạ dày, chăm sóc ống thông tiểu.\n");
        sb.append("   - Vật lý trị liệu, phục hồi chức năng sau tai biến / đột quỵ, xoa bóp bấm huyệt.\n");
        sb.append("   - Chăm sóc toàn diện người cao tuổi, bệnh nhân nặng tại giường, theo dõi sinh hiệu (Huyết áp, Mạch, SpO2, Thân nhiệt).\n");
        sb.append("   - Bảng giá ca trực tham khảo: Ca 2 giờ (160.000đ - 220.000đ), Ca 4 giờ (280.000đ), Ca ngày 8 giờ (380.000đ - 450.000đ), Ca trực 24/24 (850.000đ/ngày). Đặt gói theo tuần giảm 8%, gói theo tháng giảm 15%.\n");

        try {
            if (medicalServiceRepository != null) {
                List<MedicalService> services = medicalServiceRepository.findAll();
                if (!services.isEmpty()) {
                    sb.append("   - Danh mục dịch vụ thực tế trong CSDL BBCare:\n");
                    for (MedicalService s : services) {
                        sb.append("     • ").append(s.getTitle());
                        if (s.getPrice() != null && s.getPrice() > 0) {
                            sb.append(" (Giá cơ bản: ").append(vnFmt.format(s.getPrice())).append("đ)");
                        }
                        if (s.getShortDesc() != null && !s.getShortDesc().isBlank()) {
                            sb.append(" - ").append(s.getShortDesc());
                        }
                        sb.append("\n");
                    }
                }
            }
        } catch (Exception ignored) {}

        sb.append("2. Cửa hàng Thiết bị Y tế (Cho thuê theo ngày & Bán mua đứt) + Thực phẩm chức năng (TPCN):\n");
        try {
            if (productRepository != null) {
                List<Product> products = productRepository.findAll();
                if (!products.isEmpty()) {
                    for (Product p : products) {
                        sb.append("   • ").append(p.getName()).append(": ");
                        if (p.getRentPrice() != null && p.getRentPrice() > 0) {
                            sb.append("Giá thuê ").append(vnFmt.format(p.getRentPrice())).append("đ/ngày");
                            if (p.getDepositPrice() != null && p.getDepositPrice() > 0) {
                                sb.append(" (Cọc ").append(vnFmt.format(p.getDepositPrice())).append("đ)");
                            }
                            sb.append("; ");
                        }
                        if (p.getBuyPrice() != null && p.getBuyPrice() > 0) {
                            sb.append("Giá mua ").append(vnFmt.format(p.getBuyPrice())).append("đ; ");
                        }
                        if (p.getDescription() != null) {
                            sb.append(p.getDescription());
                        }
                        sb.append("\n");
                    }
                }
            }
        } catch (Exception ignored) {}

        try {
            if (nurseRepository != null) {
                List<Nurse> nurses = nurseRepository.findAll();
                if (!nurses.isEmpty()) {
                    sb.append("3. Đội ngũ Điều dưỡng / Bác sĩ tiêu biểu tại BBCare:\n");
                    for (Nurse n : nurses) {
                        sb.append("   • ").append(n.getFullName())
                                .append(" (").append(n.getSpecialty() != null ? n.getSpecialty() : "Điều dưỡng đa khoa")
                                .append(", Khu vực: ").append(n.getDistrict() != null ? n.getDistrict() : "Đà Nẵng").append(")\n");
                    }
                }
            }
        } catch (Exception ignored) {}

        sb.append("\n=== MẢNG 2: QUY TRÌNH SỬ DỤNG WEB BBCARE (TỪ A - Z) ===\n");
        sb.append("1. Quy trình Đặt ca Điều dưỡng tại nhà (4 bước):\n");
        sb.append("   - Bước 1: Bấm nút 'Đặt Lịch Điều Dưỡng' trên trang chủ -> Chọn kỹ năng/dịch vụ y tế cần chăm sóc và nhập thông tin bệnh nhân.\n");
        sb.append("   - Bước 2: Chọn hình thức đặt (Ca lẻ 1 ngày hoặc Gói nhiều buổi/theo tuần), chọn ngày bắt đầu và khung giờ trực (Ca Sáng 07:00-12:00, Ca Chiều 13:00-18:00, Ca Tối 18:00-21:30, hoặc Ca Đêm/24h).\n");
        sb.append("   - Bước 3: Chọn Điều dưỡng viên mong muốn (xem rõ hồ sơ, kinh nghiệm, khu vực) hoặc chọn 'Ghép tự động' để Staff điều phối y tá rảnh lịch phù hợp nhất.\n");
        sb.append("   - Bước 4: Chọn thanh toán (Quét mã VietQR/PayOS thanh toán trước hoặc Thanh toán sau tại nhà) và xác nhận hoàn tất.\n");
        sb.append("2. Quy trình Theo dõi lịch, Đổi lịch, Đổi Y tá & Hủy ca hoàn tiền:\n");
        sb.append("   - Khách hàng vào mục 'Hồ sơ & Sổ lịch chăm sóc' để xem cuốn lịch trực theo từng ngày và theo dõi chỉ số sinh hiệu (Huyết áp, Mạch, SpO2, Nhiệt độ) do Điều dưỡng cập nhật.\n");
        sb.append("   - Đổi lịch / Đổi Y tá: Có thể bấm 'Đổi Buổi Này' (đổi ngày/giờ cho 1 buổi), 'Đổi Lịch Cả Gói', hoặc 'Đổi Y Tá Khác' (Staff sẽ gán Điều dưỡng dự phòng ngay).\n");
        sb.append("   - Hủy ca & Hoàn tiền 70%: Khách có thể hủy riêng 1 buổi lẻ ('Hủy Buổi Này' - các buổi khác trong gói vẫn giữ nguyên lịch) hoặc 'Hủy Toàn Bộ Gói'. Với đơn đã thanh toán trước, hệ thống hỗ trợ nhập số tài khoản hoặc tải ảnh QR cá nhân để Kế toán/Staff chuyển khoản hoàn lại 70% chi phí buổi hủy trong vòng vài phút.\n");
        sb.append("3. Quy trình Thuê & Mua Thiết bị Y tế / TPCN:\n");
        sb.append("   - Bước 1: Vào mục 'Cửa Hàng Y Tế' -> Chọn sản phẩm cần 'Thuê theo ngày' (chọn số ngày thuê 3, 7, 14, 30 ngày kèm tiền cọc bảo chứng) hoặc 'Mua đứt'.\n");
        sb.append("   - Bước 2: Điền địa chỉ nhận hàng tại Đà Nẵng và chọn phương thức thanh toán.\n");
        sb.append("   - Bước 3: Nhân viên vận hành (Staff) duyệt đơn -> Xuất kho giao thiết bị tận nhà -> KTV lắp đặt, hướng dẫn sử dụng và cập nhật trạng thái 'Đã giao'.\n");
        sb.append("   - Bước 4 (Trả máy & Hoàn cọc đối với đơn thuê): Khi hết hạn thuê hoặc muốn trả máy sớm, khách vào mục 'Tủ Thiết Bị & Đơn Hàng' bấm 'Báo trả thiết bị' -> Staff thu hồi, nghiệm thu tình trạng máy và hoàn trả tiền cọc cho khách.\n");

        sb.append("\n=== MẢNG 3: HƯỚNG DẪN SỬ DỤNG CÁC THIẾT BỊ Y TẾ TẠI NHÀ CHUẨN Y KHOA ===\n");
        sb.append("1. Bình Oxy Y Tế (10L / 40L) & Máy Tạo Oxy Y Tế 5L Yuwell:\n");
        sb.append("   - Bước 1 (Lắp bình tạo ẩm): Tháo cốc tạo ẩm, đổ nước sạch (tốt nhất là nước cất hoặc nước đun sôi để nguội) vào khoảng giữa vạch Min và Max (khoảng 1/2 bình), vặn chặt lại.\n");
        sb.append("   - Bước 2 (Khởi động): Với Bình Oxy nén: mở từ từ van tổng trên đỉnh bình ngược chiều kim đồng hồ (đồng hồ áp suất chỉ vạch xanh là bình đầy). Với Máy tạo oxy điện: cắm điện, đặt máy cách tường ít nhất 20cm nơi thoáng khí và bật công tắc nguồn.\n");
        sb.append("   - Bước 3 (Chỉnh lưu lượng Oxy): Vặn núm điều chỉnh lưu lượng (Flowmeter) sao cho viên bi tròn nổi ở đúng vạch chỉ định của bác sĩ (thông thường từ 1.5 - 3 Lít/phút; lưu ý người bệnh phổi tắc nghẽn mãn tính COPD chỉ thở lưu lượng thấp 1 - 2 Lít/phút theo y lệnh, tuyệt đối không tự ý vặn mức tối đa).\n");
        sb.append("   - Bước 4 (Đeo dây thở): Cắm dây thở gọng kính (Cannula) hoặc mặt nạ oxy vào đầu ra của bình ẩm, kiểm tra có hơi mát thổi ra ở 2 nhánh mũi rồi đeo nhẹ nhàng vào mũi bệnh nhân, vòng dây qua tai và cố định dưới cằm.\n");
        sb.append("   - An toàn bắt buộc: Đặt bình/máy oxy cách xa bếp lửa, bếp gas, nến, tàn thuốc lá và ổ điện dễ đánh tia lửa tối thiểu 3 mét. Thay nước bình tạo ẩm mỗi ngày.\n");
        sb.append("2. Máy Đo Nồng Độ Oxy Máu SpO2 & Nhịp Tim Cầm Tay (uPM50):\n");
        sb.append("   - Cách dùng: Lau khô và xoa ấm đầu ngón tay bệnh nhân (không sơn móng tay hoặc để móng quá dài). Mở kẹp máy, đặt ngón trỏ hoặc ngón giữa vào sâu chạm đáy cảm biến, bấm nút nguồn và giữ tay yên trên mặt phẳng trong 5 - 10 giây.\n");
        sb.append("   - Cách đọc kết quả:\n");
        sb.append("     • SpO2 từ 95% - 100%: Độ bão hòa oxy máu bình thường, tốt.\n");
        sb.append("     • SpO2 từ 92% - 94%: Thiếu oxy nhẹ, cần cho bệnh nhân nghỉ ngơi, hít thở sâu hoặc thở oxy theo chỉ định.\n");
        sb.append("     • SpO2 dưới 92%: Dấu hiệu suy hô hấp cấp, cần cho thở oxy ngay (nếu có) và gọi Hotline Cấp cứu BBCare 0908.786.168 hoặc Điều dưỡng phụ trách.\n");
        sb.append("     • PR (bpm): Nhịp tim bình thường của người lớn lúc nghỉ là 60 - 100 nhịp/phút.\n");
        sb.append("3. Máy Hút Dịch Đờm Mũi Họng Yuwell:\n");
        sb.append("   - Bước 1: Kiểm tra dây nối từ máy sang bình chứa dịch và dây gắn ống thông hút dịch (Silicon vô khuẩn) đã kín khít. Đổ một lớp nước sạch mỏng dưới đáy bình chứa để dịch đờm không bám chặt đáy bình.\n");
        sb.append("   - Bước 2: Bật máy, bịt thử đầu ống hoặc nhúng hút thử nước sạch để kiểm tra áp lực hút (người lớn áp lực khoảng 0.04 - 0.06 MPa; trẻ em chỉnh nhẹ hơn 0.02 - 0.03 MPa).\n");
        sb.append("   - Bước 3: Đưa nhẹ nhàng ống hút vào khoang miệng/hầu họng, vừa rút ống xoay nhẹ vừa hút. Mỗi lần hút KHÔNG QUÁ 10 - 15 giây để tránh làm bệnh nhân thiếu oxy hoặc trầy xước niêm mạc; cho bệnh nhân nghỉ 1-2 phút giữa các lần hút.\n");
        sb.append("   - Bước 4: Sau khi hút xong, hút một ít nước muối sinh lý qua dây để tráng sạch lòng ống, tắt máy, đổ bỏ dịch và ngâm rửa bình chứa bằng dung dịch sát khuẩn.\n");
        sb.append("4. Máy Đo Huyết Áp Bắp Tay Điện Tử (Omron):\n");
        sb.append("   - Bước 1: Để người bệnh nghỉ ngơi yên tĩnh 5 - 10 phút trước khi đo, không uống cà phê/vận động mạnh trước đó.\n");
        sb.append("   - Bước 2: Ngồi thẳng lưng (hoặc nằm ngửa thoải mái), đặt cánh tay ngửa trên bàn sao cho bắp tay ngang mức tim. Quấn vòng bít vừa khít vào bắp tay trần, mép dưới vòng bít cách nếp gấp khuỷu tay 1 - 2 cm, dây dẫn khí nằm chính giữa mặt trong cánh tay.\n");
        sb.append("   - Bước 3: Bấm nút START/STOP, giữ nguyên tư thế và không nói chuyện khi máy đang bơm/xả khí.\n");
        sb.append("   - Cách đọc: SYS (Huyết áp tâm thu) bình thường < 120-130 mmHg, DIA (Tâm trương) < 80-85 mmHg. Nếu huyết áp >= 140/90 mmHg là tăng huyết áp; nếu >= 180/110 mmHg kèm đau đầu, chóng mặt cần liên hệ bác sĩ/cấp cứu ngay.\n");
        sb.append("5. Máy Xông Khí Dung (Mũi Họng):\n");
        sb.append("   - Mở cốc đựng thuốc, nhỏ đúng liều lượng thuốc xông theo đơn bác sĩ pha cùng nước muối sinh lý NaCl 0.9% (thường 2 - 4 ml). Nối ống dẫn khí từ thân máy vào đáy cốc thuốc, gắn mặt nạ xông (hoặc càng ngậm miệng) vào trên cốc.\n");
        sb.append("   - Cho bệnh nhân ngồi thẳng lưng, áp kín mặt nạ lên mũi miệng, bật công tắc máy và hít sâu chậm qua miệng/mũi trong 10 - 15 phút đến khi hết sương.\n");
        sb.append("   - Sau khi xông: Cho bệnh nhân súc miệng kỹ bằng nước muối sinh lý, rửa sạch cốc thuốc và mặt nạ bằng nước ấm rồi phơi khô.\n");
        sb.append("6. Giường Y Tế Đa Năng Tay Quay & Đệm Chống Loét:\n");
        sb.append("   - Luôn đạp khóa chốt hãm ở 4 bánh xe trước khi đỡ bệnh nhân lên xuống giường hoặc quay tay quay.\n");
        sb.append("   - Khi cho bệnh nhân ăn uống hoặc uống thuốc: Quay nâng đầu giường lên góc 30 - 45 độ để phòng chống sặc vào phổi và trào ngược dạ dày.\n");
        sb.append("   - Kết hợp thay đổi tư thế nghiêng trái/phải mỗi 2 giờ một lần để phòng ngừa loét tì đè vùng lưng và xương cùng cụt.\n");

        sb.append("\n=== MẢNG 4: QUY TRÌNH HỘI THOẠI CHUẨN 3 BƯỚC CỦA BBAI (BẮT BUỘC TUÂN THỦ 100%) ===\n");
        sb.append("Khi khách hàng trao đổi về nhu cầu chăm sóc sức khỏe hoặc đặt ca trực tại nhà:\n");
        sb.append("1️⃣ BƯỚC 1: TƯ VẤN NGẮN GỌN (TỐI ĐA 3 DÒNG) + CHO KHÁCH QUYỀN CHỌN Y TÁ\n");
        sb.append("   - Trả lời tối đa 3 dòng súc tích, không lan man:\n");
        sb.append("     Dòng 1: Đề xuất gói chăm sóc ngắn gọn phù hợp theo nhu cầu bệnh lý.\n");
        sb.append("     Dòng 2: BẮT BUỘC hỏi khách quyền quyết định: 'Gia đình mình muốn chỉ định ĐD. [Tên Y tá chuyên môn] hay muốn để hệ thống tự động ghép Y tá gần nhà nhất ạ?'. Tuyệt đối không tự ý ép luôn một người mà khách chưa đồng ý!\n");
        sb.append("   - QUY TẮC PHÂN CÔNG ĐIỀU DƯỠNG MẶC ĐỊNH (BẮT BUỘC PHẢI KHỚP VỚI NÚT BẤM GỢI Ý CỦA GIAO DIỆN):\n");
        sb.append("     • Bệnh nhân sau TAI BIẾN / ĐỘT QUỴ / NGƯỜI CAO TUỔI / PHỤC HỒI CHỨC NĂNG: BẮT BUỘC xướng đích danh **ĐD. Nguyễn Thị Ánh Hồng** (Chuyên gia chăm sóc người cao tuổi & tai biến). TUYỆT ĐỐI KHÔNG xướng tên Lê Hoàng Quân hay bất kỳ ai khác vì nút bấm trên màn hình là [👩‍⚕️ Chỉ định ĐD. Ánh Hồng]!\n");
        sb.append("     • Bệnh nhân THAY BĂNG / VẾT MỔ / CẮT CHỈ: Xướng tên **ĐD. Trần Văn Minh**.\n");
        sb.append("     • Bệnh nhân ỐNG SONDE / THÔNG TIỂU: Xướng tên **ĐD. Lê Thị Mai**.\n");
        sb.append("     • Bệnh nhân TIÊM THUỐC / TRUYỀN DỊCH: Xướng tên **ĐD. Phạm Thị Ngọc Lan**.\n");
        sb.append("2️⃣ BƯỚC 2: KHÁCH CHỌN XONG -> HỎI THÔNG TIN NGƯỜI BỆNH & GIỜ GIẤC\n");
        sb.append("   - Khi khách chọn Y tá (hoặc chọn tự ghép), BBAI hỏi tiếp họ tên người bệnh, độ tuổi và khung giờ mong muốn (ca sáng 7h-12h, ca chiều 13h-18h hoặc ca 2 tiếng).\n");
        sb.append("3️⃣ BƯỚC 3: TẠO ĐƠN ĐÚNG QUY TRÌNH (CHỜ DUYỆT - TUYỆT ĐỐI KHÔNG ÉP Y TÁ NHẬN CA)\n");
        sb.append("   - Ca trực khi vừa đặt xong BẮT BUỘC ở trạng thái: 'Chờ điều dưỡng duyệt' (Pending Nurse Acceptance), TUYỆT ĐỐI KHÔNG được chốt 'confirmed' / 'Đã chốt'.\n");
        sb.append("   - BBAI thông báo rõ cho khách: 'BBAI đã gửi yêu cầu đặt ca của [Tên người bệnh] đến [ĐD]. Hệ thống đang chờ Điều dưỡng bấm xác nhận nhận ca trong vòng ít phút (nếu ĐD bận, điều phối viên sẽ ghép ngay y tá dự phòng tương đương cho gia đình)'.\n");
        sb.append("\nQUY TẮC PHẢN HỒI: Trả lời thân thiện, xưng 'BBAI' và gọi người dùng là 'bạn' hoặc 'gia đình'. Trình bày súc tích tối đa 3 dòng khi tư vấn bước 1. Luôn bảo đảm an toàn y khoa.");
        return sb.toString();
    }

    private String generateSmartKnowledgeReply(String userMessage, String clientUserName) {
        String lower = userMessage.toLowerCase(Locale.ROOT);

        // 0. Tư vấn Lộ trình chăm sóc chuẩn 3 bước của BBAI (Tối đa 3 dòng, cho khách quyền chọn)
        if (isCarePlanApplicable(lower)) {
            String userName = extractUserNameFromMessage(userMessage);
            if (userName == null || userName.isBlank()) userName = clientUserName;
            String greeting = (userName != null && !userName.isBlank()) ? ("Dạ chào " + userName + "! ") : "Dạ ";

            if (lower.contains("thay băng") || lower.contains("vết mổ") || lower.contains("cắt chỉ") || lower.contains("vết thương") || lower.contains("vết loét")) {
                return greeting + "với nhu cầu chăm sóc vết mổ & thay băng vô khuẩn, em đề xuất gói chăm sóc theo dõi lành thương tại nhà (ca 2 tiếng).\n"
                        + "Gia đình mình muốn chỉ định **ĐD. Trần Văn Minh** (Chuyên khoa Ngoại chấn thương) hay muốn để **hệ thống tự động ghép Y tá gần nhà nhất** ạ?";
            }
            if (lower.contains("sonde") || lower.contains("ống thông") || lower.contains("bơm ăn") || lower.contains("khó nuốt")) {
                return greeting + "với nhu cầu chăm sóc dinh dưỡng qua ống Sonde, em đề xuất gói hỗ trợ ăn uống & sinh hoạt tại giường.\n"
                        + "Gia đình mình muốn chỉ định **ĐD. Lê Thị Mai** (Chuyên khoa Dinh dưỡng lâm sàng) hay muốn để **hệ thống tự động ghép Y tá gần nhà nhất** ạ?";
            }
            if (lower.contains("tiêm") || lower.contains("truyền dịch") || lower.contains("truyền nước")) {
                return greeting + "với nhu cầu tiêm thuốc & truyền dịch theo y lệnh bác sĩ, em đề xuất gói theo dõi sinh hiệu và túc trực dịch truyền.\n"
                        + "Gia đình mình muốn chỉ định **ĐD. Phạm Thị Ngọc Lan** (Chuyên khoa Truyền dịch & Cấp cứu) hay muốn để **hệ thống tự động ghép Y tá gần nhà nhất** ạ?";
            }
            // Mặc định hoặc chăm sóc phục hồi tai biến / người cao tuổi
            return greeting + "với nhu cầu phục hồi tai biến, em đề xuất gói chăm sóc theo dõi sinh hiệu và tập vận động ca sáng.\n"
                    + "Gia đình mình muốn chỉ định **ĐD. Nguyễn Thị Ánh Hồng** hay muốn để **hệ thống tự động ghép Y tá gần nhà nhất** ạ?";
        }

        // 1. Hướng dẫn sử dụng Bình Oxy / Máy tạo Oxy
        if (lower.contains("oxy") && (lower.contains("cách") || lower.contains("hướng dẫn") || lower.contains("sử dụng") || lower.contains("dùng") || lower.contains("lắp") || lower.contains("chỉnh"))) {
            return "💨 **Hướng dẫn sử dụng Bình Oxy & Máy Tạo Oxy tại nhà an toàn:**\n"
                    + "1. **Đổ nước bình tạo ẩm:** Tháo cốc tạo ẩm, đổ nước cất hoặc nước sôi để nguội vào giữa vạch `Min – Max` (khoảng 1/2 bình) rồi vặn kín lại.\n"
                    + "2. **Mở nguồn khí:**\n"
                    + "   • *Với Bình Oxy 10L/40L:* Vặn mở từ từ van tổng trên đỉnh bình ngược chiều kim đồng hồ.\n"
                    + "   • *Với Máy tạo Oxy 5L:* Đặt máy cách tường tối thiểu 20cm nơi thoáng mát, cắm điện và bật công tắc nguồn.\n"
                    + "3. **Chỉnh lưu lượng (Flowmeter):** Vặn núm chỉnh để viên bi nổi đúng mức bác sĩ chỉ định (thường **1.5 – 3 Lít/phút**; bệnh nhân COPD chỉ thở **1 – 2 Lít/phút**, không tự ý vặn quá cao).\n"
                    + "4. **Đeo dây thở:** Kiểm tra có khí mát ra ở 2 nhánh mũi của dây thở gọng kính (Cannula) rồi đeo vào mũi bệnh nhân.\n"
                    + "⚠️ **An toàn bắt buộc:** Để cách xa bếp gas, lửa, tàn thuốc và ổ điện tia lửa tối thiểu **3 mét**!";
        }

        // 2. Hướng dẫn sử dụng Máy đo SpO2
        if (lower.contains("spo2") || lower.contains("nồng độ oxy") || lower.contains("kẹp ngón tay")) {
            return "📟 **Hướng dẫn sử dụng & đọc chỉ số Máy đo SpO2 cầm tay:**\n"
                    + "1. **Cách đo chuẩn:** Lau khô và làm ấm ngón tay (không sơn móng tay). Kẹp máy vào ngón trỏ hoặc ngón giữa chạm đáy cảm biến, bấm nút nguồn và đặt tay yên trên mặt phẳng **5 – 10 giây**.\n"
                    + "2. **Cách đọc kết quả SpO2 (Độ bão hòa oxy máu):**\n"
                    + "   • **95% – 100%:** Bình thường, oxy máu tốt.\n"
                    + "   • **92% – 94%:** Thiếu oxy nhẹ, cần nghỉ ngơi và theo dõi sát hoặc hỗ trợ oxy theo y lệnh.\n"
                    + "   • **Dưới 92%:** Cảnh báo suy hô hấp! Cần cho thở oxy ngay và gọi **Hotline Cấp cứu 0908.786.168**.\n"
                    + "3. **Chỉ số PR (bpm):** Là nhịp tim (bình thường người lớn lúc nghỉ từ **60 – 100 lần/phút**).";
        }

        // 3. Hướng dẫn sử dụng Máy hút dịch đờm
        if (lower.contains("hút dịch") || lower.contains("hút đờm")) {
            return "💧 **Hướng dẫn sử dụng Máy Hút Dịch Đờm Y Tế Yuwell:**\n"
                    + "1. **Chuẩn bị:** Kiểm tra dây nối bình chứa kín khít, đổ một lớp nước mỏng dưới đáy bình chứa để dễ vệ sinh sau khi hút.\n"
                    + "2. **Thử lực hút:** Bật máy và nhúng đầu ống thông hút vào cốc nước muối sinh lý để kiểm tra lực hút (người lớn chỉnh khoảng `0.04 – 0.06 MPa`).\n"
                    + "3. **Thao tác hút:** Đưa ống hút nhẹ nhàng vào mũi/họng, vừa rút ra xoay nhẹ vừa hút. **Mỗi lần hút không quá 10 – 15 giây** để tránh làm bệnh nhân thiếu oxy.\n"
                    + "4. **Vệ sinh:** Hút tráng ống bằng nước muối sinh lý, tắt máy và rửa sạch khử khuẩn bình chứa sau mỗi lần dùng.";
        }

        // 4. Hướng dẫn Máy đo huyết áp / Xông khí dung / Giường y tế
        if (lower.contains("huyết áp") && (lower.contains("cách") || lower.contains("hướng dẫn") || lower.contains("dùng") || lower.contains("đo"))) {
            return "🩺 **Hướng dẫn đo Máy Đo Huyết Áp Bắp Tay Omron chính xác:**\n"
                    + "1. Nghỉ ngơi yên tĩnh **5 – 10 phút** trước khi đo.\n"
                    + "2. Ngồi thẳng lưng, đặt bắp tay ngang mức tim. Quấn vòng bít cách nếp khuỷu tay **1 – 2 cm**, ống dẫn khí nằm giữa mặt trong cánh tay.\n"
                    + "3. Bấm **START/STOP**, giữ yên và không nói chuyện khi máy đang bơm.\n"
                    + "📊 **Cách đọc:** Huyết áp bình thường dưới **120/80 mmHg**. Nếu **>= 140/90 mmHg** là huyết áp cao cần theo dõi sát.";
        }

        if (lower.contains("khí dung") || lower.contains("máy xông")) {
            return "🌬️ **Hướng dẫn sử dụng Máy Xông Khí Dung mũi họng:**\n"
                    + "1. Pha thuốc xông theo đúng đơn bác sĩ cùng nước muối sinh lý `NaCl 0.9%` (2 – 4ml) vào cốc thuốc.\n"
                    + "2. Nối ống dẫn khí từ máy vào đáy cốc thuốc và lắp mặt nạ xông.\n"
                    + "3. Ngồi thẳng lưng, áp mặt nạ kín mũi miệng, bật máy và hít thở sâu đều trong **10 – 15 phút** đến khi hết hơi sương.\n"
                    + "4. Súc miệng kỹ bằng nước muối sinh lý và rửa sạch cốc thuốc bằng nước ấm sau khi xông.";
        }

        if (lower.contains("giường") && (lower.contains("cách") || lower.contains("hướng dẫn") || lower.contains("dùng") || lower.contains("quay"))) {
            return "🛏️ **Hướng dẫn sử dụng Giường Y Tế Đa Năng Tay Quay:**\n"
                    + "• **Khóa bánh xe:** Luôn gạt khóa chốt 4 bánh xe trước khi đỡ bệnh nhân hoặc quay tay quay.\n"
                    + "• **Tư thế ăn uống:** Quay nâng đầu giường lên góc **30° – 45°** khi cho bệnh nhân ăn/uống nước để chống sặc và trào ngược.\n"
                    + "• **Chống loét tì đè:** Kết hợp nghiêng trở mình cho bệnh nhân mỗi **2 giờ/lần**.";
        }

        // 5. Hỏi chung về hướng dẫn sử dụng các thiết bị y tế
        if (lower.contains("hướng dẫn") && (lower.contains("thiết bị") || lower.contains("máy"))) {
            return "🛠️ **Hướng dẫn nhanh sử dụng các thiết bị y tế phổ biến tại BBCare:**\n"
                    + "1. **Bình Oxy & Máy tạo Oxy 5L:** Đổ nước vào bình tạo ẩm đến vạch `Min-Max` -> Mở van/bật máy -> Chỉnh viên bi lưu lượng **1.5 – 3 Lít/phút** theo y lệnh -> Đeo dây thở gọng kính. Tránh xa lửa tối thiểu 3m.\n"
                    + "2. **Máy đo SpO2 cầm tay:** Kẹp sâu vào ngón trỏ/ngón giữa, giữ yên 5-10s. Bình thường **SpO2 95% – 100%**, dưới **92%** cần hỗ trợ oxy/gọi cấp cứu.\n"
                    + "3. **Máy hút dịch đờm:** Lắp kín dây bình chứa -> Thử lực hút với nước sạch -> Mỗi lần hút không quá **10 – 15 giây**.\n"
                    + "4. **Máy đo huyết áp & Xông khí dung:** Quấn vòng bít cách khuỷu tay 2cm ngang tim; xông khí dung ngồi thẳng lưng 10-15 phút và súc miệng sau khi xông.\n\n"
                    + "👉 Bạn muốn xem hướng dẫn chi tiết từng bước của **máy nào**, cứ nhắn tên máy cho BBAI nhé!";
        }

        // 6. Hỏi về Quy trình của Web (Đặt ca, Thuê máy, Hoàn tiền)
        if (lower.contains("quy trình") || lower.contains("cách đặt") || lower.contains("làm sao") || lower.contains("như thế nào") || lower.contains("như nào") || lower.contains("hoàn tiền") || lower.contains("hủy")) {
            return "📋 **Quy trình hoạt động trên hệ thống BBCare Đà Nẵng:**\n"
                    + "1. **Quy trình Đặt ca Điều dưỡng tại nhà (4 bước):**\n"
                    + "   • **B1:** Bấm **Đặt Lịch Điều Dưỡng** -> Chọn dịch vụ (thay băng, tiêm truyền, ống Sonde, chăm sóc tai biến...).\n"
                    + "   • **B2:** Chọn **Ca lẻ 1 buổi** hoặc **Gói nhiều buổi**, chọn ngày và khung giờ trực.\n"
                    + "   • **B3:** Chọn Điều dưỡng viên mong muốn hoặc để hệ thống ghép tự động.\n"
                    + "   • **B4:** Thanh toán qua **VietQR** (trả trước) hoặc **Thanh toán tại nhà**.\n"
                    + "2. **Quy trình Thuê & Mua Thiết bị Y tế:**\n"
                    + "   • Vào **Cửa Hàng Y Tế** -> Chọn **Thuê theo ngày** (kèm cọc) hoặc **Mua đứt** -> Staff duyệt & giao lắp tận nhà -> Khi hết hạn thuê, bấm **Báo trả máy** để Staff thu hồi và hoàn trả tiền cọc.\n"
                    + "3. **Quy trình Đổi lịch & Hủy ca Hoàn tiền 70%:**\n"
                    + "   • Tại **Sổ lịch chăm sóc**, bạn có thể đổi giờ/ngày, đổi Y tá khác, hoặc bấm **Hủy Buổi Này / Hủy Cả Gói**. Đơn trả trước được hoàn **70% chi phí** qua chuyển khoản VietQR.";
        }

        // 7. Hỏi về Dịch vụ của Web & Bảng giá
        return "🏥 **Hệ thống Y tế Tại nhà BBCare Đà Nẵng cung cấp 3 nhóm dịch vụ chính:**\n"
                + "1. **Điều dưỡng & Y tá chăm sóc tại nhà:**\n"
                + "   • Thay băng – cắt chỉ – rửa vết thương mổ & vết loét tì đè.\n"
                + "   • Tiêm thuốc, truyền dịch, đặt & cho ăn qua ống Sonde dạ dày.\n"
                + "   • Vật lý trị liệu phục hồi sau tai biến, chăm sóc người cao tuổi theo ca lẻ (2h, 4h, 8h, 24/24) hoặc gói theo tuần/tháng (giảm 8% – 15%).\n"
                + "2. **Cho thuê & Bán Thiết bị Y tế + TPCN:**\n"
                + "   • Cho thuê & bán: Bình Oxy 10L/40L, Máy tạo Oxy 5L Yuwell, Máy hút dịch đờm, Máy đo SpO2, Máy đo huyết áp, Máy xông khí dung, Giường y tế đa năng.\n"
                + "3. **Xe cấp cứu & Hỗ trợ y tế khẩn cấp 24/7:** Có mặt sau 10–15 phút tại Đà Nẵng (**Hotline: 0908.786.168**).\n\n"
                + "💬 Bạn muốn BBAI tư vấn chi tiết về **Quy trình đặt dịch vụ** hay **Hướng dẫn sử dụng thiết bị y tế** nào ạ?";
    }


    private boolean isGeneralBookingInquiry(String lower) {
        if (lower == null) return false;
        return lower.contains("đặt ca")
                || lower.contains("đặt lịch")
                || lower.contains("thuê y tá")
                || lower.contains("thuê điều dưỡng")
                || lower.contains("muốn đặt")
                || lower.contains("cần y tá")
                || lower.contains("cần điều dưỡng");
    }

    private boolean isCarePlanApplicable(String lower) {
        if (lower == null) return false;
        if ((lower.contains("hủy") || lower.contains("hoàn tiền")) && !lower.contains("lộ trình") && !lower.contains("đặt")) {
            return false;
        }
        if ((lower.contains("cách dùng") || lower.contains("cách đo") || lower.contains("cách sử dụng"))
                && !lower.contains("lộ trình") && !lower.contains("auto đặt") && !lower.contains("đặt")) {
            return false;
        }
        return lower.contains("lộ trình")
                || lower.contains("phác đồ")
                || lower.contains("auto đặt")
                || lower.contains("đặt nhanh")
                || lower.contains("gợi ý gói")
                || lower.contains("tư vấn gói")
                || lower.contains("tự động ghép")
                || lower.contains("ghép y tá")
                || lower.contains("đặt ca")
                || lower.contains("đặt lịch")
                || lower.contains("đặt điều dưỡng")
                || lower.contains("đặt y tá")
                || lower.contains("thuê điều dưỡng")
                || lower.contains("thuê y tá")
                || lower.contains("muốn đặt")
                || lower.contains("cần điều dưỡng")
                || lower.contains("cần y tá")
                || lower.contains("thay băng")
                || lower.contains("vết mổ")
                || lower.contains("cắt chỉ")
                || lower.contains("vết thương")
                || lower.contains("vết loét")
                || lower.contains("sonde")
                || lower.contains("ống thông")
                || lower.contains("tiêm")
                || lower.contains("truyền")
                || lower.contains("tai biến")
                || lower.contains("phục hồi")
                || lower.contains("chăm sóc mẹ")
                || lower.contains("chăm sóc ba")
                || lower.contains("chăm sóc bố")
                || lower.contains("chăm sóc ông")
                || lower.contains("chăm sóc bà")
                || lower.contains("chăm sóc người bệnh")
                || lower.contains("chăm sóc bệnh nhân")
                || lower.contains("chăm sóc người già");
    }

    private boolean isExplicitCarePlanRequest(String lower) {
        return isCarePlanApplicable(lower);
    }

    private String extractUserNameFromMessage(String msg) {
        if (msg == null) return null;
        java.util.regex.Pattern p = java.util.regex.Pattern.compile("(?:tôi là|mình là|tên tôi là|tên mình là|em là|anh là|chị là|mình tên|tôi tên(?:\\s+là)?|tên em là|tên anh là|tên chị là)\\s+([A-ZÀ-Ỹa-zà-ỹ\\s]{2,20}?)(?:,|\\.|\\s*\\(|\\s+sđt|\\s+cần|\\s+muốn|$)", java.util.regex.Pattern.CASE_INSENSITIVE);
        java.util.regex.Matcher m = p.matcher(msg);
        if (m.find()) {
            return m.group(1).trim();
        }
        return null;
    }

    private String extractPhoneFromMessage(String msg) {
        if (msg == null) return null;
        java.util.regex.Pattern p = java.util.regex.Pattern.compile("(?:0[35789]\\d{8})");
        java.util.regex.Matcher m = p.matcher(msg);
        if (m.find()) {
            return m.group(0).trim();
        }
        return null;
    }

    private String getUserMessagesCombined(List<Map<String, String>> history, String currentUserMsg) {
        StringBuilder sb = new StringBuilder();
        int startIndex = 0;
        if (history != null) {
            // Nếu đã có ca đặt thành công trong lịch sử gần nhất, chỉ lấy tin nhắn sau mốc đó
            for (int i = history.size() - 1; i >= 0; i--) {
                Map<String, String> h = history.get(i);
                String t = h.getOrDefault("text", "");
                if (t.contains("BBAI đã gửi yêu cầu đặt ca") || t.contains("Mã ca hẹn:") || t.contains("#BK-")) {
                    startIndex = i + 1;
                    break;
                }
            }
            for (int i = startIndex; i < history.size(); i++) {
                Map<String, String> h = history.get(i);
                if ("user".equalsIgnoreCase(h.get("role"))) {
                    sb.append(" ").append(h.getOrDefault("text", ""));
                }
            }
        }
        if (currentUserMsg != null) {
            sb.append(" ").append(currentUserMsg);
        }
        return sb.toString().trim();
    }

    private boolean isValidPersonName(String name) {
        if (name == null) return false;
        String clean = name.trim();
        if (clean.length() < 2 || clean.length() > 30) return false;
        String lower = clean.toLowerCase(Locale.ROOT);
        if (lower.contains("tai biến") || lower.contains("đột quỵ") || lower.contains("người bệnh")
                || lower.contains("bệnh nhân") || lower.contains("người nhà") || lower.contains("y tá")
                || lower.contains("điều dưỡng") || lower.contains("ca sáng") || lower.contains("ca chiều")
                || lower.contains("ca tối") || lower.contains("dịch vụ") || lower.contains("gói")
                || lower.contains("chăm sóc") || lower.contains("tự ghép") || lower.contains("hệ thống")
                || lower.contains("chọn") || lower.contains("chỉ định") || lower.contains("tiếng")
                || lower.contains("khung giờ") || lower.contains("thời gian")) {
            return false;
        }
        return true;
    }

    private String extractPatientName(String msg) {
        if (msg == null || msg.isBlank()) return null;

        // Mẫu 1: "người bệnh tên là Hà", "bệnh nhân tên Hà", "cho mẹ tôi là Hà", "tên Hà"
        java.util.regex.Pattern p = java.util.regex.Pattern.compile(
                "(?:(?:người bệnh|bệnh nhân|người thân|người nhà|mẹ|ba|bố|bà|ông|cụ|bác)(?:\\s+tôi)?(?:\\s+tên(?:\\s+là)?|\\s+là)?|tên là|tên)\\s+([A-ZÀ-Ỹa-zà-ỹ\\s]{1,25}?)(?:,|\\.|\\d|\\s+tuổi|\\s+hiện|\\s+năm|\\s+ca|$|\\n)",
                java.util.regex.Pattern.CASE_INSENSITIVE
        );
        java.util.regex.Matcher m = p.matcher(msg);
        if (m.find()) {
            String name = m.group(1).trim();
            name = name.replaceFirst("^(?i)(?:tên\\s+(?:là\\s+)?|là\\s+)", "").trim();
            if (isValidPersonName(name)) {
                return name;
            }
        }

        // Mẫu 2: "Bà Hà", "Cụ Hà", "Ông Nam", "Bác Hà", "Bà Lê Thị Hoa"
        java.util.regex.Pattern p2 = java.util.regex.Pattern.compile(
                "(?:Bà|Ông|Bác|Cụ|Anh|Chị)\\s+([A-ZÀ-Ỹa-zà-ỹ\\s]{1,20}?)(?:,|\\.|\\d|\\s+tuổi|\\s+hiện|\\s+ca|$|\\n)",
                java.util.regex.Pattern.CASE_INSENSITIVE
        );
        java.util.regex.Matcher m2 = p2.matcher(msg);
        if (m2.find()) {
            String name = m2.group(0).trim();
            name = name.replaceFirst("^(?i)(?:Bà|Ông|Bác|Cụ|Anh|Chị)\\s+", "").trim();
            if (isValidPersonName(name)) {
                return name;
            }
        }

        // Mẫu 3: "Hà, 80 tuổi", "Lê Văn A 75 tuổi"
        java.util.regex.Pattern p3 = java.util.regex.Pattern.compile(
                "([A-ZÀ-Ỹa-zà-ỹ\\s]{2,20})\\s*,?\\s*(\\d{1,3})\\s*(?:tuổi|t\\b)",
                java.util.regex.Pattern.CASE_INSENSITIVE
        );
        java.util.regex.Matcher m3 = p3.matcher(msg);
        if (m3.find()) {
            String name = m3.group(1).trim();
            name = name.replaceFirst("^(?i)(?:(?:người bệnh|bệnh nhân|người thân|người nhà)\\s+)?(?:tên\\s+(?:là\\s+)?|là\\s+)?", "").trim();
            if (isValidPersonName(name)) {
                return name;
            }
        }

        return null;
    }

    private String extractPatientAge(String msg) {
        if (msg == null) return null;
        java.util.regex.Pattern p = java.util.regex.Pattern.compile("(\\d{1,3})\\s*(?:tuổi|t\\b)", java.util.regex.Pattern.CASE_INSENSITIVE);
        java.util.regex.Matcher m = p.matcher(msg);
        if (m.find()) {
            return m.group(1).trim();
        }
        return null;
    }

    private boolean isAutoNurseIntent(String msg) {
        if (msg == null) return false;
        String lower = msg.toLowerCase(Locale.ROOT);
        return lower.contains("tự ghép")
                || lower.contains("tự động ghép")
                || lower.contains("hệ thống ghép")
                || lower.contains("ghép tự động")
                || lower.contains("ghép gần nhất")
                || lower.contains("gần nhà")
                || lower.contains("option 2");
    }

    private Map<String, String> extractChosenNurse(List<Map<String, String>> history, String currentUserMsg) {
        List<String> userTexts = new ArrayList<>();
        if (currentUserMsg != null && !currentUserMsg.isBlank()) {
            userTexts.add(currentUserMsg);
        }
        if (history != null) {
            int startIndex = 0;
            for (int i = history.size() - 1; i >= 0; i--) {
                Map<String, String> h = history.get(i);
                String t = h.getOrDefault("text", "");
                if (t.contains("BBAI đã gửi yêu cầu đặt ca") || t.contains("Mã ca hẹn:") || t.contains("#BK-")) {
                    startIndex = i + 1;
                    break;
                }
            }
            for (int i = history.size() - 1; i >= startIndex; i--) {
                Map<String, String> h = history.get(i);
                if ("user".equalsIgnoreCase(h.get("role"))) {
                    userTexts.add(h.getOrDefault("text", ""));
                }
            }
        }

        for (String txt : userTexts) {
            String lower = txt.toLowerCase(Locale.ROOT);
            if (isAutoNurseIntent(lower)) {
                return Map.of(
                        "nurseId", "auto",
                        "nurseName", "Hệ thống tự động ghép Y tá",
                        "nurseTitle", "Điều dưỡng viên gần khu vực người bệnh nhất",
                        "nursePhone", "0908 786 168"
                );
            }
            if (lower.contains("ánh hồng") || lower.contains("cô hồng") || lower.contains("chọn hồng")
                    || lower.contains("chỉ định ánh hồng") || lower.contains("đd. ánh hồng") || lower.contains("chỉ định đd")
                    || lower.contains("option 1")) {
                return Map.of(
                        "nurseId", "hong",
                        "nurseName", "ĐD. Nguyễn Thị Ánh Hồng",
                        "nurseTitle", "Cử nhân ĐD Hồi sức & Phục hồi Tai biến (7 năm KN)",
                        "nursePhone", "0908 786 168"
                );
            }
            if (lower.contains("minh") || lower.contains("trần văn minh")) {
                return Map.of(
                        "nurseId", "minh",
                        "nurseName", "ĐD. Trần Văn Minh",
                        "nurseTitle", "Chuyên khoa Ngoại chấn thương & Vết mổ (8 năm KN)",
                        "nursePhone", "0905 123 456"
                );
            }
            if (lower.contains("lan") || lower.contains("ngọc lan")) {
                return Map.of(
                        "nurseId", "lan",
                        "nurseName", "ĐD. Phạm Thị Ngọc Lan",
                        "nurseTitle", "Chuyên khoa Truyền dịch & Cấp cứu Nội khoa (8 năm KN)",
                        "nursePhone", "0905 678 899"
                );
            }
            if (lower.contains("mai") || lower.contains("lê thị mai")) {
                return Map.of(
                        "nurseId", "mai",
                        "nurseName", "ĐD. Lê Thị Mai",
                        "nurseTitle", "Chuyên khoa Dinh dưỡng lâm sàng & Hậu phẫu (7 năm KN)",
                        "nursePhone", "0905 345 678"
                );
            }
        }

        return Map.of(
                "nurseId", "hong",
                "nurseName", "ĐD. Nguyễn Thị Ánh Hồng",
                "nurseTitle", "Cử nhân ĐD Hồi sức & Phục hồi Tai biến (7 năm KN)",
                "nursePhone", "0908 786 168"
        );
    }

    private String extractTimeSlotDescription(String userMsg, List<Map<String, String>> history) {
        String all = getUserMessagesCombined(history, userMsg).toLowerCase(Locale.ROOT);
        if (all.contains("chiều") || all.contains("13:00")) return "Ca Chiều (13:00 – 18:00)";
        if (all.contains("tối") || all.contains("18:00") || all.contains("đêm")) return "Ca Đêm / Tối (18:00 – 06:00)";
        if (all.contains("2 tiếng") || all.contains("2h")) return "Ca 2 Tiếng (07:00 – 09:00)";
        return "Ca Sáng (07:00 – 12:00)";
    }

    private boolean isNurseSelectionOnlyIntent(String msg) {
        if (msg == null) return false;
        String lower = msg.toLowerCase(Locale.ROOT).trim();
        boolean mentionsNurse = lower.contains("ánh hồng")
                || lower.contains("cô hồng")
                || lower.contains("chọn hồng")
                || lower.contains("chỉ định ánh hồng")
                || lower.contains("chỉ định đd")
                || lower.contains("chọn ánh hồng")
                || lower.contains("trần văn minh")
                || lower.contains("chọn minh")
                || lower.contains("ngọc lan")
                || lower.contains("chọn lan")
                || lower.contains("lê thị mai")
                || lower.contains("chọn mai")
                || lower.contains("tự ghép")
                || lower.contains("tự động ghép")
                || lower.contains("hệ thống ghép")
                || lower.contains("ghép tự động")
                || lower.contains("option 1")
                || lower.contains("option 2");

        if (!mentionsNurse) {
            return false;
        }

        String pName = extractPatientName(msg);
        String pAge = extractPatientAge(msg);
        boolean hasTiming = lower.contains("sáng") || lower.contains("chiều") || lower.contains("tối") || lower.contains("tiếng");
        return pName == null && pAge == null && !hasTiming;
    }

    private boolean isTimingSelectionMissingPatientInfo(String userMsg, List<Map<String, String>> history) {
        if (userMsg == null) return false;
        String allUserTexts = getUserMessagesCombined(history, userMsg);
        String allUserLower = allUserTexts.toLowerCase(Locale.ROOT);

        boolean hasTiming = allUserLower.contains("sáng") || allUserLower.contains("chiều")
                || allUserLower.contains("tối") || allUserLower.contains("tiếng")
                || allUserLower.contains("hôm nay") || allUserLower.contains("ngày mai");

        boolean hasNurse = allUserLower.contains("ánh hồng") || allUserLower.contains("cô hồng")
                || allUserLower.contains("chọn hồng") || allUserLower.contains("chỉ định ánh hồng")
                || allUserLower.contains("tự ghép") || allUserLower.contains("tự động ghép")
                || allUserLower.contains("hệ thống ghép") || allUserLower.contains("ghép tự động")
                || allUserLower.contains("minh") || allUserLower.contains("lan") || allUserLower.contains("mai")
                || allUserLower.contains("option 1") || allUserLower.contains("option 2");

        String pName = extractPatientName(allUserTexts);
        return hasNurse && hasTiming && (pName == null);
    }

    private boolean isBookingReadyIntent(String userMsg, List<Map<String, String>> history) {
        if (userMsg == null) return false;
        if (isBookingConfirmationIntent(userMsg)) {
            return true;
        }

        String allUserTexts = getUserMessagesCombined(history, userMsg);
        String allUserLower = allUserTexts.toLowerCase(Locale.ROOT);

        String pName = extractPatientName(allUserTexts);
        String pAge = extractPatientAge(allUserTexts);
        boolean hasTiming = allUserLower.contains("sáng") || allUserLower.contains("chiều")
                || allUserLower.contains("tối") || allUserLower.contains("tiếng")
                || allUserLower.contains("hôm nay") || allUserLower.contains("ngày mai");

        boolean hasNurse = allUserLower.contains("ánh hồng") || allUserLower.contains("cô hồng")
                || allUserLower.contains("chọn hồng") || allUserLower.contains("chỉ định ánh hồng")
                || allUserLower.contains("tự ghép") || allUserLower.contains("tự động ghép")
                || allUserLower.contains("hệ thống ghép") || allUserLower.contains("ghép tự động")
                || allUserLower.contains("minh") || allUserLower.contains("lan") || allUserLower.contains("mai")
                || allUserLower.contains("option 1") || allUserLower.contains("option 2");

        // BẮT BUỘC PHẢI CÓ TÊN NGƯỜI BỆNH (HOẶC TUỔI) VÀ KHUNG GIỜ VÀ Y TÁ
        // Tuyệt đối không được chốt khi chưa có tên người bệnh!
        return (pName != null && (pAge != null || hasTiming) && hasNurse);
    }

    private boolean isBookingConfirmationIntent(String userMsg) {
        if (userMsg == null) return false;
        String lower = userMsg.toLowerCase(Locale.ROOT).trim();
        if (lower.length() > 35) {
            return false;
        }
        return lower.equals("đặt đi")
                || lower.equals("chốt lịch")
                || lower.equals("chốt ca")
                || lower.equals("chốt đơn")
                || lower.equals("chốt")
                || lower.equals("đặt luôn")
                || lower.equals("đặt luôn đi")
                || lower.equals("đặt đi bbai")
                || lower.equals("ok đặt đi")
                || lower.equals("ok chốt")
                || lower.equals("đồng ý đặt")
                || lower.equals("xác nhận đặt")
                || lower.equals("xác nhận chốt")
                || lower.equals("đặt giúp tôi")
                || lower.equals("đặt giúp em")
                || lower.equals("đặt cho tôi")
                || lower.equals("đặt ca này đi")
                || (lower.startsWith("đặt") && (lower.endsWith("đi") || lower.endsWith("luôn") || lower.endsWith("ngay")));
    }

    private Map<String, Object> extractBookingInfoFromConversation(List<Map<String, String>> history, String userMsg, String clientUserName, String clientPhone) {
        String userCombined = getUserMessagesCombined(history, userMsg);
        String userCombinedLower = userCombined.toLowerCase(Locale.ROOT);

        // 1. Tên người liên hệ
        String contactPerson = clientUserName;
        if (contactPerson == null || contactPerson.isBlank()) {
            contactPerson = extractUserNameFromMessage(userCombined);
        }
        if (contactPerson == null || contactPerson.isBlank()) {
            contactPerson = "Khách hàng BBCare";
        }

        // 2. Tên người bệnh (CHỈ TRÍCH XUẤT TỪ TIN NHẮN CỦA KHÁCH)
        String patientName = extractPatientName(userCombined);
        if (patientName == null || patientName.isBlank()) {
            patientName = (contactPerson.equalsIgnoreCase("Khách hàng BBCare")) ? "Người bệnh" : ("Người thân của " + contactPerson);
        }

        // 3. Tuổi người bệnh
        String patientAge = extractPatientAge(userCombined);
        if (patientAge == null || patientAge.isBlank()) {
            patientAge = "70";
        }

        // 4. Dịch vụ / Kỹ thuật & Xác định Y tá theo lựa chọn khách hàng
        String serviceType = "Chăm sóc điều dưỡng tại nhà";
        String skillKey = "phuc_hoi";
        double amount = 360000.0;

        if (userCombinedLower.contains("thay băng") || userCombinedLower.contains("vết mổ") || userCombinedLower.contains("cắt chỉ") || userCombinedLower.contains("vết thương")) {
            serviceType = "Thay băng & cắt chỉ vô trùng tại nhà";
            skillKey = "thay_bang";
            amount = 330000.0;
        } else if (userCombinedLower.contains("sonde") || userCombinedLower.contains("ống thông") || userCombinedLower.contains("bơm ăn")) {
            serviceType = "Cho ăn qua ống Sonde & Hộ lý sinh hoạt tại nhà";
            skillKey = "cho_an_sonde";
            amount = 380000.0;
        } else if (userCombinedLower.contains("tiêm") || userCombinedLower.contains("truyền dịch") || userCombinedLower.contains("truyền nước")) {
            serviceType = "Tiêm & truyền dịch tại nhà theo y lệnh";
            skillKey = "truyen_dich";
            amount = 300000.0;
        } else if (userCombinedLower.contains("tai biến") || userCombinedLower.contains("đột quỵ") || userCombinedLower.contains("phục hồi")) {
            serviceType = "Phục hồi chức năng sau tai biến & Chăm sóc người cao tuổi";
            skillKey = "phuc_hoi";
            amount = 360000.0;
        }

        // Ưu tiên cao nhất: LỰA CHỌN Y TÁ CỦA RIÊNG KHÁCH HÀNG TỪ TIN NHẮN USER
        Map<String, String> chosenNurse = extractChosenNurse(history, userMsg);
        String nurseId = chosenNurse.get("nurseId");
        String nurseName = chosenNurse.get("nurseName");
        String nurseTitle = chosenNurse.get("nurseTitle");
        String nursePhone = chosenNurse.get("nursePhone");

        // 5. Ngày hẹn
        LocalDate baseDate = LocalDate.now();
        String appointmentDate = baseDate.plusDays(1).toString();
        if (userCombinedLower.contains("hôm nay")) {
            appointmentDate = baseDate.toString();
        } else if (userCombinedLower.contains("ngày kia") || userCombinedLower.contains("mốt")) {
            appointmentDate = baseDate.plusDays(2).toString();
        }

        // 6. Khung giờ
        String timeSlot = "07:00 – 12:00 (Sáng)";
        if (userCombinedLower.contains("chiều") || userCombinedLower.contains("13:00")) {
            timeSlot = "13:00 – 18:00 (Chiều)";
        } else if (userCombinedLower.contains("tối") || userCombinedLower.contains("18:00") || userCombinedLower.contains("đêm")) {
            timeSlot = "18:00 – 06:00 (Đêm)";
        } else if (userCombinedLower.contains("2 tiếng") || userCombinedLower.contains("2h")) {
            timeSlot = "07:00 – 09:00 (Sáng)";
        }



        Map<String, Object> info = new LinkedHashMap<>();
        info.put("contactPerson", contactPerson);
        info.put("patientName", patientName);
        info.put("patientAge", patientAge);
        info.put("serviceType", serviceType);
        info.put("skillKey", skillKey);
        info.put("amount", amount);
        info.put("nurseId", nurseId);
        info.put("nurseName", nurseName);
        info.put("nurseTitle", nurseTitle);
        info.put("nursePhone", nursePhone);
        info.put("appointmentDate", appointmentDate);
        info.put("timeSlot", timeSlot);
        info.put("phone", (clientPhone != null && !clientPhone.isBlank()) ? clientPhone : "0905 123 456");
        info.put("address", "TP. Đà Nẵng");
        return info;
    }

    private List<String> findFreeDatesForNurse(String nurseId, int daysCount, String shiftSlot) {
        List<String> chosen = new ArrayList<>();
        LocalDate base = LocalDate.now();
        for (int offset = 1; offset <= 25 && chosen.size() < daysCount; offset++) {
            String dStr = base.plusDays(offset).toString();
            boolean busy = false;
            if (nurseService != null && nurseId != null) {
                try {
                    busy = nurseService.isNurseBusy(nurseId, dStr, shiftSlot);
                } catch (Exception ignored) {}
            }
            if (!busy) {
                chosen.add(dStr);
            }
        }
        if (chosen.isEmpty()) {
            chosen.add(base.plusDays(1).toString());
        }
        return chosen;
    }

    private Map<String, Object> buildSmartCarePlan(String userMessage, String aiReply) {
        String lower = (userMessage == null ? "" : userMessage.toLowerCase(Locale.ROOT));
        // Chỉ xuất Card Lộ trình khi người dùng chủ động yêu cầu xem chi tiết lộ trình,
        // giúp giữ cho luồng hội thoại 3 bước của BBAI luôn súc tích tối đa 3 dòng và tập trung vào chat
        if (!lower.contains("chi tiết lộ trình") && !lower.contains("xem lộ trình") && !lower.contains("gói lộ trình")) {
            return null;
        }
        if (!isCarePlanApplicable(lower)) {
            return null;
        }

        Map<String, Object> plan = new LinkedHashMap<>();
        boolean wantsSingleDay = lower.contains("1 buổi") || lower.contains("1 ngày") || lower.contains("một buổi") || lower.contains("ca lẻ") || lower.contains("thay băng") || lower.contains("tiêm") || lower.contains("cắt chỉ");

        String recNurseId = "hong";
        String recNurseName = "ĐD. Nguyễn Thị Ánh Hồng";
        String recNurseSpec = "Cử nhân ĐD Hồi sức & Phục hồi Tai biến (7 năm KN)";
        String shiftKey = "CA_5H";
        String shiftLabel = "07:00 – 12:00";
        int days = wantsSingleDay ? 1 : 2;

        if (lower.contains("thay băng") || lower.contains("cắt chỉ") || lower.contains("vết mổ") || lower.contains("vết thương") || lower.contains("vết loét")) {
            days = 1;
            shiftKey = "CA_2H";
            shiftLabel = "07:00 – 09:00";
            recNurseId = "minh";
            recNurseName = "ĐD. Trần Văn Minh";
            recNurseSpec = "Điều dưỡng Chuyên khoa Ngoại chấn thương & Chăm sóc Vết mổ (8 năm KN)";
            plan.put("title", "Lộ trình Thay băng & Chăm sóc Vết mổ (1 Buổi)");
            plan.put("skillKeys", Collections.singletonList("thay_bang"));
            plan.put("skillNames", "Thay băng & cắt chỉ vô trùng");
            plan.put("patientCondition", "WALK");
            plan.put("medicalHistory", "Rửa vết thương mổ, thay băng vô khuẩn và kiểm tra tốc độ lành thương tại nhà");
        } else if (lower.contains("sonde") || lower.contains("ống thông") || lower.contains("bơm ăn") || lower.contains("khó nuốt")) {
            recNurseId = "mai";
            recNurseName = "ĐD. Trần Thị Mai";
            recNurseSpec = "Chuyên khoa Dinh dưỡng lâm sàng & Chăm sóc Hậu phẫu (7 năm KN)";
            plan.put("title", "Lộ trình Dinh dưỡng Ống Sonde & Hộ lý (" + days + " Buổi)");
            plan.put("skillKeys", Arrays.asList("cho_an_sonde", "ho_ly_sinh_hoat"));
            plan.put("skillNames", "Cho ăn qua ống Sonde, Hộ lý sinh hoạt");
            plan.put("patientCondition", "BEDRIDDEN");
            plan.put("medicalHistory", "Cho bệnh nhân ăn qua ống Sonde dạ dày, vệ sinh ống thông và chăm sóc tại giường");
        } else if (lower.contains("tiêm") || lower.contains("truyền dịch") || lower.contains("truyền nước")) {
            days = 1;
            shiftKey = "CA_2H";
            shiftLabel = "07:00 – 09:00";
            recNurseId = "lan";
            recNurseName = "ĐD. Trần Thị Lan";
            recNurseSpec = "Chuyên khoa Truyền dịch & Nội khoa (8 năm KN)";
            plan.put("title", "Lộ trình Tiêm & Truyền dịch Tại nhà (1 Buổi)");
            plan.put("skillKeys", Collections.singletonList("truyen_dich"));
            plan.put("skillNames", "Tiêm & truyền dịch theo y lệnh");
            plan.put("patientCondition", "WHEELCHAIR");
            plan.put("medicalHistory", "Tiêm thuốc / truyền dịch theo đơn bác sĩ và theo dõi sát mạch, huyết áp");
        } else {
            recNurseId = "hong";
            recNurseName = "ĐD. Nguyễn Thị Ánh Hồng";
            recNurseSpec = "Cử nhân ĐD Hồi sức & Phục hồi Tai biến (7 năm KN)";
            plan.put("title", "Lộ trình Phục hồi & Theo dõi Sinh hiệu (" + days + " Buổi)");
            plan.put("skillKeys", Arrays.asList("phuc_hoi", "ho_tro_oxy"));
            plan.put("skillNames", "Phục hồi chức năng, Theo dõi sinh hiệu & thở Oxy");
            plan.put("patientCondition", "WHEELCHAIR");
            plan.put("medicalHistory", "Chăm sóc phục hồi người bệnh mới xuất viện/yếu sức, tập vận động và đo HA, SpO2");
        }

        // Tự động nhận diện khung giờ theo yêu cầu
        if (lower.contains("07:00") || lower.contains("ca sáng") || lower.contains("sáng mai") || lower.contains("buổi sáng")) {
            if (lower.contains("2 tiếng") || lower.contains("09:00") || lower.contains("thay băng") || lower.contains("tiêm")) {
                shiftKey = "CA_2H";
                shiftLabel = "07:00 – 09:00";
            } else {
                shiftKey = "CA_5H";
                shiftLabel = "07:00 – 12:00";
            }
        } else if (lower.contains("13:00") || lower.contains("ca chiều") || lower.contains("buổi chiều")) {
            shiftKey = "CA_5H_2";
            shiftLabel = "13:00 – 18:00";
        } else if (lower.contains("18:00") || lower.contains("ca tối") || lower.contains("ca đêm") || lower.contains("trực đêm")) {
            shiftKey = "CA_NIGHT";
            shiftLabel = "18:00 – 06:00";
        }

        String extName = extractPatientName(userMessage);
        String extAge = extractPatientAge(userMessage);
        String extUser = extractUserNameFromMessage(userMessage);
        String extPhone = extractPhoneFromMessage(userMessage);

        plan.put("patientName", (extName != null && !extName.isBlank()) ? extName : "Bà Lê Thị Hoa");
        plan.put("patientExactAge", (extAge != null && !extAge.isBlank()) ? extAge : "72");
        if (extUser != null && !extUser.isBlank()) {
            plan.put("contactPerson", extUser);
        }
        if (extPhone != null && !extPhone.isBlank()) {
            plan.put("contactPhone", extPhone);
        }

        // Lấy ngày rảnh thực tế
        List<String> pickedDates = new ArrayList<>();
        LocalDate tomorrow = LocalDate.now().plusDays(1);
        if (lower.contains("hôm nay")) {
            pickedDates.add(LocalDate.now().toString());
            if (days > 1) pickedDates.add(tomorrow.toString());
        } else {
            pickedDates.add(tomorrow.toString());
            if (days > 1) pickedDates.add(tomorrow.plusDays(1).toString());
        }

        plan.put("shiftKey", shiftKey);
        plan.put("shiftLabel", shiftLabel);
        plan.put("daysCount", pickedDates.size());
        plan.put("pickedDates", pickedDates);
        plan.put("recommendedNurseId", recNurseId);
        plan.put("recommendedNurseName", recNurseName);
        plan.put("recommendedNurseSpec", recNurseSpec);
        return plan;
    }

    private List<Map<String, String>> suggestQuickActions(String userMessage, String aiReply) {
        String combined = (userMessage + " " + aiReply).toLowerCase(Locale.ROOT);
        List<Map<String, String>> actions = new ArrayList<>();

        // QUY TRÌNH BƯỚC 1: ĐƯA NÚT CHỌN Y TÁ ĐÍCH DANH HOẶC TỰ GHÉP NGAY KHI TƯ VẤN
        if (combined.contains("ánh hồng") || combined.contains("chỉ định") || combined.contains("tự động ghép") || combined.contains("tai biến") || combined.contains("phục hồi")) {
            actions.add(Map.of("label", "👩‍⚕️ Chỉ định ĐD. Ánh Hồng", "action", "SEND_CHAT", "text", "Chỉ định ĐD. Ánh Hồng"));
            actions.add(Map.of("label", "⚡ Để hệ thống tự ghép Y tá", "action", "SEND_CHAT", "text", "Để hệ thống tự ghép Y tá"));
        } else if (combined.contains("vết mổ") || combined.contains("thay băng") || combined.contains("trần văn minh")) {
            actions.add(Map.of("label", "👨‍⚕️ Chỉ định ĐD. Trần Văn Minh", "action", "SEND_CHAT", "text", "Chỉ định ĐD. Trần Văn Minh"));
            actions.add(Map.of("label", "⚡ Để hệ thống tự ghép Y tá", "action", "SEND_CHAT", "text", "Để hệ thống tự ghép Y tá"));
        }

        if (combined.contains("đặt ca") || combined.contains("điều dưỡng") || combined.contains("y tá") || combined.contains("thay băng") || combined.contains("truyền dịch")) {
            actions.add(Map.of("label", "🩺 Đặt ca Điều dưỡng ngay", "action", "OPEN_BOOKING"));
        }
        if (combined.contains("oxy") || combined.contains("spo2") || combined.contains("hút dịch") || combined.contains("huyết áp") || combined.contains("khí dung") || combined.contains("thiết bị") || combined.contains("thuê")) {
            actions.add(Map.of("label", "🛒 Mở Cửa hàng Thiết bị Y tế", "action", "OPEN_STORE"));
        }
        if (combined.contains("sổ lịch") || combined.contains("hoàn tiền") || combined.contains("đổi lịch") || combined.contains("hủy")) {
            actions.add(Map.of("label", "📅 Mở Sổ lịch & Hồ sơ", "action", "OPEN_PROFILE"));
        }
        if (combined.contains("cấp cứu") || combined.contains("khẩn cấp") || combined.contains("suy hô hấp")) {
            actions.add(Map.of("label", "🚑 Gọi Xe Cấp Cứu 24/7", "action", "OPEN_EMERGENCY"));
        }
        return actions;
    }
}
