package com.example.demo.model;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "orders")
public class Order {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 30)
    private String orderCode; // Mã đơn hàng: '#ORD-2001', '#ORD-2002'...

    // KHÓA NGOẠI: Đơn hàng thuộc về User (Tài khoản đặt mua/thuê)
    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "user_id")
    private User user;

    @Column(nullable = false, length = 100)
    private String customerName;

    @Column(nullable = false, length = 20)
    private String customerPhone;

    @Column(length = 255)
    private String address;

    @Column(nullable = false, length = 20)
    private String orderType; // 'BUY', 'RENT'

    private Double totalAmount;

    private Double depositAmount;

    private Double refundAmount;

    @Column(nullable = false, length = 30)
    private String status; // 'PENDING', 'DELIVERING', 'ACTIVE_RENTING', 'COMPLETED', 'CANCELLED'

    private Integer rentDays; // Số ngày thuê thiết bị (ví dụ 3, 7, 14, 30 ngày)

    @Column(length = 30)
    private String startDate; // Ngày bắt đầu thuê (vd: '13/10/2026')

    @Column(length = 30)
    private String endDate; // Ngày hết hạn thuê (vd: '20/10/2026')

    private Boolean earlyReturn = false; // Đánh dấu nếu khách yêu cầu thu hồi / trả sớm trước hạn

    @Column(length = 500)
    private String returnReason; // Lý do thu hồi hoặc tình trạng thu hồi

    @Column(length = 500)
    private String note;

    private LocalDateTime createdAt = LocalDateTime.now();

    public Order() {
    }

    public Order(String orderCode, String customerName, String customerPhone, String address, String orderType, Double totalAmount, Double depositAmount, String status) {
        this.orderCode = orderCode;
        this.customerName = customerName;
        this.customerPhone = customerPhone;
        this.address = address;
        this.orderType = orderType;
        this.totalAmount = totalAmount;
        this.depositAmount = depositAmount;
        this.status = status;
        this.createdAt = LocalDateTime.now();
    }

    // Getters and Setters
    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getOrderCode() { return orderCode; }
    public void setOrderCode(String orderCode) { this.orderCode = orderCode; }

    public User getUser() { return user; }
    public void setUser(User user) { this.user = user; }

    public String getCustomerName() { return customerName; }
    public void setCustomerName(String customerName) { this.customerName = customerName; }

    public String getCustomerPhone() { return customerPhone; }
    public void setCustomerPhone(String customerPhone) { this.customerPhone = customerPhone; }

    public String getAddress() { return address; }
    public void setAddress(String address) { this.address = address; }

    public String getOrderType() { return orderType; }
    public void setOrderType(String orderType) { this.orderType = orderType; }

    public Double getTotalAmount() { return totalAmount; }
    public void setTotalAmount(Double totalAmount) { this.totalAmount = totalAmount; }

    public Double getDepositAmount() { return depositAmount; }
    public void setDepositAmount(Double depositAmount) { this.depositAmount = depositAmount; }

    public Double getRefundAmount() { return refundAmount; }
    public void setRefundAmount(Double refundAmount) { this.refundAmount = refundAmount; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    public String getNote() { return note; }
    public void setNote(String note) { this.note = note; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }

    public Integer getRentDays() { return rentDays; }
    public void setRentDays(Integer rentDays) { this.rentDays = rentDays; }

    public String getStartDate() { return startDate; }
    public void setStartDate(String startDate) { this.startDate = startDate; }

    public String getEndDate() { return endDate; }
    public void setEndDate(String endDate) { this.endDate = endDate; }

    public Boolean getEarlyReturn() { return earlyReturn; }
    public void setEarlyReturn(Boolean earlyReturn) { this.earlyReturn = earlyReturn; }

    public String getReturnReason() { return returnReason; }
    public void setReturnReason(String returnReason) { this.returnReason = returnReason; }
}
