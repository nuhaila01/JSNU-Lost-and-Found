package com.jsnu.lostfound.controller;

import com.jsnu.lostfound.dto.CreateReportRequest;
import com.jsnu.lostfound.entity.Post;
import com.jsnu.lostfound.entity.Report;
import com.jsnu.lostfound.entity.User;
import com.jsnu.lostfound.repository.PostRepository;
import com.jsnu.lostfound.repository.ReportRepository;
import com.jsnu.lostfound.repository.UserRepository;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.transaction.annotation.Transactional;

@RestController
@RequestMapping("/api/posts/{postId}/reports")
public class ReportController {
    private final PostRepository posts;
    private final UserRepository users;
    private final ReportRepository reports;
    public ReportController(PostRepository posts, UserRepository users, ReportRepository reports) {
        this.posts = posts; this.users = users; this.reports = reports;
    }
    @PostMapping
    @Transactional
    @ResponseStatus(HttpStatus.CREATED)
    public void reportPost(@PathVariable Long postId, @Valid @RequestBody CreateReportRequest request, Authentication auth) {
        User reporter = users.findByStudentId(auth.getName()).orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User not found"));
        if (!"ACTIVE".equalsIgnoreCase(reporter.getAccountStatus())) throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Your account is disabled.");
        Post post = posts.findById(postId).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Post not found"));
        if ("ARCHIVED".equals(post.getStatus())) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Post not found");
        if (post.getUser().getUserId().equals(reporter.getUserId())) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "You cannot report your own post.");
        Report report = new Report(); report.setPost(post); report.setReporter(reporter);
        report.setReason(request.reason().trim()); report.setDetails(request.details() == null ? null : request.details().trim());
        reports.save(report);
    }
}
