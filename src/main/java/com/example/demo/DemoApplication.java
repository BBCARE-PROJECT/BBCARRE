package com.example.demo;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.event.ApplicationEnvironmentPreparedEvent;
import org.springframework.context.ApplicationListener;
import org.springframework.core.env.ConfigurableEnvironment;

import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.Statement;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@SpringBootApplication
public class DemoApplication {

    private static final Pattern SQL_SERVER_DB_PATTERN =
            Pattern.compile("(?i)(databaseName|database)=([^;]+)");

    public static void main(String[] args) {
        SpringApplication app = new SpringApplication(DemoApplication.class);
        app.addListeners((ApplicationListener<ApplicationEnvironmentPreparedEvent>) event ->
                ensureSqlServerDatabaseExists(event.getEnvironment()));
        app.run(args);

        System.out.println("=================================================");
        System.out.println("   BBCare Homecare Server started successfully!  ");
        System.out.println("   Customer Portal: http://localhost:8080        ");
        System.out.println("   Login Page:      http://localhost:8080/login  ");
        System.out.println("   Nurse Portal:    http://localhost:8080/nurse  ");
        System.out.println("   Staff Portal:    http://localhost:8080/staff  ");
        System.out.println("   Admin Portal:    http://localhost:8080/admin  ");
        System.out.println("=================================================");
    }

    /**
     * Tự động tạo database trên Microsoft SQL Server nếu chưa tồn tại để người clone repo có thể chạy ngay.
     */
    private static void ensureSqlServerDatabaseExists(ConfigurableEnvironment env) {
        String url = env.getProperty("spring.datasource.url", "");
        if (!url.toLowerCase().startsWith("jdbc:sqlserver://")) {
            return;
        }
        Matcher matcher = SQL_SERVER_DB_PATTERN.matcher(url);
        if (!matcher.find()) {
            return;
        }
        String dbName = matcher.group(2).trim();
        if (dbName.isEmpty() || "master".equalsIgnoreCase(dbName) || !dbName.matches("[A-Za-z0-9_]+")) {
            return;
        }
        String masterUrl = matcher.replaceFirst("$1=master");
        if (!masterUrl.toLowerCase().contains("logintimeout=")) {
            masterUrl += (masterUrl.endsWith(";") ? "" : ";") + "loginTimeout=5";
        }
        String username = env.getProperty("spring.datasource.username", "sa");
        String password = env.getProperty("spring.datasource.password", "");

        try (Connection conn = DriverManager.getConnection(masterUrl, username, password);
             Statement stmt = conn.createStatement()) {
            stmt.execute("IF DB_ID(N'" + dbName + "') IS NULL CREATE DATABASE [" + dbName + "]");
            System.out.println(">> [BBCare Bootstrap] SQL Server database ready: " + dbName);
        } catch (Exception ex) {
            System.out.println(">> [BBCare Bootstrap] SQL Server connection note (" + dbName + "): " + ex.getMessage());
            System.out.println(">> Tip: Check credentials in application-local.properties / DB_PASSWORD,");
            System.out.println(">> or run immediately without SQL Server via: mvnw spring-boot:run -Dspring-boot.run.profiles=demo");
        }
    }
}
