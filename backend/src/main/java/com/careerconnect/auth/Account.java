package com.careerconnect.auth;

import java.time.OffsetDateTime;

public record Account(long id, String email, String fullName, String location, String headline,
                      String bio, String photoUrl, String skills, OffsetDateTime createdAt) {
    public record Profile(String fullName, String location, String headline, String bio, String photoUrl, String skills) {}
    public record Credentials(String fullName, String email, String password) {}
    public record AuthResponse(String token, Account account) {}
    public record ProfileUpdate(String fullName, String location, String headline, String bio, String photoUrl, String skills) {}
}
