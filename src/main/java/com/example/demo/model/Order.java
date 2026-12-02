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

    @Lob
    @Column(columnDefinition = "NVARCHAR(MAX)")
    private String returnProofImg; // Ảnh bằng chứng khách tải lên khi yêu cầu thu hồi/đổi trả

    @Column(length = 30)
    private String returnRefundMethod; // 'CASH', 'BANK', 'QR'

    @Column(length = 100)
    private String returnBankName;

    @Column(length = 50)
    private String returnAccountNumber;

    @Lob
    @Column(columnDefinition = "NVARCHAR(MAX)")
    private String returnRefundQrImage; // Ảnh mã VietQR khách tải lên để nhận tiền hoàn

    @Column(length = 500)
    private String note;

    @Column(length = 30)
    private String paymentMethod = "COD"; // 'VIETQR', 'COD', 'BANK_TRANSFER'

    @Column(length = 30)
    private String paymentStatus = "UNPAID"; // 'PAID', 'UNPAID'

    private Integer extendedDays = 0; // Số ngày được gia hạn thêm

    private Double extensionFee = 0.0; // Tiền cước phí gia hạn phát sinh thêm

    @Column(length = 30)
    private String extensionPaymentMethod; // 'VIETQR', 'CASH'

    @Column(length = 30)
    private String extensionPaymentStatus; // 'PAID', 'UNPAID'

    private Double rating;

    @Column(length = 1000, columnDefinition = "NVARCHAR(1000)")
    private String reviewText;

    @Column(length = 500, columnDefinition = "NVARCHAR(500)")
    private String reviewTags;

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

    public String getReturnProofImg() { return returnProofImg; }
    public void setReturnProofImg(String returnProofImg) { this.returnProofImg = returnProofImg; }

    public String getReturnRefundMethod() { return returnRefundMethod; }
    public void setReturnRefundMethod(String returnRefundMethod) { this.returnRefundMethod = returnRefundMethod; }

    public String getReturnBankName() { return returnBankName; }
    public void setReturnBankName(String returnBankName) { this.returnBankName = returnBankName; }

    public String getReturnAccountNumber() { return returnAccountNumber; }
    public void setReturnAccountNumber(String returnAccountNumber) { this.returnAccountNumber = returnAccountNumber; }

    public String getReturnRefundQrImage() { return returnRefundQrImage; }
    public void setReturnRefundQrImage(String returnRefundQrImage) { this.returnRefundQrImage = returnRefundQrImage; }

    public Double getRating() { return rating; }
    public void setRating(Double rating) { this.rating = rating; }

    public String getReviewText() { return reviewText; }
    public void setReviewText(String reviewText) { this.reviewText = reviewText; }

    public String getReviewTags() { return reviewTags; }
    public void setReviewTags(String reviewTags) { this.reviewTags = reviewTags; }

    public String getPaymentMethod() { return paymentMethod; }
    public void setPaymentMethod(String paymentMethod) { this.paymentMethod = paymentMethod; }

    public String getPaymentStatus() { return paymentStatus; }
    public void setPaymentStatus(String paymentStatus) { this.paymentStatus = paymentStatus; }

    public Integer getExtendedDays() { return extendedDays; }
    public void setExtendedDays(Integer extendedDays) { this.extendedDays = extendedDays; }

    public Double getExtensionFee() { return extensionFee; }
    public void setExtensionFee(Double extensionFee) { this.extensionFee = extensionFee; }

    public String getExtensionPaymentMethod() { return extensionPaymentMethod; }
    public void setExtensionPaymentMethod(String extensionPaymentMethod) { this.extensionPaymentMethod = extensionPaymentMethod; }

    public String getExtensionPaymentStatus() { return extensionPaymentStatus; }
    public void setExtensionPaymentStatus(String extensionPaymentStatus) { this.extensionPaymentStatus = extensionPaymentStatus; }
}
