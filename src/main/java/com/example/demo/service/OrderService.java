package com.example.demo.service;

import com.example.demo.model.Order;
import com.example.demo.model.OrderItem;
import com.example.demo.model.Product;
import com.example.demo.model.User;
import com.example.demo.repository.OrderItemRepository;
import com.example.demo.repository.OrderRepository;
import com.example.demo.repository.ProductRepository;
import com.example.demo.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Service
public class OrderService {

    @Autowired
    private OrderRepository orderRepository;

    @Autowired
    private OrderItemRepository orderItemRepository;

    @Autowired
    private ProductRepository productRepository;

    @Autowired
    private UserRepository userRepository;

    public List<Order> getAllOrders() {
        List<Order> list = orderRepository.findAll();
        for (Order o : list) {
            if (o.getCustomerName() != null && (o.getCustomerName().startsWith("ĐD.") || o.getCustomerName().startsWith("BS.") || o.getCustomerName().toLowerCase().contains("điều dưỡng") || o.getCustomerName().contains("Ánh Hồng"))) {
                o.setCustomerName(o.getUser() != null ? o.getUser().getFullName() : "Nguyễn Văn An");
                orderRepository.save(o);
            }
        }
        return list;
    }

    public List<Order> getOrdersByUser(Long userId) {
        return orderRepository.findByUserId(userId);
    }

    public Optional<Order> getOrderById(Long id) {
        return orderRepository.findById(id);
    }

    public Optional<Order> getOrderByCode(String code) {
        return orderRepository.findByOrderCode(code);
    }

    @Transactional
    public void clearAllOrders() {
        orderItemRepository.deleteAll();
        orderRepository.deleteAll();
    }

    @Transactional
    public void deleteOrder(Long id) {
        List<OrderItem> items = orderItemRepository.findByOrderId(id);
        orderItemRepository.deleteAll(items);
        orderRepository.deleteById(id);
    }

    @Transactional
    public Order createOrder(String orderCode, Long userId, String customerName, String customerPhone,
                            String address, String orderType, Double totalAmount, Double depositAmount,
                            String note, String productId, Integer quantity, Integer rentDays,
                            String startDate, String endDate) {
        return createOrder(orderCode, userId, customerName, customerPhone, address, orderType, totalAmount, depositAmount, note, productId, quantity, rentDays, startDate, endDate, null, null);
    }

