package com.example.demo.controller;

import com.example.demo.model.MedicalService;
import com.example.demo.service.MedicalServiceService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/services")
@CrossOrigin(origins = "*")
public class MedicalServiceApiController {

    @Autowired
    private MedicalServiceService medicalServiceService;

    @GetMapping
    public List<MedicalService> getAllServices() {
        return medicalServiceService.getAllActiveServices();
    }

    @GetMapping("/{id}")
    public ResponseEntity<?> getServiceById(@PathVariable String id) {
        return medicalServiceService.getServiceById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping
    public ResponseEntity<?> saveService(@RequestBody MedicalService service) {
        MedicalService saved = medicalServiceService.saveOrUpdate(service);
        return ResponseEntity.ok(saved);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteService(@PathVariable String id) {
        medicalServiceService.deleteService(id);
        return ResponseEntity.ok().build();
    }
}
