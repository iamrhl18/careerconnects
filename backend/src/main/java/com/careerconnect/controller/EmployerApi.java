package com.careerconnect.controller;

import com.careerconnect.auth.TokenService;
import com.careerconnect.entity.Listing;
import com.careerconnect.service.Integrations;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.core.JsonProcessingException;
import java.net.URI;
import java.time.LocalDate;
import java.util.*;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.*;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api")
public class EmployerApi {
    private final JdbcClient db;
    private final TokenService tokens;
    private final PasswordEncoder passwords;
    private final ObjectMapper json;
    private final Integrations ai;

    EmployerApi(JdbcClient db, TokenService tokens, PasswordEncoder passwords, ObjectMapper json, Integrations ai) {
        this.db = db;
        this.tokens = tokens;
        this.passwords = passwords;
        this.json = json;
        this.ai = ai;
    }

    private static long id(Authentication auth) { return Long.parseLong(auth.getName()); }
    private static ResponseStatusException denied() {
        return new ResponseStatusException(HttpStatus.FORBIDDEN, "An approved employer account is required.");
    }
    private static String field(String input, int limit, boolean required) {
        String s = input == null ? "" : input.strip();
        if (s.length() > limit || (required && s.isEmpty())) throw Listing.invalid("Check required fields and length limits.");
        return s;
    }
    private static String domain(String url) {
        try {
            URI uri = URI.create(url);
            if ("https".equalsIgnoreCase(uri.getScheme()) && uri.getUserInfo() == null && uri.getHost() != null
                    && uri.getHost().contains(".") && !uri.getHost().endsWith(".") && uri.getPort() == -1)
                return uri.getHost().toLowerCase(Locale.ROOT).replaceFirst("^www\\.", "");
        } catch (IllegalArgumentException ignored) {}
        throw Listing.invalid("Enter a valid HTTPS company URL.");
    }
    private String encode(Object value) {
        try { return json.writeValueAsString(value); }
        catch (JsonProcessingException e) { throw Listing.invalid("Check the form values."); }
    }
    private Map<?,?> decode(String data) {
        try { return json.readValue(data, Map.class); }
        catch (JsonProcessingException e) { throw new IllegalStateException(e); }
    }

    record Credentials(String email, String password) {}
    record Login(long id, String passwordHash) {}
    @PostMapping("/auth/employer/{action:signup|login}")
    Map<String,String> authenticate(@PathVariable String action, @RequestBody Credentials input) {
        String email = field(input.email(),320,true).toLowerCase(Locale.ROOT);
        String password = input.password();
        if (!email.matches("[a-z0-9._%+\\-]+@[a-z0-9.-]+\\.[a-z]{2,}") || password == null ||
                password.length() < 10 || password.getBytes(java.nio.charset.StandardCharsets.UTF_8).length > 72)
            throw Listing.invalid("Use a work email and a password of at least 10 characters (up to 72 bytes).");
        long owner;
        if ("signup".equals(action)) {
            owner = db.sql("insert into cc_employer(email,password_hash) values (:email,:hash) returning id")
                .param("email",email).param("hash",passwords.encode(password)).query(Long.class).single();
        } else {
            var row = db.sql("select id,password_hash from cc_employer where email=:email")
                .param("email",email).query(Login.class).optional();
            if (row.isEmpty() || !passwords.matches(password,row.get().passwordHash()))
                throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
            owner = row.get().id();
        }
        return Map.of("token", tokens.issueEmployer(owner));
    }

    private static final String SELECT = "select id,email,profile::text as data,status,reason,revision,domain from cc_employer ";
    record Employer(long id, String email, String data, String status, String reason, int revision, String domain) {}
    private Employer employer(long owner, boolean lock) {
        return db.sql(SELECT + "where id=:id" + (lock ? " for update" : "")).param("id",owner)
            .query(Employer.class).optional().orElseThrow(EmployerApi::denied);
    }
    private Employer approved(Authentication auth, boolean lock) {
        Employer e = employer(id(auth),lock);
        if (!"APPROVED".equals(e.status())) throw denied();
        return e;
    }
    private Map<String,Object> view(Employer e) {
        return Map.of("id",e.id(),"email",e.email(),"profile",decode(e.data()),"status",e.status(),
            "reason",e.reason(),"revision",e.revision());
    }
    record Post(long id, String data, String status) {}
    @GetMapping("/employer/dashboard")
    Map<String,Object> dashboard(Authentication auth) {
        Employer e = employer(id(auth),false);
        var jobs = db.sql("""
            select id,employer_job::text as data,case when closed then 'Closed'
            when deadline<current_date then 'Expired' else 'Active' end as status
            from cc_listing where employer_id=:id and not hidden order by id desc
            """).param("id",e.id()).query(Post.class).list().stream()
            .map(p -> Map.of("id",p.id(),"job",decode(p.data()),"status",p.status())).toList();
        return Map.of("employer",view(e),"jobs",jobs);
    }

