package com.careerconnect.entity;

import java.net.URI;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.Set;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

public record Listing(long id, String title, String company, String location, String type, String workplace,
               String description, String applyUrl, LocalDate deadline, String source, OffsetDateTime listedAt,
               boolean old) {
    public record Draft(String title, String company, String location, String type, String workplace,
                 String description, String applyUrl, String deadline) {
        public Draft validated() {
            String checkedTitle = field(title, 240);
            String checkedCompany = field(company, 180);
            String checkedDescription = field(description, 100_000);
            String url = field(applyUrl, 2048);
            String date = field(deadline, 10);
            if (checkedTitle.isEmpty() || checkedCompany.isEmpty() || checkedDescription.isEmpty()) {
                throw invalid("Title, company and description are required.");
            }
            if (type == null || !Set.of("JOB", "INTERNSHIP").contains(type)) throw invalid("Choose a listing type.");
            if (workplace == null || !Set.of("REMOTE","HYBRID","ONSITE","UNSPECIFIED").contains(workplace)) {
                throw invalid("Choose a work arrangement.");
            }
            try {
                if (!date.isEmpty()) LocalDate.parse(date);
                if (!url.isEmpty()) {
                    URI uri = URI.create(url);
                    if (!"https".equalsIgnoreCase(uri.getScheme()) || uri.getHost() == null || uri.getUserInfo() != null) {
                        throw new IllegalArgumentException();
                    }
                }
            } catch (RuntimeException error) {
                throw invalid("Use a valid deadline and an HTTPS application URL.");
            }
            return new Draft(checkedTitle, checkedCompany, field(location, 240), type, workplace,
                             checkedDescription, url, date);
        }

        private static String field(String value, int max) {
            String clean = value == null ? "" : value.strip();
            if (clean.length() > max) throw invalid("A listing field exceeds its maximum length.");
            return clean;
        }
    }

    public static ResponseStatusException invalid(String reason) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, reason);
    }
}
