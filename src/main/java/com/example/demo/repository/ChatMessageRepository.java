package com.example.demo.repository;

import com.example.demo.model.ChatMessage;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ChatMessageRepository extends JpaRepository<ChatMessage, Long> {

    List<ChatMessage> findByNurseIdAndCustomerPhoneOrderByCreatedAtAsc(String nurseId, String customerPhone);

    List<ChatMessage> findByNurseIdOrderByCreatedAtDesc(String nurseId);

    List<ChatMessage> findByCustomerPhoneOrderByCreatedAtDesc(String customerPhone);

    List<ChatMessage> findByAppointmentIdOrderByCreatedAtAsc(Long appointmentId);
}
