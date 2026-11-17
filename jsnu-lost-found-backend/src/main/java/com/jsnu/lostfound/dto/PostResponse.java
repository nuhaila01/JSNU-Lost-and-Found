package com.jsnu.lostfound.dto;

import com.jsnu.lostfound.entity.Post;

import java.time.LocalDate;
import java.time.LocalDateTime;

public record PostResponse(
        Long postId,
        String postType,
        String title,
        String description,
        String location,
        LocalDate eventDate,
        String status,
        Integer categoryId,
        String categoryName,
        Long userId,
        String posterName,
        LocalDateTime createdAt,
        LocalDateTime updatedAt,
        LocalDateTime resolvedAt,
        String contactMethod,
        String contactInformation
) {
    public static PostResponse from(Post post) {
        return new PostResponse(
                post.getPostId(),
                post.getPostType(),
                post.getTitle(),
                post.getDescription(),
                post.getLocation(),
                post.getEventDate(),
                post.getStatus(),
                post.getCategory().getCategoryId(),
                post.getCategory().getCategoryName(),
                post.getUser().getUserId(),
                post.getUser().getFullName(),
                post.getCreatedAt(),
                post.getUpdatedAt(),
                post.getResolvedAt(),
                post.getContactMethod(),
                post.getContactInformation()
        );
    }
}
