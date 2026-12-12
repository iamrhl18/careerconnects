package com.careerconnect.auth;

import java.util.List;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api")
public class AccountApi {
    private final AccountService accounts;

    AccountApi(AccountService accounts) { this.accounts = accounts; }

    @PostMapping("/auth/signup")
    @ResponseStatus(HttpStatus.CREATED)
    Account.AuthResponse signup(@RequestBody Account.Credentials body) { return accounts.signup(body); }

    @PostMapping("/auth/login")
    Account.AuthResponse login(@RequestBody Account.Credentials body) { return accounts.login(body); }

    @GetMapping("/me")
    Account me(org.springframework.security.core.Authentication authentication) { return accounts.profile(userId(authentication)); }

    @PutMapping("/me")
    Account update(org.springframework.security.core.Authentication authentication, @RequestBody Account.ProfileUpdate body) {
        return accounts.update(userId(authentication), body);
    }

    @GetMapping("/me/applications")
    List<ApplicationStore.ApplicationItem> applications(org.springframework.security.core.Authentication authentication) {
        return accounts.applications(userId(authentication));
    }

    @PostMapping("/me/applications/{listingId}")
    Map<String, String> save(org.springframework.security.core.Authentication authentication, @PathVariable long listingId) {
        accounts.save(userId(authentication), listingId);
        return Map.of("status", "SAVED");
    }

    @PostMapping("/me/applications/{listingId}/status")
    Map<String, String> status(org.springframework.security.core.Authentication authentication, @PathVariable long listingId,
                               @RequestBody ApplicationStore.StatusUpdate body) {
        accounts.status(userId(authentication), listingId, body.status());
        return Map.of("status", body.status().toUpperCase());
    }

    private static long userId(org.springframework.security.core.Authentication authentication) {
        try { return Long.parseLong(authentication.getName()); }
        catch (RuntimeException error) { throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Please sign in."); }
    }
}
