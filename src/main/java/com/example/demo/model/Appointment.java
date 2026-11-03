package com.example.demo.model;

import jakarta.persistence.*;

@Entity
@Table(name = "appointments")
public class Appointment {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 30)
    private String code; // Mã ca: '#BK-8821', '#BK-8819', '#APP-1805'...

    @Column(nullable = false, length = 100)
    private String patientName;

    @Column(length = 20)
    private String patientAge;

    @Column(length = 50)
    private String mobility; // 'WALK', 'WHEELCHAIR', 'BEDRIDDEN', 'VENTILATOR'

    @Column(length = 100)
    private String contactPerson;

    @Column(length = 20)
    private String patientPhone;

    @Column(length = 255)
    private String patientAddress;

    @Column(length = 150)
    private String serviceName;

    // KHÓA NGOẠI: Ca trực thuộc về User (Khách hàng đặt)
    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "user_id")
    private User user;

    // KHÓA NGOẠI: Ca hẹn thuộc về Điều dưỡng phụ trách
    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "nurse_id")
    private Nurse nurse;

    @Column(nullable = false, length = 20)
    private String appointmentDate; // '2026-10-12'

    @Column(nullable = false, length = 50)
    private String timeSlot; // '08:00 - 10:30 (Sáng)'

    @Column(nullable = false, length = 30)
    private String status; // 'pending_chat', 'confirmed', 'completed', 'shift_ended', 'cancelled'

    @Column(length = 500)
    private String reason;

    private Double price; // Tổng số tiền

    private Double pricePerShift; // Đơn giá mỗi buổi trực (thanh toán cuối ca)

    private Integer shiftCount; // Số lượng buổi trực

    @Column(length = 2000)
    private String scheduleDaysJson; // Chi tiết từng ngày trực trong gói

    // Đánh giá sau khi hoàn thành ca
    private Double rating;

    @Column(length = 500)
    private String review;

    @Column(length = 30)
    private String reviewDate;

    @Column(length = 30)
    private String createdAt;

    @PrePersist
    public void prePersist() {
        if (this.createdAt == null) {
            this.createdAt = java.time.LocalDateTime.now().format(java.time.format.DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss"));
        }
    }

    // CÁC TRƯỜNG KẾT QUẢ KHÁM (Hồ sơ ca trực EHR)
    @Column(length = 50)
    private String bloodPressure;

    @Column(length = 30)
    private String spo2;

    @Column(length = 30)
    private String heartRate;

    @Column(length = 500)
    private String nurseNotes;

    // CÁC TRƯỜNG XỬ LÝ HỦY CA
    @Column(length = 500, columnDefinition = "NVARCHAR(500)")
    private String nurseCancelReason;

    @Column(length = 500, columnDefinition = "NVARCHAR(500)")
    private String staffCancelNote;

    // CÁC TRƯỜNG HOÀN TIỀN 70% KHI HỦY CA
    private Double refundAmount;

    @Column(length = 150, columnDefinition = "NVARCHAR(150)")
    private String refundBankName;

    @Column(length = 100, columnDefinition = "NVARCHAR(100)")
    private String refundAccountNumber;

    @Column(length = 150, columnDefinition = "NVARCHAR(150)")
    private String refundAccountHolder;

    @Lob
    @Column(columnDefinition = "NVARCHAR(MAX)")
    private String refundQrImage;

    @Column(length = 30)
    private String refundStatus;

    @Column(length = 30)
    private String refundedAt;

    @Column(length = 500, columnDefinition = "NVARCHAR(500)")
    private String refundNote;

    public Appointment() {
    }

    public Appointment(String code, String patientName, String patientPhone, String patientAddress, String serviceName, Nurse nurse, String appointmentDate, String timeSlot, String status, String reason, Double price) {
        this.code = code;
        this.patientName = patientName;
        this.patientPhone = patientPhone;
        this.patientAddress = patientAddress;
        this.serviceName = serviceName;
        this.nurse = nurse;
        this.appointmentDate = appointmentDate;
        this.timeSlot = timeSlot;
        this.status = status;
        this.reason = reason;
        this.price = price;
    }

    // Getters and Setters
    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getCode() { return code; }
    public void setCode(String code) { this.code = code; }

    public String getPatientName() { return patientName; }
    public void setPatientName(String patientName) { this.patientName = patientName; }

    public String getPatientAge() { return patientAge; }
    public void setPatientAge(String patientAge) { this.patientAge = patientAge; }

    public String getMobility() { return mobility; }
    public void setMobility(String mobility) { this.mobility = mobility; }

    public String getContactPerson() { return contactPerson; }
    public void setContactPerson(String contactPerson) { this.contactPerson = contactPerson; }

    public String getPatientPhone() { return patientPhone; }
    public void setPatientPhone(String patientPhone) { this.patientPhone = patientPhone; }

    public String getPatientAddress() { return patientAddress; }
    public void setPatientAddress(String patientAddress) { this.patientAddress = patientAddress; }

    public String getServiceName() { return serviceName; }
    public void setServiceName(String serviceName) { this.serviceName = serviceName; }

    public User getUser() { return user; }
    public void setUser(User user) { this.user = user; }

    public Nurse getNurse() { return nurse; }
    public void setNurse(Nurse nurse) { this.nurse = nurse; }

    public String getAppointmentDate() { return appointmentDate; }
    public void setAppointmentDate(String appointmentDate) { this.appointmentDate = appointmentDate; }

    public String getTimeSlot() { return timeSlot; }
    public void setTimeSlot(String timeSlot) { this.timeSlot = timeSlot; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    public String getReason() { return reason; }
    public void setReason(String reason) { this.reason = reason; }

    public Double getPrice() { return price; }
    public void setPrice(Double price) { this.price = price; }

    public Double getPricePerShift() { return pricePerShift; }
    public void setPricePerShift(Double pricePerShift) { this.pricePerShift = pricePerShift; }

    public Integer getShiftCount() { return shiftCount; }
    public void setShiftCount(Integer shiftCount) { this.shiftCount = shiftCount; }

    public String getScheduleDaysJson() { return scheduleDaysJson; }
    public void setScheduleDaysJson(String scheduleDaysJson) { this.scheduleDaysJson = scheduleDaysJson; }

    public Double getRating() { return rating; }
    public void setRating(Double rating) { this.rating = rating; }

    public String getReview() { return review; }
    public void setReview(String review) { this.review = review; }

    public String getCreatedAt() { return createdAt; }
    public void setCreatedAt(String createdAt) { this.createdAt = createdAt; }

    public String getReviewDate() { return reviewDate; }
    public void setReviewDate(String reviewDate) { this.reviewDate = reviewDate; }

    public String getBloodPressure() { return bloodPressure; }
    public void setBloodPressure(String bloodPressure) { this.bloodPressure = bloodPressure; }

    public String getSpo2() { return spo2; }
    public void setSpo2(String spo2) { this.spo2 = spo2; }

    public String getHeartRate() { return heartRate; }
    public void setHeartRate(String heartRate) { this.heartRate = heartRate; }

    public String getNurseNotes() { return nurseNotes; }
    public void setNurseNotes(String nurseNotes) { this.nurseNotes = nurseNotes; }

    public String getNurseCancelReason() { return nurseCancelReason; }
    public void setNurseCancelReason(String nurseCancelReason) { this.nurseCancelReason = nurseCancelReason; }

    public String getStaffCancelNote() { return staffCancelNote; }
    public void setStaffCancelNote(String staffCancelNote) { this.staffCancelNote = staffCancelNote; }

    public Double getRefundAmount() { return refundAmount; }
    public void setRefundAmount(Double refundAmount) { this.refundAmount = refundAmount; }

    public String getRefundBankName() { return refundBankName; }
    public void setRefundBankName(String refundBankName) { this.refundBankName = refundBankName; }

    public String getRefundAccountNumber() { return refundAccountNumber; }
    public void setRefundAccountNumber(String refundAccountNumber) { this.refundAccountNumber = refundAccountNumber; }

    public String getRefundAccountHolder() { return refundAccountHolder; }
    public void setRefundAccountHolder(String refundAccountHolder) { this.refundAccountHolder = refundAccountHolder; }

    public String getRefundQrImage() { return refundQrImage; }
    public void setRefundQrImage(String refundQrImage) { this.refundQrImage = refundQrImage; }

    public String getRefundStatus() { return refundStatus; }
    public void setRefundStatus(String refundStatus) { this.refundStatus = refundStatus; }

    public String getRefundedAt() { return refundedAt; }
    public void setRefundedAt(String refundedAt) { this.refundedAt = refundedAt; }

    public String getRefundNote() { return refundNote; }
    public void setRefundNote(String refundNote) { this.refundNote = refundNote; }
}

