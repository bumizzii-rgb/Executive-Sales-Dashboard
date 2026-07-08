# Changelog

All notable changes to this project are documented here. Format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/); versioning will follow [Semantic Versioning](https://semver.org/) once releases begin.

## [Unreleased]

### Fixed (Google Sheets connection — real tab names, no more mock fallback in production)
- `apps-script/Code.gs`'s `SHEET_NAMES` updated from generic placeholder tab names (`MonthlyKPI`, `SalesByDepartment`, ...) to the real spreadsheet's dotted tab names (`Monthly.KPI`, `Product.Department`, `Product.Sale.RawData`, `Company.Sale.RawData`, `Company.Cust.RawData`, `Company.Return.RawData`) — every `getX()` handler, `doGet`/`routeEndpoint` switch, and the `{ data: ... }` response envelope were already correct and required no change, since the frontend service layer (`src/services/googleSheets/*.ts`) already called these exact endpoint names. Added `Company.Name` to `SHEET_NAMES` for documentation (not yet wired to an endpoint — no page reads it today).
- `useTopProducts()` (`src/hooks/useProducts.ts`) no longer divides by the hardcoded `MOCK_MONTHLY_TOTAL_SALES` constant to compute each product's Sales % — it now reads the selected period's real `total_sales` KPI (sharing `useMonthlyKpis()`'s query cache, no extra network call) so the Products page's Sales % column is correct for every month, not just the one the mock constant happened to match.
- `apps-script/appsscript.json` now declares `"webapp": { "access": "ANYONE_ANONYMOUS", "executeAs": "USER_DEPLOYING" }` so future deployments default to the public, no-login access the frontend's plain `fetch()` call requires — a deployment left on a login-gated access level is what actually caused the "CORS error" symptom (the browser was blocked from reading a cross-origin Google sign-in redirect, not blocked by an actual missing CORS header). See `apps-script/README.md`'s updated Troubleshooting section for how to confirm and fix this on an existing deployment.
- `apps-script/README.md` tab documentation rewritten to match the real tab names above.

### Added (Company Sales — Rank column, no pagination)
- Added `rank` directly to the shared `CompanySalesRow` type and removed the short-lived separate `RankedCompanySalesRow` type — ranking is now a first-class part of the shared shape, computed independently by whichever hook sorts it (`useCompanySales()` by Total Sale, `useTopCompanyCustomers()` by Customers), so the two never contaminate each other's order
- Fixed a subtle bug caught before it shipped: `useTopCompanyCustomers()` was re-sorting `useCompanySales()`'s already-top-10-by-total-sale output instead of ranking by customers across the full dataset — refactored both hooks to sort/rank independently from a shared `computeCompanySalesRows()` base instead
- Company Sales' Overview table: added Rank as the first column, removed `pageSize={5}` (no more "Page 1 of 2") — matches the Products/Company Customers pattern of showing a capped Top N on one page
- Confirmed unaffected: Dashboard's "Top 5 Company Sales" widget, Company Customers' "Top Company Customers" table, dark mode, mobile, search, and Export button
- Still 8 rows, not 10 — same known limitation flagged on Company Customers last turn (`MOCK_COMPANY_SALES_RAW` only has 8 tour companies); not resolved here either, for the same reason (avoids silently changing already-reviewed DX/GTA/etc. figures without being asked)

### Added (Company Customers — Top Company Customers table)
- Added a "Top Company Customers" section below the existing KPI cards on Company Customers (Overview tab) — the 4 KPI cards (Total Customers, New Customers, Returning Customers, Churned Customers) are untouched, confirmed unchanged via screenshot
- New table — Rank, Company, Customers, Total Sale, Per Head, Sales % — reuses `useCompanySales()`'s already-computed `per_head`/`sales_pct` via a new `useTopCompanyCustomers()` hook (`features/company-sales/hooks.ts`) that just re-sorts by `customers` descending and caps at 10, rather than duplicating the per-head/percentage math a second time
- Styled identically to Company Sales' table on purpose: same column formatters, same search box (`searchable`, placeholder "Search company..."), same disabled Export button, same `emptyMessage="-"`. No `pageSize` set, so all rows render on one page with no pagination — consistent with the Products-page correction earlier ("Top 10" tables show everything at once, not paginated)
- Currently shows 8 rows, not 10 — the shared `MOCK_COMPANY_SALES_RAW` dataset (Company Sales' data) only has 8 tour companies. Deliberately did not expand it to reach exactly 10, since that would change Company Sales' own row count/pagination, which wasn't asked for and risked repeating the "touched something out of scope" mistake from the Products-page correction. Flagged here rather than assumed.

### Fixed (Products page — Top 10 table was in the wrong tab)
- `Tabs` on the Products page defaults to the "Product Summary" tab — the previous change only updated "Top Products," so the tab that actually loads first still showed the old 5-column table with `pageSize={5}` pagination. That's what produced the "Page 2" / wrong-columns report — not a stale server as I initially (incorrectly) concluded.
- "Product Summary" now renders the same Top 10 table/columns as "Top Products" (both reuse `topProductColumns` and `useTopProducts()` — no duplicated column definitions). Confirmed via automated check of the tab that's actually active on page load, not just the tab I intended to change: 10 rows, ranks 1–10, headers exactly `Rank / Product Code / Product Name / Units Sold / Total Sale / Sales %`, zero pagination elements.
- `summaryColumns`, the `ProductSummary` column set, and the `useProductSummary()` call were removed from `Products.tsx` (no longer referenced by either tab). The underlying `useProductSummary()` hook, `ProductSummary` type, and `MOCK_PRODUCT_SUMMARY` mock data are left intact in `features/products/` in case a distinct summary view is wanted again later — just unused for now.

### Added (Products page — Top 10 best-sellers, still mock data)
- Replaced the "Top Products" tab's table with the real spec: Rank, Product Code, Product Name, Units Sold, Total Sale, Sales % — capped at exactly the top 10 by Total Sale, computed and sorted (never a hardcoded rank or list)
- Expanded the underlying mock catalog to 13 products (tour/bus-appropriate names, matching the business confirmed by Company Sales and the Executive KPIs) so "Top 10" is a genuine subset — the 3 not shown still count toward the Sales % denominator, so the ten shown realistically don't sum to 100%
- Extracted `MOCK_MONTHLY_TOTAL_SALES` to `lib/constants.ts` as the single shared denominator for every "% of monthly total" calculation in the app (Total Sales KPI, Company Sales' Sales %, and now this) — replaces a duplicated `1284500` literal that previously lived only in `features/monthly-kpi/mockData.ts`
- `Product Summary` tab, the page's tab structure, chart placeholder, header, and period selector are all untouched — confirmed byte-for-byte identical via screenshot comparison
- Manually verified: exactly 10 rows in descending Total Sale order, dark mode, mobile (horizontal scroll, consistent with every other data table in the app) — zero console errors

### Added (Company Sales redesign — real business model, still mock data)
- Replaced the region/channel breakdown on Company Sales with the real table: Company, Customers, Total Sale, Per Head, Sales % — this page compares partner tour companies against each other, not regions/channels
- `Per Head` and `Sales %` are always computed (`features/company-sales/hooks.ts`), never stored as raw data — `sales_pct = total_sale / monthlyTotal * 100`, recalculated from whatever companies exist in the data, so nothing can drift out of sync and the ranking isn't hardcoded
- Table is sorted by Total Sale (desc) by default and re-sorts automatically as mock data changes — added `initialSorting` to `DataTable` so the header reflects that default instead of showing a neutral sort icon
- `DataTable` gained two new **opt-in, backward-compatible** props: `searchable` (global text filter, TanStack Table's filtered row model) and `exportable` (disabled Export button, same "not yet functional" pattern as Dashboard's Export Report). Every other `DataTable` usage in the app is unaffected since both default to `false`
- New `formatPercent2` (2-decimal percent) — kept separate from the existing 1-decimal `formatMetricValue` percent path used by KPI cards elsewhere, so this change doesn't alter any existing percent display
- Added shadcn `input` component
- **Necessary side-effect, kept minimal:** Dashboard Overview's "Top 5 Company Sales" ranking reads from the same shared `useCompanySales()` hook, so its field references were updated (`gross_sales`→`total_sale`, `dimension_value`→`company`) — no layout/JSX change, and it's arguably an improvement: it now shows real tour-company names instead of region names, matching the Company Sales page's own top 5 exactly
- Manually verified: 5-column table, search filtering, column sorting, pagination, dark mode, mobile (horizontal scroll), and confirmed Dashboard's ranking widget still renders correctly — zero console errors

### Added (Dashboard Overview redesign — real executive report, still mock data)
- Rebuilt the Dashboard Overview page against the company's actual monthly executive report structure instead of a generic sales-dashboard layout: Top Bar (title, Year/Month selectors, Last Updated, Export Report), Executive KPI (8 fixed-order KPIs), Trends (4 real charts), Executive Ranking (3 "Top 5" widgets), Recent Import History
- Real Recharts charts — `TrendLineChart`, `CategoryBarChart` — replacing the earlier `ChartPlaceholder` on this page, built following the dataviz skill's mark specs, custom tooltip, and single-series legend rules
- `RankedList` component for the three "Top 5" rankings
- `YearMonthSelector`: Dashboard-only split of the shared period state into separate Year/Month dropdowns without changing the `PeriodSelector` other pages use; expanded `MOCK_REPORT_PERIODS` to two years so it has something real to switch between
- Replaced the placeholder KPI set with the real 8 Executive KPIs (Bus Count, Customers, Units Sold, Bills, Total Sales, Return Amount, Average Sale per Bill, Return %) in `features/monthly-kpi/mockData.ts` — flows through to the Monthly KPI page automatically, no code change needed there
- `KpiCard` gained an optional `icon` prop (backward compatible)
- **Bugs found and fixed during verification, not just written and assumed correct:** chart Y-axis labels were clipping because the axis reused the full currency formatter instead of a compact one; department-chart labels collided at narrow widths (fixed with angled ticks); a classic flexbox `min-width: auto` bug in `AppLayout`/`PageHeader` let the mobile top-bar actions overflow off-screen instead of wrapping — each confirmed fixed via headless-browser screenshots
- **Flagged, not resolved:** the real KPI set implies a more specific business model (bus/transport with ticketing) than `DATABASE_SCHEMA.md`'s current generic "product sales" framing — worth reconciling before Phase 2 writes migrations. "Top 5 Company Customers" needed mock named-customer data with no backing table yet; `DATABASE_SCHEMA.md §4.10` already anticipated this gap and named the pattern (`monthly_top_customers`, mirroring `monthly_top_products`) but it isn't built.

### Added (Phase 1.5 — UI scaffolding, mock data)
- Full UI for all 8 report pages (Dashboard Overview, Monthly KPI, Products [Summary + Top Products], Company Sales, Company Customers, Company Returns, Import Excel), built against mock data ahead of the Core Data Layer at your request — no Supabase, no auth, no real import logic
- Reusable components: `KpiCard`, `TrendBadge` (polarity-aware so "down" reads correctly for metrics like churn where a decrease is good news), `StatusBadge`, `DataTable` (sortable + paginated), `ChartPlaceholder`, `PeriodSelector`, `Section`, `LinkCard`
- `PeriodProvider`/`usePeriodSelector` for a cross-page mock report-period switcher (same pattern as `ThemeProvider`)
- Per-feature mock data/types/hooks (`features/*/{mockData,types,hooks}.ts`) shaped to match `DATABASE_SCHEMA.md` field names, so Phase 4 swaps mock hooks for real TanStack Query hooks without touching any page
- `utils/formatters.ts`: currency/number/percent/date-time formatting, used everywhere a metric is displayed
- Manually verified across all pages, light + dark mode, and mobile (375px) in a headless browser — zero console errors; `pnpm build`/`pnpm lint` clean

### Added (Phase 1 — project scaffolding)
- Vite + React 19 + TypeScript (strict mode) project initialized with pnpm
- Tailwind CSS v4 configured, with `src/index.css` wiring the validated palette and typography from `UI_DESIGN_SYSTEM.md §2–3` in as CSS variables (light + dark)
- shadcn/ui initialized (`components.json`, `button`/`separator`/`sheet` primitives)
- Core libraries installed: React Router, TanStack Query, TanStack Table, Recharts, React Hook Form + Zod, `@supabase/supabase-js`, Lucide icons
- Feature-based folder structure created per `ARCHITECTURE.md §2`: `app/`, `layouts/`, `pages/`, `features/*` (one per report domain), `components/`, `services/`, `lib/`, `hooks/`, `types/`, `utils/`, `assets/`
- Application shell: `AppLayout` (Sidebar + TopNav + content area + Footer), responsive — sidebar collapses to a Sheet-based drawer below the `lg` breakpoint
- Dark mode implemented (`ThemeProvider`, `useTheme`, toggle in `TopNav`), persisted to `localStorage`, seeded from `prefers-color-scheme`
- Routing for all 8 V1 routes (`/`, `/import`, `/monthly-kpi`, `/products`, `/company-sales`, `/company-customers`, `/company-returns`, `/settings`) via `react-router-dom`'s `createBrowserRouter`, each page a title-only placeholder, each route wrapped with a `RouteError` boundary
- ESLint (flat config) + Prettier (with `prettier-plugin-tailwindcss`) configured; `pnpm build` and `pnpm lint` verified clean; manually verified in a headless browser (all 8 routes render correct titles, dark mode toggles, mobile drawer works, zero console errors)
- `.env.example`, `.gitignore` added; `services/supabaseClient.ts` created but not yet wired to a real project

### Added
- System architecture defined: request flows, folder structure, tech stack, database design, roadmap, component architecture, UI/UX structure, coding standards (`ARCHITECTURE.md`)
- Full project documentation set:
  - `README.md` — project overview, doc index, environment variables
  - `PROJECT_RULES.md` — coding standards, git workflow, definition of done
  - `ROADMAP.md` — phased delivery plan with live status tracking
  - `DATABASE_SCHEMA.md` — full Postgres schema, RLS policy matrix, materialized views
  - `UI_DESIGN_SYSTEM.md` — design tokens, validated color palette, accessibility standards
  - `COMPONENT_GUIDELINES.md` — component tier architecture and composition rules
  - `IMPORT_PROCESS.md` — CSV/Excel import pipeline specification
  - `SECURITY.md` — auth, RLS, secrets, and data protection policy
  - `CHANGELOG.md` — this file
- `PRODUCT_REQUIREMENTS.md` — full V1 functional requirements (FR-1–FR-14) and non-functional requirements (NFR-1–NFR-9), plus a Version 2 future-features list
- `AI_RULES.md` — permanent, strict AI-assisted-development rules (data, architecture, code quality, UI/UX, performance), enforceable checklist referencing the detailed rationale in `PROJECT_RULES.md`/`COMPONENT_GUIDELINES.md`/`UI_DESIGN_SYSTEM.md`

### Changed
- Replaced the CRM-shaped V1 schema (`opportunities`, `sales_transactions`, `customers`, `teams`, `regions`, `targets`) with a monthly-report model: `report_periods`, `import_batches`, `products`, and six `monthly_*` tables (KPI, Product Summary, Top Products, Company Sales, Company Customers, Company Returns) — one row group per report category per month, matching the source Excel/CSV workbook instead of a normalized transactional model
- Dropped the materialized-view + `pg_cron` refresh layer — V1 report tables are already pre-aggregated, so there's nothing to recompute at read time
- Simplified RLS from per-row ownership (rep/team scoping) to organization-scoped + report-publish-state scoping, since V1 data has no per-row owner
- Reworked the import pipeline from a single-table transaction upsert to multi-sheet workbook parsing with per-category validation, plus a publish/unpublish review step (`DATABASE_SCHEMA.md`, `ARCHITECTURE.md`, `IMPORT_PROCESS.md`, `SECURITY.md`, `ROADMAP.md` updated accordingly)
- Documented how V2 CRM entities get added later as pure additions on top of the V1 schema, not a rewrite (`DATABASE_SCHEMA.md §7`)

### Decided
- Stack: Supabase-backed (React + Postgres + Auth/RLS), no custom API server
- Data ingestion: manual monthly Excel/CSV workbook upload (CRM integration deferred to V2)
- Access model: single company, role-based access (`executive`, `manager`, `sales_rep`, `admin`); V1 read access is organization + publish-state scoped, not per-row
- Scale target: small/medium, managed cloud hosting
- Auth/RBAC implementation is deferred from Phase 1 to Phase 2 — V1 continues to build with no `/login` route and no route guarding until then (`ROADMAP.md`, `ARCHITECTURE.md` updated)

### Open (pending confirmation before Phase 1 starts)
- Confirm whether `sales_rep` should have any V1 dashboard access (currently assumed: none)
- Confirm the real Excel/CSV template's sheet names and column headers against the draft layouts in `IMPORT_PROCESS.md`
- Confirm frontend hosting preference: Vercel vs Netlify

---

_No releases yet — project is in the planning phase. The first entry under a version heading will be added when Phase 1 (project scaffolding) begins._
