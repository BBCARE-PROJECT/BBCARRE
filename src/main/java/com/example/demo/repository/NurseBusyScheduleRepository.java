package com.example.demo.repository;

import com.example.demo.model.NurseBusySchedule;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface NurseBusyScheduleRepository extends JpaRepository<NurseBusySchedule, Long> {
    List<NurseBusySchedule> findByNurseId(String nurseId);
    List<NurseBusySchedule> findByNurseIdAndDayOfWeek(String nurseId, Integer dayOfWeek);
}

