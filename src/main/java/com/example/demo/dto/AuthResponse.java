package com.example.demo.dto;

public class AuthResponse {

    private boolean success;
    private String message;
    private String role; // 'CUSTOMER', 'NURSE', 'STAFF', 'ADMIN'
    private String fullName;
    private String email;
    private String phone;
    private String address;
    private String redirectUrl;

    public AuthResponse() {
    }

    public AuthResponse(boolean success, String message) {
        this.success = success;
        this.message = message;
    }

    public AuthResponse(boolean success, String message, String role, String fullName, String email, String phone, String redirectUrl) {
        this.success = success;
        this.message = message;
        this.role = role;
        this.fullName = fullName;
        this.email = email;
        this.phone = phone;
        this.redirectUrl = redirectUrl;
    }

    public AuthResponse(boolean success, String message, String role, String fullName, String email, String phone, String address, String redirectUrl) {
        this.success = success;
        this.message = message;
        this.role = role;
        this.fullName = fullName;
        this.email = email;
        this.phone = phone;
        this.address = address;
        this.redirectUrl = redirectUrl;
    }

    public boolean isSuccess() {
        return success;
    }

    public void setSuccess(boolean success) {
        this.success = success;
    }

    public String getMessage() {
        return message;
    }

    public void setMessage(String message) {
        this.message = message;
    }

    public String getRole() {
        return role;
    }

    public void setRole(String role) {
        this.role = role;
    }

    public String getFullName() {
        return fullName;
    }

    public void setFullName(String fullName) {
        this.fullName = fullName;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public String getPhone() {
        return phone;
    }

    public void setPhone(String phone) {
        this.phone = phone;
    }

    public String getAddress() {
        return address;
    }

    public void setAddress(String address) {
        this.address = address;
    }

    public String getRedirectUrl() {
        return redirectUrl;
    }

    public void setRedirectUrl(String redirectUrl) {
        this.redirectUrl = redirectUrl;
    }
}
