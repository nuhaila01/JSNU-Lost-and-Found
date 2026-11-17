package com.jsnu.lostfound.dto;

import jakarta.validation.constraints.NotBlank;
public record StatusRequest(@NotBlank String status) {}
