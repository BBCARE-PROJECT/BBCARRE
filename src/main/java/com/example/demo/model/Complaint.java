package com.example.demo.model;

import jakarta.persistence.*;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;

@Entity
@Table(name = "complaints")
public class Complaint {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private Long appointmentId;

    @Column(nullable = false, length = 30)
    private String appointmentCode;

    @Column(nullable = false, length = 100)
    private String customerName;

    @Column(nullable = false, length = 20)
    private String customerPhone;

    @Column(nullable = false, length = 50)
    private String nurseId;

    @Column(nullable = false, length = 100)
    private String nurseName;

    @Column(nullable = false, length = 50)
    private String complaintType; // 'NURSE_ABSENT' (Điều dưỡng vắng mặt), 'LATE' (Đến muộn), 'ATTITUDE', 'QUALITY', 'OTHER'

    @Column(nullable = false, length = 2000)
    private String content;

    @Column(nullable = false, length = 30)
    private String status; // 'PENDING' (Chờ xử lý), 'PROCESSING' (Đang xử lý), 'RESOLVED' (Đã giải quyết)

    @Column(length = 1000)
    private String staffNote;

    @Column(length = 1000)
    private String nurseNote;

    @Column(nullable = false, length = 30)
    private String createdAt;

    @Column(length = 30)
    private String resolvedAt;

    public Complaint() {
        this.status = "PENDING";
        this.createdAt = LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss"));
    }

    public Complaint(Long appointmentId, String appointmentCode, String customerName, String customerPhone, String nurseId, String nurseName, String complaintType, String content) {
        this();
        this.appointmentId = appointmentId;
        this.appointmentCode = appointmentCode;
        this.customerName = customerName;
        this.customerPhone = customerPhone;
        this.nurseId = nurseId;
        this.nurseName = nurseName;
        this.complaintType = complaintType;
        this.content = content;
    }

    // Getters and Setters
    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public Long getAppointmentId() { return appointmentId; }
    public void setAppointmentId(Long appointmentId) { this.appointmentId = appointmentId; }

    public String getAppointmentCode() { return appointmentCode; }
    public void setAppointmentCode(String appointmentCode) { this.appointmentCode = appointmentCode; }

    public String getCustomerName() { return customerName; }
    public void setCustomerName(String customerName) { this.customerName = customerName; }

    public String getCustomerPhone() { return customerPhone; }
    public void setCustomerPhone(String customerPhone) { this.customerPhone = customerPhone; }

    public String getNurseId() { return nurseId; }
    public void setNurseId(String nurseId) { this.nurseId = nurseId; }

    public String getNurseName() { return nurseName; }
    public void setNurseName(String nurseName) { this.nurseName = nurseName; }

    public String getComplaintType() { return complaintType; }
    public void setComplaintType(String complaintType) { this.complaintType = complaintType; }

    public String getContent() { return content; }
    public void setContent(String content) { this.content = content; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    public String getStaffNote() { return staffNote; }
    public void setStaffNote(String staffNote) { this.staffNote = staffNote; }

    public String getNurseNote() { return nurseNote; }
    public void setNurseNote(String nurseNote) { this.nurseNote = nurseNote; }

    public String getCreatedAt() { return createdAt; }
    public void setCreatedAt(String createdAt) { this.createdAt = createdAt; }

    public String getResolvedAt() { return resolvedAt; }
    public void setResolvedAt(String resolvedAt) { this.resolvedAt = resolvedAt; }
}
