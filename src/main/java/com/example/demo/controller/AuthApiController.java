package com.example.demo.controller;

import com.example.demo.dto.AuthResponse;
import com.example.demo.dto.LoginRequest;
import com.example.demo.dto.RegisterRequest;
import com.example.demo.service.UserService;
import jakarta.servlet.http.HttpSession;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/auth")
@CrossOrigin(origins = "*")
public class AuthApiController {

    public static final String SERVER_BOOT_ID = String.valueOf(System.currentTimeMillis());

    @Autowired
    private UserService userService;

    @PostMapping("/login")
    public ResponseEntity<AuthResponse> login(@RequestBody LoginRequest req, HttpSession session) {
        AuthResponse response = userService.login(req);
        if (response.isSuccess()) {
            session.setAttribute("userEmail", response.getEmail());
            session.setAttribute("userName", response.getFullName());
            session.setAttribute("userRole", response.getRole());
            return ResponseEntity.ok(response);
        } else {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(response);
        }
    }

    @PostMapping("/register")
    public ResponseEntity<AuthResponse> register(@RequestBody RegisterRequest req, HttpSession session) {
        AuthResponse response = userService.register(req);
        if (response.isSuccess()) {
            session.setAttribute("userEmail", response.getEmail());
            session.setAttribute("userName", response.getFullName());
            session.setAttribute("userRole", response.getRole());
            return ResponseEntity.ok(response);
        } else {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(response);
        }
    }

    @PostMapping("/google")
    public ResponseEntity<AuthResponse> googleAuth(@RequestBody Map<String, String> payload, HttpSession session) {
        AuthResponse response = userService.googleAuth(payload);
        if (response.isSuccess()) {
            session.setAttribute("userEmail", response.getEmail());
            session.setAttribute("userName", response.getFullName());
            session.setAttribute("userRole", response.getRole());
            return ResponseEntity.ok(response);
        } else {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(response);
        }
    }

    @GetMapping("/google-accounts")
    public ResponseEntity<List<Map<String, String>>> getGoogleCustomerAccounts() {
        return ResponseEntity.ok(userService.getRegisteredCustomerAccounts());
    }

    @PostMapping("/logout")
    public ResponseEntity<Map<String, Object>> logout(HttpSession session) {
        session.invalidate();
        return ResponseEntity.ok(Map.of("success", true, "message", "Đã đăng xuất tài khoản thành công!"));
    }

    @GetMapping("/me")
    public ResponseEntity<Map<String, Object>> getCurrentUser(
            @RequestParam(value = "email", required = false) String paramEmail,
            HttpSession session) {
        String sessionEmail = (String) session.getAttribute("userEmail");
        // Ưu tiên paramEmail nếu client truyền lên (hỗ trợ đa tab độc lập giữa Khách hàng và Điều dưỡng)
        String email = (paramEmail != null && !paramEmail.isBlank())
                ? paramEmail.trim().toLowerCase()
                : ((sessionEmail != null && !sessionEmail.isBlank()) ? sessionEmail.trim().toLowerCase() : null);

        if (email == null || email.isBlank()) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of(
                    "authenticated", false,
                    "message", "Chưa đăng nhập"
            ));
        }

        java.util.Optional<com.example.demo.model.User> uOpt = userService.findByEmail(email);
        if (uOpt.isEmpty()) {
            uOpt = userService.findByEmailOrPhone(email);
        }
        if (uOpt.isPresent()) {
            com.example.demo.model.User u = uOpt.get();
            return ResponseEntity.ok(Map.of(
                    "authenticated", true,
                    "id", u.getId(),
                    "email", u.getEmail(),
                    "fullName", u.getFullName() != null ? u.getFullName() : "",
                    "role", u.getRole() != null ? u.getRole() : "CUSTOMER",
                    "phone", u.getPhone() != null ? u.getPhone() : "",
                    "address", u.getAddress() != null ? u.getAddress() : ""
            ));
        }

        return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of(
                "authenticated", false,
                "message", "Không tìm thấy thông tin tài khoản trong cơ sở dữ liệu SQL"
        ));
    }

    // API cap nhat ho so ca nhan nguoi dung truc tiep vao SQL Server
    @PostMapping("/update-profile")
    public ResponseEntity<Map<String, Object>> updateProfile(
            @RequestBody Map<String, String> payload,
            HttpSession session) {
        String sessionEmail = (String) session.getAttribute("userEmail");
        String reqEmail = payload.get("email");
        String targetEmail = (reqEmail != null && !reqEmail.isBlank()) ? reqEmail.trim().toLowerCase() : sessionEmail;

        if (targetEmail == null || targetEmail.isBlank()) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of(
                    "success", false,
                    "message", "Vui lòng đăng nhập để cập nhật hồ sơ!"
            ));
        }

        java.util.Optional<com.example.demo.model.User> uOpt = userService.findByEmail(targetEmail);
        if (uOpt.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of(
                    "success", false,
                    "message", "Không tìm thấy người dùng trong cơ sở dữ liệu!"
            ));
        }

        com.example.demo.model.User user = uOpt.get();
        if (payload.containsKey("fullName") && payload.get("fullName") != null) {
            user.setFullName(payload.get("fullName").trim());
            session.setAttribute("userName", user.getFullName());
        }
        if (payload.containsKey("phone") && payload.get("phone") != null) {
            user.setPhone(payload.get("phone").trim());
        }
        if (payload.containsKey("address") && payload.get("address") != null) {
            user.setAddress(payload.get("address").trim());
        }

        userService.saveUser(user);

        return ResponseEntity.ok(Map.of(
                "success", true,
                "message", "Cập nhật hồ sơ thành công vào cơ sở dữ liệu SQL!",
                "user", Map.of(
                        "email", user.getEmail(),
                        "fullName", user.getFullName() != null ? user.getFullName() : "",
                        "phone", user.getPhone() != null ? user.getPhone() : "",
                        "address", user.getAddress() != null ? user.getAddress() : "",
                        "role", user.getRole() != null ? user.getRole() : "CUSTOMER"
                )
        ));
    }

    @PostMapping("/forgot-password")
    public ResponseEntity<AuthResponse> forgotPassword(@RequestBody Map<String, String> payload) {
        String identifier = payload.get("identifier");
        AuthResponse res = userService.forgotPassword(identifier);
        if (res.isSuccess()) {
            return ResponseEntity.ok(res);
        } else {
            return ResponseEntity.badRequest().body(res);
        }
    }

    @PostMapping("/reset-password")
    public ResponseEntity<AuthResponse> resetPassword(@RequestBody Map<String, String> payload) {
        String identifier = payload.get("identifier");
        if (identifier == null || identifier.isBlank()) {
            identifier = payload.get("phone");
        }
        String otp = payload.get("otp");
        String newPassword = payload.get("newPassword");
        AuthResponse res = userService.resetPassword(identifier, otp, newPassword);
        if (res.isSuccess()) {
            return ResponseEntity.ok(res);
        } else {
            return ResponseEntity.badRequest().body(res);
        }
    }


    @GetMapping("/admin/users")
    public ResponseEntity<List<com.example.demo.model.User>> getAllUsersForAdmin() {
        return ResponseEntity.ok(userService.getAllUsersForAdmin());
    }

    @PostMapping("/admin/users")
    public ResponseEntity<AuthResponse> adminCreateOrUpdateUser(@RequestBody Map<String, String> payload) {
        AuthResponse res = userService.adminCreateOrUpdateUser(payload);
        if (res.isSuccess()) {
            return ResponseEntity.ok(res);
        }
        return ResponseEntity.badRequest().body(res);
    }
}
