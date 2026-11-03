package com.example.demo.model;

import jakarta.persistence.*;

@Entity
@Table(name = "nurse_busy_schedules")
public class NurseBusySchedule {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "nurse_id", nullable = false, length = 50)
    private String nurseId;

    // 2 = Thứ 2, 3 = Thứ 3, 4 = Thứ 4, 5 = Thứ 5, 6 = Thứ 6, 7 = Thứ 7, 8 = Chủ Nhật
    @Column(name = "day_of_week", nullable = false)
    private Integer dayOfWeek;

    // ALL_SHIFT (Cả buổi) hoặc TIME_RANGE (Khoảng giờ từ X đến Y)
    @Column(name = "busy_type", nullable = false, length = 30)
    private String busyType;

    // MORNING (Sáng 07:00-12:00), AFTERNOON (Chiều 13:00-18:00), EVENING (Tối 18:00-23:00), NIGHT (Khuya 00:00-05:00)
    @Column(name = "shift_slot", length = 30)
    private String shiftSlot;

    @Column(name = "start_time", length = 15)
    private String startTime;

    @Column(name = "end_time", length = 15)
    private String endTime;

    @Column(name = "note", columnDefinition = "NVARCHAR(255)")
    private String note;

    public NurseBusySchedule() {}

    public NurseBusySchedule(String nurseId, Integer dayOfWeek, String busyType, String shiftSlot, String startTime, String endTime, String note) {
        this.nurseId = nurseId;
        this.dayOfWeek = dayOfWeek;
        this.busyType = busyType;
        this.shiftSlot = shiftSlot;
        this.startTime = startTime;
        this.endTime = endTime;
        this.note = note;
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getNurseId() { return nurseId; }
    public void setNurseId(String nurseId) { this.nurseId = nurseId; }

    public Integer getDayOfWeek() { return dayOfWeek; }
    public void setDayOfWeek(Integer dayOfWeek) { this.dayOfWeek = dayOfWeek; }

    public String getBusyType() { return busyType; }
    public void setBusyType(String busyType) { this.busyType = busyType; }

    public String getShiftSlot() { return shiftSlot; }
    public void setShiftSlot(String shiftSlot) { this.shiftSlot = shiftSlot; }

    public String getStartTime() { return startTime; }
    public void setStartTime(String startTime) { this.startTime = startTime; }

    public String getEndTime() { return endTime; }
    public void setEndTime(String endTime) { this.endTime = endTime; }

    public String getNote() { return note; }
    public void setNote(String note) { this.note = note; }
}

