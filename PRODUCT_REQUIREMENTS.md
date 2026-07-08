# Product Requirements — Version 1

Complete functional and non-functional requirements for the Executive Sales Dashboard V1. This is the business-facing spec; technical implementation detail lives in [ARCHITECTURE.md](ARCHITECTURE.md), [DATABASE_SCHEMA.md](DATABASE_SCHEMA.md), and [IMPORT_PROCESS.md](IMPORT_PROCESS.md) — this doc links out to those rather than duplicating them.

Requirements are numbered (`FR-#` functional, `NFR-#` non-functional) for traceability into [ROADMAP.md](ROADMAP.md) and future tickets.

---

## 1. Functional Requirements

### FR-1 — Executive Dashboard (landing page)
**Description:** The default view after login — a single-screen summary of the selected month's performance, answering "how did we do?" at a glance.

Requirements:
- Displays the Monthly KPI cards (FR-2) for the currently selected report period.
- Shows a compact preview of the top-line trend (e.g. revenue over the last 6–12 published months) and a shortcut into each of the other report areas (Products, Company Sales, Customers, Returns).
- Defaults to the most recent **published** report period; the report period selector (FR-11) is present here and persists as the user navigates to other pages.
- If no report has been published yet for the org, shows an empty state explaining that and (for `manager`/`admin`) a shortcut to Import Monthly Excel (FR-10).

