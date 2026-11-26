
package com.jsnu.lostfound.repository;

import com.jsnu.lostfound.entity.Post;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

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

    // Existing method: retrieve recent active posts for AI.
    @Query("""
        SELECT p FROM Post p
        JOIN FETCH p.category
        WHERE p.status = 'ACTIVE'
          AND p.postType = :postType
        ORDER BY p.createdAt DESC
        """)
    List<Post> findActivePostsForAiMatching(
            @Param("postType") String postType,
            Pageable pageable
    );

    // New method: search relevant active posts for Xiao Yue.
    @Query("""
        SELECT p FROM Post p
        JOIN FETCH p.category c
        WHERE p.status = 'ACTIVE'
          AND (:postType IS NULL OR p.postType = :postType)
          AND (
              LOWER(p.title) LIKE LOWER(CONCAT('%', :keyword, '%'))
              OR LOWER(p.description) LIKE LOWER(CONCAT('%', :keyword, '%'))
              OR LOWER(COALESCE(p.location, '')) LIKE LOWER(CONCAT('%', :keyword, '%'))
              OR LOWER(c.categoryName) LIKE LOWER(CONCAT('%', :keyword, '%'))
          )
        ORDER BY p.createdAt DESC
        """)
    List<Post> searchActivePostsForAi(
            @Param("keyword") String keyword,
            @Param("postType") String postType,
            Pageable pageable
    );
}
