# Roadmap

Phased delivery plan for the Executive Sales Dashboard. Expands [ARCHITECTURE.md §5](ARCHITECTURE.md#5-development-roadmap). Status is updated as phases progress — this file is the live tracker; ARCHITECTURE.md's roadmap section stays as the original high-level snapshot.

**V1 scope:** a monthly reporting dashboard driven by uploaded Excel/CSV workbooks — Monthly KPI, Product Summary, Top Products, Company Sales, Company Customers, Company Returns, and Import History. No CRM/transactional features (pipeline, per-rep ownership, customer records) — those are V2 (Phase 8), added without reshaping V1's schema per [DATABASE_SCHEMA.md §7](DATABASE_SCHEMA.md#7-extending-to-v2-crm-without-breaking-v1).

Legend: `[ ]` not started · `[~]` in progress · `[x]` done

---

## Phase 0 — Foundations
**Status: `[x]` done**
- [x] System architecture defined ([ARCHITECTURE.md](ARCHITECTURE.md))
- [x] Full documentation set written and aligned to the V1 monthly-report model (this roadmap, schema, security, import process, design system, etc.)
- [ ] Open items resolved: `sales_rep` dashboard access, exact Excel template columns, hosting choice — see [ARCHITECTURE.md open items](ARCHITECTURE.md#open-items-for-your-review)

## Phase 1 — Project scaffolding
**Status: `[~]` in progress**
- [x] Repo init: Vite + React + TypeScript + Tailwind v4 + shadcn/ui, feature-based folder structure ([ARCHITECTURE.md §2](ARCHITECTURE.md#2-folder-structure))
- [x] Core libraries installed: React Router, TanStack Query, TanStack Table, Recharts, React Hook Form, Zod, Supabase JS client, Lucide icons
- [x] Design tokens wired into Tailwind/CSS variables from [UI_DESIGN_SYSTEM.md §2](UI_DESIGN_SYSTEM.md#2-color-tokens), including dark mode (`ThemeProvider` + toggle)
- [x] Main application layout: Sidebar, Top Navigation, content area, Footer — responsive (mobile drawer via Sheet)
- [x] Routing: all 8 V1 routes wired to placeholder (title-only) pages, with per-route error boundaries
- [x] ESLint + Prettier + TypeScript strict mode configured; `pnpm build`/`pnpm lint` verified clean
- [ ] Supabase project provisioning (dev environment) — `services/supabaseClient.ts` exists but is unused until a real project's URL/anon key are supplied
- [ ] Local dev workflow via Supabase CLI (`supabase start`)
- [ ] CI pipeline skeleton: lint, typecheck, test on every PR

**Decision (2026-07-02):** Auth and role-based access are explicitly deferred out of Phase 1 and into Phase 2, alongside `users_profile` and RLS — V1 continues to build with no `/login` route and no route guarding until then. Every page is reachable unauthenticated until Phase 2 lands.

## Phase 1.5 — UI scaffolding (mock data)
**Status: `[x]` done**

Inserted ahead of Phase 2 at your request: full UI for the 8 report pages, built against mock data, before any database/Supabase work begins.

- [x] Reusable components: `KpiCard`, `TrendBadge` (polarity-aware — e.g. falling churn reads as good, falling revenue doesn't), `StatusBadge`, `DataTable` (sortable + paginated, TanStack Table), `ChartPlaceholder`, `PeriodSelector`, `Section`, `LinkCard`
- [x] `PeriodProvider`/`usePeriodSelector` — mock report-period switcher, shared across pages (mirrors `ThemeProvider`'s pattern)
- [x] Per-feature mock data + types + hooks (`features/*/mockData.ts`, `types.ts`, `hooks.ts`) for monthly-kpi, products, company-sales, company-customers, company-returns, import — field names mirror the real schema in [DATABASE_SCHEMA.md](DATABASE_SCHEMA.md) so swapping mock hooks for real TanStack Query hooks in Phase 4 doesn't change any page
- [x] Dashboard Overview: KPI preview, chart placeholder, shortcut cards into the other report pages
- [x] Monthly KPI: full data-driven KPI grid (new KPI keys need no frontend change, per [PRODUCT_REQUIREMENTS.md FR-2](PRODUCT_REQUIREMENTS.md#fr-2--monthly-kpi))
- [x] Products: Product Summary + Top Products as tabs on one page, per the documented IA
- [x] Company Sales / Company Customers / Company Returns: Overview + Analysis tabs, per [PRODUCT_REQUIREMENTS.md FR-5/6/9](PRODUCT_REQUIREMENTS.md)
- [x] Import Excel: non-functional upload UI (explicitly disabled, labeled "available once Phase 2 is complete") + Import History table
- [x] All pages responsive (verified at 375px) and dark-mode correct; `pnpm build`/`pnpm lint` clean; manually verified in a headless browser across every page, both themes, and mobile — zero console errors

No Supabase, no auth, no real Excel parsing — every data-bearing hook returns hardcoded mock arrays, clearly labeled and isolated in `features/*/mockData.ts` for easy replacement.

**Update (2026-07-03) — Dashboard Overview redesigned against the real executive report:**
- [x] Real Recharts charts (not placeholders) — `TrendLineChart` and `CategoryBarChart`, built per the dataviz skill's mark specs, tooltip/interaction rules, and single-series legend rules
- [x] `RankedList` component for "Top 5" widgets (Company Sales, Company Customers, Company Returns)
- [x] `YearMonthSelector` — Dashboard-only split of the shared `PeriodProvider` state into separate Year/Month controls; other pages keep the single `PeriodSelector`
- [x] Real Executive KPI set (8 KPIs, fixed order: Bus Count, Customers, Units Sold, Bills, Total Sales, Return Amount, Average Sale per Bill, Return %) replacing the earlier generic placeholder KPIs in `features/monthly-kpi/mockData.ts` — this also improves the Monthly KPI page automatically since it already renders whatever the hook returns
- [x] `KpiCard` gained an optional `icon` prop (backward compatible — existing call sites unaffected)
- [x] Three real layout bugs found and fixed during verification: Y-axis tick labels were using the full (non-compact) formatter and clipping (e.g. "$1,050,000" rendered as "050,000"); department bar labels collided at narrow widths (fixed with angled ticks); and a classic flexbox `min-width: auto` issue in `AppLayout`/`PageHeader` caused the top-bar actions row to overflow off-screen on mobile instead of wrapping — all confirmed fixed via headless-browser screenshots, not just code review

**Open item raised, not resolved (flagged for before Phase 2 migrations are written):** the real Executive KPI set (Bus Count, Bills, etc.) suggests the actual business is more specific than the generic "product sales" model [DATABASE_SCHEMA.md](DATABASE_SCHEMA.md) currently documents — worth reconciling the schema against the real business model before Phase 2 writes migrations against it, rather than discovering the mismatch mid-migration. Also, "Top 5 Company Customers" needed named-customer mock data with no real table backing it yet — DATABASE_SCHEMA.md §4.10 already anticipated this exact gap and named the pattern to follow (a `monthly_top_customers` table mirroring `monthly_top_products`) but it isn't built.

**Update (2026-07-03) — Company Sales redesigned around the real business model:**
- [x] Table replaced: Company / Customers / Total Sale / Per Head / Sales % — this page compares partner **tour companies**, confirming (a second time, alongside the Bus Count/Bills KPIs) that `monthly_company_sales`'s current `dimension`/`dimension_value` (region/channel) framing in [DATABASE_SCHEMA.md §4.9](DATABASE_SCHEMA.md#49-monthly_company_sales-monthly-company-sales) doesn't match the real business — this table likely needs a `company`/tour-partner concept, not a generic dimension pair. Adds weight to the open item above; still not resolved, just more evidence for whoever reconciles the schema before Phase 2.
- [x] `Per Head`/`Sales %` computed, never hardcoded; table re-sorts by Total Sale automatically as data changes
- [x] `DataTable` gained opt-in `searchable`/`exportable`/`initialSorting` props (all other usages unaffected — default off)

**Update (2026-07-03) — Products page: Top Products tab rebuilt as a computed Top 10:**
- [x] Rank / Product Code / Product Name / Units Sold / Total Sale / Sales % — top 10 by Total Sale, Sales % always computed against `MOCK_MONTHLY_TOTAL_SALES` (now a shared constant, see `lib/constants.ts`), never hardcoded
- [x] `Product Summary` tab and the rest of the page untouched — DATABASE_SCHEMA.md's `products` table has no `code`/SKU field today; this is a smaller version of the same open item above (real fields the schema doesn't have yet) — noted here rather than fixed, still out of scope until the schema-reconciliation pass happens

## Phase 2 — Core data layer
**Status: `[ ]` not started**
- [ ] Migrations: `organizations`, `users_profile`, `products`, `report_periods`, `import_batches`
- [ ] Migrations: `monthly_kpi`, `monthly_product_summary`, `monthly_top_products`, `monthly_company_sales`, `monthly_company_customers`, `monthly_company_returns`
- [ ] RLS policies for every table (org-scoped + publish-state, per [DATABASE_SCHEMA.md §6](DATABASE_SCHEMA.md#6-row-level-security-policy-matrix)), with allow *and* deny tests
- [ ] Auth: login/logout screens, protected routing, `users_profile` role wiring (moved from Phase 1 — see decision note above)
- [ ] Seed script with a realistic fake monthly report (all six categories) for local dev
- [ ] Generated TypeScript types wired into `types/database.ts`

## Phase 3 — Report ingestion
**Status: `[ ]` not started**
- [ ] `import-monthly-report` Edge Function: `.xlsx` multi-sheet parsing + `.csv` single-category parsing
- [ ] Per-sheet Zod validation schemas (shared frontend preview + Edge Function), per [IMPORT_PROCESS.md §4](IMPORT_PROCESS.md#4-validation-rules-zod-one-schema-per-sheet-sharedclientserver)
- [ ] Row-level, per-sheet error reporting (`import_batches.error_report`)
- [ ] Re-import/replace logic for correcting an already-imported month, including auto-unpublish on re-import of a published period ([IMPORT_PROCESS.md §6](IMPORT_PROCESS.md#6-re-importing-a-month-correction-handling))
- [ ] `publish-report-period` Edge Function
- [ ] Data Import page: upload UI, month selector, per-sheet progress/summary, Import History table, Publish action
- [ ] Confirm the draft column layouts in [IMPORT_PROCESS.md §2](IMPORT_PROCESS.md#2-recognized-sheets-and-required-columns) against a real sample workbook before building parsers

## Phase 4 — Dashboard MVP
**Status: `[ ]` not started**
- [ ] Report period selector (shared across dashboard pages, defaults to latest published month)
- [ ] `DashboardOverview` page: KPI cards sourced from `monthly_kpi`
- [ ] `Products` page: Product Summary table + Top Products ranked chart (tabbed)
- [ ] `CompanySales` page: sales breakdown chart/table
- [ ] `CompanyCustomers` page: customer metric cards
- [ ] `CompanyReturns` page: returns breakdown

## Phase 5 — Role-based access
**Status: `[ ]` not started**
- [ ] `is_published` gating wired into every dashboard query (executive: published only; manager/admin: can preview unpublished)
- [ ] Resolve and implement the `sales_rep` access decision (currently: no access) before building any UI gated on it
- [ ] Admin: user/role management screen

## Phase 6 — Polish & hardening
**Status: `[ ]` not started**
- [ ] Empty/loading/error states across all pages, including "no report uploaded yet for this month"
- [ ] Responsive layout pass
- [ ] Accessibility pass (keyboard nav, contrast, screen-reader chart fallbacks — see [UI_DESIGN_SYSTEM.md](UI_DESIGN_SYSTEM.md))
- [ ] Sentry wired in (frontend + Edge Functions)
- [ ] E2E tests: login, monthly upload + publish, dashboard load (Playwright)

## Phase 7 — Production launch
**Status: `[ ]` not started**
- [ ] Production Supabase project + dev/staging/prod separation
- [ ] Backup/retention policy on Postgres
- [ ] Storage lifecycle rules for raw uploads
- [ ] Preview deploys per PR, production deploy on merge to `main`
- [ ] Security review against [SECURITY.md](SECURITY.md) before go-live (§9 checklist)

## Phase 8 — V2 CRM (future, not committed scope)
**Status: not scheduled**
- [ ] `customers` master table (named contacts, replacing aggregate-only `monthly_company_customers`)
- [ ] `teams` / `regions` master tables + `users_profile.team_id`
- [ ] `opportunities` / `sales_transactions` transactional tables with per-rep ownership
- [ ] `targets` table for quota/attainment tracking
- [ ] Per-rep/per-team RLS policies on the new tables only (V1 tables' org-scoped policies remain unchanged)
- [ ] Optional: populate `monthly_*` tables via an aggregation job over `sales_transactions`, alongside or instead of manual upload
- [ ] CRM API integration (Salesforce/HubSpot/etc.), forecasting, anomaly alerts

See [DATABASE_SCHEMA.md §7](DATABASE_SCHEMA.md#7-extending-to-v2-crm-without-breaking-v1) for how each of these is additive to the V1 schema, not a rewrite of it.

---

## How to update this file

- Flip a checkbox and the phase status marker as work lands — one PR's worth of work should correspond to one or a few checked items, not a whole phase at once.
- Add newly discovered work as new checklist items under the relevant phase; don't silently expand scope without recording it here.
- If a phase's scope changes materially, note it in [CHANGELOG.md](CHANGELOG.md) under `[Unreleased]`.
