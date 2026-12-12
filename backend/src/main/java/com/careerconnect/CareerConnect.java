package com.careerconnect;

import java.net.http.HttpClient;
import java.time.Duration;
import java.util.List;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.annotation.Bean;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.factory.PasswordEncoderFactories;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.provisioning.InMemoryUserDetailsManager;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

@SpringBootApplication
public class CareerConnect {
    public static void main(String[] args) {
        SpringApplication.run(CareerConnect.class, args);
    }

    @Bean
    HttpClient httpClient(@Value("${app.http.timeout-seconds}") long seconds) {
        return HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(seconds)).build();
    }

    @Bean
    InMemoryUserDetailsManager users(@Value("${app.admin.username}") String username,
                                    @Value("${app.admin.password}") String password) {
        var users = new InMemoryUserDetailsManager();
        if (!password.isBlank()) {
            var encoder = PasswordEncoderFactories.createDelegatingPasswordEncoder();
            users.createUser(User.withUsername(username).password(encoder.encode(password)).roles("ADMIN").build());
        }
        return users;
    }

    @Bean
    SecurityFilterChain security(HttpSecurity http, @Value("${app.frontend-origin}") String origin) throws Exception {
        var cors = new CorsConfiguration();
        cors.setAllowedOrigins(List.of(origin));
        cors.setAllowedMethods(List.of("GET", "POST", "OPTIONS"));
        cors.setAllowedHeaders(List.of("Content-Type", "Authorization"));
        var source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/api/**", cors);
        return http.cors(config -> config.configurationSource(source))
            .csrf(csrf -> csrf.ignoringRequestMatchers(request ->
                request.getHeader("Authorization") != null &&
                request.getHeader("Authorization").startsWith("Basic ") &&
                request.getHeader("Origin") != null &&
                request.getHeader("Origin").equals(origin) &&
                "application/json".equalsIgnoreCase(request.getContentType())))
            .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .authorizeHttpRequests(auth -> auth
                .requestMatchers("/api/admin/**").hasRole("ADMIN")
                .requestMatchers(HttpMethod.GET, "/api/jobs", "/api/jobs/*", "/api/health").permitAll()
                .anyRequest().denyAll())
            .exceptionHandling(errors -> errors.authenticationEntryPoint(
                (request, response, failure) -> response.setStatus(401)))
            .httpBasic(Customizer.withDefaults()).build();
    }
}
