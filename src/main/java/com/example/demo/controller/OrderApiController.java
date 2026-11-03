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

            Order created = orderService.createOrder(orderCode, userId, customerName, customerPhone, address, orderType, totalAmount, depositAmount, note, productId, quantity, rentDays, startDate, endDate);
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
            String reason = payload.getOrDefault("reason", "Khách yêu cầu thu hồi sớm trước hạn");
            Order updated = orderService.requestEarlyReturn(orderCode, reason);
            return ResponseEntity.ok(Map.of(
                    "status", "success",
                    "message", "Đã tiếp nhận yêu cầu thu hồi sớm trước thời hạn của khách!",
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

            Order updated = orderService.updateOrderStatusByCodeOrId(id, status, refundAmount, note);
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