    @Transactional
    public Order createOrder(String orderCode, Long userId, String customerName, String customerPhone,
                            String address, String orderType, Double totalAmount, Double depositAmount,
                            String note, String productId, Integer quantity, Integer rentDays,
                            String startDate, String endDate, String paymentMethod, String paymentStatus) {
        User user = null;
        if (userId != null) {
            user = userRepository.findById(userId).orElse(null);
        }

        Order order = new Order();
        order.setOrderCode(orderCode != null ? orderCode : "#ORD-" + (System.currentTimeMillis() % 100000));
        order.setUser(user);
        order.setCustomerName(customerName);
        order.setCustomerPhone(customerPhone);
        order.setAddress(address);
        order.setOrderType(orderType != null ? orderType : "RENT");
        order.setTotalAmount(totalAmount);
        order.setDepositAmount(depositAmount != null ? depositAmount : 0.0);
        order.setRefundAmount(0.0);
        order.setStatus("PENDING");
        order.setNote(note);
        order.setCreatedAt(LocalDateTime.now());

        // Phân biệt Chuyển khoản ngay vs Trả sau COD
        boolean isTransfer = (note != null && (note.contains("Chuyển khoản") || note.contains("VietQR") || note.contains("Đã thanh toán")))
                || "VIETQR".equalsIgnoreCase(paymentMethod) || "BANK_TRANSFER".equalsIgnoreCase(paymentMethod);
        String finalMethod = (paymentMethod != null && !paymentMethod.isEmpty()) ? paymentMethod : (isTransfer ? "VIETQR" : "COD");
        String finalPayStatus = (paymentStatus != null && !paymentStatus.isEmpty()) ? paymentStatus : (isTransfer ? "PAID" : "UNPAID");
        order.setPaymentMethod(finalMethod);
        order.setPaymentStatus(finalPayStatus);

        // Xử lý ngày thuê
        order.setRentDays(rentDays);
        if (startDate != null && !startDate.trim().isEmpty()) {
            order.setStartDate(startDate);
        } else {
            java.time.LocalDate today = java.time.LocalDate.now();
            java.time.format.DateTimeFormatter dtf = java.time.format.DateTimeFormatter.ofPattern("dd/MM/yyyy");
            order.setStartDate(today.format(dtf));
        }

        if (endDate != null && !endDate.trim().isEmpty()) {
            order.setEndDate(endDate);
        } else if (rentDays != null && rentDays > 0) {
            java.time.LocalDate today = java.time.LocalDate.now();
            java.time.format.DateTimeFormatter dtf = java.time.format.DateTimeFormatter.ofPattern("dd/MM/yyyy");
            order.setEndDate(today.plusDays(rentDays).format(dtf));
        } else if ("RENT".equalsIgnoreCase(orderType)) {
            java.time.LocalDate today = java.time.LocalDate.now();
            java.time.format.DateTimeFormatter dtf = java.time.format.DateTimeFormatter.ofPattern("dd/MM/yyyy");
            order.setEndDate(today.plusDays(7).format(dtf));
        }

        Order savedOrder = orderRepository.save(order);

        // Giảm tồn kho sản phẩm tương ứng nếu có productId
        if (productId != null && !productId.isEmpty()) {
            Optional<Product> optProd = productRepository.findById(productId);
            if (optProd.isPresent()) {
                Product p = optProd.get();
                int qty = (quantity != null && quantity > 0) ? quantity : 1;
                int newStock = Math.max(0, (p.getStockQuantity() != null ? p.getStockQuantity() : 0) - qty);
                p.setStockQuantity(newStock);
                p.setStatus(newStock > 0 ? "AVAILABLE" : "OUT_OF_STOCK");
                productRepository.save(p);

                Double itemPrice = "RENT".equalsIgnoreCase(orderType) ? p.getRentPrice() : p.getBuyPrice();
                OrderItem item = new OrderItem(savedOrder, p, qty, rentDays, itemPrice, p.getDepositPrice());
                orderItemRepository.save(item);
            }
        }

        return savedOrder;
    }

    // Tương thích ngược với hàm gọi cũ
    @Transactional
    public Order createOrder(String orderCode, Long userId, String customerName, String customerPhone,
                            String address, String orderType, Double totalAmount, Double depositAmount,
                            String note, String productId, Integer quantity, Integer rentDays) {
        return createOrder(orderCode, userId, customerName, customerPhone, address, orderType, totalAmount, depositAmount, note, productId, quantity, rentDays, null, null);
    }

    public Optional<Order> findOrderFlexible(String idOrCode) {
        if (idOrCode == null) return Optional.empty();
        final String search = idOrCode.trim();
        final String cleanId = search.replaceAll("^[#\\s]+", "")
                .replaceAll("(?i)^(ORD|HD-RENT|RNT|BUY)-", "")
                .trim();

        return orderRepository.findAll().stream()
                .filter(o -> {
                    if (String.valueOf(o.getId()).equalsIgnoreCase(cleanId) || String.valueOf(o.getId()).equalsIgnoreCase(search)) return true;
                    if (o.getOrderCode() == null) return false;
                    String code = o.getOrderCode().trim();
                    String codeClean = code.replaceAll("^[#\\s]+", "")
                            .replaceAll("(?i)^(ORD|HD-RENT|RNT|BUY)-", "")
                            .trim();
                    return code.equalsIgnoreCase(search) ||
                           code.equalsIgnoreCase(cleanId) ||
                           codeClean.equalsIgnoreCase(cleanId) ||
                           codeClean.equalsIgnoreCase(search) ||
                           code.replace("#", "").equalsIgnoreCase(search.replace("#", "")) ||
                           code.replace("#", "").equalsIgnoreCase(cleanId);
                })
                .findFirst();
    }

