package com.example.demo.repository;

import com.example.demo.model.MedicalService;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface MedicalServiceRepository extends JpaRepository<MedicalService, String> {
    List<MedicalService> findByActiveTrue();
    List<MedicalService> findByCategoryAndActiveTrue(String category);
}
