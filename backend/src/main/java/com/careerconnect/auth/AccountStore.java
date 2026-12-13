package com.careerconnect.auth;

import java.util.Optional;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository
public class AccountStore {
    private final JdbcClient jdbc;

    AccountStore(JdbcClient jdbc) { this.jdbc = jdbc; }

    public record LoginRow(long id, String email, String passwordHash, String fullName, String location,
                           String headline, String bio, String photoUrl, String skills, java.time.OffsetDateTime createdAt) {
        Account account() { return new Account(id, email, fullName, location, headline, bio, photoUrl, skills, createdAt); }
    }

    public Optional<LoginRow> byEmail(String email) {
        return jdbc.sql("select id,email,password_hash,full_name,location,headline,bio,photo_url,skills,created_at from cc_user where lower(email)=lower(:email)")
            .param("email", email).query(LoginRow.class).optional();
    }

    public Optional<Account> byId(long id) {
        return jdbc.sql("select id,email,password_hash,full_name,location,headline,bio,photo_url,skills,created_at from cc_user where id=:id")
            .param("id", id).query(LoginRow.class).optional().map(LoginRow::account);
    }

    public Account create(String email, String passwordHash, String fullName) {
        return jdbc.sql("insert into cc_user(email,password_hash,full_name) values (:email,:hash,:name) returning id,email,password_hash,full_name,location,headline,bio,photo_url,skills,created_at")
            .param("email", email).param("hash", passwordHash).param("name", fullName)
            .query(LoginRow.class).single().account();
    }

    public Account update(long id, Account.ProfileUpdate profile) {
        return jdbc.sql("""
            update cc_user set full_name=:name,location=:location,headline=:headline,bio=:bio,
            photo_url=:photo,skills=coalesce(:skills, skills),updated_at=now() where id=:id
            returning id,email,password_hash,full_name,location,headline,bio,photo_url,skills,created_at
            """).param("name", profile.fullName()).param("location", profile.location())
            .param("headline", profile.headline()).param("bio", profile.bio()).param("photo", profile.photoUrl()).param("skills", profile.skills())
            .param("id", id).query(LoginRow.class).single().account();
    }
}
