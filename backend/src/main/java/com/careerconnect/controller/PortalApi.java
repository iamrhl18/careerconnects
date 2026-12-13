package com.careerconnect.controller;

import com.careerconnect.entity.Listing;
import com.careerconnect.repository.ListingStore;
import com.careerconnect.service.Integrations;

import java.util.List;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ProblemDetail;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api")
class PortalApi {
    private final ListingStore listings;
    private final Integrations integrations;

    PortalApi(ListingStore listings, Integrations integrations) {
        this.listings = listings;
        this.integrations = integrations;
    }

    record SummaryInput(String headline, String about, String skills) {}

    @PostMapping("/me/resume-summary")
    Map<String, String> summary(org.springframework.security.core.Authentication user, @RequestBody SummaryInput input) {
        return Map.of("summary", integrations.resumeSummary(user.getName(), input.headline(), input.about(), input.skills()));
    }

    @GetMapping("/health")
    Map<String, String> health() { return Map.of("status", "up"); }

    @GetMapping("/jobs")
    ListingStore.Page jobs(@RequestParam(defaultValue = "") String type, @RequestParam(defaultValue = "") String q,
                           @RequestParam(defaultValue = "") String workplace, @RequestParam(defaultValue = "0") int page,
                           @RequestParam(defaultValue = "") String batch, @RequestParam(defaultValue = "false") boolean fresher,
                           @RequestParam(defaultValue = "") String category, @RequestParam(defaultValue = "") String city,
                           @RequestParam(defaultValue = "") String company) {
        return listings.page(type, q.strip(), workplace, page, false, false, batch, fresher, category, city.strip(), company);
    }

    @GetMapping("/jobs/discovery")
    Map<String,Object> discovery() { return listings.discovery(); }

    @GetMapping("/jobs/{id}")
    Listing job(@PathVariable long id) {
        return listings.find(id).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Listing unavailable."));
    }

    @GetMapping("/jobs/matches")
    Map<String, Object> matches(@RequestParam long id) {
        Listing role = job(id);
        return Map.of("criteria", ListingStore.criteria(role), "similar", listings.similar(role));
    }

    @GetMapping("/admin/stats")
    Map<String, Object> stats() { return listings.stats(); }

    @GetMapping("/admin/jobs")
    ListingStore.Page adminJobs(@RequestParam(defaultValue = "") String q, @RequestParam(defaultValue = "false") boolean old,
                                @RequestParam(defaultValue = "0") int page) {
        return listings.page("", q.strip(), "", page, true, old);
    }

    @PostMapping(path = "/admin/jobs", consumes = MediaType.APPLICATION_JSON_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    Map<String, Long> create(@RequestBody Listing.Draft draft) { return Map.of("id", listings.create(draft)); }

    record Selection(List<Long> ids) {}
    @PostMapping(path = "/admin/jobs/delete", consumes = MediaType.APPLICATION_JSON_VALUE)
    Map<String, Integer> delete(@RequestBody Selection selection) {
        return Map.of("removed", listings.delete(selection.ids()));
    }

    @GetMapping("/admin/sync")
    Integrations.Sync syncStatus() { return integrations.status(); }

    @PostMapping(path = "/admin/sync", consumes = MediaType.APPLICATION_JSON_VALUE)
    @ResponseStatus(HttpStatus.ACCEPTED)
    Integrations.Sync sync() { return integrations.start(); }

    record Paste(String text) {}
    @PostMapping(path = "/admin/extract", consumes = MediaType.APPLICATION_JSON_VALUE)
    Listing.Draft extract(@RequestBody Paste paste) { return integrations.extract(paste.text()); }

    @ExceptionHandler(ResponseStatusException.class)
    ProblemDetail explain(ResponseStatusException error) { return error.getBody(); }
}
