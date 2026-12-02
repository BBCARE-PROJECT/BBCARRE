package com.example.demo.config;

import jakarta.servlet.Filter;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.ServletRequest;
import jakarta.servlet.ServletResponse;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.boot.web.servlet.FilterRegistrationBean;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.CacheControl;
import org.springframework.web.servlet.config.annotation.CorsRegistry;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

import java.io.IOException;

@Configuration
public class WebConfig implements WebMvcConfigurer {

    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {
        // Ánh xạ tài nguyên tĩnh CSS, JS, hình ảnh:
        // Đọc trực tiếp từ mã nguồn src/main/resources/static/ để dev nhận file mới tức thì
        java.nio.file.Path staticSourcePath = java.nio.file.Paths.get("src/main/resources/static").toAbsolutePath().normalize();
        String staticUri = staticSourcePath.toUri().toString();
        if (!staticUri.endsWith("/")) {
            staticUri += "/";
        }

        registry.addResourceHandler("/**")
                .addResourceLocations(
                        staticUri,
                        "file:src/main/resources/static/",
                        "file:target/classes/static/",
                        "classpath:/static/"
                )
                .setCacheControl(CacheControl.noStore().mustRevalidate())
                .setCachePeriod(0);

        // Ánh xạ thư mục uploads ngoài ổ đĩa vào URL /uploads/**
        // Tự động tạo thư mục uploads/ nếu chưa tồn tại và fallback về ảnh mặc định đóng gói trong classpath
        java.nio.file.Path uploadDirPath = java.nio.file.Paths.get("uploads").toAbsolutePath().normalize();
        try {
            java.nio.file.Files.createDirectories(uploadDirPath);
        } catch (IOException ignored) {
        }
        String uploadUri = uploadDirPath.toUri().toString();
        if (!uploadUri.endsWith("/")) {
            uploadUri += "/";
        }
        registry.addResourceHandler("/uploads/**")
                .addResourceLocations(
                        "file:uploads/",
                        "file:./uploads/",
                        uploadUri,
                        "classpath:/static/uploads/"
                )
                .setCacheControl(CacheControl.noStore().mustRevalidate())
                .setCachePeriod(0);
    }

    @Override
    public void addCorsMappings(CorsRegistry registry) {
        // Cho phép gọi API giữa các cổng (ví dụ frontend live server gọi sang 8080)
        registry.addMapping("/**")
                .allowedOrigins("*")
                .allowedMethods("GET", "POST", "PUT", "DELETE", "OPTIONS");
    }

    // Filter cưỡng chế trình duyệt KHÔNG ĐƯỢC CACHE bất kỳ tài nguyên tĩnh nào (HTML, CSS, JS)
    @Bean
    public FilterRegistrationBean<Filter> disableBrowserCacheFilter() {
        FilterRegistrationBean<Filter> registration = new FilterRegistrationBean<>();
        registration.setFilter(new Filter() {
            @Override
            public void doFilter(ServletRequest req, ServletResponse res, FilterChain chain)
                    throws IOException, ServletException {
                HttpServletResponse response = (HttpServletResponse) res;
                response.setHeader("Cache-Control", "no-cache, no-store, max-age=0, must-revalidate");
                response.setHeader("Pragma", "no-cache");
                response.setDateHeader("Expires", 0);
                chain.doFilter(req, res);
            }
        });
        registration.addUrlPatterns("/*");
        registration.setOrder(-100); // Chạy ưu tiên hàng đầu
        return registration;
    }
}

