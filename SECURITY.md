# Security

Authentication, authorization, secrets, and data protection policy for the Executive Sales Dashboard. Expands [ARCHITECTURE.md §1](ARCHITECTURE.md#1-project-architecture) and the RLS matrix in [DATABASE_SCHEMA.md §6](DATABASE_SCHEMA.md#6-row-level-security-policy-matrix). This doc must be satisfied before [ROADMAP.md Phase 7](ROADMAP.md#phase-7--production-launch) (production launch).

**V1 scope note:** this is a monthly reporting dashboard, not a CRM — there is no per-rep or per-customer transactional data to protect in V1, only organization-wide monthly rollups. Authorization below reflects that: policies scope by organization and report-publish state, not by row ownership.

---

## 1. Authentication

- Supabase Auth (GoTrue) — email/password at launch, SSO-ready for later (Phase 8+, not committed scope).
- Password policy: Supabase default minimum (8 chars) is a floor, not the target — raise to 12+ chars with a strength meter on the signup/reset UI before launch.
- Session tokens are httpOnly-managed by the Supabase client SDK; no manual token handling in application code.
- New user accounts default to `sales_rep` role (least privilege — currently no dashboard access at all in V1, see [ARCHITECTURE.md open items](ARCHITECTURE.md#open-items-for-your-review)) via the `handle_new_user` trigger — role elevation is an explicit `admin` action, never self-service or default-on-signup.
- No public self-signup for this single-company deployment — accounts are provisioned by an admin (invite flow), not an open registration form.

## 2. Authorization

- **Row-Level Security is the single source of truth for data access** — never re-implemented as a client-side-only check. Any UI-level hiding of data (e.g. not rendering a button) is a UX convenience, not a security boundary; the database policy is what actually prevents access.
- Every table has RLS enabled with an explicit policy per operation (select/insert/update/delete) — see the full matrix in [DATABASE_SCHEMA.md §6](DATABASE_SCHEMA.md#6-row-level-security-policy-matrix). A table shipped without a tested policy is treated as a bug, not a TODO.
- Role checks happen against `users_profile.role`, read via `auth.uid()` inside policies — never trust a role value passed from the client.
- V1 data has no per-row owner — it's company-wide monthly rollups, not per-rep transactions — so policies scope by `organization_id` and `report_periods.is_published` rather than row ownership. Roles still gate *actions* (who can import, who can publish a period) even where they don't differentiate *read scope*.
- Policy tests (Phase 2, [ROADMAP.md](ROADMAP.md)) must include at least one negative test per table: an `executive` attempting to read an unpublished `report_periods` row (and everything hanging off it), and confirm it's denied until published.

## 3. Secrets management

| Secret | Where it lives | Never |
|---|---|---|
| `SUPABASE_SERVICE_ROLE_KEY` | Edge Function environment only (Supabase-managed secrets) | Shipped to the client bundle, committed to git, logged |
| `VITE_SUPABASE_ANON_KEY` | Client env, safe to expose (RLS enforces access, not this key) | N/A — public by design |
| `SENTRY_DSN` | Build-time env var | Committed with a hardcoded fallback in source |

- `.env` is gitignored; `.env.example` lists variable names with no real values.
- Any PR that appears to add a secret to a committed file is blocked — pre-commit/CI secret-scanning should be added in Phase 1 alongside the CI skeleton.
- The service-role key bypasses RLS entirely — it is used **only** inside Edge Functions (`import-monthly-report` and `publish-report-period`, writing across a user's normal access boundary during import/publish) and never returned to or callable from the browser.

## 4. File upload security (import pipeline)

Full functional spec in [IMPORT_PROCESS.md](IMPORT_PROCESS.md); security-specific rules:

- File type is validated by content/structure, not just extension, before parsing.
- Size capped at 10 MB per upload and 10,000 rows per sheet (see [IMPORT_PROCESS.md §1](IMPORT_PROCESS.md#1-supported-formats)) to bound worst-case Edge Function resource usage across all sheets in a workbook.
- `.xlsx` files are parsed for static cell values only — formulas are never evaluated, preventing formula-injection style attacks via a malicious spreadsheet.
- Uploads and publishing are only reachable by `manager`/`admin` roles — `executive` and `sales_rep` have no upload or publish access (enforced both in UI routing and, since Storage/Edge Function calls go through an authenticated session, backed by role checks in the function itself).
- Parsed data is validated against the shared per-sheet Zod schema before touching the database — no raw uploaded-file content is interpolated into SQL or trusted as-is.
- Re-importing a month that's already published automatically unpublishes it until re-reviewed (see [IMPORT_PROCESS.md §6](IMPORT_PROCESS.md#6-re-importing-a-month-correction-handling)) — a correction can never silently change numbers an executive is currently viewing.

## 5. Data protection

- Encryption in transit: enforced by Supabase (TLS) for all client↔database and client↔storage traffic.
- Encryption at rest: Supabase-managed (Postgres + Storage encryption at rest, provider-level).
- Backups: rely on Supabase's managed Postgres backups; confirm retention window and, if it doesn't meet business needs, configure point-in-time recovery before Phase 7 launch.
- Storage lifecycle: raw uploaded files (`raw-uploads` bucket) are retained for audit purposes but should have a lifecycle/retention policy defined before launch (e.g. retain 12 months, then archive/delete) — tracked as a Phase 7 item in [ROADMAP.md](ROADMAP.md).
- V1 stores no individual customer or transaction-level PII at all — `monthly_company_customers` holds only aggregate counts (new/returning/churned), not named customer records. The only personal data in scope is internal user accounts (`users_profile`: name, email, role). If V2 CRM introduces a real `customers` table with named contacts, revisit this section before that migration ships.

## 6. Dependency & supply chain

- `pnpm audit` runs in CI; high/critical vulnerabilities block merge unless explicitly waived with a written reason in the PR (see [PROJECT_RULES.md §9](PROJECT_RULES.md#9-dependencies)).
- Dependency updates reviewed like any other PR — no blind auto-merge of major version bumps.

## 7. Logging & monitoring

- Sentry captures frontend and Edge Function errors (Phase 6, [ROADMAP.md](ROADMAP.md)).
- No PII or full record payloads in log messages — log identifiers (IDs), not names/emails/amounts, where feasible.
- Supabase's built-in Postgres/Auth/Storage logs are the source of truth for access-pattern review if an incident is suspected.

## 8. Incident response (lightweight, for this scale)

1. If a credential (service-role key, DB password) is suspected compromised: rotate it immediately via the Supabase dashboard — this invalidates the old key instantly.
2. If unauthorized data access is suspected: check Supabase Auth/Postgres logs for the affected time window, identify the account/session involved, and disable that account (`auth.users` can be banned via Supabase Auth admin).
3. Any confirmed incident gets a short writeup (what happened, how it was found, what was done, what changed to prevent recurrence) — kept alongside the project docs, not just in a chat log, so the fix is discoverable later.

## 9. Pre-launch security checklist (Phase 7 gate)

- [ ] Every table has RLS enabled with tested allow *and* deny cases
- [ ] Service-role key confirmed absent from any client-bundled code (grep build output)
- [ ] `.env.example` reviewed — no real values ever committed
- [ ] Password policy raised above Supabase default minimum
- [ ] Storage lifecycle policy configured on `raw-uploads`
- [ ] Backup/point-in-time-recovery confirmed sufficient for business needs
- [ ] `pnpm audit` clean or waivers documented
- [ ] Sentry live in production with PII-free logging confirmed