    record Profile(String contact, String phone, String designation, String company, String website,
                   String industry, String location, String size, String about, String linkedin, String logo, String registration) {}
    @Transactional
    @PutMapping("/employer/profile")
    Map<String,String> submit(Authentication auth, @RequestBody Profile p) {
        Employer e = employer(id(auth),true);
        if ("SUSPENDED".equals(e.status())) throw denied();
        var profile = new Profile(field(p.contact(),120,true),field(p.phone(),30,true),field(p.designation(),120,true),
            field(p.company(),180,true),field(p.website(),500,true),field(p.industry(),120,true),field(p.location(),240,true),
            field(p.size(),50,true),field(p.about(),3000,true),field(p.linkedin(),500,false),field(p.logo(),500,false),
            field(p.registration(),80,false));
        String host = domain(profile.website());
        String mail = e.email().split("@")[1];
        if (!mail.equals(host) && !mail.endsWith("." + host)) throw Listing.invalid("Work email must match the company website domain.");
        if (!profile.phone().matches("[+0-9() .-]{7,30}") || profile.phone().replaceAll("\\D","").length()<7)
            throw Listing.invalid("Enter a valid contact number.");
        if (!profile.linkedin().isBlank() && !domain(profile.linkedin()).equals("linkedin.com"))
            throw Listing.invalid("Use an HTTPS LinkedIn URL.");
        if (!profile.logo().isBlank()) domain(profile.logo());
        db.sql("""
            update cc_employer set profile=cast(:profile as jsonb), domain=:domain, status='PENDING',
            reason='',revision=revision+1,updated_at=now() where id=:id
            """).param("id",e.id()).param("profile",encode(profile)).param("domain",host).update();
        closeAll(e.id());
        return Map.of("status","PENDING");
    }

    private void closeAll(long owner) {
        db.sql("update cc_listing set closed=true where employer_id=:id").param("id",owner).update();
    }

    @GetMapping("/admin/employers")
    List<Map<String,Object>> queue() {
        var employers = db.sql(SELECT + "where status<>'DRAFT' order by (status='PENDING') desc,updated_at desc")
            .query(Employer.class).list();
        Map<String,Integer> counts = new HashMap<>();
        for (Employer e : employers) {
            counts.merge(e.domain(), 1, Integer::sum);
            counts.merge("name:" + decode(e.data()).get("company").toString().toLowerCase(Locale.ROOT), 1, Integer::sum);
        }
        List<Map<String,Object>> result = new ArrayList<>();
        for (Employer e : employers) {
            var item = new HashMap<>(view(e));
            String name = decode(e.data()).get("company").toString().toLowerCase(Locale.ROOT);
            item.put("duplicates", Math.max(counts.get(e.domain()), counts.get("name:" + name)) - 1);
            result.add(item);
        }
        return result;
    }

    record Review(String status, String reason, int revision) {}
    @Transactional
    @PostMapping("/admin/employers/{owner}")
    Map<String,String> review(@PathVariable long owner, @RequestBody Review decision) {
        Employer e = employer(owner,true);
        String next = field(decision.status(),15,true);
        if (e.revision()!=decision.revision()) throw Listing.invalid("Profile changed. Refresh and review again.");
        boolean valid = switch (e.status()) {
            case "PENDING" -> Set.of("APPROVED","REJECTED","SUSPENDED").contains(next);
            case "APPROVED" -> next.equals("SUSPENDED");
            case "SUSPENDED" -> next.equals("PENDING");
            default -> false;
        };
        if (!valid) throw Listing.invalid("Invalid review action.");
        String reason = field(decision.reason(),1000,next.equals("REJECTED") || next.equals("SUSPENDED"));
        db.sql("update cc_employer set status=:status,reason=:reason,revision=revision+1,updated_at=now() where id=:id")
            .param("status",next).param("reason",reason).param("id",owner).update();
        if (!next.equals("APPROVED")) closeAll(owner);
        return Map.of("status",next);
    }

    record Job(String title, String type, String location, String workplace, String skills, String experience,
               String eligibility, String batch, String pay, String description, String deadline, String applyUrl) {}
    @PostMapping("/employer/description")
    Map<String,String> generate(Authentication auth, @RequestBody Job j) {
        var e = approved(auth,false);
        return Map.of("description",ai.jobDescription(auth.getName(),Map.of(
            "company",decode(e.data()).get("company").toString(),"title",field(j.title(),240,true),
            "skills",field(j.skills(),600,true),"experience",field(j.experience(),180,false),
            "type",field(j.type(),20,true),"eligibility",field(j.eligibility(),500,false),
            "workplace",field(j.workplace(),20,false),"location",field(j.location(),240,false))));
    }

