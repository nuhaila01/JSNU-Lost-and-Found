
package com.jsnu.lostfound.security;

import com.jsnu.lostfound.entity.User;
import com.jsnu.lostfound.repository.UserRepository;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.List;
import java.util.Optional;

@Component
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    private final JwtService jwtService;
    private final UserRepository userRepository;

    public JwtAuthenticationFilter(
            JwtService jwtService,
            UserRepository userRepository
    ) {
        this.jwtService = jwtService;
        this.userRepository = userRepository;
    }

    // Login and registration do not require JWT authentication.
    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        String path = request.getServletPath();

        return path.startsWith("/api/auth/")
                || request.getMethod().equalsIgnoreCase("OPTIONS");
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain
    ) throws ServletException, IOException {

        String authHeader = request.getHeader("Authorization");

        if (authHeader == null || !authHeader.startsWith("Bearer ")) {
            filterChain.doFilter(request, response);
            return;
        }

        String token = authHeader.substring(7);

        try {
            if (!jwtService.isTokenValid(token)) {
                System.err.println("JWT ERROR: Invalid or expired token");
                filterChain.doFilter(request, response);
                return;
            }

            String studentId = jwtService.extractStudentId(token);

            Optional<User> optionalUser =
                    userRepository.findByStudentId(studentId);

            if (optionalUser.isEmpty()) {
                System.err.println("JWT ERROR: Student not found");
                filterChain.doFilter(request, response);
                return;
            }

            User user = optionalUser.get();

            if (!"ACTIVE".equalsIgnoreCase(user.getAccountStatus())) {
                System.err.println("JWT ERROR: Account is not active");
                filterChain.doFilter(request, response);
                return;
            }

            UsernamePasswordAuthenticationToken authentication =
                    new UsernamePasswordAuthenticationToken(
                            studentId,
                            null,
                            List.of(
                                    new SimpleGrantedAuthority(
                                            "ROLE_" + user.getRole()
                                    )
                            )
                    );

            SecurityContextHolder.getContext()
                    .setAuthentication(authentication);

            System.out.println(
                    "JWT SUCCESS: Authenticated student " + studentId
            );

        } catch (Exception e) {
            SecurityContextHolder.clearContext();

            System.err.println(
                    "JWT FILTER ERROR: " + e.getMessage()
            );

            // Continue the chain. Protected endpoints will still
            // require authentication through Spring Security.
        }

        filterChain.doFilter(request, response);
    }
}
