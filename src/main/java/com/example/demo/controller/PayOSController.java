package com.example.demo.controller;

import com.example.demo.model.Appointment;
import com.example.demo.repository.AppointmentRepository;
import com.example.demo.service.PayOSService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.*;

@RestController
@RequestMapping("/api/payment/payos")
public class PayOSController {

    @Autowired
    private PayOSService payOSService;

    @Autowired
    private AppointmentRepository appointmentRepository;

    @Autowired
    private com.example.demo.repository.OrderRepository orderRepository;

    @Autowired
    private com.example.demo.service.OrderService orderService;

    /**
     * Tạo Link & Mã QR VietQR thanh toán tự động qua PayOS
     */
    @PostMapping("/create-payment-link")
    public ResponseEntity<?> createPaymentLink(@RequestBody Map<String, Object> req) {
        try {
            String apptCode = (String) req.get("code");
            Number amountNum = (Number) req.get("amount");
            int amount = amountNum != null ? amountNum.intValue() : 10000;
            String patientName = (String) req.get("patientName");
            String patientPhone = (String) req.get("patientPhone");

            // Tạo orderCode duy nhất kiểu long (số nguyên) cho PayOS (PayOS chỉ chấp nhận số nguyên)
            long orderCode;
            if (apptCode != null && apptCode.matches(".*\\d+.*")) {
                String digits = apptCode.replaceAll("\\D", "");
                orderCode = Long.parseLong(digits.length() > 9 ? digits.substring(0, 9) : digits);
            } else {
                orderCode = System.currentTimeMillis() % 1000000000L;
            }

            String desc = "BBCARE " + (apptCode != null ? apptCode.replace("#", "") : orderCode);

            // 1. Nếu đã cấu hình Client ID và API Key thật của PayOS
            if (payOSService.isConfigured()) {
                Map<String, Object> data = null;
                try {
                    data = payOSService.createPaymentLink(orderCode, amount, desc, patientName, patientPhone);
                } catch (Exception e) {
                    if (e.getMessage() != null && e.getMessage().contains("Đơn thanh toán đã tồn tại")) {
                        orderCode = (System.currentTimeMillis() / 1000L) % 1000000000L;
                        desc = "BBCARE " + orderCode;
                        data = payOSService.createPaymentLink(orderCode, amount, desc, patientName, patientPhone);
                    } else {
                        throw e;
                    }
                }

                String accNum = data.get("accountNumber") != null ? String.valueOf(data.get("accountNumber")) : "";
                String accName = "BBCARE";
                String payDesc = data.get("description") != null ? String.valueOf(data.get("description")) : desc;
                Object qrCodeRaw = data.get("qrCode");

                // Tạo URL ảnh VietQR chuẩn cho tài khoản ảo PayOS (quét bằng mọi app ngân hàng)
                String qrImgUrl = "https://img.vietqr.io/image/MB-" + accNum + "-compact2.png?amount=" + amount +
                        "&addInfo=" + java.net.URLEncoder.encode(payDesc, java.nio.charset.StandardCharsets.UTF_8) +
                        "&accountName=BBCARE";

                Map<String, Object> res = new LinkedHashMap<>();
                res.put("success", true);
                res.put("orderCode", orderCode);
                res.put("checkoutUrl", data.get("checkoutUrl"));
                res.put("qrCode", qrCodeRaw);
                res.put("qrImageUrl", qrImgUrl);
                res.put("accountNumber", accNum);
                res.put("accountName", "BBCARE");
                res.put("bankName", "MB Bank (Quân Đội)");
                res.put("amount", data.get("amount"));
                res.put("description", payDesc);
                res.put("mode", "LIVE_PAYOS");
                return ResponseEntity.ok(res);
            } else {
                // 2. Chế độ Mock Sandbox: Tạo mã QR VietQR chuẩn ngân hàng MBBank để test trước khi paste key
                String cleanDesc = desc.length() > 25 ? desc.substring(0, 25) : desc;
                String qrUrl = "https://img.vietqr.io/image/MB-0908786168-compact2.png?amount=" + amount +
                        "&addInfo=" + java.net.URLEncoder.encode(cleanDesc, java.nio.charset.StandardCharsets.UTF_8) +
                        "&accountName=CONG%20TY%20CO%20PHAN%20Y%20TE%20BBCARE";

                Map<String, Object> res = new LinkedHashMap<>();
                res.put("success", true);
                res.put("orderCode", orderCode);
                res.put("checkoutUrl", qrUrl);
                res.put("qrCode", qrUrl);
                res.put("accountNumber", "0908 786 168");
                res.put("accountName", "CONG TY CO PHAN Y TE BBCARE");
                res.put("bankName", "MB Bank (Quân Đội)");
                res.put("amount", amount);
                res.put("description", cleanDesc);
                res.put("mode", "VIETQR_DIRECT");
                res.put("note", "Chưa cấu hình API Key PayOS trong application.properties, đang tạo mã VietQR động trực tiếp.");
                return ResponseEntity.ok(res);
            }

        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of(
                    "success", false,
                    "message", e.getMessage()
            ));
        }
    }

    private static final java.util.Set<String> paidOrders = java.util.concurrent.ConcurrentHashMap.newKeySet();

    /**
     * Webhook nhận tín hiệu thanh toán thành công tự động từ PayOS
     */
    @PostMapping("/webhook")
    public ResponseEntity<?> handlePayOSWebhook(@RequestBody Map<String, Object> payload) {
        try {
            String code = String.valueOf(payload.get("code"));
            Map<String, Object> data = (Map<String, Object>) payload.get("data");

            if ("00".equals(code) && data != null) {
                Object orderCodeObj = data.get("orderCode");
                String orderCodeStr = String.valueOf(orderCodeObj);

                paidOrders.add(orderCodeStr);

                // Tìm ca hẹn tương ứng theo mã code hoặc id để ghi nhận
                List<Appointment> all = appointmentRepository.findAll();
                for (Appointment apt : all) {
                    String cleanCode = apt.getCode() != null ? apt.getCode().replaceAll("\\D", "") : "";
                    if (!cleanCode.isEmpty() && cleanCode.equals(orderCodeStr)) {
                        apt.setRefundNote("PAID_VIA_PAYOS");
                        appointmentRepository.save(apt);
                        paidOrders.add(cleanCode);
                        if (apt.getCode() != null) paidOrders.add(apt.getCode().replace("#", ""));
                        break;
                    } else if (String.valueOf(apt.getId()).equals(orderCodeStr)) {
                        apt.setRefundNote("PAID_VIA_PAYOS");
                        appointmentRepository.save(apt);
                        paidOrders.add(String.valueOf(apt.getId()));
                        if (apt.getCode() != null) paidOrders.add(apt.getCode().replace("#", ""));
                        break;
                    }
                }
            }
            return ResponseEntity.ok(Map.of("success", true, "message", "Webhook processed successfully"));
        } catch (Exception e) {
            return ResponseEntity.ok(Map.of("success", false, "error", e.getMessage()));
        }
    }

    /**
     * API kiểm tra trạng thái thanh toán theo orderCode (Chỉ trả về true khi PayOS thật sự đã nhận tiền)
     */
    @GetMapping("/check-status/{orderCode}")
    public ResponseEntity<?> checkPaymentStatus(@PathVariable("orderCode") String orderCode) {
        String clean = orderCode != null ? orderCode.replaceAll("\\D", "") : "";
        boolean isPaid = paidOrders.contains(orderCode) || (!clean.isEmpty() && paidOrders.contains(clean));

        if (!isPaid && payOSService.isConfigured() && !clean.isEmpty()) {
            try {
                long oc = Long.parseLong(clean);
                isPaid = payOSService.isPaymentPaidOnPayOS(oc);
                if (isPaid) {
                    paidOrders.add(orderCode);
                    paidOrders.add(clean);
                }
            } catch (Exception ignored) {}
        }

        // Tự động đồng bộ sang Order nếu đã thanh toán thành công
        if (isPaid) {
            try {
                Optional<com.example.demo.model.Order> opt = orderService.findOrderFlexible(orderCode);
                if (opt.isPresent()) {
                    com.example.demo.model.Order o = opt.get();
                    if (o.getExtendedDays() != null && o.getExtendedDays() > 0) {
                        o.setExtensionPaymentStatus("PAID");
                        o.setExtensionPaymentMethod("VIETQR");
                    } else {
                        o.setPaymentStatus("PAID");
                        o.setPaymentMethod("VIETQR");
                    }
                    orderRepository.save(o);
                }
            } catch (Exception ignored) {}
        }

        return ResponseEntity.ok(Map.of("paid", isPaid));
    }

    /**
     * Đánh dấu đã nhận thanh toán PayOS (Dùng khi webhook hoặc xác nhận giao dịch thành công)
     */
    @PostMapping("/mark-paid/{orderCode}")
    public ResponseEntity<?> markOrderPaid(@PathVariable("orderCode") String orderCode) {
        paidOrders.add(orderCode);
        String clean = orderCode != null ? orderCode.replaceAll("\\D", "") : "";
        if (!clean.isEmpty()) paidOrders.add(clean);

        try {
            Optional<com.example.demo.model.Order> opt = orderService.findOrderFlexible(orderCode);
            if (opt.isPresent()) {
                com.example.demo.model.Order o = opt.get();
                if (o.getExtendedDays() != null && o.getExtendedDays() > 0) {
                    o.setExtensionPaymentStatus("PAID");
                    o.setExtensionPaymentMethod("VIETQR");
                } else {
                    o.setPaymentStatus("PAID");
                    o.setPaymentMethod("VIETQR");
                }
                orderRepository.save(o);
            }
        } catch (Exception ignored) {}

        return ResponseEntity.ok(Map.of("success", true, "paid", true));
    }
}
