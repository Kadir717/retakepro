package com.cloudware.service;

import com.cloudware.dto.Dtos.*;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.util.Map;
import java.util.Objects;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Authentication service.
 *
 * NOTE: This implementation stores tokens in memory for simplicity.
 * In production, use JWT (io.jsonwebtoken / spring-security-oauth2)
 * and store sessions in Redis for multi-instance support.
 */
@Service
public class AuthService {

    private final JdbcTemplate jdbc;

    /** In-memory token store. Replace with JWT/Redis in production. */
    private final Map<String, UserDto> sessions = new ConcurrentHashMap<>();

    public AuthService(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public LoginResponse login(LoginRequest request) {
        var users = jdbc.query(
            """
            SELECT id, full_name, email, role, department, password
            FROM app_users
            WHERE LOWER(email) = LOWER(?)
            """,
            (rs, rowNum) -> Map.of(
                "id",         (Object) rs.getLong("id"),
                "fullName",   rs.getString("full_name"),
                "email",      rs.getString("email"),
                "role",       rs.getString("role"),
                "department", rs.getString("department"),
                "password",   rs.getString("password")
            ),
            request.email()
        );

        if (users.isEmpty() || !Objects.equals(users.get(0).get("password"), request.password())) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid email or password");
        }

        var u = users.get(0);
        var dto = new UserDto(
            (Long) u.get("id"),
            (String) u.get("fullName"),
            (String) u.get("email"),
            (String) u.get("role"),
            (String) u.get("department")
        );

        String token = UUID.randomUUID().toString();
        sessions.put(token, dto);
        return new LoginResponse(token, dto);
    }

    /**
     * Validates the Authorization header and returns the authenticated user.
     * Throws 401 if the token is missing or invalid.
     */
    public UserDto require(String authHeader) {
        if (authHeader == null || !authHeader.startsWith("Bearer ")) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Missing token");
        }
        String token = authHeader.substring(7);
        UserDto user = sessions.get(token);
        if (user == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid or expired token");
        }
        return user;
    }
}
