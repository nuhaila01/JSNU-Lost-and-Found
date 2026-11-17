package com.jsnu.lostfound.dto;

import jakarta.validation.constraints.NotBlank;
public record RoleRequest(@NotBlank String role) {}
