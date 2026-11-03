package com.example.demo.service;

import com.example.demo.model.Complaint;
import com.example.demo.repository.ComplaintRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Optional;

@Service
public class ComplaintService {

    @Autowired
    private ComplaintRepository complaintRepository;

    public Complaint createComplaint(Long appointmentId, String appointmentCode, String customerName, String customerPhone, String nurseId, String nurseName, String complaintType, String content) {
        Complaint c = new Complaint(appointmentId, appointmentCode, customerName, customerPhone, nurseId, nurseName, complaintType, content);
        return complaintRepository.save(c);
    }

    public List<Complaint> getAllComplaints() {
        return complaintRepository.findAllByOrderByCreatedAtDesc();
    }

    public List<Complaint> getComplaintsByNurse(String nurseId) {
        return complaintRepository.findByNurseIdOrderByCreatedAtDesc(nurseId);
    }

    public List<Complaint> getComplaintsByCustomer(String customerPhone) {
        return complaintRepository.findByCustomerPhoneOrderByCreatedAtDesc(customerPhone);
    }

    public Complaint resolveComplaint(Long id, String staffNote, String status) {
        Optional<Complaint> opt = complaintRepository.findById(id);
        if (opt.isEmpty()) {
            throw new RuntimeException("Không tìm thấy khiếu nại #" + id);
        }
        Complaint c = opt.get();
        if (staffNote != null) c.setStaffNote(staffNote);
        c.setStatus(status != null ? status : "RESOLVED");
        c.setResolvedAt(LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss")));
        return complaintRepository.save(c);
    }

    public Complaint addNurseNote(Long id, String nurseNote) {
        Optional<Complaint> opt = complaintRepository.findById(id);
        if (opt.isEmpty()) {
            throw new RuntimeException("Không tìm thấy khiếu nại #" + id);
        }
        Complaint c = opt.get();
        c.setNurseNote(nurseNote);
        return complaintRepository.save(c);
    }
}
