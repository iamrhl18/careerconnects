# CareerConnect

CareerConnect is a job portal with a React and Vite frontend, a single Spring Boot backend, and PostgreSQL. The included logo is the supplied CareerConnect artwork.

## Run locally on Windows

Install JDK 21, Maven 3.9+, Node.js 22.12+, and PostgreSQL, or use an existing Neon database. Run these commands from the extracted project in two PowerShell windows.

For a local PostgreSQL instance, open pgAdmin's Query Tool on the default `postgres` database and run:

```sql
CREATE DATABASE careerconnect;
```

Flyway runs `backend/src/main/resources/db/migration/V1__listings.sql` on startup and creates the tables. For Neon, pick or create the database in the Neon console.

Backend:

```powershell
cd backend
$env:DATABASE_URL = "jdbc:postgresql://localhost:5432/careerconnect"
$env:DATABASE_USERNAME = "postgres"
$env:DATABASE_PASSWORD = "<your-postgres-password>"
$env:ADMIN_USERNAME = "admin"
$env:ADMIN_PASSWORD = "<choose-a-long-unique-password>"
$env:AUTH_SECRET = "<random-secret-at-least-32-characters>"
$env:FRONTEND_ORIGIN = "http://localhost:5173"
mvn spring-boot:run
```

Frontend:

```powershell
cd frontend
npm ci
npm run dev
```