    @Transactional
    @PostMapping("/employer/jobs")
    Map<String,Long> publish(Authentication auth, @RequestBody Job j, @RequestParam(required=false) Long jobId) {
        var e = approved(auth,true);
        String company = decode(e.data()).get("company").toString();
        String text = field(j.description(),20000,true) + "\n\nRequired skills\n" + field(j.skills(),600,true)
            + "\nExperience: " + field(j.experience(),180,true);
        if (!field(j.eligibility(),500,false).isEmpty()) text += "\nEligibility: " + j.eligibility();
        if (!field(j.batch(),120,false).isEmpty()) text += "\nBatch: " + j.batch();
        if (!field(j.pay(),180,false).isEmpty()) text += "\n" + ("JOB".equals(j.type()) ? "Salary: " : "Stipend: ") + j.pay();
        var d = new Listing.Draft(j.title(),company,field(j.location(),240,true),j.type(),j.workplace(),text,
            field(j.applyUrl(),2048,true),field(j.deadline(),10,true)).validated();
        String host = domain(d.applyUrl());
        if (!host.equals(e.domain()) && !host.endsWith("." + e.domain()))
            throw Listing.invalid("Use a link on your company website or its careers subdomain.");
        LocalDate date = LocalDate.parse(d.deadline());
        if (date.isBefore(LocalDate.now(java.time.ZoneOffset.UTC))) throw Listing.invalid("Choose today or a future deadline.");
        var query = db.sql(jobId == null ? """
            insert into cc_listing(employer_id,source,title,company,location,type,workplace,description,apply_url,deadline,employer_job)
            values(:owner,'EMPLOYER',:title,:company,:location,:type,:workplace,:text,:url,:deadline,cast(:job as jsonb)) returning id
            """ : """
            update cc_listing set title=:title,company=:company,location=:location,type=:type,workplace=:workplace,
            description=:text,apply_url=:url,deadline=:deadline,employer_job=cast(:job as jsonb),closed=false
            where id=:id and employer_id=:owner and not hidden returning id
            """);
        if (jobId!=null) query.param("id",jobId);
        long saved = query.param("owner",e.id()).param("title",d.title()).param("company",company)
            .param("location",d.location()).param("type",d.type()).param("workplace",d.workplace())
            .param("text",d.description()).param("url",d.applyUrl()).param("deadline",date).param("job",encode(j))
            .query(Long.class).optional().orElseThrow(EmployerApi::denied);
        return Map.of("id",saved);
    }

    @Transactional
    @PostMapping("/employer/jobs/{jobId}/{action:close|delete}")
    Map<String,String> remove(Authentication auth, @PathVariable long jobId, @PathVariable String action) {
        long owner = approved(auth,true).id();
        int rows = db.sql("update cc_listing set closed=true,hidden=:hide where id=:job and employer_id=:owner and not hidden")
            .param("hide",action.equals("delete")).param("job",jobId).param("owner",owner).update();
        if (rows!=1) throw denied();
        return Map.of("status",action);
    }

    record Report(String reason) {}
    @PostMapping("/me/report/{jobId}")
    Map<String,String> report(Authentication auth, @PathVariable long jobId, @RequestBody Report report) {
        int rows = db.sql("""
            insert into cc_report(listing_id,user_id,reason) select id,:user,:reason from cc_listing
            where id=:job and not hidden and not closed on conflict do nothing
            """).param("job",jobId).param("user",id(auth)).param("reason",field(report.reason(),1000,true)).update();
        if (rows==0) throw Listing.invalid("Already reported or no longer available.");
        return Map.of("status","Reported");
    }
    @GetMapping("/admin/reports")
    List<Map<String,Object>> reports() {
        return db.sql("""
            select r.listing_id,r.user_id,r.reason,l.title,l.company,l.type,l.employer_id,l.hidden,l.closed
            from cc_report r join cc_listing l on l.id=r.listing_id where not resolved order by r.created_at
            """).query().listOfRows();
    }
    @PostMapping("/admin/reports/{listing}/{user}")
    Map<String,String> resolve(@PathVariable long listing, @PathVariable long user) {
        db.sql("update cc_report set resolved=true where listing_id=:listing and user_id=:user")
            .param("listing",listing).param("user",user).update();
        return Map.of("status","Resolved");
    }

    @ExceptionHandler(ResponseStatusException.class)
    ProblemDetail error(ResponseStatusException error) { return error.getBody(); }
    @ExceptionHandler(DuplicateKeyException.class)
    ProblemDetail conflict() {
        return ProblemDetail.forStatusAndDetail(HttpStatus.CONFLICT,"Email or verified company domain already registered.");
    }
}
