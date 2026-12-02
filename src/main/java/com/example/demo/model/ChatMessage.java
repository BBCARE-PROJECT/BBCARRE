package com.example.demo.model;

import jakarta.persistence.*;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;

@Entity
@Table(name = "chat_messages")
public class ChatMessage {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 20)
    private String senderType; // 'CUSTOMER', 'NURSE', 'STAFF', 'SYSTEM'

    @Column(nullable = false, length = 100)
    private String senderName;

    @Column(length = 20)
    private String senderPhone;

    @Column(nullable = false, length = 50)
    private String nurseId; // ID của điều dưỡng trong cuộc trò chuyện (ví dụ: 'hong', 'minh')

    @Column(nullable = false, length = 30)
    private String customerPhone; // SĐT khách hàng định danh cuộc trò chuyện

    private Long appointmentId; // ID lịch hẹn (nếu đã tạo ca)

    @Column(columnDefinition = "NVARCHAR(MAX)", nullable = false)
    private String message;

    @Column(nullable = false, length = 30)
    private String messageType; // 'TEXT', 'SYSTEM_PROPOSAL', 'OFFICIAL_SCHEDULE'

    @Column(columnDefinition = "NVARCHAR(MAX)")
    private String schedulePayload; // Dữ liệu lịch hẹn dạng JSON (nếu là OFFICIAL_SCHEDULE)

    @Column(nullable = false, length = 30)
    private String createdAt;

    private Boolean isRead = false;

    public ChatMessage() {
        this.createdAt = LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss"));
    }

    public ChatMessage(String senderType, String senderName, String senderPhone, String nurseId, String customerPhone, String message, String messageType) {
        this();
        this.senderType = senderType;
        this.senderName = senderName;
        this.senderPhone = senderPhone;
        this.nurseId = nurseId;
        this.customerPhone = customerPhone;
        this.message = message;
        this.messageType = messageType;
    }

    // Getters and Setters
    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getSenderType() { return senderType; }
    public void setSenderType(String senderType) { this.senderType = senderType; }

    public String getSenderName() { return senderName; }
    public void setSenderName(String senderName) { this.senderName = senderName; }

    public String getSenderPhone() { return senderPhone; }
    public void setSenderPhone(String senderPhone) { this.senderPhone = senderPhone; }

    public String getNurseId() { return nurseId; }
    public void setNurseId(String nurseId) { this.nurseId = nurseId; }

    public String getCustomerPhone() { return customerPhone; }
    public void setCustomerPhone(String customerPhone) { this.customerPhone = customerPhone; }

    public Long getAppointmentId() { return appointmentId; }
    public void setAppointmentId(Long appointmentId) { this.appointmentId = appointmentId; }

    public String getMessage() { return message; }
    public void setMessage(String message) { this.message = message; }

    public String getMessageType() { return messageType; }
    public void setMessageType(String messageType) { this.messageType = messageType; }

    public String getSchedulePayload() { return schedulePayload; }
    public void setSchedulePayload(String schedulePayload) { this.schedulePayload = schedulePayload; }

    public String getCreatedAt() { return createdAt; }
    public void setCreatedAt(String createdAt) { this.createdAt = createdAt; }

    public Boolean getIsRead() { return isRead; }
    public void setIsRead(Boolean isRead) { this.isRead = isRead; }
}
