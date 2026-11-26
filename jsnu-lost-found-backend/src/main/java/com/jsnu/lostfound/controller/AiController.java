
package com.jsnu.lostfound.controller;

import com.jsnu.lostfound.service.AiService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/ai")
public class AiController {

    private final AiService aiService;

    public AiController(AiService aiService) {
        this.aiService = aiService;
    }

    @PostMapping("/chat")
    public ResponseEntity<Map<String, String>> chat(
            @RequestBody Map<String, String> request,
            Authentication authentication
    ) {
        String message = request.get("message");

        String response = aiService.chat(authentication.getName(), message);

        return ResponseEntity.ok(
                Map.of("reply", response)
        );
    }
}
