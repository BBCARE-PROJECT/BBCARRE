package com.example.demo.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.*;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.util.*;

@Service
public class PayOSService {

    @Value("${payos.client-id:YOUR_PAYOS_CLIENT_ID}")
    private String clientId;

    @Value("${payos.api-key:YOUR_PAYOS_API_KEY}")
    private String apiKey;

    @Value("${payos.checksum-key:YOUR_PAYOS_CHECKSUM_KEY}")
    private String checksumKey;

    @Value("${payos.return-url:http://localhost:8080/?payment=success}")
    private String returnUrl;

    @Value("${payos.cancel-url:http://localhost:8080/?payment=cancel}")
    private String cancelUrl;

    private final RestTemplate restTemplate = createTrustAllRestTemplate();

    private static RestTemplate createTrustAllRestTemplate() {
        try {
            javax.net.ssl.TrustManager[] trustAllCerts = new javax.net.ssl.TrustManager[]{
                new javax.net.ssl.X509TrustManager() {
                    public java.security.cert.X509Certificate[] getAcceptedIssuers() { return null; }
                    public void checkClientTrusted(java.security.cert.X509Certificate[] certs, String authType) {}
                    public void checkServerTrusted(java.security.cert.X509Certificate[] certs, String authType) {}
                }
            };
            javax.net.ssl.SSLContext sc = javax.net.ssl.SSLContext.getInstance("TLS");
            sc.init(null, trustAllCerts, new java.security.SecureRandom());
            javax.net.ssl.HttpsURLConnection.setDefaultSSLSocketFactory(sc.getSocketFactory());
            javax.net.ssl.HttpsURLConnection.setDefaultHostnameVerifier((hostname, session) -> true);

            org.springframework.http.client.SimpleClientHttpRequestFactory factory = new org.springframework.http.client.SimpleClientHttpRequestFactory();
            return new RestTemplate(factory);
        } catch (Exception e) {
            return new RestTemplate();
        }
    }

    private static final String PAYOS_API_URL = "https://api-merchant.payos.vn/v2/payment-requests";

    public boolean isConfigured() {
        return clientId != null && !clientId.contains("YOUR_") && !clientId.isBlank()
                && apiKey != null && !apiKey.contains("YOUR_") && !apiKey.isBlank()
                && checksumKey != null && !checksumKey.contains("YOUR_") && !checksumKey.isBlank();
    }

    /**
     * Tạo mã HMAC SHA256 để ký chữ ký bảo mật PayOS
     */
    public String createSignature(String data, String key) {
        try {
            Mac sha256_HMAC = Mac.getInstance("HmacSHA256");
            SecretKeySpec secret_key = new SecretKeySpec(key.getBytes(StandardCharsets.UTF_8), "HmacSHA256");
            sha256_HMAC.init(secret_key);
            byte[] bytes = sha256_HMAC.doFinal(data.getBytes(StandardCharsets.UTF_8));
            StringBuilder sb = new StringBuilder();
            for (byte b : bytes) {
                sb.append(String.format("%02x", b));
            }
            return sb.toString();
        } catch (Exception e) {
            throw new RuntimeException("Lỗi tạo signature PayOS: " + e.getMessage());
        }
    }

    /**
     * Tạo link thanh toán PayOS
     * @param orderCode Mã đơn hàng kiểu số nguyên (ví dụ: 8821 hoặc timestamp)
     * @param amount Số tiền (VND)
     * @param description Mô tả đơn hàng (tối đa 25 ký tự)
     */
    public Map<String, Object> createPaymentLink(long orderCode, int amount, String description, String buyerName, String buyerPhone) {
        // Rút gọn description <= 25 ký tự theo quy định PayOS
        if (description == null || description.isBlank()) {
            description = "BBCARE " + orderCode;
        }
        if (description.length() > 25) {
            description = description.substring(0, 25);
        }

        // Tạo chuỗi signature theo chuẩn PayOS: amount={amount}&cancelUrl={cancelUrl}&description={description}&orderCode={orderCode}&returnUrl={returnUrl}
        String rawData = String.format("amount=%d&cancelUrl=%s&description=%s&orderCode=%d&returnUrl=%s",
                amount, cancelUrl, description, orderCode, returnUrl);
        String signature = createSignature(rawData, checksumKey);

        Map<String, Object> requestBody = new HashMap<>();
        requestBody.put("orderCode", orderCode);
        requestBody.put("amount", amount);
        requestBody.put("description", description);
        requestBody.put("returnUrl", returnUrl);
        requestBody.put("cancelUrl", cancelUrl);
        requestBody.put("signature", signature);
        if (buyerName != null && !buyerName.isBlank()) requestBody.put("buyerName", buyerName);
        if (buyerPhone != null && !buyerPhone.isBlank()) requestBody.put("buyerPhone", buyerPhone);

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        headers.set("x-client-id", clientId);
        headers.set("x-api-key", apiKey);

        HttpEntity<Map<String, Object>> entity = new HttpEntity<>(requestBody, headers);

        try {
            ResponseEntity<Map> response = restTemplate.postForEntity(PAYOS_API_URL, entity, Map.class);
            if (response.getStatusCode() == HttpStatus.OK && response.getBody() != null) {
                Map<String, Object> respBody = response.getBody();
                String code = String.valueOf(respBody.get("code"));
                if ("00".equals(code)) {
                    return (Map<String, Object>) respBody.get("data");
                } else {
                    throw new RuntimeException("PayOS Error: " + respBody.get("desc"));
                }
            }
        } catch (Exception e) {
            throw new RuntimeException("Không thể kết nối PayOS: " + e.getMessage());
        }

        return Collections.emptyMap();
    }

    public boolean isPaymentPaidOnPayOS(long orderCode) {
        if (!isConfigured()) return false;
        try {
            HttpHeaders headers = new HttpHeaders();
            headers.set("x-client-id", clientId);
            headers.set("x-api-key", apiKey);
            HttpEntity<Void> entity = new HttpEntity<>(headers);

            String url = "https://api-merchant.payos.vn/v2/payment-requests/" + orderCode;
            ResponseEntity<Map> response = restTemplate.exchange(url, HttpMethod.GET, entity, Map.class);
            if (response.getStatusCode() == HttpStatus.OK && response.getBody() != null) {
                Map<String, Object> respBody = response.getBody();
                if ("00".equals(String.valueOf(respBody.get("code")))) {
                    Map<String, Object> data = (Map<String, Object>) respBody.get("data");
                    if (data != null) {
                        String status = String.valueOf(data.get("status"));
                        return "PAID".equalsIgnoreCase(status);
                    }
                }
            }
        } catch (Exception ignored) {}
        return false;
    }

    /**
     * Xác thực Webhook gửi từ PayOS xem có đúng chữ ký bảo mật không
     */
    public boolean verifyWebhookSignature(Map<String, Object> webhookData, String receivedSignature) {
        if (!isConfigured() || receivedSignature == null) return false;
        try {
            // Sắp xếp các key trong webhookData theo alphabet để tạo signature đối chiếu
            List<String> keys = new ArrayList<>(webhookData.keySet());
            Collections.sort(keys);
            StringBuilder sb = new StringBuilder();
            for (int i = 0; i < keys.size(); i++) {
                String k = keys.get(i);
                Object val = webhookData.get(k);
                if (val != null) {
                    if (sb.length() > 0) sb.append("&");
                    sb.append(k).append("=").append(val);
                }
            }
            String calculated = createSignature(sb.toString(), checksumKey);
            return calculated.equalsIgnoreCase(receivedSignature);
        } catch (Exception e) {
            return false;
        }
    }
}

