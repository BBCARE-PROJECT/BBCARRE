package com.example.demo.service;

import com.example.demo.model.OrderItem;
import com.example.demo.model.Product;
import com.example.demo.repository.OrderItemRepository;
import com.example.demo.repository.ProductRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;

@Service
public class ProductService {

    @Autowired
    private ProductRepository productRepository;

    @Autowired
    private OrderItemRepository orderItemRepository;

    public List<Product> getAllProducts() {
        return productRepository.findAll();
    }

    public Optional<Product> getProductById(String id) {
        return productRepository.findById(id);
    }

    public Product saveOrUpdateProduct(Product product) {
        if (product.getStatus() == null || product.getStatus().isEmpty()) {
            product.setStatus(product.getStockQuantity() != null && product.getStockQuantity() > 0 ? "AVAILABLE" : "OUT_OF_STOCK");
        }
        return productRepository.save(product);
    }

    @Transactional
    public void deleteProduct(String id) {
        // Ngắt liên kết order_items trước khi xóa sản phẩm
        List<OrderItem> items = orderItemRepository.findAll().stream()
                .filter(it -> it.getProduct() != null && id.equals(it.getProduct().getId()))
                .toList();
        if (!items.isEmpty()) {
            for (OrderItem it : items) {
                it.setProduct(null);
            }
            orderItemRepository.saveAll(items);
        }
        productRepository.deleteById(id);
    }

    public Product updateStock(String id, int delta) {
        Optional<Product> opt = productRepository.findById(id);
        if (opt.isPresent()) {
            Product p = opt.get();
            int current = p.getStockQuantity() != null ? p.getStockQuantity() : 0;
            int updated = Math.max(0, current + delta);
            p.setStockQuantity(updated);
            p.setStatus(updated > 0 ? "AVAILABLE" : "OUT_OF_STOCK");
            return productRepository.save(p);
        }
        return null;
    }
}
