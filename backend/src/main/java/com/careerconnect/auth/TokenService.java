package com.careerconnect.auth;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import java.time.Instant;
import java.util.Date;
import javax.crypto.SecretKey;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

@Service
public class TokenService {
    private final SecretKey key;
    private final long lifetimeHours;

    TokenService(@Value("${app.auth.secret}") String secret,
                 @Value("${app.auth.token-hours}") long lifetimeHours) {
        byte[] bytes = secret.getBytes(java.nio.charset.StandardCharsets.UTF_8);
        if (bytes.length < 32) throw new IllegalArgumentException("AUTH_SECRET must contain at least 32 bytes (or be a base64-encoded 32-byte secret).");
        this.key = Keys.hmacShaKeyFor(bytes);
        this.lifetimeHours = Math.max(1, lifetimeHours);
    }

    public String issue(Account account) {
        Instant now = Instant.now();
        return Jwts.builder().subject(Long.toString(account.id())).claim("email", account.email())
            .issuedAt(Date.from(now)).expiration(Date.from(now.plusSeconds(lifetimeHours * 3600)))
            .signWith(key).compact();
    }

    public String issueEmployer(long id) {
        Instant now = Instant.now();
        return Jwts.builder().subject("employer:" + id).issuedAt(Date.from(now))
            .expiration(Date.from(now.plusSeconds(lifetimeHours * 3600))).signWith(key).compact();
    }

    public String verify(String token) {
        Claims claims = Jwts.parser().verifyWith(key).build().parseSignedClaims(token).getPayload();
        return claims.getSubject();
    }
}
