package com.jsnu.lostfound.controller;

import com.jsnu.lostfound.dto.PostRequest;
import com.jsnu.lostfound.dto.PostResponse;
import com.jsnu.lostfound.service.PostService;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/posts")
public class PostController {

    private final PostService postService;

    public PostController(PostService postService) {
        this.postService = postService;
    }

    @GetMapping
    public Page<PostResponse> searchPosts(
            @RequestParam(required = false) String type,
            @RequestParam(required = false) Integer categoryId,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String search,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size
    ) {
        return postService.searchPosts(
                type, categoryId, status, search, page, size
        );
    }

    @GetMapping("/{postId}")
    public PostResponse getPost(@PathVariable Long postId) {
        return postService.getPost(postId);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public PostResponse createPost(
            @Valid @RequestBody PostRequest request,
            Authentication authentication
    ) {
        return postService.createPost(
                authentication.getName(), request
        );
    }

    @PutMapping("/{postId}")
    public PostResponse updatePost(
            @PathVariable Long postId,
            @Valid @RequestBody PostRequest request,
            Authentication authentication
    ) {
        return postService.updatePost(
                postId, authentication.getName(), request
        );
    }

    @PatchMapping("/{postId}/resolve")
    public PostResponse resolvePost(
            @PathVariable Long postId,
            Authentication authentication
    ) {
        return postService.resolvePost(
                postId, authentication.getName()
        );
    }

    @DeleteMapping("/{postId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void archivePost(
            @PathVariable Long postId,
            Authentication authentication
    ) {
        postService.archivePost(
                postId, authentication.getName()
        );
    }
}