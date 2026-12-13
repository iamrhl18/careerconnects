package com.careerconnect.auth;

import com.careerconnect.entity.Listing;
import java.net.URI;
import java.util.List;
import java.util.Locale;
import java.util.regex.Pattern;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
public class AccountService {
    private static final Pattern EMAIL = Pattern.compile("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$");
    private final AccountStore store;
    private final PasswordEncoder encoder;
    private final TokenService tokens;
    private final ApplicationStore applications;

    AccountService(AccountStore store, PasswordEncoder encoder, TokenService tokens, ApplicationStore applications) {
        this.store = store; this.encoder = encoder; this.tokens = tokens; this.applications = applications;
    }

    public Account.AuthResponse signup(Account.Credentials input) {
        if (input == null) throw bad("Enter your name, email and password.");
        String email = clean(input.email(), 320).toLowerCase(Locale.ROOT);
        String password = input.password() == null ? "" : input.password();
        String name;
        if (!EMAIL.matcher(email).matches()) throw bad("Enter a valid email address.");
        if (password.length() < 10 || password.length() > 100) throw bad("Password must be between 10 and 100 characters.");
        name = clean(input.fullName(), 120);
        if (name.isBlank()) throw bad("Enter your full name.");
        if (store.byEmail(email).isPresent()) throw new ResponseStatusException(HttpStatus.CONFLICT, "An account with this email already exists.");
        try {
            Account account = store.create(email, encoder.encode(password), name);
            return new Account.AuthResponse(tokens.issue(account), account);
        } catch (org.springframework.dao.DuplicateKeyException duplicate) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "An account with this email already exists.");
        }
    }

    public Account.AuthResponse login(Account.Credentials input) {
        if (input == null) throw unauthorized();
        String email = clean(input.email(), 320).toLowerCase(Locale.ROOT);
        var row = store.byEmail(email).orElseThrow(AccountService::unauthorized);
        if (input.password() == null || !encoder.matches(input.password(), row.passwordHash())) throw unauthorized();
        Account account = row.account();
        return new Account.AuthResponse(tokens.issue(account), account);
    }

    public Account profile(long id) { return store.byId(id).orElseThrow(AccountService::unauthorized); }

    public Account update(long id, Account.ProfileUpdate input) {
        if (input == null) throw bad("Enter your profile details.");
        String name = clean(input.fullName(), 120);
        String photo = clean(input.photoUrl(), 2048);
        if (name.isBlank()) throw bad("Full name is required.");
        if (!photo.isBlank()) {
            try {
                URI uri = URI.create(photo);
                if (!"https".equalsIgnoreCase(uri.getScheme()) || uri.getHost() == null || uri.getUserInfo() != null) throw new IllegalArgumentException();
            } catch (RuntimeException e) { throw bad("Profile photo must be a valid HTTPS image URL."); }
        }
        return store.update(id, new Account.ProfileUpdate(name, clean(input.location(), 240), clean(input.headline(), 180), clean(input.bio(), 2000), photo,
            input.skills() == null ? null : clean(input.skills(), 1500)));
    }

    public List<ApplicationStore.ApplicationItem> applications(long id) { return applications.forUser(id); }
    public void save(long userId, long listingId) { applications.save(userId, listingId); }
    public void status(long userId, long listingId, String value) { applications.status(userId, listingId, value); }

    private static String clean(String value, int max) {
        String text = value == null ? "" : value.strip();
        if (text.length() > max) throw bad("A field exceeds its maximum length.");
        return text;
    }
    private static ResponseStatusException bad(String message) { return new ResponseStatusException(HttpStatus.BAD_REQUEST, message); }
    private static ResponseStatusException unauthorized() { return new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Email or password is incorrect."); }
}
