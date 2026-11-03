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

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
@CrossOrigin(origins = "*")
public class AuthApiController {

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

    @PostMapping("/logout")
    public ResponseEntity<Map<String, Object>> logout(HttpSession session) {
        session.invalidate();
        return ResponseEntity.ok(Map.of("success", true, "message", "Đã đăng xuất tài khoản thành công!"));
    }

    @GetMapping("/me")
    public ResponseEntity<Map<String, Object>> getCurrentUser(HttpSession session) {
        String email = (String) session.getAttribute("userEmail");
        String name = (String) session.getAttribute("userName");
        String role = (String) session.getAttribute("userRole");

        if (email == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of(
                    "authenticated", false,
                    "message", "Chưa đăng nhập"
            ));
        }

        return ResponseEntity.ok(Map.of(
                "authenticated", true,
                "email", email,
                "fullName", name,
                "role", role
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
        String otp = payload.get("otp");
        String newPassword = payload.get("newPassword");
        AuthResponse res = userService.resetPassword(identifier, otp, newPassword);
        if (res.isSuccess()) {
            return ResponseEntity.ok(res);
        } else {
            return ResponseEntity.badRequest().body(res);
        }
    }


}
