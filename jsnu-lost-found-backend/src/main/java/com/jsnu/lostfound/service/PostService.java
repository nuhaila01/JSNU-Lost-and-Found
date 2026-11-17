
package com.jsnu.lostfound.service;

import com.jsnu.lostfound.dto.PostRequest;
import com.jsnu.lostfound.dto.PostResponse;
import com.jsnu.lostfound.entity.Category;
import com.jsnu.lostfound.entity.Post;
import com.jsnu.lostfound.entity.User;
import com.jsnu.lostfound.repository.CategoryRepository;
import com.jsnu.lostfound.repository.PostRepository;
import com.jsnu.lostfound.repository.UserRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.Locale;

@Service
public class PostService {

    private final PostRepository postRepository;
    private final UserRepository userRepository;
    private final CategoryRepository categoryRepository;

    public PostService(
            PostRepository postRepository,
            UserRepository userRepository,
            CategoryRepository categoryRepository
    ) {
        this.postRepository = postRepository;
        this.userRepository = userRepository;
        this.categoryRepository = categoryRepository;
    }

    @Transactional(readOnly = true)
    public Page<PostResponse> searchPosts(
            String type,
            Integer categoryId,
            String status,
            String search,
            int page,
            int size
    ) {
        if (page < 0 || size < 1 || size > 100) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Page must be non-negative and size must be between 1 and 100"
            );
        }

        String normalizedType = normalizeOptional(type);
        String normalizedStatus = normalizeOptional(status);
        String normalizedSearch = normalizeOptional(search);

        if (normalizedType != null
                && !normalizedType.equals("LOST")
                && !normalizedType.equals("FOUND")) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Type must be LOST or FOUND"
            );
        }

        if (normalizedStatus != null
                && !normalizedStatus.equals("ACTIVE")
                && !normalizedStatus.equals("RESOLVED")) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Public post status must be ACTIVE or RESOLVED"
            );
        }

        Pageable pageable = PageRequest.of(
                page,
                size,
                Sort.by(Sort.Direction.DESC, "createdAt")
        );

        return postRepository.searchPosts(
                normalizedType,
                categoryId,
                normalizedStatus == null ? "ACTIVE" : normalizedStatus,
                normalizedSearch,
                pageable
        ).map(PostResponse::from);
    }

    @Transactional(readOnly = true)
    public PostResponse getPost(Long postId) {
        Post post = findPost(postId);

        if ("ARCHIVED".equals(post.getStatus())) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Post not found"
            );
        }

        return PostResponse.from(post);
    }

    @Transactional
    public PostResponse createPost(String studentId, PostRequest request) {
        User user = findActiveUser(studentId);
        Category category = findCategory(request.categoryId());

        String postType = normalizePostType(request.postType());
        String location = validateAndNormalizeLocation(
                postType,
                request.location()
        );

        Post post = new Post();
        post.setUser(user);
        post.setCategory(category);
        post.setPostType(postType);
        post.setTitle(request.title().trim());
        post.setDescription(request.description().trim());
        post.setLocation(location);
        post.setEventDate(request.eventDate());
        post.setContactMethod(normalizeContactMethod(request.contactMethod()));
        post.setContactInformation(normalizeOptionalText(
                request.contactInformation()
        ));
        post.setStatus("ACTIVE");

        return PostResponse.from(postRepository.save(post));
    }

    @Transactional
    public PostResponse updatePost(
            Long postId,
            String studentId,
            PostRequest request
    ) {
        User user = findActiveUser(studentId);
        Post post = findPost(postId);

        checkOwnership(post, user);

        if (!"ACTIVE".equals(post.getStatus())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Only active posts can be edited"
            );
        }

        Category category = findCategory(request.categoryId());

        String postType = normalizePostType(request.postType());
        String location = validateAndNormalizeLocation(
                postType,
                request.location()
        );

        post.setCategory(category);
        post.setPostType(postType);
        post.setTitle(request.title().trim());
        post.setDescription(request.description().trim());
        post.setLocation(location);
        post.setEventDate(request.eventDate());
        post.setContactMethod(normalizeContactMethod(request.contactMethod()));
        post.setContactInformation(normalizeOptionalText(
                request.contactInformation()
        ));

        return PostResponse.from(postRepository.save(post));
    }

    @Transactional
    public PostResponse resolvePost(Long postId, String studentId) {
        User user = findActiveUser(studentId);
        Post post = findPost(postId);

        checkOwnership(post, user);

        if (!"ACTIVE".equals(post.getStatus())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Only active posts can be resolved"
            );
        }

        post.setStatus("RESOLVED");
        post.setResolvedAt(LocalDateTime.now());
        post.setResolvedBy(user);

        return PostResponse.from(postRepository.save(post));
    }

    @Transactional
    public void archivePost(Long postId, String studentId) {
        User user = findActiveUser(studentId);
        Post post = findPost(postId);

        checkOwnership(post, user);

        if ("ARCHIVED".equals(post.getStatus())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Post is already archived"
            );
        }

        post.setStatus("ARCHIVED");
        postRepository.save(post);
    }

    private String validateAndNormalizeLocation(
            String postType,
            String location
    ) {
        String normalizedLocation = normalizeOptionalText(location);

        if ("FOUND".equals(postType)
                && normalizedLocation == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Location is required for found items."
            );
        }

        return normalizedLocation;
    }

    private String normalizePostType(String value) {
        if (value == null || value.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Post type is required."
            );
        }

        String normalized = value.trim().toUpperCase(Locale.ROOT);

        if (!normalized.equals("LOST") && !normalized.equals("FOUND")) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Type must be LOST or FOUND"
            );
        }

        return normalized;
    }

    private Post findPost(Long postId) {
        return postRepository.findById(postId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Post not found"
                ));
    }

    private User findActiveUser(String studentId) {
        User user = userRepository.findByStudentId(studentId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED,
                        "User not found"
                ));

        if (!"ACTIVE".equals(user.getAccountStatus())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Your account is disabled"
            );
        }

        return user;
    }

    private Category findCategory(Integer categoryId) {
        Category category = categoryRepository.findById(categoryId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Category not found"
                ));

        if (!category.isActive()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "This category is inactive"
            );
        }

        return category;
    }

    private void checkOwnership(Post post, User user) {
        if (!post.getUser().getUserId().equals(user.getUserId())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "You can only modify your own posts"
            );
        }
    }

    private String normalizeContactMethod(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }

        String normalized = value.trim().toUpperCase(Locale.ROOT);

        if (!normalized.equals("WECHAT")
                && !normalized.equals("PHONE")
                && !normalized.equals("EMAIL")
                && !normalized.equals("OTHER")) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Contact method must be WeChat, Phone, Email, or Other"
            );
        }

        return normalized;
    }

    private String normalizeOptionalText(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }

        return value.trim();
    }

    private String normalizeOptional(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }

        return value.trim().toUpperCase(Locale.ROOT);
    }
}