Open [http://localhost:5173](http://localhost:5173). Public users can create an account at `/signup`, sign in at `/login`, and manage their profile and saved/applied listing tracker at `/profile`. Admin sign-in is at `/admin`. Create listings from the admin dashboard or configure employer boards and run a sync. The public job sections start empty until you publish or import listings. Local frontend and backend URLs default to port 5173 and 8080.

## Deploy with Neon, Render, and Vercel

1. Push this directory's contents to your own GitHub repository. Keep actual credentials in environment settings.
2. Create a Neon project and copy the direct connection details from **Connect**. Choose an empty database, or the new project's default database. Convert the host and database name to `jdbc:postgresql://<neon-host>/<db-name>?sslmode=require`. Put the role and password in their separate environment variables. Flyway applies the schema during backend startup.
3. Create a Render **Web Service** from the repository. Set **Root Directory** to `backend`, select **Docker** and the **Free** instance, and use the included Dockerfile. Set **Health Check Path** to `/api/health`. Add the backend environment variables below. Render provides `PORT` automatically.
4. Import the repository into Vercel. Choose `frontend` as the **Root Directory**, Vite as the framework, `npm run build` as the build command, and `dist` as the output directory. Set `VITE_API_URL` to the Render HTTPS URL, with the base domain only, for example `https://careerconnect-api.onrender.com`. The included rewrite supports refreshing detail and admin URLs.
5. Copy your final Vercel production origin, such as `https://careerconnect.vercel.app`, into Render's `FRONTEND_ORIGIN`. Use the exact origin and omit the trailing slash. Redeploy the backend after changing it. If you later switch to a custom frontend domain, update this value.
6. Check the Render `/api/health` endpoint, visit the Vercel site, then use **Admin → Sync boards**. Publish a reviewed draft and check that it appears publicly.

Render's Free service can sleep following 15 minutes of inactivity. The first request after idle may take around a minute to wake it. Provider free plans have usage limits.

### Render environment variables

| Variable | Value |
|---|---|
| `DATABASE_URL` | `jdbc:postgresql://<neon-host>/<database>?sslmode=require` |
| `DATABASE_USERNAME` | Neon database role |
| `DATABASE_PASSWORD` | Neon database password |
| `FRONTEND_ORIGIN` | Exact Vercel production URL, without a trailing slash |
| `ADMIN_USERNAME` | Your admin username |
| `ADMIN_PASSWORD` | Long unique password. An empty value disables admin access. |
| `AUTH_SECRET` | Required random secret with at least 32 characters; used to sign user login tokens. Generate a value in Render and never commit it. |
| `AUTH_TOKEN_HOURS` | Optional user token lifetime; defaults to 24 hours. |
| `GREENHOUSE_BOARDS` | Comma-separated `board-token=Company Name` pairs |
| `LEVER_BOARDS` | Comma-separated `site-slug=Company Name` pairs |
| `SMARTRECRUITERS_BOARDS` | Comma-separated SmartRecruiters company IDs, such as `BoschGroup=Bosch` |
| `ASHBY_BOARDS` | Comma-separated Ashby board names, such as `parspec=Parspec` |
| `RECRUITEE_BOARDS` | Comma-separated Recruitee subdomains, such as `bunq=bunq` |
| `INDIA_ONLY` | Optional. Set `true` to keep India and recognized Indian-city listings during sync. Defaults to `false`. |
| `GROQ_API_KEY` | A key from the Groq Console, required for AI extraction |
| `GROQ_MODEL` | Optional. Defaults to `openai/gpt-oss-20b`. |
| `OLD_LISTING_DAYS` | Optional. Defaults to 30 days since first import or publication. |

See `backend/src/main/resources/application.properties` for all backend settings, including URL and timeout overrides. The Groq key and database credentials belong on Render. Vercel needs only the public API URL.

## Employer boards and admin workflow

- Greenhouse uses the token from an employer's Greenhouse board URL. Lever uses the slug from `https://jobs.lever.co/<slug>`. Verify the companies you choose by opening their public endpoints before configuring them.
- Enter multiple boards in the form `first-slug=First Company,second-slug=Second Company`. The values are the configured company boards. Lever EU boards can use `LEVER_API_URL=https://api.eu.lever.co/v0/postings` in place of the default US endpoint.
- Sync imports or updates Greenhouse, Lever, SmartRecruiters, Ashby, and Recruitee listings using the provider, board, and external ID. These providers' published-board endpoints are read-only. Configure any board using its provider-specific environment variable above. Listings removed from a successfully fetched employer board are marked closed and taken off the public site. Board failures are reported individually.
- Set `INDIA_ONLY=true` on Render to retain only listings that mention India or a supported Indian city in their location. This runs during board sync.
- The dashboard can filter and select old listings. Old is a review flag based on age, a passed deadline, or a listing that has closed. Expired and closed listings are excluded from public results. Bulk removal deletes manual listings and retains only a suppressed record for imports so they stay off the site on future syncs.
- Select **Add listing**, paste the text under **Fill with AI**, and review every populated field. **Publish listing** saves it separately. Use [Groq Console](https://console.groq.com/keys) to create a key. Free-tier rate limits apply.
- Signup/login and the profile/application tracker use the existing Spring Boot service and PostgreSQL database. A user can add a profile photo by providing an HTTPS photo URL; file uploads and email verification are not included yet. On the listing page, a signed-in user can save a role or mark it as applied. Later application status updates are user-entered because external employer application systems do not report their status back to CareerConnect.
- User tokens are held in the browser session storage and expire after the configured lifetime. The user can sign out from `/profile`.
- The blog ships with three guides defined in `frontend/src/articles.js`.

## Employer portal

- Employers register at `/employers` with an email and password, then submit the company form. A separate employer session is kept in the current browser tab. Applicants and recruiters may use the same email with separate accounts.
- Review submissions at `/admin/employers` or use **Employers and reports** on the admin dashboard. Domain matching does not verify email ownership. Independently confirm the recruiter through an official company contact before approving. Review duplicate warnings. Only one approved or suspended account is allowed per domain.
- Reject with a reason to allow corrections. Suspending an employer immediately closes its listings. Return a suspended profile to review before approving it again. Changes to an approved profile also close existing listings and require another review. Reapproval leaves listings closed until explicitly republished.
- Only approved employers can create or change their own listings. The application URL must use HTTPS and the company website domain or a subdomain. Applications remain on the employer site. Deleting a listing hides it while retaining tracking history.
- **Draft with AI** uses the existing server-side Groq configuration and a shared rate limit. It uses company name and job facts, omitting recruiter contact details. Employers can edit or discard the result before publishing. The template works without Groq.
- Signed-in candidates can report a listing once. Resolving a report clears it from the queue. Use the admin listing dashboard to remove a job or suspend the employer separately.
- Flyway applies V4 automatically. No additional environment variables are required. Status updates appear in the dashboard. This release does not send verification or notification emails.
