package com.example.demo.model;

import jakarta.persistence.*;

@Entity
@Table(name = "reviews")
public class Review {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, columnDefinition = "NVARCHAR(150)")
    private String customerName; // "Bác Nguyễn Văn An", "Chị Lê Thị Thu Hà"

    @Column(columnDefinition = "NVARCHAR(200)")
    private String patientRole; // "Người nhà bệnh nhân tai biến", "Gia đình cụ 85 tuổi"

    @Column(columnDefinition = "NVARCHAR(200)")
    private String serviceName; // "Theo dõi sinh hiệu & Thở Oxy tại nhà"

    @Column(columnDefinition = "NVARCHAR(150)")
    private String nurseName; // "ĐD. Nguyễn Thị Ánh Hồng"

    @Column(length = 50)
    private String nurseId; // "hong", "minh"

    private Double rating; // 5.0, 4.8...

    @Column(columnDefinition = "NVARCHAR(MAX)")
    private String comment; // Nội dung nhận xét

    @Column(length = 500)
    private String avatar; // Ảnh đại diện khách hàng

    @Column(length = 50)
    private String reviewDate; // "10/10/2026"

    private Boolean verified = true; // Đã kiểm chứng sau ca

    public Review() {
    }

    public Review(String customerName, String patientRole, String serviceName, String nurseName, String nurseId, Double rating, String comment, String avatar, String reviewDate, Boolean verified) {
        this.customerName = customerName;
        this.patientRole = patientRole;
        this.serviceName = serviceName;
        this.nurseName = nurseName;
        this.nurseId = nurseId;
        this.rating = rating;
        this.comment = comment;
        this.avatar = avatar;
        this.reviewDate = reviewDate;
        this.verified = verified;
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getCustomerName() {
        return customerName;
    }

    public void setCustomerName(String customerName) {
        this.customerName = customerName;
    }

    public String getPatientRole() {
        return patientRole;
    }

    public void setPatientRole(String patientRole) {
        this.patientRole = patientRole;
    }

    public String getServiceName() {
        return serviceName;
    }

    public void setServiceName(String serviceName) {
        this.serviceName = serviceName;
    }

    public String getNurseName() {
        return nurseName;
    }

    public void setNurseName(String nurseName) {
        this.nurseName = nurseName;
    }

    public String getNurseId() {
        return nurseId;
    }

    public void setNurseId(String nurseId) {
        this.nurseId = nurseId;
    }

    public Double getRating() {
        return rating;
    }

    public void setRating(Double rating) {
        this.rating = rating;
    }

    public String getComment() {
        return comment;
    }

    public void setComment(String comment) {
        this.comment = comment;
    }

    public String getAvatar() {
        return avatar;
    }

    public void setAvatar(String avatar) {
        this.avatar = avatar;
    }

    public String getReviewDate() {
        return reviewDate;
    }

    public void setReviewDate(String reviewDate) {
        this.reviewDate = reviewDate;
    }

    public Boolean getVerified() {
        return verified;
    }

    public void setVerified(Boolean verified) {
        this.verified = verified;
    }
}