    @Transactional
    public Order requestEarlyReturn(String orderCodeOrId, String reason, String refundMethod, String bankName, String accountNumber, String proofImage, String refundQrImage) {
        if (orderCodeOrId == null) throw new RuntimeException("Thiếu ID đơn hàng!");
        Optional<Order> opt = findOrderFlexible(orderCodeOrId);

        if (opt.isEmpty()) {
            throw new RuntimeException("Không tìm thấy đơn hàng: " + orderCodeOrId);
        }

        Order order = opt.get();
        order.setEarlyReturn(true);
        order.setStatus("WAITING_RETURN");
        order.setReturnReason(reason != null && !reason.trim().isEmpty() ? reason : "Khách yêu cầu trả sớm trước hạn");
        if (refundMethod != null && !refundMethod.trim().isEmpty()) {
            order.setReturnRefundMethod(refundMethod);
        }
        if (bankName != null && !bankName.trim().isEmpty()) {
            order.setReturnBankName(bankName);
        }
        if (accountNumber != null && !accountNumber.trim().isEmpty()) {
            order.setReturnAccountNumber(accountNumber);
        }
        if (proofImage != null && !proofImage.trim().isEmpty()) {
            order.setReturnProofImg(proofImage);
        }
        if (refundQrImage != null && !refundQrImage.trim().isEmpty()) {
            order.setReturnRefundQrImage(refundQrImage);
        }
        return orderRepository.save(order);
    }

    @Transactional
    public Order requestEarlyReturn(String orderCodeOrId, String reason) {
        return requestEarlyReturn(orderCodeOrId, reason, null, null, null, null, null);
    }

    @Transactional
    public Order updateOrderStatus(Long id, String status, Double refundAmount, String note) {
        return updateOrderStatus(id, status, refundAmount, note, null, null);
    }

    @Transactional
    public Order updateOrderStatus(Long id, String status, Double refundAmount, String note, String startDate, String endDate) {
        return updateOrderStatus(id, status, refundAmount, note, startDate, endDate, null);
    }

    @Transactional
    public Order updateOrderStatus(Long id, String status, Double refundAmount, String note, String startDate, String endDate, String paymentStatus) {
        return updateOrderStatus(id, status, refundAmount, note, startDate, endDate, paymentStatus, null);
    }

    @Transactional
    public Order updateOrderStatus(Long id, String status, Double refundAmount, String note, String startDate, String endDate, String paymentStatus, String returnReason) {
        Optional<Order> opt = orderRepository.findById(id);
        if (opt.isEmpty()) {
            throw new RuntimeException("Không tìm thấy đơn hàng ID: " + id);
        }

        Order order = opt.get();
        if (status != null && !status.isEmpty()) {
            order.setStatus(status);
        }
        if (paymentStatus != null && !paymentStatus.isEmpty()) {
            order.setPaymentStatus(paymentStatus);
        }
        if (refundAmount != null) {
            order.setRefundAmount(refundAmount);
        }
        if (returnReason != null && !returnReason.isEmpty()) {
            order.setReturnReason(returnReason);
        }
        if (note != null && !note.isEmpty()) {
            // BẢO VỆ: Nếu note là nội dung nghiệm thu / thu hồi, lưu vào returnReason để không ghi đè tên sản phẩm trong order.note
            if (note.startsWith("Nghiệm thu") || note.startsWith("Thu hồi") || note.toLowerCase().contains("hoàn tiền")) {
                if (order.getReturnReason() == null || order.getReturnReason().isEmpty()) {
                    order.setReturnReason(note);
                }
            } else {
                order.setNote(note);
            }
        }
        if (startDate != null && !startDate.isEmpty()) {
            order.setStartDate(startDate);
        }
        if (endDate != null && !endDate.isEmpty()) {
            order.setEndDate(endDate);
        }

        // Nếu nghiệm thu hoàn tất ('COMPLETED'), nhập lại tồn kho cho sản phẩm
        if ("COMPLETED".equalsIgnoreCase(status)) {
            List<OrderItem> items = orderItemRepository.findAll().stream()
                    .filter(it -> it.getOrder() != null && it.getOrder().getId().equals(order.getId()))
                    .toList();
            for (OrderItem it : items) {
                if (it.getProduct() != null) {
                    Product p = it.getProduct();
                    int qty = it.getQuantity() != null ? it.getQuantity() : 1;
                    p.setStockQuantity((p.getStockQuantity() != null ? p.getStockQuantity() : 0) + qty);
                    p.setStatus("AVAILABLE");
                    productRepository.save(p);
                }
            }
        }

        return orderRepository.save(order);
    }

