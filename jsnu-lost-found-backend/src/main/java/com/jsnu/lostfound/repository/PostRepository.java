package com.jsnu.lostfound.repository;

import com.jsnu.lostfound.entity.Post;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface PostRepository extends JpaRepository<Post, Long> {

    @Query("""
        SELECT p FROM Post p
        WHERE (:postType IS NULL OR p.postType = :postType)
          AND (:categoryId IS NULL OR p.category.categoryId = :categoryId)
          AND (:status IS NULL OR p.status = :status)
          AND (
              :search IS NULL
              OR LOWER(p.title) LIKE LOWER(CONCAT('%', :search, '%'))
              OR LOWER(p.description) LIKE LOWER(CONCAT('%', :search, '%'))
              OR LOWER(COALESCE(p.location, '')) LIKE LOWER(CONCAT('%', :search, '%'))
          )
        """)
    Page<Post> searchPosts(
            @Param("postType") String postType,
            @Param("categoryId") Integer categoryId,
            @Param("status") String status,
            @Param("search") String search,
            Pageable pageable
    );
}