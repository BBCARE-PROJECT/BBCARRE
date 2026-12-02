package com.example.demo.dto;

import com.example.demo.model.Nurse;
import java.util.List;

public class NurseMatchDto {
    private Nurse nurse;
    private boolean fullyAvailable;
    private int totalDatesRequested;
    private int freeDatesCount;
    private List<String> busyDates;
    private List<String> freeDates;
    private String matchBadge; // "🟢 Trống 100% (3/3 ngày)" hoặc "🟡 Cấn 1 ngày (15/10)"
    private boolean isSameDistrict;
    private String proximityText; // "Cùng quận Liên Chiểu (~1.2 km)"

    public NurseMatchDto() {}

    public NurseMatchDto(Nurse nurse, boolean fullyAvailable, int totalDatesRequested, int freeDatesCount, List<String> busyDates, List<String> freeDates, String matchBadge, boolean isSameDistrict, String proximityText) {
        this.nurse = nurse;
        this.fullyAvailable = fullyAvailable;
        this.totalDatesRequested = totalDatesRequested;
        this.freeDatesCount = freeDatesCount;
        this.busyDates = busyDates;
        this.freeDates = freeDates;
        this.matchBadge = matchBadge;
        this.isSameDistrict = isSameDistrict;
        this.proximityText = proximityText;
    }

    // Getters and Setters
    public Nurse getNurse() { return nurse; }
    public void setNurse(Nurse nurse) { this.nurse = nurse; }

    public boolean isFullyAvailable() { return fullyAvailable; }
    public void setFullyAvailable(boolean fullyAvailable) { this.fullyAvailable = fullyAvailable; }

    public int getTotalDatesRequested() { return totalDatesRequested; }
    public void setTotalDatesRequested(int totalDatesRequested) { this.totalDatesRequested = totalDatesRequested; }

    public int getFreeDatesCount() { return freeDatesCount; }
    public void setFreeDatesCount(int freeDatesCount) { this.freeDatesCount = freeDatesCount; }

    public List<String> getBusyDates() { return busyDates; }
    public void setBusyDates(List<String> busyDates) { this.busyDates = busyDates; }

    public List<String> getFreeDates() { return freeDates; }
    public void setFreeDates(List<String> freeDates) { this.freeDates = freeDates; }

    public String getMatchBadge() { return matchBadge; }
    public void setMatchBadge(String matchBadge) { this.matchBadge = matchBadge; }

    public boolean isSameDistrict() { return isSameDistrict; }
    public void setSameDistrict(boolean sameDistrict) { isSameDistrict = sameDistrict; }

    public String getProximityText() { return proximityText; }
    public void setProximityText(String proximityText) { this.proximityText = proximityText; }
}
