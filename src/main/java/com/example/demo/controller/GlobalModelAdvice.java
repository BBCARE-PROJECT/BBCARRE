package com.example.demo.controller;

import org.springframework.web.bind.annotation.ControllerAdvice;
import org.springframework.web.bind.annotation.ModelAttribute;

@ControllerAdvice
public class GlobalModelAdvice {

    @ModelAttribute("v")
    public String getVersion() {
        return String.valueOf(System.currentTimeMillis());
    }

    @ModelAttribute("serverBootId")
    public String getServerBootId() {
        return AuthApiController.SERVER_BOOT_ID;
    }
}