Data source: `monthly_kpi`, plus lightweight cross-period reads of the tables behind FR-2–FR-9 for the trend preview.
Access: `executive`, `manager`, `admin` (see [DATABASE_SCHEMA.md §6](DATABASE_SCHEMA.md#6-row-level-security-policy-matrix) for the `sales_rep` open item).

Acceptance criteria:
- [ ] Loads within the performance budget in NFR-1 for a published period with a full report.
- [ ] Shows a correct, distinct empty state when the selected org has zero published periods.
- [ ] Report period selector change updates every card/chart on the page without a full page reload.

---

### FR-2 — Monthly KPI
**Description:** The headline metrics for the selected month (e.g. total revenue, total units sold, gross margin %, YoY/MoM growth) as defined by the uploaded report — not a fixed hardcoded list (see [AI_RULES.md](AI_RULES.md) — never hardcode data).

Requirements:
- Renders one `KpiCard` per row in `monthly_kpi` for the selected period, in the order/label the report provides.
- Each card shows the metric label, formatted value (currency/percent/count per its `unit`), and a trend indicator versus the prior published period where a comparable prior value exists.
- Unknown/new KPI keys the report introduces in a future month render automatically — the KPI row set is data-driven, not a fixed set of dashboard cards.

Data source: `monthly_kpi`.
Access: `executive`, `manager`, `admin`.

Acceptance criteria:
- [ ] Adding a new `kpi_key` to a future month's import requires no frontend code change to appear on the dashboard.
- [ ] A KPI with no prior-period value renders without a trend indicator (not an error, not a fabricated "0%").

---

### FR-3 — Monthly Product Summary
**Description:** The full per-product breakdown (units sold, revenue, returns) for the selected month.

Requirements:
- Sortable, paginated table of every product in `monthly_product_summary` for the selected period: product name, category, units sold, revenue, returns units/value.
- Search/filter by product name and category.
- Row click opens Product Analysis (FR-4) scoped to that product.

Data source: `monthly_product_summary`, `products`.
Access: `executive`, `manager`, `admin`.

---

### FR-4 — Product Analysis
**Description:** A drill-down view of a single product's performance over time, for questions the flat monthly table can't answer on its own ("is this product trending up or down?").

Requirements:
- Given a product, shows its revenue/units/returns across the last N published periods (chart + table), using the existing `(organization_id, product_id)` index on `monthly_product_summary` — no schema change required (see [DATABASE_SCHEMA.md §9](DATABASE_SCHEMA.md#9-indexes)).
- Shows the product's category and how it compares to its category's average for the selected month, if category data is present.
- Reachable both as its own view (product picker) and via drill-down from Product Summary (FR-3) or Top Products (FR-7).

Data source: `monthly_product_summary` across multiple `report_periods` for one org.
Access: `executive`, `manager`, `admin`.

---

### FR-5 — Company Sales Analysis
**Description:** Company-wide sales for the selected month, broken down by whatever dimension the report provides (region, channel, etc.), plus a trend view across months.

Requirements:
- **Overview tab:** current month's `monthly_company_sales` rows as a table/chart, grouped by `dimension`/`dimension_value`.
- **Analysis tab:** trend of `gross_sales`/`net_sales` across the last N published periods, for the overall total and (if the user selects one) a specific `dimension_value`.
- If the report only ever provides a single `overall` row (no breakdown), the Overview tab degrades gracefully to a single total rather than an empty breakdown chart.

Data source: `monthly_company_sales`.
Access: `executive`, `manager`, `admin`.

---

### FR-6 — Company Customer Analysis
**Description:** Customer-level metrics for the selected month (new/returning/churned/total customers, etc.), plus trend over time.

Requirements:
- **Overview tab:** current month's `monthly_company_customers` metrics as cards.
- **Analysis tab:** trend of each metric across the last N published periods.
- Follows the same key/value-driven rendering as Monthly KPI (FR-2) — new metric keys appear automatically, no hardcoded card list.

Data source: `monthly_company_customers`.
Access: `executive`, `manager`, `admin`.

---

### FR-7 — Top Products
**Description:** The report's ranked list of top products for the selected month.

Requirements:
- Displays `monthly_top_products` rows in rank order (chart + table) for the selected period: rank, product name, revenue, units sold.
- Row click opens Product Analysis (FR-4) scoped to that product.
- Distinct from Product Summary (FR-3): this shows the report's own curated ranking, not a client-side re-sort of the full product list (see [DATABASE_SCHEMA.md §4.8](DATABASE_SCHEMA.md#48-monthly_top_products-monthly-top-products) for why these are stored, not derived).

Data source: `monthly_top_products`, `products`.
Access: `executive`, `manager`, `admin`.

---

### FR-8 — Product Returns
**Description:** A returns-focused lens on the product data — "which products are getting returned, and how much is that costing us this month?"

Requirements:
- Table of products for the selected month sorted by `returns_value` (desc) by default, drawn from `monthly_product_summary`'s `returns_units`/`returns_value` columns — not a separate data source from Product Summary (FR-3), just a different default sort/filter and a returns-rate column (`returns_value / revenue`).
- Optional threshold highlight (e.g. flag products with return rate above a configurable percentage) — visual only in V1, no automated alerting.
- Distinct from Company Return Analysis (FR-9), which is the company-wide/reason-level rollup, not per-product.

Data source: `monthly_product_summary`.
Access: `executive`, `manager`, `admin`.

---

### FR-9 — Company Return Analysis
**Description:** Company-wide returns for the selected month, optionally by reason, plus trend over time.

Requirements:
- **Overview tab:** current month's `monthly_company_returns` rows (by `reason`, or a single `Overall` row if the report doesn't break it out), with `returns_units`, `returns_value`, `return_rate_pct`.
- **Analysis tab:** trend of total returns value/rate across the last N published periods.

Data source: `monthly_company_returns`.
Access: `executive`, `manager`, `admin`.

---

### FR-10 — Import Monthly Excel
**Description:** The upload flow that populates a month's report. Full technical spec in [IMPORT_PROCESS.md](IMPORT_PROCESS.md) — this is the user-facing requirement summary.

Requirements:
- `manager`/`admin` can upload an `.xlsx` workbook (or individual `.csv` files per category) for a selected month.
- Upload shows live progress and, on completion, a per-sheet summary (rows imported/rejected, downloadable error report).
- Re-uploading for a month that already has data **replaces** that month's rows per sheet (not append) and, if the month was already published, automatically reverts it to unpublished pending re-review — see [IMPORT_PROCESS.md §6](IMPORT_PROCESS.md#6-re-importing-a-month-correction-handling).
- Explicit **Publish** action makes a reviewed month visible to `executive`.

Data source: writes to `report_periods`, `import_batches`, and all six `monthly_*` tables.
Access: `manager`, `admin` only.

---

### FR-11 — Import History
**Description:** Audit trail of every import attempt, for accountability and troubleshooting a bad upload.

Requirements:
- Paginated, sortable table of `import_batches`: file name, target month, uploader, status, row/error counts, timestamps.
- Row click shows the full per-sheet error report for that batch.
- Filter by month, status, and uploader.

Data source: `import_batches`.
Access: `manager`, `admin` only.

---

### FR-12 — Dashboard Filters
**Description:** The filter controls available across dashboard pages, beyond the report-period selector already described per-page above.

Requirements:
- **Report period selector** (month/year) — global, persists across page navigation within the dashboard section, defaults to the latest published month. This is the primary filter every other page's data responds to.
- **Product category filter** — available on Product Summary (FR-3), Product Analysis (FR-4), Top Products (FR-7), Product Returns (FR-8).
- **Dimension filter** (e.g. region/channel, whatever `monthly_company_sales.dimension` values exist for the org) — available on Company Sales Analysis (FR-5).
- **Reason filter** — available on Company Return Analysis (FR-9), populated from the distinct `reason` values present.
- Filters operate on already-imported monthly aggregate data (no raw-transaction-level filtering exists in V1, since none is stored).
- Filter state is shareable via URL query params, so a filtered view can be bookmarked or linked.

Access: `executive`, `manager`, `admin` (same as the pages they filter).

---

### FR-13 — Export PDF
**Description:** Generate a shareable PDF snapshot of the current dashboard view, for board decks, email, or offline review.

Requirements:
- Available from every dashboard page (FR-1, FR-2–FR-9) via a page-level "Export PDF" action.
- Exports the currently visible charts/cards/tables for the currently selected report period and filters — what you see is what exports.
- Includes a header with organization name, report period, and generation timestamp.
- Implementation approach (client-side render-to-PDF vs. server-side generation) is a technical decision to make when this is scheduled — not committed in this document; see the note in [ARCHITECTURE.md](ARCHITECTURE.md) once this phase is picked up.

Access: `executive`, `manager`, `admin`.

---

### FR-14 — Export Excel
**Description:** Export the underlying data table of the current view for offline analysis.

Requirements:
- Available anywhere a `DataTable` is rendered (Product Summary, Top Products, Company Sales breakdown, Import History, etc.) via an "Export Excel" action.
- Exports the currently filtered/sorted rows as visible on screen, not the full unfiltered dataset silently — what you see is what exports (same principle as FR-13).
- Output is a real `.xlsx` file with a header row matching the on-screen column labels.

Access: `executive`, `manager`, `admin` for read-only tables; `manager`/`admin` additionally for Import History.

---

## 2. Non-Functional Requirements

### NFR-1 — Performance
- Dashboard pages load against pre-aggregated monthly tables (no runtime aggregation) — see [ARCHITECTURE.md §1.2](ARCHITECTURE.md#12-why-this-shape). Target: primary content visible within 2 seconds on a broadband connection for a typical month's data volume.
- Report period switch re-fetches only the affected page's data (via TanStack Query, scoped query keys), not a full page reload.

### NFR-2 — Responsive Design
- Mobile-first: every page usable down to a 375px-wide viewport, not just "not broken" — KPI cards stack, tables become scrollable/collapsible, filters move into a drawer/sheet pattern below a breakpoint.
- Full detail in [UI_DESIGN_SYSTEM.md §4](UI_DESIGN_SYSTEM.md#4-spacing--layout).

### NFR-3 — Dark Mode
- Full dark mode support from V1 launch, using the token system in [UI_DESIGN_SYSTEM.md §2](UI_DESIGN_SYSTEM.md#2-color-tokens) and §8 — user-selected, not just an automatic OS-preference flip.

### NFR-4 — Accessibility
- WCAG 2.1 AA baseline: contrast ratios, full keyboard navigation, screen-reader-accessible chart data (table-view fallback), colorblind-safe palette. Full detail in [UI_DESIGN_SYSTEM.md §7](UI_DESIGN_SYSTEM.md#7-accessibility-standards).

### NFR-5 — Security
- Governed by [SECURITY.md](SECURITY.md) in full — RLS as the sole authorization boundary, org+publish-state scoping, secrets never client-exposed, uploaded files never executed.

### NFR-6 — Extensibility (data layer)
- The schema already supports data spanning any number of years without modification — `report_periods.period_month` is an unrestricted date, not a year-scoped structure. V1 does not build year-over-year *comparison UI* (that's FR-future, §3), but nothing about the schema blocks it later. See [DATABASE_SCHEMA.md §7](DATABASE_SCHEMA.md#7-extending-to-v2-crm-without-breaking-v1) for the equivalent guarantee regarding V2 CRM tables.

### NFR-7 — Maintainability
- Governed by [PROJECT_RULES.md](PROJECT_RULES.md), [COMPONENT_GUIDELINES.md](COMPONENT_GUIDELINES.md), and [AI_RULES.md](AI_RULES.md) — feature-based architecture, typed end-to-end, no hardcoded report data, reusable chart/table components.

### NFR-8 — Availability & backups
- Supabase-managed uptime/backups for small/medium scale; see [SECURITY.md §5](SECURITY.md#5-data-protection) and [ROADMAP.md Phase 7](ROADMAP.md#phase-7--production-launch) for the pre-launch checklist.

### NFR-9 — Browser support
- Latest two versions of evergreen browsers (Chrome, Edge, Firefox, Safari). No IE11 or legacy-browser support — not a realistic constraint for an internal executive tool.

---

## 3. Future Version 2 Features

Not built in V1; listed here so V1 decisions don't accidentally foreclose them. Each of these is additive to the V1 schema/architecture, per [DATABASE_SCHEMA.md §7](DATABASE_SCHEMA.md#7-extending-to-v2-crm-without-breaking-v1) and [ARCHITECTURE.md Phase 8](ARCHITECTURE.md#5-development-roadmap).

- **Multi-year comparison dashboards** — explicit year-over-year / multi-year trend UI (e.g. "compare Q1 this year vs. last 3 years"), beyond the single-period-at-a-time views in V1. The data layer already supports this (NFR-6); this is the UI/analytics layer on top.
- **CRM entities** — `customers`, `opportunities`, `sales_transactions`, `teams`, `regions`, `targets` — reintroducing per-rep, per-deal, per-customer granularity.
- **Per-rep dashboards** — once transactional data exists, resolving the `sales_rep` access question (see [ARCHITECTURE.md open items](ARCHITECTURE.md#open-items-for-your-review)) with an actual personalized view, not just a yes/no access flag.
- **CRM API integration** (Salesforce, HubSpot, etc.) and/or scheduled/automated imports, reducing reliance on manual monthly upload.
- **Forecasting & anomaly alerts** — trend projection, automatic flagging of unusual returns/sales patterns (V1's return-rate highlight in FR-8 is manual/visual only).
- **Scheduled/emailed report delivery** — automatic PDF generation and distribution on a monthly cadence, versus V1's on-demand export only (FR-13).
- **SSO** — noted as a V1 auth stretch goal in [SECURITY.md §1](SECURITY.md#1-authentication) but not committed for V1 launch.
