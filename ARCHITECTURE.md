# Executive Sales Dashboard — System Architecture

Status: **Design phase — no application code written yet.**
Scope: Single company, role-based access, monthly Excel/CSV report ingestion, small/medium scale, Supabase-backed stack.

**V1 is a monthly reporting dashboard, not a CRM.** The source of truth each month is an uploaded Excel/CSV report covering: KPIs, Product Summary, Top Products, Company Sales, Company Customers, and Company Returns. There is no live pipeline, per-rep transaction tracking, or customer relationship data in V1 — see [DATABASE_SCHEMA.md §7](DATABASE_SCHEMA.md#7-extending-to-v2-crm-without-breaking-v1) for how that gets layered on in V2 without reshaping what's built now.

---

## 1. Project Architecture

### 1.1 High-level shape

A client-rendered React SPA talks directly to Supabase for data, auth, and file storage. There is **no custom backend server for CRUD** — Postgres + Row-Level Security (RLS) is the authorization boundary. A small set of **Supabase Edge Functions** (Deno/TypeScript) handles the parts that must not run in the browser: parsing/validating the uploaded monthly workbook and writing it into the report tables.

```
┌─────────────────────────────┐
│         React SPA           │  Vite + React + TypeScript
│  (Vercel / Netlify hosting) │
└───────────┬─────────────────┘
            │ HTTPS (Supabase JS client)
            ▼
┌─────────────────────────────────────────────┐
│                  Supabase                    │
│  ┌───────────┐ ┌───────────┐ ┌────────────┐ │
│  │   Auth    │ │  Postgres │ │  Storage   │ │
│  │ (GoTrue)  │ │  (report  │ │ (raw files)│ │
│  │           │ │  tables)  │ │            │ │
│  └───────────┘ └───────────┘ └────────────┘ │
│  ┌───────────────────────────────────────┐  │
│  │      Edge Functions (Deno)            │  │
│  │  - import-monthly-report              │  │
│  │    (parse workbook, validate, write)  │  │
│  │  - publish-report-period              │  │
│  │    (finalize a month for wider view)  │  │
│  └───────────────────────────────────────┘  │
└───────────────────────────────────────────────┘
```

### 1.2 Why this shape

- **No bespoke API server** removes a whole deployment/scaling surface for a small/medium internal tool — fewer moving parts to operate.
- **RLS as the authorization layer** means access rules live in one place (the database) instead of being duplicated across API routes and UI checks.
- **Edge Functions only where necessary** (workbook parsing, validation, anything needing a service-role key) — keeps the client thin and the trusted surface small and auditable.
- **No materialized-view/refresh-job layer.** V1's report tables already hold pre-aggregated monthly numbers (that's what the source Excel is), so there's nothing to recompute at read time — see [DATABASE_SCHEMA.md §5](DATABASE_SCHEMA.md#5-no-materialized-views-in-v1). This is simpler than the CRM-shaped draft this architecture started from, and intentionally so.
- This shape still scales up cleanly if V2 CRM adds real transactional volume: that's the point at which materialized views / refresh jobs would earn their complexity, not before.

### 1.3 Core request flows

