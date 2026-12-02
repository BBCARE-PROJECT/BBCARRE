package com.example.demo.service;

import com.example.demo.model.ChatMessage;
import com.example.demo.repository.ChatMessageRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class ChatMessageService {

    @Autowired
    private ChatMessageRepository chatMessageRepository;

    public List<ChatMessage> getMessages(String nurseId, String customerPhone) {
        String clean = customerPhone != null ? customerPhone.replaceAll("\\D", "") : "";
        List<ChatMessage> list = chatMessageRepository.findByNurseIdAndCustomerPhoneOrderByCreatedAtAsc(nurseId, clean);
        if (list.isEmpty() && customerPhone != null && !customerPhone.equals(clean)) {
            List<ChatMessage> rawList = chatMessageRepository.findByNurseIdAndCustomerPhoneOrderByCreatedAtAsc(nurseId, customerPhone);
            if (!rawList.isEmpty()) return rawList;
        }
        return list;
    }

    public List<ChatMessage> getMessagesByAppointment(Long appointmentId) {
        return chatMessageRepository.findByAppointmentIdOrderByCreatedAtAsc(appointmentId);
    }

    public ChatMessage sendMessage(String senderType, String senderName, String senderPhone, String nurseId, String customerPhone, String message, String messageType, String schedulePayload, Long appointmentId) {
        String clean = customerPhone != null ? customerPhone.replaceAll("\\D", "") : "";
        ChatMessage msg = new ChatMessage(senderType, senderName, senderPhone, nurseId, clean, message, messageType != null ? messageType : "TEXT");
        if (schedulePayload != null && !schedulePayload.trim().isEmpty()) {
            msg.setSchedulePayload(schedulePayload);
        }
        if (appointmentId != null) {
            msg.setAppointmentId(appointmentId);
        }
        return chatMessageRepository.save(msg);
    }

    public List<ChatMessage> getNurseConversations(String nurseId) {
        return chatMessageRepository.findByNurseIdOrderByCreatedAtDesc(nurseId);
    }
}
