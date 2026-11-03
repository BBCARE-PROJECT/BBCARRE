package com.example.demo.service;

import com.example.demo.dto.AuthResponse;
import com.example.demo.dto.LoginRequest;
import com.example.demo.dto.RegisterRequest;
import com.example.demo.model.User;
import com.example.demo.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.Optional;

@Service
public class UserService {

    @Autowired
    private UserRepository userRepository;

    public AuthResponse login(LoginRequest req) {
        if (req == null || req.getEmail() == null || req.getPassword() == null) {
            return new AuthResponse(false, "Vui lòng nhập đầy đủ thông tin đăng nhập!");
        }

        String identifier = req.getEmail().trim().toLowerCase();
        String password = req.getPassword().trim();

        Optional<User> userOpt = userRepository.findByEmailOrPhone(identifier, identifier);
        if (userOpt.isEmpty()) {
            String digitsOnly = identifier.replaceAll("[^0-9]", "");
            if (!digitsOnly.isEmpty()) {
                userOpt = userRepository.findAll().stream()
                        .filter(u -> u.getPhone() != null && u.getPhone().replaceAll("[^0-9]", "").equals(digitsOnly))
                        .findFirst();
            }
        }
        if (userOpt.isEmpty()) {
            return new AuthResponse(false, "Tài khoản hoặc số điện thoại không tồn tại trong hệ thống BBCare!");
        }

        User user = userOpt.get();
        if (!user.getPassword().equals(password)) {
            return new AuthResponse(false, "Mật khẩu không chính xác. Vui lòng kiểm tra lại!");
        }

        if (Boolean.FALSE.equals(user.getIsVerified())) {
            return new AuthResponse(false, "Tài khoản chưa được kích hoạt");
        }

        String role = user.getRole() != null ? user.getRole().toUpperCase() : "CUSTOMER";
        String redirectUrl = getRedirectUrlForRole(role);

        AuthResponse loginResp = new AuthResponse(true, "Đăng nhập thành công!", role, user.getFullName(), user.getEmail(), user.getPhone(), redirectUrl);
        loginResp.setAddress(user.getAddress());
        return loginResp;
    }

    public AuthResponse register(RegisterRequest req) {
        if (req == null || req.getEmail() == null || req.getPassword() == null) {
            return new AuthResponse(false, "Vui lòng nhập đầy đủ email và mật khẩu!");
        }

        String email = req.getEmail().trim().toLowerCase();
        if (userRepository.existsByEmail(email)) {
            return new AuthResponse(false, "Email này đã được sử dụng. Vui lòng chọn email khác hoặc đăng nhập!");
        }

        String role = (req.getRole() != null && !req.getRole().isBlank()) ? req.getRole().toUpperCase() : "CUSTOMER";
        String fullName = (req.getFullName() != null && !req.getFullName().isBlank()) ? req.getFullName().trim() : "Khách hàng BBCare";
        String phone = (req.getPhone() != null) ? req.getPhone().trim() : "";
        String address = (req.getAddress() != null) ? req.getAddress().trim() : "";

        User newUser = new User(email, req.getPassword().trim(), fullName, phone, role);
        newUser.setAddress(address);
        newUser.setIsVerified(true);
        newUser.setCreatedAt(LocalDateTime.now());

        User savedUser = userRepository.save(newUser);
        String redirectUrl = getRedirectUrlForRole(savedUser.getRole());

        AuthResponse regResp = new AuthResponse(true, "Đăng ký tài khoản thành công!", savedUser.getRole(), savedUser.getFullName(), savedUser.getEmail(), savedUser.getPhone(), redirectUrl);
        regResp.setAddress(savedUser.getAddress());
        return regResp;
    }

    public Optional<User> findByEmail(String email) {
        if (email == null) return Optional.empty();
        return userRepository.findByEmail(email.trim().toLowerCase());
    }

    private String getRedirectUrlForRole(String role) {
        switch (role) {
            case "NURSE":
                return "/nurse";
            case "STAFF":
                return "/staff";
            case "ADMIN":
                return "/admin";
            case "CUSTOMER":
            default:
                return "/?account=true";
        }
    }
    public AuthResponse forgotPassword(String identifier) {
        if (identifier == null || identifier.isBlank()) {
            return new AuthResponse(false, "Vui lòng nhập Email hoặc Số điện thoại!");
        }

        String idClean = identifier.trim().toLowerCase();
        Optional<User> userOpt = userRepository.findByEmailOrPhone(idClean, idClean);
        if (userOpt.isEmpty()) {
            return new AuthResponse(false, "Không tìm thấy tài khoản với Email hoặc SĐT này!");
        }

        User user = userOpt.get();
        String otp = String.format("%06d", (int)(Math.random() * 900000) + 100000);
        user.setOtpCode(otp);
        user.setOtpExpiry(LocalDateTime.now().plusMinutes(15));
        userRepository.save(user);

        return new AuthResponse(true, "Mã OTP đặt lại mật khẩu đã được tạo: [" + otp + "] (Hết hạn sau 15 phút)!");
    }

    public AuthResponse resetPassword(String identifier, String otp, String newPassword) {
        if (identifier == null || otp == null || newPassword == null || newPassword.isBlank()) {
            return new AuthResponse(false, "Vui lòng nhập đầy đủ thông tin và mật khẩu mới!");
        }

        String idClean = identifier.trim().toLowerCase();
        Optional<User> userOpt = userRepository.findByEmailOrPhone(idClean, idClean);
        if (userOpt.isEmpty()) {
            return new AuthResponse(false, "Tài khoản không tồn tại!");
        }

        User user = userOpt.get();
        if (user.getOtpCode() == null || !user.getOtpCode().equals(otp.trim())) {
            return new AuthResponse(false, "Mã xác thực OTP không chính xác!");
        }

        if (user.getOtpExpiry() != null && user.getOtpExpiry().isBefore(LocalDateTime.now())) {
            return new AuthResponse(false, "Mã OTP đã hết hạn! Vui lòng yêu cầu gửi lại mã mới.");
        }

        user.setPassword(newPassword.trim());
        user.setOtpCode(null);
        user.setOtpExpiry(null);
        userRepository.save(user);

        return new AuthResponse(true, "Đặt lại mật khẩu thành công! Bạn có thể đăng nhập ngay bằng mật khẩu mới.");
    }


}
