package com.example.demo.service;

import com.example.demo.dto.AuthResponse;
import com.example.demo.dto.LoginRequest;
import com.example.demo.dto.RegisterRequest;
import com.example.demo.model.User;
import com.example.demo.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class UserService {

    @Autowired
    private UserRepository userRepository;

    private static final Map<String, String> NURSE_EMAIL_ALIASES = Map.ofEntries(
            Map.entry("minh.nguyen@bbcare.vn", "minh@bbcare.vn"),
            Map.entry("vanminh.nurse@bbcare.vn", "minh@bbcare.vn"),
            Map.entry("minh.nurse@bbcare.vn", "minh@bbcare.vn"),
            Map.entry("thimai.nurse@bbcare.vn", "mai@bbcare.vn"),
            Map.entry("mai.nurse@bbcare.vn", "mai@bbcare.vn"),
            Map.entry("thilan.nurse@bbcare.vn", "lan@bbcare.vn"),
            Map.entry("lan.nurse@bbcare.vn", "lan@bbcare.vn"),
            Map.entry("thanhha.nurse@bbcare.vn", "ha@bbcare.vn"),
            Map.entry("ha.nurse@bbcare.vn", "ha@bbcare.vn"),
            Map.entry("hoangquan.doc@bbcare.vn", "quan@bbcare.vn"),
            Map.entry("quan.nurse@bbcare.vn", "quan@bbcare.vn"),
            Map.entry("phuongthao.nurse@bbcare.vn", "thao@bbcare.vn"),
            Map.entry("thuthaho.nurse@bbcare.vn", "thao@bbcare.vn"),
            Map.entry("thao.nurse@bbcare.vn", "thao@bbcare.vn"),
            Map.entry("quocbao.nurse@bbcare.vn", "bao@bbcare.vn"),
            Map.entry("bao.nurse@bbcare.vn", "bao@bbcare.vn"),
            Map.entry("hong@bbcare.vn", "anhhong.nurse@bbcare.vn"),
            Map.entry("hong.nurse@bbcare.vn", "anhhong.nurse@bbcare.vn")
    );

    private String normalizeIdentifier(String raw) {
        if (raw == null) return "";
        String clean = raw.trim().toLowerCase();
        return NURSE_EMAIL_ALIASES.getOrDefault(clean, clean);
    }

    public AuthResponse login(LoginRequest req) {
        if (req == null || req.getEmail() == null || req.getPassword() == null) {
            return new AuthResponse(false, "Vui lòng nhập đầy đủ thông tin đăng nhập!");
        }

        String identifier = normalizeIdentifier(req.getEmail());
        String password = req.getPassword().trim();

        Optional<User> userOpt = findByEmailOrPhone(identifier);
        if (userOpt.isEmpty()) {
            return new AuthResponse(false, "Tài khoản hoặc số điện thoại không tồn tại trong hệ thống BBCare!");
        }

        User user = userOpt.get();
        if (!user.getPassword().equals(password)) {
            return new AuthResponse(false, "Mật khẩu không chính xác. Vui lòng kiểm tra lại!");
        }

        if (Boolean.FALSE.equals(user.getIsVerified())) {
            user.setIsVerified(true);
            userRepository.save(user);
        }

        String role = user.getRole() != null ? user.getRole().toUpperCase() : "CUSTOMER";
        String redirectUrl = getRedirectUrlForRole(role, user.getEmail());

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

        String pass = req.getPassword().trim();
        if (pass.length() < 8) {
            return new AuthResponse(false, "Mật khẩu phải có ít nhất 8 ký tự!");
        }
        if (pass.length() > 32) {
            return new AuthResponse(false, "Mật khẩu không được vượt quá 32 ký tự!");
        }
        if (req.getFullName() != null && !req.getFullName().isBlank() && !req.getFullName().matches("^[\\p{L}\\s]+$")) {
            return new AuthResponse(false, "Họ và tên chỉ được chứa chữ cái!");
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
        String redirectUrl = getRedirectUrlForRole(savedUser.getRole(), savedUser.getEmail());

        AuthResponse regResp = new AuthResponse(true, "Đăng ký tài khoản thành công!", savedUser.getRole(), savedUser.getFullName(), savedUser.getEmail(), savedUser.getPhone(), redirectUrl);
        regResp.setAddress(savedUser.getAddress());
        return regResp;
    }

    /**
     * Xử lý đồng bộ Đăng ký Google thật & Đăng nhập nhanh Google 1 chạm với SQL Server
     */
    public AuthResponse googleAuth(Map<String, String> payload) {
        if (payload == null || payload.get("email") == null || payload.get("email").isBlank()) {
            return new AuthResponse(false, "Không nhận được thông tin Email từ tài khoản Google!");
        }

        String rawEmail = payload.get("email").trim().toLowerCase();
        String normEmail = normalizeIdentifier(rawEmail);
        String fullName = payload.get("fullName") != null ? payload.get("fullName").trim() : "";
        String phone = payload.get("phone") != null ? payload.get("phone").trim() : "";
        String address = payload.get("address") != null ? payload.get("address").trim() : "";

        Optional<User> existingOpt = findByEmailOrPhone(normEmail);
        if (existingOpt.isPresent()) {
            User existing = existingOpt.get();
            boolean updated = false;
            if (!fullName.isBlank() && (existing.getFullName() == null || existing.getFullName().isBlank())) {
                existing.setFullName(fullName);
                updated = true;
            }
            if (!phone.isBlank() && (existing.getPhone() == null || existing.getPhone().isBlank())) {
                existing.setPhone(phone);
                updated = true;
            }
            if (!address.isBlank() && (existing.getAddress() == null || existing.getAddress().isBlank())) {
                existing.setAddress(address);
                updated = true;
            }
            if (Boolean.FALSE.equals(existing.getIsVerified())) {
                existing.setIsVerified(true);
                updated = true;
            }
            if (updated) {
                userRepository.save(existing);
            }

            String role = existing.getRole() != null ? existing.getRole().toUpperCase() : "CUSTOMER";
            String redirectUrl = getRedirectUrlForRole(role, existing.getEmail());
            AuthResponse resp = new AuthResponse(
                    true,
                    "Đăng nhập Google thành công!",
                    role,
                    existing.getFullName(),
                    existing.getEmail(),
                    existing.getPhone() != null ? existing.getPhone() : "",
                    redirectUrl
            );
            resp.setAddress(existing.getAddress() != null ? existing.getAddress() : "");
            return resp;
        }

        // Nếu chưa tồn tại trong DB: Kiểm tra nếu là email nội bộ @bbcare.vn đặc biệt hoặc tạo mới CUSTOMER
        String role = "CUSTOMER";
        if (normEmail.endsWith("@bbcare.vn")) {
            if (normEmail.startsWith("admin")) role = "ADMIN";
            else if (normEmail.startsWith("ha.nguyen") || normEmail.startsWith("staff")) role = "STAFF";
            else role = "NURSE";
        }

        if (fullName.isBlank()) {
            String prefix = normEmail.split("@")[0].replace(".", " ").replace("_", " ");
            fullName = Character.toUpperCase(prefix.charAt(0)) + prefix.substring(1);
        }

        User newUser = new User(normEmail, "BBCare@2026", fullName, phone, role);
        newUser.setAddress(address);
        newUser.setIsVerified(true);
        newUser.setCreatedAt(LocalDateTime.now());

        User saved = userRepository.save(newUser);
        String redirectUrl = getRedirectUrlForRole(saved.getRole(), saved.getEmail());
        AuthResponse resp = new AuthResponse(
                true,
                "Đã liên kết tài khoản Google thành công!",
                saved.getRole(),
                saved.getFullName(),
                saved.getEmail(),
                saved.getPhone() != null ? saved.getPhone() : "",
                redirectUrl
        );
        resp.setAddress(saved.getAddress() != null ? saved.getAddress() : "");
        return resp;
    }

    public List<Map<String, String>> getRegisteredCustomerAccounts() {
        try {
            return userRepository.findAll().stream()
                    .filter(u -> u.getEmail() != null && (u.getRole() == null || "CUSTOMER".equalsIgnoreCase(u.getRole()) || "CLIENT".equalsIgnoreCase(u.getRole())))
                    .sorted(Comparator.comparing(User::getId, Comparator.nullsLast(Comparator.reverseOrder())))
                    .limit(12)
                    .map(u -> {
                        Map<String, String> m = new HashMap<>();
                        m.put("email", u.getEmail());
                        m.put("fullName", u.getFullName() != null ? u.getFullName() : u.getEmail());
                        m.put("phone", u.getPhone() != null ? u.getPhone() : "");
                        m.put("address", u.getAddress() != null ? u.getAddress() : "");
                        m.put("role", "client");
                        return m;
                    })
                    .collect(Collectors.toList());
        } catch (Exception e) {
            return Collections.emptyList();
        }
    }

    public Optional<User> findByEmail(String email) {
        if (email == null) return Optional.empty();
        return findByEmailOrPhone(email);
    }

    public Optional<User> findByEmailOrPhone(String identifier) {
        if (identifier == null || identifier.isBlank()) return Optional.empty();
        String idClean = normalizeIdentifier(identifier);
        Optional<User> userOpt = userRepository.findByEmailOrPhone(idClean, idClean);
        if (userOpt.isEmpty()) {
            String rawClean = identifier.trim().toLowerCase();
            userOpt = userRepository.findByEmailOrPhone(rawClean, rawClean);
        }
        if (userOpt.isEmpty()) {
            String digitsOnly = idClean.replaceAll("[^0-9]", "");
            if (!digitsOnly.isEmpty()) {
                userOpt = userRepository.findAll().stream()
                        .filter(u -> u.getPhone() != null && u.getPhone().replaceAll("[^0-9]", "").equals(digitsOnly))
                        .findFirst();
            }
        }
        return userOpt;
    }

    private String getRedirectUrlForRole(String role, String email) {
        switch (role) {
            case "NURSE":
                String nid = "hong";
                if (email != null) {
                    String em = email.toLowerCase().trim();
                    if (em.startsWith("minh@") || em.startsWith("minh.")) nid = "minh";
                    else if (em.startsWith("hong@") || em.startsWith("anhhong")) nid = "hong";
                    else if (em.startsWith("lan@") || em.startsWith("lan.")) nid = "lan";
                    else if (em.startsWith("mai@") || em.startsWith("mai.")) nid = "mai";
                    else if (em.startsWith("ha@") || em.startsWith("ha.nurse")) nid = "ha";
                    else if (em.startsWith("quan@") || em.startsWith("quan.")) nid = "quan";
                    else if (em.startsWith("thao@") || em.startsWith("thao.")) nid = "thao";
                    else if (em.startsWith("bao@") || em.startsWith("bao.")) nid = "bao";
                    else {
                        String prefix = em.split("@")[0].replaceAll("[^a-z0-9]", "");
                        if (!prefix.isEmpty()) nid = prefix;
                    }
                }
                return "/nurse?id=" + nid;
            case "STAFF":
                return "/staff";
            case "ADMIN":
                return "/admin";
            case "CUSTOMER":
            default:
                return "/";
        }
    }

    public AuthResponse forgotPassword(String identifier) {
        if (identifier == null || identifier.isBlank()) {
            return new AuthResponse(false, "Vui lòng nhập Email hoặc Số điện thoại!");
        }

        Optional<User> userOpt = findByEmailOrPhone(identifier);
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
        if (identifier == null || identifier.isBlank() || newPassword == null || newPassword.isBlank()) {
            return new AuthResponse(false, "Vui lòng nhập đầy đủ Số điện thoại và Mật khẩu mới!");
        }

        String idClean = identifier.trim();
        Optional<User> userOpt = findByEmailOrPhone(idClean);
        if (userOpt.isEmpty()) {
            String digitsOnly = idClean.replaceAll("[^0-9]", "");
            if (digitsOnly.startsWith("84") && digitsOnly.length() > 9) {
                digitsOnly = "0" + digitsOnly.substring(2);
            }
            final String targetDigits = digitsOnly;
            if (!targetDigits.isEmpty()) {
                userOpt = userRepository.findAll().stream()
                        .filter(u -> {
                            if (u.getPhone() == null) return false;
                            String uDigits = u.getPhone().replaceAll("[^0-9]", "");
                            if (uDigits.startsWith("84") && uDigits.length() > 9) {
                                uDigits = "0" + uDigits.substring(2);
                            }
                            return uDigits.equals(targetDigits);
                        })
                        .findFirst();
            }
        }

        if (userOpt.isEmpty()) {
            return new AuthResponse(false, "Số điện thoại không tồn tại trong hệ thống BBCare!");
        }

        User user = userOpt.get();
        // Không bắt buộc mã OTP; nếu có mã OTP gửi lên thì đối soát
        if (otp != null && !otp.isBlank() && user.getOtpCode() != null && !user.getOtpCode().isBlank()) {
            if (!user.getOtpCode().equals(otp.trim())) {
                return new AuthResponse(false, "Mã xác thực OTP không chính xác!");
            }
            if (user.getOtpExpiry() != null && user.getOtpExpiry().isBefore(LocalDateTime.now())) {
                return new AuthResponse(false, "Mã OTP đã hết hạn! Vui lòng yêu cầu gửi lại mã mới.");
            }
        }

        user.setPassword(newPassword.trim());
        user.setOtpCode(null);
        user.setOtpExpiry(null);
        userRepository.save(user);

        return new AuthResponse(true, "Đổi mật khẩu thành công! Bạn có thể đăng nhập ngay bằng mật khẩu mới.");
    }

    public User saveUser(User user) {
        return userRepository.save(user);
    }

    public List<User> getAllUsersForAdmin() {
        try {
            return userRepository.findAll();
        } catch (Exception e) {
            return Collections.emptyList();
        }
    }

    public AuthResponse adminCreateOrUpdateUser(Map<String, String> payload) {
        String email = payload.getOrDefault("email", "").trim().toLowerCase();
        String fullName = payload.getOrDefault("fullName", "").trim();
        String phone = payload.getOrDefault("phone", "").trim();
        String password = payload.getOrDefault("password", "BBCare@2026").trim();
        String roleInput = payload.getOrDefault("role", "CUSTOMER").trim().toUpperCase();
        String address = payload.getOrDefault("address", "").trim();

        if (email.isEmpty() || fullName.isEmpty()) {
            return new AuthResponse(false, "Vui lòng nhập đầy đủ Họ tên và Email!");
        }

        String mappedRole = "CUSTOMER";
        if (roleInput.contains("NURSE") || roleInput.contains("ĐIỀU DƯỠNG") || roleInput.contains("Y TÁ")) {
            mappedRole = "NURSE";
        } else if (roleInput.contains("STAFF") || roleInput.contains("NHÂN VIÊN") || roleInput.contains("VẬN HÀNH")) {
            mappedRole = "STAFF";
        } else if (roleInput.contains("ADMIN") || roleInput.contains("QUẢN TRỊ")) {
            mappedRole = "ADMIN";
        }

        Optional<User> existingOpt = findByEmailOrPhone(email);
        User user;
        if (existingOpt.isPresent()) {
            user = existingOpt.get();
            user.setFullName(fullName);
            if (!phone.isEmpty()) user.setPhone(phone);
            if (!password.isEmpty()) user.setPassword(password);
            user.setRole(mappedRole);
            if (!address.isEmpty()) user.setAddress(address);
            user.setIsVerified(true);
        } else {
            user = new User(email, password.isEmpty() ? "BBCare@2026" : password, fullName, phone, mappedRole);
            user.setAddress(address);
            user.setIsVerified(true);
            user.setCreatedAt(LocalDateTime.now());
        }
        User saved = userRepository.save(user);
        String redirectUrl = getRedirectUrlForRole(saved.getRole(), saved.getEmail());
        AuthResponse resp = new AuthResponse(true, "Đã lưu tài khoản & phân quyền thành công!", saved.getRole(), saved.getFullName(), saved.getEmail(), saved.getPhone(), redirectUrl);
        resp.setAddress(saved.getAddress());
        return resp;
    }
}