    @Transactional
    public Order updateOrderStatusByCodeOrId(String idOrCode, String status, Double refundAmount, String note) {
        return updateOrderStatusByCodeOrId(idOrCode, status, refundAmount, note, null, null, null);
    }

    @Transactional
    public Order updateOrderStatusByCodeOrId(String idOrCode, String status, Double refundAmount, String note, String startDate, String endDate) {
        return updateOrderStatusByCodeOrId(idOrCode, status, refundAmount, note, startDate, endDate, null);
    }

    @Transactional
    public Order updateOrderStatusByCodeOrId(String idOrCode, String status, Double refundAmount, String note, String startDate, String endDate, String paymentStatus) {
        return updateOrderStatusByCodeOrId(idOrCode, status, refundAmount, note, startDate, endDate, paymentStatus, null);
    }

    @Transactional
    public Order updateOrderStatusByCodeOrId(String idOrCode, String status, Double refundAmount, String note, String startDate, String endDate, String paymentStatus, String returnReason) {
        if (idOrCode == null) throw new RuntimeException("Thiếu ID đơn hàng!");
        Optional<Order> opt = findOrderFlexible(idOrCode);
        if (opt.isEmpty()) {
            throw new RuntimeException("Không tìm thấy đơn hàng: " + idOrCode);
        }
        return updateOrderStatus(opt.get().getId(), status, refundAmount, note, startDate, endDate, paymentStatus, returnReason);
    }

