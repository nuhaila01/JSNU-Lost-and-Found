package com.jsnu.lostfound.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class BailianService {
    private final String apiKey;
    private final String model;
    private final String baseUrl;
    private final HttpClient client = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(20)).build();
    private final ObjectMapper mapper = new ObjectMapper();

    public BailianService(@Value("${bailian.api.key:}") String apiKey,
                          @Value("${bailian.api.model:qwen3.8-flash}") String model,
                          @Value("${bailian.api.base-url:https://dashscope.aliyuncs.com/compatible-mode/v1}") String baseUrl) {
        this.apiKey = apiKey == null ? "" : apiKey.trim();
        this.model = model;
        this.baseUrl = baseUrl.replaceAll("/+$", "");
    }

    public String generateResponse(String systemPrompt, String userMessage) {
        if (apiKey.isBlank()) throw new IllegalStateException("Bailian API key is not configured.");
        try {
            List<Map<String, String>> messages = new ArrayList<>();
            messages.add(Map.of("role", "system", "content", systemPrompt));
            messages.add(Map.of("role", "user", "content", userMessage));
            Map<String, Object> body = new LinkedHashMap<>();
            body.put("model", model);
            body.put("messages", messages);
            body.put("temperature", 0.7);
            body.put("max_tokens", 1000);
            HttpRequest request = HttpRequest.newBuilder(URI.create(baseUrl + "/chat/completions"))
                    .timeout(Duration.ofSeconds(90))
                    .header("Authorization", "Bearer " + apiKey)
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(mapper.writeValueAsString(body)))
                    .build();
            HttpResponse<String> response = client.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() < 200 || response.statusCode() >= 300) {
                throw new IllegalStateException("Bailian API returned HTTP " + response.statusCode());
            }
            JsonNode content = mapper.readTree(response.body()).path("choices").path(0)
                    .path("message").path("content");
            if (content.isMissingNode() || content.isNull() || content.asText().isBlank()) {
                throw new IllegalStateException("Bailian returned an empty response.");
            }
            return content.asText().trim();
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new IllegalStateException("Bailian request interrupted.", e);
        } catch (Exception e) {
            if (e instanceof IllegalStateException state) throw state;
            String detail = e.getMessage() == null ? e.getClass().getSimpleName() : e.getMessage();
            System.err.println("Bailian transport/response error: " + e.getClass().getSimpleName() + ": " + detail);
            throw new IllegalStateException("Bailian request failed (" + e.getClass().getSimpleName() + "): " + detail, e);
        }
    }
}
