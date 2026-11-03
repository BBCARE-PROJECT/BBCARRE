package com.example.demo.controller;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.ModelAttribute;

@Controller
public class WebViewController {

    // Tự động sinh mã timestamp phiên bản mới nhất cho mỗi lượt tải trang để triệt tiêu cache trình duyệt
    @ModelAttribute("v")
    public String getDynamicVersion() {
        return String.valueOf(System.currentTimeMillis());
    }

    @GetMapping({"/", "/index", "/index.html", "/trang-chu"})
    public String index() {
        return "index";
    }

    @GetMapping({"/staff", "/staff.html"})
    public String staffPortal() {
        return "staff";
    }

    @GetMapping({"/nurse", "/nurse.html"})
    public String nursePortal() {
        return "nurse";
    }

    @GetMapping({"/admin", "/admin.html"})
    public String adminPortal() {
        return "admin";
    }

    @GetMapping({"/login", "/login.html"})
    public String loginPage() {
        return "login";
    }
}