**A. Monthly report ingestion**
1. Manager/Admin uploads the month's Excel/CSV workbook in the browser → goes straight to Supabase Storage (`raw-uploads` bucket).
2. Upload triggers the `import-monthly-report` Edge Function.
3. The function creates (or reuses) a `report_periods` row for that month, creates an `import_batches` row for audit tracking, then parses each recognized sheet — KPI, Product Summary, Top Products, Company Sales, Company Customers, Company Returns — validating rows against a shared schema per category.
4. Valid rows are written into the corresponding table (`monthly_kpi`, `monthly_product_summary`, etc.), all tagged with the same `report_period_id`. Row-level errors are collected per sheet, not just per file.
5. Client shows an import summary: rows imported / rejected per sheet, with a downloadable error report.
6. A manager/admin reviews the imported month, then calls `publish-report-period` to set `report_periods.is_published = true` — this is what makes the month visible to roles below admin/manager (see [DATABASE_SCHEMA.md §6](DATABASE_SCHEMA.md#6-row-level-security-policy-matrix)).

**B. Dashboard viewing**
1. User logs in via Supabase Auth (email/password now; SSO later).
2. React app queries the report tables directly through the Supabase client, scoped to a selected `report_period_id` (defaulting to the latest published month) and automatically filtered by RLS based on the user's role.
3. Because the report tables are already monthly-aggregated, dashboard queries are simple, indexed `select`s — no runtime aggregation, no cache-invalidation problem.

**C. Role-based access**
- Roles: `executive`, `manager`, `sales_rep`, `admin` (kept as an enum even though V1 data has no per-rep granularity — see [DATABASE_SCHEMA.md §6](DATABASE_SCHEMA.md#6-row-level-security-policy-matrix) for why the roles still matter for *actions* even when they don't differentiate *read scope*).
- In V1, RLS policies scope by `organization_id` and `report_periods.is_published`, not by row ownership — there's no per-row owner in company-wide monthly data. `manager`/`admin` can see unpublished (in-review) months; `executive` sees published months only; `sales_rep` has no access in V1 pending a business decision (open item, §DATABASE_SCHEMA.md §6).

---

## 2. Folder Structure

Monorepo, single Vite React app + Supabase project config, no separate backend package (Edge Functions live under `supabase/functions`).

```
executive-sales-dashboard/
├── ARCHITECTURE.md
├── README.md
├── .env.example
├── .gitignore
├── package.json
├── tsconfig.json
├── vite.config.ts
├── .eslintrc.cjs
├── .prettierrc
│
├── supabase/
│   ├── config.toml
│   ├── migrations/                 # timestamped SQL migrations (source of truth for schema)
│   │   ├── 20260701_init_schema.sql
│   │   ├── 20260702_rls_policies.sql
│   │   └── ...
│   ├── seed.sql                    # local dev seed data
│   └── functions/
│       ├── import-monthly-report/
│       │   ├── index.ts
│       │   └── parsers/            # csv.ts, xlsx.ts, one per report sheet
│       └── publish-report-period/
│           └── index.ts
│
├── public/
│   └── (favicon, static assets)
│
├── src/
│   ├── main.tsx                     # entry point, renders <App/>
│   ├── index.css                    # Tailwind import + design tokens (UI_DESIGN_SYSTEM.md §2)
│   ├── vite-env.d.ts
│   │
│   ├── app/                        # app composition — not a visual layout, see layouts/
│   │   ├── App.tsx                  # composes providers + router
│   │   ├── router.tsx               # route definitions
│   │   └── providers/               # ThemeProvider, QueryProvider (AuthProvider joins in Phase 1 auth work)
│   │
│   ├── layouts/                    # the visual app shell
│   │   ├── AppLayout.tsx            # Sidebar + TopNav + content area + Footer composition
│   │   ├── Sidebar.tsx
│   │   ├── TopNav.tsx
│   │   └── Footer.tsx
│   │
│   ├── pages/                      # route-level components (one per page), flat files while they stay simple
│   │   ├── Dashboard.tsx           # Monthly KPI overview
│   │   ├── Import.tsx              # upload + Import History
│   │   ├── MonthlyKpi.tsx
│   │   ├── Products.tsx            # Product Summary + Top Products (tabbed)
│   │   ├── CompanySales.tsx
│   │   ├── CompanyCustomers.tsx
│   │   ├── CompanyReturns.tsx
│   │   └── Settings.tsx
│   │
│   ├── features/                   # feature-sliced business logic, one folder per report domain
│   │   ├── dashboard/
│   │   ├── import/                  # upload, import history, report periods
│   │   ├── monthly-kpi/
│   │   │   ├── api.ts                # supabase queries for this feature
│   │   │   ├── hooks.ts              # useMonthlyKpis(periodId)
│   │   │   ├── types.ts
│   │   │   └── utils.ts
│   │   ├── products/                 # product summary + top products
│   │   ├── company-sales/
│   │   ├── company-customers/
│   │   ├── company-returns/
│   │   └── settings/
│   │
│   ├── components/                 # reusable, dumb/presentational UI
│   │   ├── ui/                     # shadcn/ui primitives (Button, Separator, Sheet...)
│   │   ├── charts/                 # ChartContainer, TrendLineChart, RankedBarChart...
│   │   ├── layout/                 # PageHeader, RouteError, EmptyState
│   │   └── data-display/           # KpiCard, DataTable, TrendBadge
│   │
│   ├── services/
│   │   └── supabaseClient.ts        # Supabase client init (the only place `createClient` is called)
│   │
│   ├── lib/
│   │   ├── queryClient.ts          # TanStack Query config
│   │   ├── constants.ts            # app-wide config (nav items, app name) — not business data
│   │   └── utils.ts                # cn() — shadcn's class-merge helper
│   │
│   ├── hooks/                      # cross-feature hooks (useTheme; useAuth/usePermissions/usePeriodSelector join later)
│   ├── types/                      # shared/global TS types (database.ts generated from Supabase, Phase 2)
│   ├── utils/                      # pure formatting/helper functions (formatters.ts joins in Phase 4)
│   └── assets/                     # static assets imported by components
│
└── tests/
    ├── unit/
    ├── integration/
    └── e2e/                        # Playwright
```

**Conventions:**
- `pages/` = routes only, thin — they compose `features/` and `components/`. Flat files (`pages/Products.tsx`) while a page is simple; promote to a folder (`pages/Products/`) once it needs co-located tests or sub-parts, per [COMPONENT_GUIDELINES.md §5](COMPONENT_GUIDELINES.md#5-file-structure-per-component).
- `features/` = business logic grouped by report domain, each owns its own data-fetching hooks and types. One feature folder per report category, plus `dashboard`, `import`, and `settings`.
- `layouts/` = the visual app shell (Sidebar/TopNav/Footer/AppLayout), separate from `app/` which is composition-only (providers, router, root `App.tsx`) and has no visual output of its own.
- `services/` = external service clients (Supabase today; any future third-party SDK init). `lib/` = app-wide config/setup. `utils/` = pure functions with no dependencies on app state.
- `components/` = no business logic, no direct Supabase calls — reusable anywhere.
- Database types are **generated**, not hand-written (`supabase gen types typescript`), so `types/database.ts` always matches the real schema.

---

## 3. Technology Stack

| Layer | Choice | Why |
|---|---|---|
| Frontend framework | React 18 + TypeScript + Vite | Fast dev server, standard for dashboards, huge ecosystem |
| UI components | shadcn/ui + Tailwind CSS | Accessible unstyled primitives you own the code for, no heavy design-system lock-in |
| Charts | Recharts (or Tremor for dashboard-specific blocks) | Composable, good defaults, React-native API |
| Data fetching/cache | TanStack Query | Caching, refetch-on-focus, loading/error state handling on top of Supabase client |
| Forms/validation | React Hook Form + Zod | Type-safe validation shared between forms and Edge Function payload checks |
| State (client/UI-only) | Zustand (minimal) | Only for cross-cutting UI state (sidebar, selected report period) — server state stays in TanStack Query |
| Backend/DB | Supabase (Postgres + Auth + Storage + Edge Functions) | Managed Postgres with built-in auth and RLS; no server to operate |
| File parsing | `papaparse` (CSV) + `exceljs` (Excel, multi-sheet) inside Edge Function | Runs server-side so large files don't block/crash the browser and validation is trustworthy; `exceljs` reads static cell values only (no formula execution) |
| Auth | Supabase Auth (email/password now; SSO-ready later) | Integrated with RLS via `auth.uid()` |
| Hosting (frontend) | Vercel or Netlify | Zero-config CI/CD for Vite/React, preview deployments per PR |
| Hosting (backend) | Supabase Cloud (managed) | No infra to run for small/medium scale |
| Testing | Vitest + React Testing Library (unit/integration), Playwright (e2e) | Standard Vite-native testing stack |
| Linting/formatting | ESLint + Prettier + TypeScript strict mode | Enforced in CI |
| CI/CD | GitHub Actions | Lint, typecheck, test, migration check on PR; deploy on merge to `main` |
| Error/monitoring | Sentry (frontend) + Supabase built-in logs | Small footprint, good enough for this scale |
| Package manager | pnpm | Faster installs, disk-efficient |

---

## 4. Database Design

Full schema — every table, enum, index, and RLS policy — lives in **[DATABASE_SCHEMA.md](DATABASE_SCHEMA.md)**, kept as the single source of truth so it doesn't drift from this summary. Short version:

| Table | Report category |
|---|---|
| `report_periods` | Anchor — one row per org per month, plus publish/review state |
| `import_batches` | Import History |
| `monthly_kpi` | Monthly KPI |
| `monthly_product_summary` | Monthly Product Summary |
| `monthly_top_products` | Monthly Top Products |
| `monthly_company_sales` | Monthly Company Sales |
| `monthly_company_customers` | Monthly Company Customers |
| `monthly_company_returns` | Monthly Company Returns |
| `products` | Shared product identity referenced by the two product-related tables above |
| `organizations`, `users_profile` | Org/auth scaffolding |

No transactional tables (no `opportunities`, `customers`-as-CRM, `teams`, `regions`, `targets`, `sales_transactions`) in V1 — see [DATABASE_SCHEMA.md §7](DATABASE_SCHEMA.md#7-extending-to-v2-crm-without-breaking-v1) for exactly how those get added in V2 as pure additions, not schema rewrites.

---

## 5. Development Roadmap

**Phase 0 — Foundations (this deliverable)**
- Architecture, schema, folder structure sign-off (you are here).

**Phase 1 — Project scaffolding**
- Repo init, Vite + React + TS + Tailwind + shadcn/ui setup.
- Supabase project provisioning, local dev via Supabase CLI.
- CI pipeline skeleton (lint/typecheck/test on PR).
- Auth: login/logout, protected routes, role stored in `users_profile`.

**Phase 2 — Core data layer**
- Migrations for `organizations`, `users_profile`, `products`, `report_periods`, `import_batches`, and the six `monthly_*` report tables + RLS policies.
- Seed script with a realistic fake monthly report for local dev.
- Generated TypeScript types from schema.

**Phase 3 — Report ingestion**
- `import-monthly-report` Edge Function: multi-sheet workbook parsing (KPI, Product Summary, Top Products, Company Sales, Company Customers, Company Returns), shared Zod validation per sheet, row-level error reporting.
- `publish-report-period` Edge Function: marks a reviewed month visible to broader roles.
- Data Import page: upload UI, progress, per-sheet error/summary report, Import History table.
- Full spec in [IMPORT_PROCESS.md](IMPORT_PROCESS.md), including the re-import/correction and publish-state behavior this phase implements.

**Phase 4 — Dashboard MVP**
- KPI cards on `DashboardOverview` sourced from `monthly_kpi`.
- Product Summary table + Top Products ranked chart on `Products`.
- Company Sales breakdown chart/table.
- Company Customers metric cards.
- Company Returns breakdown.
- Report period selector (defaults to latest published month).

**Phase 5 — Role-based access**
- `is_published` gating wired into every dashboard query (executive sees published only; manager/admin can preview unpublished).
- Resolve the open item on `sales_rep` access before building any UI gated on it.
- Admin: user/role management screen.

**Phase 6 — Polish & hardening**
- Empty/loading/error states across all pages (including "no report uploaded yet for this month").
- Responsive layout pass, accessibility pass (keyboard nav, contrast).
- Error monitoring (Sentry) wired in, structured logging on Edge Functions.
- E2E tests for critical flows (login, monthly upload, dashboard load).

**Phase 7 — Production launch**
- Production Supabase project + environment separation (dev/staging/prod).
- Backup/retention policy on Postgres, Storage lifecycle rules for raw uploads.
- Deploy pipeline: preview deploys per PR, production deploy on merge to `main`.

**Phase 8 — V2 CRM (future, not committed scope)**
- `customers`, `teams`, `regions`, `opportunities`, `sales_transactions`, `targets` added as new tables per [DATABASE_SCHEMA.md §7](DATABASE_SCHEMA.md#7-extending-to-v2-crm-without-breaking-v1).
- Per-rep/per-team RLS scoping introduced on the new tables only.
- Optional: monthly report tables populated by an aggregation job over `sales_transactions` instead of (or alongside) manual upload.
- CRM API integration (Salesforce/HubSpot/etc.), forecasting, anomaly alerts.

---

## 6. Reusable Component Architecture

Three tiers, strict one-way dependency (`pages` → `features` → `components`; `components` never import from `features` or `pages`):

**Tier 1 — Primitives (`components/ui`)**
shadcn/ui-based: `Button`, `Card`, `Table`, `Dialog`, `Select`, `Badge`, `Tabs`, `Skeleton`, `Tooltip`. No business logic, fully generic, theme-driven.

**Tier 2 — Composed display components (`components/charts`, `components/data-display`)**
- `KpiCard` — label, value, delta/trend indicator, loading + empty states. Props-only, no data fetching.
- `TrendLineChart` — generic monthly-metric-over-time chart, reused for KPI trends and Company Sales trends alike (takes shaped `{period, value}[]` data, doesn't know which domain it's charting).
- `RankedBarChart` — used for Top Products; takes a pre-ranked array, doesn't compute rank itself.
- `DataTable` — generic sortable/paginated table (wraps TanStack Table), used for Product Summary, Import History, and any tabular breakdown.
- `TrendBadge` — up/down/flat indicator with percentage, colorblind-safe (icon + color, not color alone).
- `EmptyState`, `ErrorState`, `LoadingSkeleton` — standard states every data view uses, including the specific "no report uploaded for this month yet" empty state.

**Tier 3 — Feature containers (`features/*`)**
Own the Supabase queries (via TanStack Query hooks) and pass shaped data down into Tier 2 components. E.g. `features/kpi/hooks.ts` exposes `useMonthlyKpis(periodId)` which queries `monthly_kpi`, and `DashboardOverview` composes `<KpiCard />` per row inside a grid.

**Rule of thumb:** if a component needs to know about Supabase, org/role, or routing, it belongs in `features/` or `pages/`, not `components/`. Full conventions in [COMPONENT_GUIDELINES.md](COMPONENT_GUIDELINES.md).

---

## 7. UI/UX Structure

### 7.1 Information architecture

```
/login
/dashboard                    -- Monthly KPI overview + report period selector
/dashboard/products             -- Product Summary + Top Products (tabs)
/dashboard/company-sales         -- Company Sales breakdown
/dashboard/customers              -- Company Customers metrics
/dashboard/returns                 -- Company Returns breakdown
/data/import                        -- upload workbook, view Import History
/settings                            -- org settings
/settings/users                       -- role assignment (admin only)
```

Product Summary and Top Products share one page (tabbed) since they're two views of the same underlying product data for a given month; the other four categories get their own page since they're independent domains.

### 7.2 Layout pattern

- Persistent left sidebar (nav) + top bar (org name, **report period selector**, user menu).
- Every dashboard page follows: **Page header → Report period selector (shared, page-independent) → KPI/metric row → Chart grid → Detail table.**
- The selected report period is shared state across the whole dashboard section (not per-page), so switching months on one page keeps the same month selected when navigating to another.

### 7.3 Role-based UI differences

- `manager`/`admin`: can preview unpublished (in-review) months; see the Data Import page and Publish action.
- `executive`: sees published months only; no import/publish access.
- `admin`: full access + user/role management.
- `sales_rep`: no dashboard access in V1 (open item — see [DATABASE_SCHEMA.md §6](DATABASE_SCHEMA.md#6-row-level-security-policy-matrix)). If this changes, it's a nav-visibility and RLS-policy change, not a schema change.

Same components render for every role — only visible nav items and which periods are queryable change.

### 7.4 Visual/UX standards

Full detail in **[UI_DESIGN_SYSTEM.md](UI_DESIGN_SYSTEM.md)**. Summary: design tokens centralized (no magic numbers in components), dark mode supported from the start, charts have accessible table-view fallbacks, loading states use shape-matched skeletons, currency/number formatting centralized in `lib/formatters.ts`.

---

## 8. Coding Standards

Full detail in **[PROJECT_RULES.md](PROJECT_RULES.md)**. Summary:

- TypeScript `strict: true`, no unjustified `any`; domain types derived from generated Supabase types.
- Function components only, one per file, explicit `Props` interfaces.
- All server data access through TanStack Query hooks in `features/*` — no direct Supabase calls in `components/` or `pages/`.
- Tailwind utility classes + `cva` for variants; no inline styles except computed values.
- New logic ships with tests; critical flows (login, monthly import, dashboard load) covered by Playwright e2e.
- Conventional commits, one logical change per PR, migrations forward-only with RLS shipped in the same migration as the table.
- RLS enabled on every table before it ships, no exceptions — a table without a tested policy is treated as a bug.
- Service-role key only ever used inside Edge Functions, never shipped to the client.
- All uploaded file content validated with Zod before it touches the database; spreadsheet formulas are never evaluated, only static values read.

---

## Open items for your review

1. **`sales_rep` dashboard access** — V1 currently assumes sales reps have no access to the company-wide monthly dashboard (nothing in the report categories is personalized to a rep). Confirm this is correct, or say who should see what.
2. **Exact Excel/CSV template structure** — the column layouts assumed in [DATABASE_SCHEMA.md](DATABASE_SCHEMA.md) and [IMPORT_PROCESS.md](IMPORT_PROCESS.md) are reasonable defaults, not derived from your actual report. Sharing a real sample file before Phase 3 will save rework.
3. **Hosting preference** — Vercel vs Netlify for the frontend (no functional difference at this scale).

**Resolved:** Auth/login timing — confirmed 2026-07-02: authentication and role-based access are deferred to [ROADMAP.md Phase 2](ROADMAP.md#phase-2--core-data-layer), alongside `users_profile` and RLS. V1 continues to build with no `/login` route and no route guarding until then; every page remains reachable unauthenticated in the interim.

All project documentation ([README.md](README.md), [PROJECT_RULES.md](PROJECT_RULES.md), [ROADMAP.md](ROADMAP.md), [DATABASE_SCHEMA.md](DATABASE_SCHEMA.md), [UI_DESIGN_SYSTEM.md](UI_DESIGN_SYSTEM.md), [COMPONENT_GUIDELINES.md](COMPONENT_GUIDELINES.md), [IMPORT_PROCESS.md](IMPORT_PROCESS.md), [SECURITY.md](SECURITY.md)) is now consistent with the V1 monthly-report model — no remaining CRM-era references outside the explicit "V2 CRM" sections that describe future, additive work.
