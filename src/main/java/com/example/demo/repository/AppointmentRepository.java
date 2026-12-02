package com.example.demo.repository;

import com.example.demo.model.Appointment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface AppointmentRepository extends JpaRepository<Appointment, Long> {

    Optional<Appointment> findByCode(String code);

    List<Appointment> findAllByCode(String code);

    List<Appointment> findByNurseIdAndAppointmentDate(String nurseId, String appointmentDate);

    List<Appointment> findByNurseId(String nurseId);

    List<Appointment> findByAppointmentDate(String appointmentDate);

    List<Appointment> findByUserId(Long userId);

    boolean existsByNurseIdAndAppointmentDateAndTimeSlot(String nurseId, String appointmentDate, String timeSlot);

    List<Appointment> findByStatusOrderByIdAsc(String status);

    List<Appointment> findByNurseIdAndStatusOrderByIdAsc(String nurseId, String status);
}
