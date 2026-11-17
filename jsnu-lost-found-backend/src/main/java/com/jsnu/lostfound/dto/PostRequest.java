
package com.jsnu.lostfound.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;

public record PostRequest(
        @NotNull
        Integer categoryId,

        @NotBlank
        @Pattern(
                regexp = "LOST|FOUND",
                message = "Type must be LOST or FOUND"
        )
        String postType,

        @NotBlank
        @Size(max = 150)
        String title,

        @NotBlank
        @Size(max = 10000)
        String description,

        @Size(max = 200)
        String location,

        LocalDate eventDate,

        @Size(max = 30)
        String contactMethod,

        @Size(max = 255)
        String contactInformation
) {}
