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

    @Transactional
    public Order requestEarlyReturn(String orderCodeOrId, String reason) {
        if (orderCodeOrId == null) throw new RuntimeException("Thiếu ID đơn hàng!");
        final String search = orderCodeOrId.trim();
        final String cleanId = search.replace("#", "").replace("ORD-", "").replace("HD-RENT-", "").trim();

        Optional<Order> opt = orderRepository.findAll().stream()
                .filter(o -> (o.getOrderCode() != null && o.getOrderCode().equalsIgnoreCase(search)) ||
                             (o.getOrderCode() != null && o.getOrderCode().replace("#", "").equalsIgnoreCase(cleanId)) ||
                             String.valueOf(o.getId()).equalsIgnoreCase(cleanId) ||
                             String.valueOf(o.getId()).equalsIgnoreCase(search))
                .findFirst();

        if (opt.isEmpty()) {
            throw new RuntimeException("Không tìm thấy đơn hàng: " + orderCodeOrId);
        }

        Order order = opt.get();
        order.setEarlyReturn(true);
        order.setStatus("WAITING_RETURN");
        order.setReturnReason(reason != null && !reason.trim().isEmpty() ? reason : "Khách yêu cầu trả sớm trước hạn");
        return orderRepository.save(order);
    }

    @Transactional
    public Order updateOrderStatus(Long id, String status, Double refundAmount, String note) {
        Optional<Order> opt = orderRepository.findById(id);
        if (opt.isEmpty()) {
            throw new RuntimeException("Không tìm thấy đơn hàng ID: " + id);
        }

        Order order = opt.get();
        if (status != null && !status.isEmpty()) {
            order.setStatus(status);
        }
        if (refundAmount != null) {
            order.setRefundAmount(refundAmount);
        }
        if (note != null) {
            order.setNote(note);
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
        if (idOrCode == null) throw new RuntimeException("Thiếu ID đơn hàng!");
        final String search = idOrCode.trim();
        final String cleanId = search.replace("#", "").replace("ORD-", "").replace("HD-RENT-", "").trim();

        Optional<Order> opt = orderRepository.findAll().stream()
                .filter(o -> String.valueOf(o.getId()).equalsIgnoreCase(cleanId) ||
                             String.valueOf(o.getId()).equalsIgnoreCase(search) ||
                             (o.getOrderCode() != null && o.getOrderCode().equalsIgnoreCase(search)) ||
                             (o.getOrderCode() != null && o.getOrderCode().replace("#", "").equalsIgnoreCase(cleanId)))
                .findFirst();
        if (opt.isEmpty()) {
            throw new RuntimeException("Không tìm thấy đơn hàng: " + idOrCode);
        }
        return updateOrderStatus(opt.get().getId(), status, refundAmount, note);
    }
}
