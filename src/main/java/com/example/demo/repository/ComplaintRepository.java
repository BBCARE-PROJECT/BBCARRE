package com.example.demo.repository;

import com.example.demo.model.Complaint;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ComplaintRepository extends JpaRepository<Complaint, Long> {

    List<Complaint> findByNurseIdOrderByCreatedAtDesc(String nurseId);

    List<Complaint> findByCustomerPhoneOrderByCreatedAtDesc(String customerPhone);

    List<Complaint> findByAppointmentId(Long appointmentId);

    List<Complaint> findAllByOrderByCreatedAtDesc();
}
