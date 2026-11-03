package com.example.demo.controller;

import com.example.demo.model.Product;
import com.example.demo.service.ProductService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.File;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/products")
@CrossOrigin(origins = "*")
public class ProductApiController {

    @Autowired
    private ProductService productService;

    @GetMapping
    public List<Product> getAllProducts() {
        return productService.getAllProducts();
    }

    @GetMapping("/{id}")
    public ResponseEntity<?> getProductById(@PathVariable String id) {
        return productService.getProductById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping("/upload")
    public ResponseEntity<?> uploadProductImage(@RequestParam("file") MultipartFile file) {
        if (file.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("status", "error", "message", "File tải lên không được rỗng!"));
        }
        try {
            String uploadDir = "uploads";
            File dir = new File(uploadDir);
            if (!dir.exists()) {
                dir.mkdirs();
            }

            String originalName = file.getOriginalFilename();
            String extension = "";
            if (originalName != null && originalName.contains(".")) {
                extension = originalName.substring(originalName.lastIndexOf("."));
            }
            // Tạo tên file an toàn kèm timestamp
            String safeBaseName = originalName != null ? originalName.replace(extension, "").replaceAll("[^a-zA-Z0-9_-]", "_") : "img";
            String savedFileName = safeBaseName + "_" + System.currentTimeMillis() + extension;

            Path targetPath = Paths.get(uploadDir, savedFileName);
            Files.copy(file.getInputStream(), targetPath, StandardCopyOption.REPLACE_EXISTING);

            String fileUrl = "/uploads/" + savedFileName;
            return ResponseEntity.ok(Map.of(
                    "status", "success",
                    "message", "Tải ảnh lên thành công!",
                    "imageUrl", fileUrl,
                    "fileName", savedFileName
            ));
        } catch (IOException e) {
            return ResponseEntity.internalServerError().body(Map.of(
                    "status", "error",
                    "message", "Lỗi lưu file: " + e.getMessage()
            ));
        }
    }

    @PostMapping
    public ResponseEntity<?> saveOrUpdateProduct(@RequestBody Product product) {
        try {
            Product saved = productService.saveOrUpdateProduct(product);
            return ResponseEntity.ok(Map.of(
                    "status", "success",
                    "message", "Đã lưu thiết bị thành công vào cơ sở dữ liệu!",
                    "product", saved
            ));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of(
                    "status", "error",
                    "message", e.getMessage()
            ));
        }
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteProduct(@PathVariable String id) {
        try {
            productService.deleteProduct(id);
            return ResponseEntity.ok(Map.of(
                    "status", "success",
                    "message", "Đã xóa thiết bị khỏi kho thành công!"
            ));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of(
                    "status", "error",
                    "message", e.getMessage()
            ));
        }
    }

    @PostMapping("/{id}/stock")
    public ResponseEntity<?> updateStock(@PathVariable String id, @RequestBody Map<String, Integer> payload) {
        try {
            int delta = payload.getOrDefault("delta", 0);
            Product updated = productService.updateStock(id, delta);
            return ResponseEntity.ok(Map.of(
                    "status", "success",
                    "message", "Đã cập nhật tồn kho thành công!",
                    "product", updated
            ));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of(
                    "status", "error",
                    "message", e.getMessage()
            ));
        }
    }
}
