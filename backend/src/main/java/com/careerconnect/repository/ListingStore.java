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

    // Keep these expressions compatible with both PostgreSQL ARE and Java Pattern.
    private static final String YEAR = "20[0-9]{2}";
    private static final String SEP = "\\s*(?:[,/&-]|and|or|to|\u2013)\\s*";
    private static final String LABEL = "(?:batch(?:es)?|class of|graduation(?: year)?|year of passing|graduating(?: in)?|graduates?|pass[ -]?outs?)";
    private static final String FRESH = "\\y(?:freshers?|fresh graduates?|new grads?|new graduates?|entry[ -]level|no (?:prior )?experience (?:required|needed|necessary)|0\\s*(?:[-\u2013]|to)\\s*[12]\\s*(?:years?|yrs?))\\y";
    private static final String EXCLUDE = "\\y(?:no freshers?|freshers? (?:are )?(?:not|ineligible)|not (?:open )?(?:to |for )?freshers?)\\y";

    private static String batchPattern(String target) {
        String list = "(?:" + YEAR + SEP + ")*" + target + "(?:" + SEP + YEAR + ")*";
        return "\\y(?:" + LABEL + "\\s*(?:of\\s*)?[:=-]?\\s*" + list + "|" + list + "\\s*" + LABEL + ")\\y";
    }

    private static java.util.regex.Pattern pattern(String expression) {
        return java.util.regex.Pattern.compile(expression.replace("\\y", "\\b"), java.util.regex.Pattern.CASE_INSENSITIVE);
    }

    private static final java.util.regex.Pattern BATCHES = pattern(batchPattern(YEAR));
    private static final java.util.regex.Pattern FRESHER = pattern(FRESH);
    private static final java.util.regex.Pattern NEGATIVE = pattern(EXCLUDE);

    public record Criteria(List<String> batches, boolean fresher, boolean excludesFreshers) {}
    public static Criteria criteria(Listing listing) {
        String text = listing.title() + " " + listing.description();
        var matches = BATCHES.matcher(text).results().map(java.util.regex.MatchResult::group).distinct().toList();
        boolean excluded = NEGATIVE.matcher(text).find();
        return new Criteria(matches, !excluded && FRESHER.matcher(text).find(), excluded);
    }

    // Match job titles only. A role can belong to several categories.
    private static final Map<String,String> CATEGORIES = Map.of(
        "software", "software|developer|front[ -]?end|back[ -]?end|full[ -]?stack|programmer|web engineer|mobile engineer|quality assurance|test engineer",
        "data", "data|analytics|business intelligence|\\ybi analyst\\y",
        "ai", "\\y(ai|ml|llm|nlp)\\y|machine learning|artificial intelligence|deep learning|computer vision|genai",
        "design", "\\y(ui|ux)\\y|designer|user experience|user interface",
        "cloud", "cloud|devops|site reliability|\\ysre\\y|infrastructure|platform engineer",
        "marketing", "marketing|social media|content writer|copywriter|\\yseo\\y|brand manager",
        "finance", "financ|accountant|accounting|audit|taxation|treasury|banking",
        "security", "security|cyber|infosec|\\ysoc analyst\\y"
    );

    public Map<String,Object> discovery() {
        var fields = new StringBuilder();
        CATEGORIES.forEach((name, regex) -> fields.append("count(*) filter (where type='JOB' and title ~* :").append(name)
            .append(") as ").append(name).append(", "));
        var counts = jdbc.sql("select " + fields + """
            count(*) filter (where type='JOB') as total,
            count(*) filter (where type='INTERNSHIP') as internships,
            count(distinct lower(trim(company))) as employers,
            count(*) filter (where workplace='REMOTE') as remote
            from cc_listing where
            """ + OPEN);
        CATEGORIES.forEach(counts::param);
        var companies = jdbc.sql("select company, count(*) as openings from cc_listing where type='JOB' and "
            + OPEN + " group by company order by openings desc,company limit 16").query().listOfRows();
        return Map.of("counts", counts.query().singleRow(), "companies", companies);
    }

    public Page page(String type, String keyword, String workplace, int page, boolean admin, boolean oldOnly) {
        return page(type, keyword, workplace, page, admin, oldOnly, "", false, "", "", "");
    }

    public Page page(String type, String keyword, String workplace, int page, boolean admin, boolean oldOnly,
                     String batch, boolean fresher, String category, String city, String company) {
        if (!batch.isEmpty() && !batch.matches(YEAR)) throw Listing.invalid("Enter a four-digit graduation year.");
        String text = "(title || ' ' || description)";
        String filters = batch.isEmpty() ? "" : " and " + text + " ~* :batch";
        if (fresher) filters += " and " + text + " ~* :fresh and " + text + " !~* :excluded";
        if (!category.isEmpty()) {
            if (!CATEGORIES.containsKey(category)) throw Listing.invalid("Unknown job category.");
            filters += " and title ~* :category";
        }
        if (!city.isEmpty()) filters += " and strpos(lower(location), lower(:city)) > 0";
        if (!company.isEmpty()) filters += " and company=:company";
        String visibility = admin ? "not hidden" : OPEN;
        String oldFilter = oldOnly && admin ? " and " + oldExpression() : "";
        var query = jdbc.sql("select " + COLUMNS + ", " + oldExpression() + " as old from cc_listing where "
                + visibility + oldFilter + filters
                + " and (:type = '' or type = :type) and (:workplace = '' or workplace = :workplace)"
                + " and strpos(lower(title || ' ' || company || ' ' || location), lower(:keyword)) > 0"
                + " order by listed_at desc, id desc limit 25 offset :offset")
            .param("days", oldDays).param("type", type).param("workplace", workplace)
            .param("keyword", keyword).param("offset", (long) Math.max(0, page) * 24);
        if (!category.isEmpty()) query.param("category", CATEGORIES.get(category));
        if (!city.isEmpty()) query.param("city", city);
        if (!company.isEmpty()) query.param("company", company);
        if (!batch.isEmpty()) query.param("batch", batchPattern(batch));
        if (fresher) query.param("fresh", FRESH).param("excluded", EXCLUDE);
        var rows = query.query(Listing.class).list();
        return new Page(rows.subList(0, Math.min(24, rows.size())), rows.size() > 24);
    }

    public java.util.Optional<Listing> find(long id) {
        return jdbc.sql("select " + COLUMNS + ", " + oldExpression() + " as old from cc_listing where id=:id and " + OPEN)
            .param("days", oldDays).param("id", id).query(Listing.class).optional();
    }

    public List<Listing> similar(Listing role) {
        // Rank open listings by shared title words, then location and work arrangement.
        return jdbc.sql("select " + COLUMNS + ", false as old from cc_listing " + """
                cross join lateral (
                  select count(distinct word) as overlap_count
                  from regexp_split_to_table(lower(title), '[^a-z0-9]+') word
                  where length(word)>1 and word not in ('the','of','and','for','in','to','at','intern','internship','senior','junior','remote','india','ii','iii')
                    and word = any(regexp_split_to_array(lower(:title), '[^a-z0-9]+'))
                ) ranking
                where
                """ + OPEN + """
                 and type=:type and id<>:id and overlap_count>0
                 order by (lower(title)=lower(:title)) desc, overlap_count desc,
                    (location=:location) desc, (workplace=:workplace) desc, listed_at desc, id desc limit 3
                """).param("type", role.type()).param("id", role.id()).param("title", role.title())
            .param("location", role.location()).param("workplace", role.workplace()).query(Listing.class).list();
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
