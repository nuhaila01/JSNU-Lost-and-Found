package com.jsnu.lostfound.controller;

import com.jsnu.lostfound.dto.PostResponse;
import com.jsnu.lostfound.dto.RoleRequest;
import com.jsnu.lostfound.dto.StatusRequest;
import com.jsnu.lostfound.entity.Post;
import com.jsnu.lostfound.entity.Report;
import com.jsnu.lostfound.entity.User;
import com.jsnu.lostfound.repository.PostRepository;
import com.jsnu.lostfound.repository.ReportRepository;
import com.jsnu.lostfound.repository.UserRepository;
import jakarta.validation.Valid;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.transaction.annotation.Transactional;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Locale;
import java.util.Map;

@RestController
@RequestMapping("/api/admin")
public class AdminController {
    private final PostRepository posts;
    private final UserRepository users;
    private final ReportRepository reports;
    public AdminController(PostRepository posts, UserRepository users, ReportRepository reports) {
        this.posts = posts; this.users = users; this.reports = reports;
    }

    @GetMapping("/posts")
    @Transactional(readOnly = true)
    public List<PostResponse> allPosts() {
        return posts.findAll(Sort.by(Sort.Direction.DESC, "createdAt")).stream().map(PostResponse::from).toList();
    }

    @DeleteMapping("/posts/{postId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void archivePost(@PathVariable Long postId) {
        Post post = posts.findById(postId).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Post not found"));
        post.setStatus("ARCHIVED"); posts.save(post);
    }

    @GetMapping("/users")
    @Transactional(readOnly = true)
    public List<Map<String,Object>> allUsers() {
        return users.findAll(Sort.by(Sort.Direction.ASC, "createdAt")).stream().map(u -> Map.<String,Object>of(
            "userId", u.getUserId(), "studentId", u.getStudentId(), "fullName", u.getFullName(),
            "email", u.getEmail() == null ? "" : u.getEmail(), "role", u.getRole(),
            "accountStatus", u.getAccountStatus(), "createdAt", u.getCreatedAt()
        )).toList();
    }

    @PatchMapping("/users/{userId}/status")
    public Map<String,Object> updateUserStatus(@PathVariable Long userId, @Valid @RequestBody StatusRequest request, Authentication auth) {
        User target = users.findById(userId).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));
        String status = request.status().trim().toUpperCase(Locale.ROOT);
        if (!List.of("ACTIVE", "DISABLED").contains(status)) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Status must be ACTIVE or DISABLED");
        if (target.getStudentId().equals(auth.getName()) && status.equals("DISABLED")) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "You cannot disable your own account.");
        target.setAccountStatus(status); users.save(target);
        return Map.of("message", "User account updated.", "accountStatus", status);
    }

    @PatchMapping("/users/{userId}/role")
    public Map<String,Object> updateUserRole(@PathVariable Long userId, @Valid @RequestBody RoleRequest request, Authentication auth) {
        User target = users.findById(userId).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));
        String role = request.role().trim().toUpperCase(Locale.ROOT);
        if (!List.of("STUDENT", "ADMIN").contains(role)) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Role must be STUDENT or ADMIN");
        if (target.getStudentId().equals(auth.getName()) && role.equals("STUDENT")) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "You cannot remove your own administrator role.");
        target.setRole(role); users.save(target);
        return Map.of("message", "User role updated. The user must log in again.", "role", role);
    }

    @GetMapping("/reports")
    @Transactional(readOnly = true)
    public List<Map<String,Object>> allReports() {
        return reports.findAllByOrderByCreatedAtDesc().stream().map(r -> reportMap(r)).toList();
    }

    @PatchMapping("/reports/{reportId}")
    public Map<String,Object> reviewReport(@PathVariable Long reportId, @Valid @RequestBody StatusRequest request, Authentication auth) {
        Report report = reports.findById(reportId).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Report not found"));
        String status = request.status().trim().toUpperCase(Locale.ROOT);
        if (!List.of("REVIEWED", "DISMISSED").contains(status)) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Status must be REVIEWED or DISMISSED");
        User admin = users.findByStudentId(auth.getName()).orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Admin not found"));
        report.setStatus(status); report.setReviewedAt(LocalDateTime.now()); report.setReviewedBy(admin); reports.save(report);
        return Map.of("message", "Report review saved.", "status", status);
    }

    private Map<String,Object> reportMap(Report r) {
        return Map.of("reportId", r.getReportId(), "postId", r.getPost().getPostId(),
            "postTitle", r.getPost().getTitle(), "postStatus", r.getPost().getStatus(),
            "reporterName", r.getReporter().getFullName(), "reporterStudentId", r.getReporter().getStudentId(),
            "reason", r.getReason(), "details", r.getDetails() == null ? "" : r.getDetails(),
            "status", r.getStatus(), "createdAt", r.getCreatedAt());
    }
}
