package com.example.demo.model;

import jakarta.persistence.*;

@Entity
@Table(name = "services")
public class MedicalService {

    @Id
    @Column(length = 50)
    private String id; // 'xecuuThuong', 'binhoxy', 'dieuduong', 'tuVanSucKhoe', 'thay_bang'...

    @Column(nullable = false, columnDefinition = "NVARCHAR(200)")
    private String title;

    @Column(columnDefinition = "NVARCHAR(250)")
    private String bannerTitle;

    @Column(length = 100)
    private String icon;

    private Double price;

    private Double hourlyRate;

    @Column(columnDefinition = "NVARCHAR(1000)")
    private String shortDesc;

    @Column(columnDefinition = "NVARCHAR(MAX)")
    private String content;

    @Column(length = 50)
    private String category; // 'MAIN_SERVICE', 'NURSE_SKILL'

    private Boolean active = true;

    public MedicalService() {
    }

    public MedicalService(String id, String title, String bannerTitle, String icon, Double price, String shortDesc, String content, String category, Boolean active) {
        this.id = id;
        this.title = title;
        this.bannerTitle = bannerTitle;
        this.icon = icon;
        this.price = price;
        this.shortDesc = shortDesc;
        this.content = content;
        this.category = category;
        this.active = active;
    }

    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public String getTitle() {
        return title;
    }

    public void setTitle(String title) {
        this.title = title;
    }

    public String getBannerTitle() {
        return bannerTitle;
    }

    public void setBannerTitle(String bannerTitle) {
        this.bannerTitle = bannerTitle;
    }

    public String getIcon() {
        return icon;
    }

    public void setIcon(String icon) {
        this.icon = icon;
    }

    public Double getPrice() {
        return price;
    }

    public void setPrice(Double price) {
        this.price = price;
    }

    public Double getHourlyRate() {
        return hourlyRate != null ? hourlyRate : (price != null ? Math.round(price / 2.0) : 120000.0);
    }

    public void setHourlyRate(Double hourlyRate) {
        this.hourlyRate = hourlyRate;
    }

    public String getShortDesc() {
        return shortDesc;
    }

    public void setShortDesc(String shortDesc) {
        this.shortDesc = shortDesc;
    }

    public String getContent() {
        return content;
    }

    public void setContent(String content) {
        this.content = content;
    }

    public String getCategory() {
        return category;
    }

    public void setCategory(String category) {
        this.category = category;
    }

    public Boolean getActive() {
        return active;
    }

    public void setActive(Boolean active) {
        this.active = active;
    }
}
