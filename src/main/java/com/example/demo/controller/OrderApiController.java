package com.example.demo.controller;

import com.example.demo.model.Order;
import com.example.demo.service.OrderService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/orders")
@CrossOrigin(origins = "*")
public class OrderApiController {

    @Autowired
    private OrderService orderService;

    @GetMapping
    public List<Order> getAllOrders() {
        return orderService.getAllOrders();
    }

    @GetMapping("/by-user/{userId}")
    public List<Order> getOrdersByUser(@PathVariable Long userId) {
        return orderService.getOrdersByUser(userId);
    }

    @PostMapping
    public ResponseEntity<?> createOrder(@RequestBody Map<String, Object> payload) {
        try {
            String orderCode = (String) payload.get("orderCode");
            Long userId = payload.get("userId") != null ? Long.valueOf(payload.get("userId").toString()) : null;
            String customerName = (String) payload.getOrDefault("customerName", "Khách hàng BBCare");
            String customerPhone = (String) payload.getOrDefault("customerPhone", "0908 786 168");
            String address = (String) payload.getOrDefault("address", "Đà Nẵng");
            String orderType = (String) payload.getOrDefault("orderType", "RENT");
            Double totalAmount = payload.get("totalAmount") != null ? Double.valueOf(payload.get("totalAmount").toString()) : 0.0;
            Double depositAmount = payload.get("depositAmount") != null ? Double.valueOf(payload.get("depositAmount").toString()) : 0.0;
            String note = (String) payload.getOrDefault("note", "");
            String productId = (String) payload.get("productId");
            Integer quantity = payload.get("quantity") != null ? Integer.valueOf(payload.get("quantity").toString()) : 1;
            Integer rentDays = payload.get("rentDays") != null ? Integer.valueOf(payload.get("rentDays").toString()) : null;
            String startDate = (String) payload.get("startDate");
            String endDate = (String) payload.get("endDate");
            String paymentMethod = (String) payload.get("paymentMethod");
            String paymentStatus = (String) payload.get("paymentStatus");

            Order created = orderService.createOrder(orderCode, userId, customerName, customerPhone, address, orderType, totalAmount, depositAmount, note, productId, quantity, rentDays, startDate, endDate, paymentMethod, paymentStatus);
            return ResponseEntity.ok(Map.of(
                    "status", "success",
                    "message", "Đã tạo đơn hàng thành công và lưu vào cơ sở dữ liệu!",
                    "order", created
            ));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of(
                    "status", "error",
                    "message", e.getMessage()
            ));
        }
    }

    @PostMapping("/early-return")
    public ResponseEntity<?> requestEarlyReturn(@RequestBody Map<String, String> payload) {
        try {
            String orderCode = payload.get("orderCode");
            String reason = payload.getOrDefault("reason", "Khách yêu cầu thu hồi / đổi trả");
            String refundMethod = payload.get("refundMethod");
            String bankName = payload.get("bankName");
            String accountNumber = payload.get("accountNumber");
            String proofImage = payload.get("proofImage");
            String refundQrImage = payload.get("refundQrImage");

            Order updated = orderService.requestEarlyReturn(orderCode, reason, refundMethod, bankName, accountNumber, proofImage, refundQrImage);
            return ResponseEntity.ok(Map.of(
                    "status", "success",
                    "message", "Đã tiếp nhận yêu cầu thu hồi / đổi trả & hoàn tiền của khách!",
                    "order", updated
            ));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of(
                    "status", "error",
                    "message", e.getMessage()
            ));
        }
    }

    @PostMapping("/extend-rental")
    public ResponseEntity<?> extendRental(@RequestBody Map<String, Object> payload) {
        try {
            String orderCode = (String) payload.get("orderCode");
            int additionalDays = payload.get("additionalDays") != null ? Integer.parseInt(payload.get("additionalDays").toString()) : 0;
            Double additionalAmount = payload.get("additionalAmount") != null ? Double.valueOf(payload.get("additionalAmount").toString()) : 0.0;
            String paymentMethod = (String) payload.get("paymentMethod");
            String paymentStatus = (String) payload.get("paymentStatus");

            if (additionalDays <= 0) {
                return ResponseEntity.badRequest().body(Map.of("status", "error", "message", "Số ngày gia hạn phải lớn hơn 0"));
            }

            Order updated = orderService.extendRental(orderCode, additionalDays, additionalAmount, paymentMethod, paymentStatus);
            return ResponseEntity.ok(Map.of(
                    "status", "success",
                    "message", "Gia hạn thuê thiết bị thành công!",
                    "order", updated
            ));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of(
                    "status", "error",
                    "message", e.getMessage()
            ));
        }
    }

    @PutMapping("/{id}/extension-payment-status")
    public ResponseEntity<?> updateExtensionPaymentStatus(@PathVariable String id, @RequestBody Map<String, Object> payload) {
        try {
            String paymentStatus = (String) payload.get("paymentStatus");
            String paymentMethod = (String) payload.get("paymentMethod");
            Order updated = orderService.updateExtensionPaymentStatus(id, paymentStatus, paymentMethod);
            return ResponseEntity.ok(Map.of(
                    "status", "success",
                    "message", "Đã cập nhật trạng thái thanh toán gia hạn thành công!",
                    "order", updated
            ));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of(
                    "status", "error",
                    "message", e.getMessage()
            ));
        }
    }

    @PutMapping("/{id}/status")
    public ResponseEntity<?> updateOrderStatus(@PathVariable String id, @RequestBody Map<String, Object> payload) {
        try {
            String status = (String) payload.get("status");
            Double refundAmount = payload.get("refundAmount") != null ? Double.valueOf(payload.get("refundAmount").toString()) : null;
            String note = (String) payload.get("note");
            String returnReason = (String) payload.get("returnReason");
            String startDate = (String) payload.get("startDate");
            String endDate = (String) payload.get("endDate");
            String paymentStatus = (String) payload.get("paymentStatus");

            Order updated = orderService.updateOrderStatusByCodeOrId(id, status, refundAmount, note, startDate, endDate, paymentStatus, returnReason);
            return ResponseEntity.ok(Map.of(
                    "status", "success",
                    "message", "Đã cập nhật trạng thái đơn hàng thành công!",
                    "order", updated
            ));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of(
                    "status", "error",
                    "message", e.getMessage()
            ));
        }
    }

    @PutMapping("/{id}/payment-status")
    public ResponseEntity<?> updateOrderPaymentStatus(@PathVariable String id, @RequestBody Map<String, Object> payload) {
        try {
            String paymentStatus = (String) payload.getOrDefault("paymentStatus", "PAID");
            String paymentMethod = (String) payload.get("paymentMethod");
            Order updated = orderService.updateOrderPaymentStatus(id, paymentStatus, paymentMethod);
            return ResponseEntity.ok(Map.of(
                    "status", "success",
                    "message", "Đã cập nhật trạng thái thanh toán đơn hàng thành công!",
                    "order", updated
            ));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of(
                    "status", "error",
                    "message", e.getMessage()
            ));
        }
    }

    @PostMapping("/{id}/rate")
    public ResponseEntity<?> rateOrder(@PathVariable String id, @RequestBody Map<String, Object> payload) {
        try {
            Double rating = payload.get("rating") != null ? Double.valueOf(payload.get("rating").toString()) : 5.0;
            String reviewText = (String) payload.get("reviewText");
            String reviewTags = (String) payload.get("reviewTags");

            Order updated = orderService.rateOrder(id, rating, reviewText, reviewTags);
            return ResponseEntity.ok(Map.of(
                    "status", "success",
                    "message", "Đã lưu đánh giá đơn hàng thành công!",
                    "order", updated
            ));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of(
                    "status", "error",
                    "message", e.getMessage()
            ));
        }
    }

    @PostMapping("/refund-return")
    public ResponseEntity<?> refundAndReturn(@RequestBody Map<String, Object> payload) {
        try {
            String orderCodeOrId = payload.get("orderId") != null ? String.valueOf(payload.get("orderId")) : "";
            Double refundAmount = payload.get("refundAmount") != null ? Double.valueOf(payload.get("refundAmount").toString()) : 0.0;
            String note = (String) payload.getOrDefault("note", "Nghiệm thu hoàn tất & Hoàn tiền cọc");

            Order updated = orderService.requestEarlyReturn(orderCodeOrId, note);
            // Không ghi đè order.note (tên sản phẩm thiết bị); ghi chú hoàn cọc được lưu trong returnReason
            updated = orderService.updateOrderStatus(updated.getId(), "COMPLETED", refundAmount, null);
            return ResponseEntity.ok(Map.of(
                    "status", "success",
                    "message", "Đã nghiệm thu thiết bị và hoàn cọc thành công vào SQL Server!",
                    "order", updated
            ));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of(
                    "status", "error",
                    "message", e.getMessage()
            ));
        }
    }

    @DeleteMapping("/clear-all")
    public ResponseEntity<?> clearAllOrders() {
        try {
            orderService.clearAllOrders();
            return ResponseEntity.ok(Map.of(
                    "status", "success",
                    "message", "Đã xóa sạch toàn bộ lịch sử đơn hàng cũ!"
            ));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of(
                    "status", "error",
                    "message", e.getMessage()
            ));
        }
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteOrder(@PathVariable Long id) {
        try {
            orderService.deleteOrder(id);
            return ResponseEntity.ok(Map.of(
                    "status", "success",
                    "message", "Đã xóa đơn hàng ID: " + id
            ));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of(
                    "status", "error",
                    "message", e.getMessage()
            ));
        }
    }
}
