package com.jsnu.lostfound.service;

import com.jsnu.lostfound.dto.AuthResponse;
import com.jsnu.lostfound.dto.LoginRequest;
import com.jsnu.lostfound.dto.RegisterRequest;
import com.jsnu.lostfound.entity.User;
import com.jsnu.lostfound.repository.UserRepository;
import com.jsnu.lostfound.security.JwtService;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public AuthService(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService
    ) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    @Transactional
    public AuthResponse register(RegisterRequest request) {
        String studentId = request.studentId().trim();

        if (userRepository.existsByStudentId(studentId)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "Student ID is already registered"
            );
        }

        String email = request.email() == null || request.email().isBlank()
                ? null : request.email().trim();

        if (email != null && userRepository.existsByEmail(email)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "Email is already registered"
            );
        }

        User user = new User();
        user.setStudentId(studentId);
        user.setPasswordHash(passwordEncoder.encode(request.password()));
        user.setFullName(request.fullName().trim());
        user.setEmail(email);
        user.setRole("STUDENT");
        user.setAccountStatus("ACTIVE");

        User savedUser = userRepository.save(user);

        String token = jwtService.generateToken(
                savedUser.getUserId(),
                savedUser.getStudentId(),
                savedUser.getRole()
        );

        return toResponse(savedUser, token);
    }

    public AuthResponse login(LoginRequest request) {
        User user = userRepository.findByStudentId(request.studentId().trim())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED, "Incorrect student ID or password. Please try again."
                ));

        if (!"ACTIVE".equals(user.getAccountStatus())
                || !passwordEncoder.matches(
                request.password(), user.getPasswordHash())) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED, "Incorrect student ID or password. Please try again."
            );
        }

        String token = jwtService.generateToken(
                user.getUserId(), user.getStudentId(), user.getRole()
        );

        return toResponse(user, token);
    }

    private AuthResponse toResponse(User user, String token) {
        return new AuthResponse(
                token,
                "Bearer",
                user.getUserId(),
                user.getStudentId(),
                user.getFullName(),
                user.getRole()
        );
    }
}