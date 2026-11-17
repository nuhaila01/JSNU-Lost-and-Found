package com.jsnu.lostfound.dto;

public record AuthResponse(
        String token,
        String tokenType,
        Long userId,
        String studentId,
        String fullName,
        String role
) {}