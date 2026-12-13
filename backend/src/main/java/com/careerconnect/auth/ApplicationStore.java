package com.careerconnect.auth;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.Set;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;
import org.springframework.web.server.ResponseStatusException;

@Repository
public class ApplicationStore {
    private static final Set<String> STATUSES = Set.of("SAVED", "APPLIED", "ASSESSMENT", "INTERVIEW", "OFFER", "REJECTED", "WITHDRAWN");
    private final JdbcClient jdbc;

    ApplicationStore(JdbcClient jdbc) { this.jdbc = jdbc; }

    public record ApplicationItem(long id, long listingId, String title, String company, String location,
                                  String type, String applyUrl, String status, OffsetDateTime appliedAt,
                                  OffsetDateTime updatedAt, String notes) {}
    public record StatusUpdate(String status, String notes) {}

    public List<ApplicationItem> forUser(long userId) {
        return jdbc.sql("""
            select a.id,a.listing_id as "listingId",l.title,l.company,l.location,l.type,case when l.hidden or l.closed then '' else l.apply_url end as "applyUrl",
            a.status,a.applied_at as "appliedAt",a.updated_at as "updatedAt",a.notes
            from cc_application a join cc_listing l on l.id=a.listing_id
            where a.user_id=:user order by a.updated_at desc,a.id desc
            """).param("user", userId).query(ApplicationItem.class).list();
    }

    public void save(long userId, long listingId) {
        int inserted = jdbc.sql("""
            insert into cc_application(user_id,listing_id,status) select :user,id,'SAVED'
            from cc_listing where id=:listing and not hidden and not closed and (deadline is null or deadline>=current_date)
            on conflict(user_id,listing_id) do nothing
            """).param("user", userId).param("listing", listingId).update();
        if (inserted == 0 && !exists(userId, listingId)) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Listing unavailable.");
    }

    public void status(long userId, long listingId, String status) {
        String normalized = status == null ? "" : status.strip().toUpperCase();
        if (!STATUSES.contains(normalized)) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Choose a valid application status.");
        int updated = jdbc.sql("""
            update cc_application set status=:status,notes=:notes,
            applied_at=case when :status='APPLIED' then coalesce(applied_at,now()) else applied_at end,
            updated_at=now() where user_id=:user and listing_id=:listing
            """).param("status", normalized).param("notes", "")
            .param("user", userId).param("listing", listingId).update();
        if (updated == 0) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Save this listing before updating its status.");
    }

    private boolean exists(long userId, long listingId) {
        return jdbc.sql("select count(*) from cc_application where user_id=:user and listing_id=:listing")
            .param("user", userId).param("listing", listingId).query(Long.class).single() > 0;
    }
}
