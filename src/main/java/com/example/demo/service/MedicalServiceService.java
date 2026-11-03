package com.example.demo.service;

import com.example.demo.model.MedicalService;
import com.example.demo.repository.MedicalServiceRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;

@Service
public class MedicalServiceService {

    @Autowired
    private MedicalServiceRepository serviceRepository;

    public List<MedicalService> getAllActiveServices() {
        return serviceRepository.findByActiveTrue();
    }

    public List<MedicalService> getServicesByCategory(String category) {
        return serviceRepository.findByCategoryAndActiveTrue(category);
    }

    public Optional<MedicalService> getServiceById(String id) {
        return serviceRepository.findById(id);
    }

    public MedicalService saveOrUpdate(MedicalService service) {
        if (service.getId() != null) {
            Optional<MedicalService> existing = serviceRepository.findById(service.getId());
            if (existing.isPresent()) {
                MedicalService target = existing.get();
                if (service.getTitle() != null) target.setTitle(service.getTitle());
                if (service.getBannerTitle() != null) target.setBannerTitle(service.getBannerTitle());
                if (service.getIcon() != null) target.setIcon(service.getIcon());
                if (service.getPrice() != null) target.setPrice(service.getPrice());
                if (service.getHourlyRate() != null) target.setHourlyRate(service.getHourlyRate());
                if (service.getShortDesc() != null) target.setShortDesc(service.getShortDesc());
                if (service.getContent() != null) target.setContent(service.getContent());
                if (service.getCategory() != null) target.setCategory(service.getCategory());
                if (service.getActive() != null) target.setActive(service.getActive());
                return serviceRepository.save(target);
            }
        }
        return serviceRepository.save(service);
    }

    public void deleteService(String id) {
        serviceRepository.deleteById(id);
    }
}