    @Transactional
    public Order extendRental(String idOrCode, int additionalDays, Double additionalAmount, String paymentMethod, String paymentStatus) {
        if (idOrCode == null) throw new RuntimeException("Thiếu ID đơn hàng!");
        Optional<Order> opt = findOrderFlexible(idOrCode);
        if (opt.isEmpty()) {
            throw new RuntimeException("Không tìm thấy đơn hàng: " + idOrCode);
        }
        Order order = opt.get();

        // 1. Cập nhật số ngày thuê
        int currentRentDays = order.getRentDays() != null ? order.getRentDays() : 0;
        order.setRentDays(currentRentDays + additionalDays);
        int curExtended = order.getExtendedDays() != null ? order.getExtendedDays() : 0;
        order.setExtendedDays(curExtended + additionalDays);

        // 2. Cập nhật tổng tiền thuê
        if (additionalAmount != null && additionalAmount > 0) {
            double currentTotal = order.getTotalAmount() != null ? order.getTotalAmount() : 0.0;
            order.setTotalAmount(currentTotal + additionalAmount);
            double curExtFee = order.getExtensionFee() != null ? order.getExtensionFee() : 0.0;
            order.setExtensionFee(curExtFee + additionalAmount);
        }

        // 3. Cập nhật ngày hết hạn mới (endDate)
        if (order.getEndDate() != null && !order.getEndDate().trim().isEmpty()) {
            try {
                java.time.format.DateTimeFormatter dtf = java.time.format.DateTimeFormatter.ofPattern("dd/MM/yyyy");
                java.time.LocalDate curEnd = java.time.LocalDate.parse(order.getEndDate().trim(), dtf);
                java.time.LocalDate newEnd = curEnd.plusDays(additionalDays);
                order.setEndDate(newEnd.format(dtf));
            } catch (Exception ignored) {}
        }

        // 4. Ghi chú lịch sử gia hạn
        String pMethodText = "CASH".equalsIgnoreCase(paymentMethod) || "TIEN_MAT".equalsIgnoreCase(paymentMethod) ? "Tiền mặt" : "Chuyển khoản (CK)";
        String extNote = "[Gia hạn +" + additionalDays + " ngày - " + pMethodText + "]";
        if (order.getNote() != null && !order.getNote().isEmpty()) {
            order.setNote(order.getNote() + " " + extNote);
        } else {
            order.setNote(extNote);
        }

        if (paymentMethod != null && !paymentMethod.trim().isEmpty()) {
            order.setExtensionPaymentMethod(paymentMethod.trim().toUpperCase());
        }
        if (paymentStatus != null && !paymentStatus.trim().isEmpty()) {
            order.setExtensionPaymentStatus(paymentStatus.trim().toUpperCase());
        } else {
            order.setExtensionPaymentStatus("VIETQR".equalsIgnoreCase(paymentMethod) ? "PAID" : "UNPAID");
        }

        return orderRepository.save(order);
    }

    @Transactional
    public Order updateExtensionPaymentStatus(String idOrCode, String paymentStatus, String paymentMethod) {
        if (idOrCode == null) throw new RuntimeException("Thiếu ID đơn hàng!");
        Optional<Order> opt = findOrderFlexible(idOrCode);
        if (opt.isEmpty()) {
            throw new RuntimeException("Không tìm thấy đơn hàng: " + idOrCode);
        }
        Order order = opt.get();
        order.setExtensionPaymentStatus(paymentStatus != null ? paymentStatus : "PAID");
        if (paymentMethod != null && !paymentMethod.trim().isEmpty()) {
            order.setExtensionPaymentMethod(paymentMethod.trim().toUpperCase());
        }
        return orderRepository.save(order);
    }

    @Transactional
    public Order updateOrderPaymentStatus(String idOrCode, String paymentStatus) {
        return updateOrderPaymentStatus(idOrCode, paymentStatus, null);
    }

    @Transactional
    public Order updateOrderPaymentStatus(String idOrCode, String paymentStatus, String paymentMethod) {
        if (idOrCode == null) throw new RuntimeException("Thiếu ID đơn hàng!");
        Optional<Order> opt = findOrderFlexible(idOrCode);
        if (opt.isEmpty()) {
            throw new RuntimeException("Không tìm thấy đơn hàng: " + idOrCode);
        }
        Order order = opt.get();
        order.setPaymentStatus(paymentStatus != null ? paymentStatus : "PAID");
        if (paymentMethod != null && !paymentMethod.trim().isEmpty()) {
            order.setPaymentMethod(paymentMethod.trim().toUpperCase());
        }
        return orderRepository.save(order);
    }

    @Transactional
    public Order rateOrder(String idOrCode, Double rating, String reviewText, String reviewTags) {
        if (idOrCode == null) throw new RuntimeException("Thiếu ID đơn hàng!");
        Optional<Order> opt = findOrderFlexible(idOrCode);
        if (opt.isEmpty()) {
            throw new RuntimeException("Không tìm thấy đơn hàng: " + idOrCode);
        }
        Order order = opt.get();
        order.setRating(rating != null ? rating : 5.0);
        order.setReviewText(reviewText);
        order.setReviewTags(reviewTags);
        return orderRepository.save(order);
    }
}
