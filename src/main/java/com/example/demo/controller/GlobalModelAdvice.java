package com.example.demo.controller;

import org.springframework.web.bind.annotation.ControllerAdvice;
import org.springframework.web.bind.annotation.ModelAttribute;

@ControllerAdvice
public class GlobalModelAdvice {

    private final String buildVersion = String.valueOf(System.currentTimeMillis());

    @ModelAttribute("v")
    public String getVersion() {
        return buildVersion;
    }
}

