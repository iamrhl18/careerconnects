package com.careerconnect.repository;

import com.careerconnect.entity.Listing;

import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Map;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

@Repository
public class ListingStore {
    private static final String OPEN = "not hidden and not closed and (deadline is null or deadline >= current_date)";
    private static final String COLUMNS = "id,title,company,location,type,workplace,description,apply_url,deadline,source,listed_at";
    private final JdbcClient jdbc;
    private final int oldDays;

    ListingStore(JdbcClient jdbc, @Value("${app.old-days}") int oldDays) {
        this.jdbc = jdbc;
        this.oldDays = Math.max(1, oldDays);
    }

    public record Page(List<Listing> items, boolean hasMore) {}
    public record Imported(String key, Listing.Draft draft) {}

    private String oldExpression() {
        return "(closed or listed_at < now() - make_interval(days => :days) or coalesce(deadline < current_date, false))";
    }

    public Page page(String type, String keyword, String workplace, int page, boolean admin, boolean oldOnly) {
        String visibility = admin ? "not hidden" : OPEN;
        String oldFilter = oldOnly && admin ? " and " + oldExpression() : "";
        var rows = jdbc.sql("select " + COLUMNS + ", " + oldExpression() + " as old from cc_listing where "
                + visibility + oldFilter
                + " and (:type = '' or type = :type) and (:workplace = '' or workplace = :workplace)"
                + " and strpos(lower(title || ' ' || company || ' ' || location), lower(:keyword)) > 0"
                + " order by listed_at desc, id desc limit 25 offset :offset")
            .param("days", oldDays).param("type", type).param("workplace", workplace)
            .param("keyword", keyword).param("offset", (long) Math.max(0, page) * 24)
            .query(Listing.class).list();
        return new Page(rows.subList(0, Math.min(24, rows.size())), rows.size() > 24);
    }

    public java.util.Optional<Listing> find(long id) {
        return jdbc.sql("select " + COLUMNS + ", " + oldExpression() + " as old from cc_listing where id=:id and " + OPEN)
            .param("days", oldDays).param("id", id).query(Listing.class).optional();
    }

    public Map<String, Object> stats() {
        return jdbc.sql("select count(*) as total, count(*) filter (where type='JOB') as jobs,"
                + " count(*) filter (where type='INTERNSHIP') as internships, count(*) filter (where "
                + oldExpression() + ") as old from cc_listing where not hidden")
            .param("days", oldDays).query().singleRow();
    }

    public long create(Listing.Draft draft) {
        return bind(jdbc.sql(insertSql() + " returning id"), draft.validated())
            .param("source", "MANUAL").param("key", null).query(Long.class).single();
    }

    @Transactional
    public int saveBoard(String source, String board, List<Imported> rows) {
        jdbc.sql("update cc_listing set closed=true where source=:source and starts_with(external_key, :prefix) and not hidden")
            .param("source", source).param("prefix", source + ":" + board + ":").update();
        int written = 0;
        for (var row : rows) {
            written += bind(jdbc.sql(insertSql() + """
                on conflict (external_key) do update set title=excluded.title, company=excluded.company,
                location=excluded.location, type=excluded.type, workplace=excluded.workplace,
                description=excluded.description, apply_url=excluded.apply_url, closed=false
                where not cc_listing.hidden
                """), row.draft()).param("source", source).param("key", row.key()).update();
        }
        return written;
    }

    @Transactional
    public int delete(List<Long> ids) {
        if (ids == null || ids.isEmpty() || ids.size() > 200 || ids.stream().anyMatch(id -> id == null || id <= 0)) {
            throw Listing.invalid("Select between 1 and 200 listings.");
        }
        int removed = jdbc.sql("delete from cc_listing where source='MANUAL' and id in (:ids)")
            .param("ids", ids).update();
        return removed + jdbc.sql("""
            update cc_listing set hidden=true, title='', company='', location='', description='', apply_url='', deadline=null
            where source<>'MANUAL' and not hidden and id in (:ids)
            """).param("ids", ids).update();
    }

    private String insertSql() {
        return """
            insert into cc_listing (title,company,location,type,workplace,description,apply_url,deadline,source,external_key)
            values (:title,:company,:location,:type,:workplace,:description,:url,:deadline,:source,:key)
            """;
    }

    private JdbcClient.StatementSpec bind(JdbcClient.StatementSpec sql, Listing.Draft draft) {
        return sql.param("title", draft.title()).param("company", draft.company())
            .param("location", draft.location()).param("type", draft.type()).param("workplace", draft.workplace())
            .param("description", draft.description()).param("url", draft.applyUrl())
            .param("deadline", draft.deadline().isEmpty() ? null : LocalDate.parse(draft.deadline()));
    }
}
