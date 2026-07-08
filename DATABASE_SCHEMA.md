# Database Schema

Authoritative schema reference for the Executive Sales Dashboard, expanding [ARCHITECTURE.md §4](ARCHITECTURE.md#4-database-design). This is the spec that Phase 2 migrations (see [ROADMAP.md](ROADMAP.md)) implement — when migrations are written, this doc should be updated in the same PR if the schema changes.

**V1 scope:** a monthly Excel/CSV sales report is uploaded once a month and lands in a small set of report tables — one row group per category, per month. There is **no transactional CRM data** (no per-deal pipeline, no per-customer records, no per-rep ownership) in V1. See §7 for exactly how V2 CRM extends this without breaking it.

Engine: Postgres via Supabase. Single organization deployment (multi-tenancy fields included as scaffolding, not enforced across orgs today — see [ARCHITECTURE.md](ARCHITECTURE.md) open items).

---

## 1. Design shift from the original draft

The first draft of this schema modeled a CRM (opportunities, per-rep transactions, teams, regions, targets). That's the wrong shape for V1: the source of truth is a **monthly Excel report**, not live transactional data. V1 now models each report category as its own table, scoped by organization and month, matching the report structure 1:1 rather than a normalized transactional model. This is simpler to import, simpler to query, and doesn't pretend to have granularity (e.g. "who sold what") that the source data doesn't contain.

---

## 2. Entity relationship overview

```
organizations
   │
   ├── users_profile
   │
   ├── products                                (shared identity across product-related tables)
   │
   └── report_periods                          (one row per org per calendar month)
          │
          ├── import_batches                   (audit trail of the upload that populated this period)
          ├── monthly_kpi                      (key → value metrics)
          ├── monthly_product_summary  ──> products
          ├── monthly_top_products     ──> products
          ├── monthly_company_sales
          ├── monthly_company_customers
          └── monthly_company_returns
```

Every report-category table carries both `organization_id` and `report_period_id` — the period FK is what ties a month's KPI/product/sales/customer/returns rows together as "one report," and `organization_id` is denormalized onto every table (not just reachable via the period) so RLS policies stay a single flat check instead of a join through `report_periods` on every query.

---

## 3. Enums

```sql
create type user_role as enum ('executive', 'manager', 'sales_rep', 'admin');
create type import_status as enum ('pending', 'processing', 'completed', 'failed', 'partial');
```

`opportunity_stage` and `target_scope` from the original draft are dropped — nothing in V1 has a pipeline stage or a scoped target. They return in V2 if/when CRM tables are added (§7).

---

## 4. Tables

### 4.1 `organizations`
| Column | Type | Constraints |
|---|---|---|
| id | uuid | pk, default `gen_random_uuid()` |
| name | text | not null |
| created_at | timestamptz | not null, default `now()` |

### 4.2 `users_profile`
Extends `auth.users` (Supabase-managed) with app-specific fields.

| Column | Type | Constraints |
|---|---|---|
| id | uuid | pk, fk → `auth.users.id`, on delete cascade |
| organization_id | uuid | fk → `organizations.id`, not null |
| full_name | text | not null |
| role | user_role | not null, default `'sales_rep'` |
| created_at | timestamptz | not null, default `now()` |

`team_id`/`teams` from the original draft are dropped — V1 has no team structure. A trigger on `auth.users` insert creates the matching `users_profile` row, defaulting role to `sales_rep`; role upgrades are an explicit admin action.

### 4.3 `products`
Lightweight product identity — enough to keep `monthly_product_summary` and `monthly_top_products` referring to "the same product" consistently across months and to power trend charts ("this product over time"). Not a full CRM product catalog (no price, no inventory) — that's a V2 concern.

| Column | Type | Constraints |
|---|---|---|
| id | uuid | pk, default `gen_random_uuid()` |
| organization_id | uuid | fk → `organizations.id`, not null |
| name | text | not null |
| category | text | nullable |
| created_at | timestamptz | not null, default `now()` |

Unique: `(organization_id, name)`.

### 4.4 `report_periods`
One row per organization per calendar month — the anchor every category table hangs off of. One uploaded Excel workbook = one period; its sheets populate the category tables below.

| Column | Type | Constraints |
|---|---|---|
| id | uuid | pk, default `gen_random_uuid()` |
| organization_id | uuid | fk → `organizations.id`, not null |
| period_month | date | not null — always the 1st of the month (e.g. `2026-06-01`) |
| is_published | boolean | not null, default `false` |
| published_at | timestamptz | nullable |
| created_at | timestamptz | not null, default `now()` |

Unique: `(organization_id, period_month)`. Check: `period_month = date_trunc('month', period_month)::date`.

`is_published` lets a manager/admin review an imported month before it's visible to broader roles (see §6) — a wrong or incomplete import doesn't leak to the executive dashboard mid-correction.

### 4.5 `import_batches` (Import History)
Audit trail for every upload — one row per file import attempt, linked to the period it populated.

| Column | Type | Constraints |
|---|---|---|
| id | uuid | pk, default `gen_random_uuid()` |
| organization_id | uuid | fk → `organizations.id`, not null |
| report_period_id | uuid | fk → `report_periods.id`, not null |
| uploaded_by | uuid | fk → `users_profile.id`, not null |
| file_name | text | not null |
| status | import_status | not null, default `'pending'` |
| sheet_count | integer | nullable — number of recognized report sheets parsed |
| row_count | integer | not null, default 0 |
| success_count | integer | not null, default 0 |
| error_count | integer | not null, default 0 |
| error_report | jsonb | nullable — array of `{sheet, row, field, message}` |
| created_at | timestamptz | not null, default `now()` |
| completed_at | timestamptz | nullable |

### 4.6 `monthly_kpi` (Monthly KPI)
Key/value metric rows rather than fixed columns — new KPIs the report adds later don't need a migration, just a new `kpi_key`.

| Column | Type | Constraints |
|---|---|---|
| id | uuid | pk, default `gen_random_uuid()` |
| organization_id | uuid | fk → `organizations.id`, not null |
| report_period_id | uuid | fk → `report_periods.id`, not null |
| kpi_key | text | not null — e.g. `total_revenue`, `total_units_sold`, `gross_margin_pct`, `yoy_growth_pct` |
| kpi_label | text | not null — human-readable, e.g. "Total Revenue" |
| kpi_value | numeric(18,4) | not null |
| unit | text | not null, default `'number'` — `currency` \| `percent` \| `count` \| `number`, drives frontend formatting |
| created_at | timestamptz | not null, default `now()` |

Unique: `(organization_id, report_period_id, kpi_key)`.

### 4.7 `monthly_product_summary` (Monthly Product Summary)
Per product, per month.

| Column | Type | Constraints |
|---|---|---|
| id | uuid | pk, default `gen_random_uuid()` |
| organization_id | uuid | fk → `organizations.id`, not null |
| report_period_id | uuid | fk → `report_periods.id`, not null |
| product_id | uuid | fk → `products.id`, not null |
| units_sold | integer | not null, default 0, check `>= 0` |
| revenue | numeric(14,2) | not null, default 0, check `>= 0` |
| returns_units | integer | not null, default 0, check `>= 0` |
| returns_value | numeric(14,2) | not null, default 0, check `>= 0` |
| created_at | timestamptz | not null, default `now()` |

Unique: `(organization_id, report_period_id, product_id)`.

### 4.8 `monthly_top_products` (Monthly Top Products)
The report's ranked list. Stored explicitly rather than derived by `ORDER BY revenue DESC LIMIT N` from `monthly_product_summary`, because the source report's ranking (and which products it chooses to include) is the fact being recorded, not a computation we should silently redo. If a future version proves the ranking is always a pure top-N-by-revenue of the summary table, this can become a view without changing anything downstream — no rush to do that now.

| Column | Type | Constraints |
|---|---|---|
| id | uuid | pk, default `gen_random_uuid()` |
| organization_id | uuid | fk → `organizations.id`, not null |
| report_period_id | uuid | fk → `report_periods.id`, not null |
| product_id | uuid | fk → `products.id`, not null |
| rank | smallint | not null, check `> 0` |
| revenue | numeric(14,2) | not null |
| units_sold | integer | nullable |
| created_at | timestamptz | not null, default `now()` |

Unique: `(organization_id, report_period_id, rank)` and `(organization_id, report_period_id, product_id)` — a product appears at most once in a given month's ranked list.

### 4.9 `monthly_company_sales` (Monthly Company Sales)
Company-wide sales, optionally broken down by whatever dimension the report uses (region, channel, business unit — not assumed in advance). A single `dimension = 'overall'` row per month is always valid on its own if the report has no breakdown.

| Column | Type | Constraints |
|---|---|---|
| id | uuid | pk, default `gen_random_uuid()` |
| organization_id | uuid | fk → `organizations.id`, not null |
| report_period_id | uuid | fk → `report_periods.id`, not null |
| dimension | text | not null, default `'overall'` — e.g. `overall`, `region`, `channel` |
| dimension_value | text | not null, default `'Overall'` — e.g. `Northeast`, `Online` |
| gross_sales | numeric(14,2) | not null |
| net_sales | numeric(14,2) | nullable |
| units_sold | integer | nullable |
| created_at | timestamptz | not null, default `now()` |

Unique: `(organization_id, report_period_id, dimension, dimension_value)`.

### 4.10 `monthly_company_customers` (Monthly Company Customers)
Same key/value shape as `monthly_kpi`, scoped to customer metrics specifically so the two domains don't mix in one undifferentiated table.

| Column | Type | Constraints |
|---|---|---|
| id | uuid | pk, default `gen_random_uuid()` |
| organization_id | uuid | fk → `organizations.id`, not null |
| report_period_id | uuid | fk → `report_periods.id`, not null |
| metric_key | text | not null — e.g. `total_customers`, `new_customers`, `returning_customers`, `churned_customers` |
| metric_label | text | not null |
| metric_value | numeric(18,4) | not null |
| created_at | timestamptz | not null, default `now()` |

Unique: `(organization_id, report_period_id, metric_key)`.

If the actual report includes a *named* top-customers list (not just counts), it follows the same explicit-ranked-list pattern as `monthly_top_products` (§4.8) — not built now since it wasn't in the requested category list, but the pattern to reuse is already established.

### 4.11 `monthly_company_returns` (Monthly Company Returns)
Company-wide returns, optionally broken out by reason. An `reason = 'Overall'` row is always valid if the report doesn't break returns out by cause.

| Column | Type | Constraints |
|---|---|---|
| id | uuid | pk, default `gen_random_uuid()` |
| organization_id | uuid | fk → `organizations.id`, not null |
| report_period_id | uuid | fk → `report_periods.id`, not null |
| reason | text | not null, default `'Overall'` |
| returns_units | integer | not null, default 0, check `>= 0` |
| returns_value | numeric(14,2) | not null, default 0, check `>= 0` |
| return_rate_pct | numeric(6,3) | nullable |
| created_at | timestamptz | not null, default `now()` |

Unique: `(organization_id, report_period_id, reason)`.

Per-product returns already live on `monthly_product_summary.returns_units/returns_value` (§4.7) — this table is the company-level rollup, not a duplicate of the product-level figures.

---

## 5. No materialized views in V1

The original draft used materialized views + a `pg_cron` refresh job to keep dashboard reads fast against a large transactional table. That problem doesn't exist in V1: `monthly_kpi`, `monthly_company_sales`, etc. are *already* the pre-aggregated numbers from the report — reading them is a plain indexed `select ... where organization_id = ? and report_period_id = ?`, no aggregation needed at query time.

If cross-period trend charts (e.g. "revenue over the last 12 months") need a pivoted shape, a plain (non-materialized) SQL view is enough at this data volume — a few hundred rows per table per year, not worth the refresh-job complexity. Revisit if/when V2 adds transactional data back (§7).

---

## 6. Row-Level Security policy matrix

RLS is enabled on **every table** — a table without a tested policy blocks merge (see [PROJECT_RULES.md](PROJECT_RULES.md) and [SECURITY.md](SECURITY.md)).

Because V1 data has no per-rep or per-team granularity (it's already a company-wide monthly rollup), row-level scoping is simpler than the original CRM draft: **every policy scopes by `organization_id` only** — there's no per-row owner to additionally filter by. Role instead gates *which periods are visible* and *which actions are allowed*, not *which rows*.

| Table | executive | manager | admin | sales_rep |
|---|---|---|---|---|
| `report_periods`, `monthly_kpi`, `monthly_product_summary`, `monthly_top_products`, `monthly_company_sales`, `monthly_company_customers`, `monthly_company_returns` | select where `is_published = true` (org-scoped) | select all incl. unpublished (org-scoped) | full access (org-scoped) | **no access in V1 — open item, see below** |
| `products` | select (org-scoped) | select (org-scoped) | full access | select (org-scoped) |
| `import_batches` | select (org-scoped) | select (org-scoped) | full access | no access |
| `users_profile` | select self + org roster | select self + org roster | full access (role assignment) | select self only |

**Open item:** whether `sales_rep` should see company-wide financials at all is a business decision, not a technical default — V1 currently assumes reps are excluded from the executive dashboard entirely (the report categories are company/product level, not personalized to a rep). If reps should have read access to published periods, that's a one-line policy change, not a schema change; confirm before Phase 2.

**Why manager and executive look almost identical here:** with no team/region breakdown in V1 data, there's no natural "manager's slice" to filter to — both see the full org's numbers. The distinction still matters for *actions* (who can publish a period, who can trigger an import) more than for *read scope* in V1. This changes in V2 once CRM entities reintroduce per-team data (§7).

Example policy:

```sql
create policy "select_monthly_kpi"
on monthly_kpi for select
using (
  organization_id = (select organization_id from users_profile where id = auth.uid())
  and (
    (select role from users_profile where id = auth.uid()) in ('admin', 'manager')
    or (
      (select role from users_profile where id = auth.uid()) = 'executive'
      and exists (
        select 1 from report_periods rp
        where rp.id = monthly_kpi.report_period_id and rp.is_published = true
      )
    )
  )
);
```

Insert/update/delete policies are `admin`-only across all report-category tables in V1 — the import pipeline's Edge Function uses the service-role key (bypassing RLS) to write during processing, so these policies are the defense-in-depth layer against direct client writes, not the primary write path.

---

## 7. Extending to V2 (CRM) without breaking V1

V1 tables are additive-only from V2's perspective — nothing here needs to change shape when CRM features arrive:

- **`customers` (new master table)** — a real customer entity (name, contact info, region) gets added independently. V1's `monthly_company_customers` stays exactly as-is; it's a historical monthly snapshot, not something that needs to start pointing at the new table.
- **`teams` / `regions` (new master tables)** — `users_profile` gains a nullable `team_id` column (additive). V1's org-level RLS policies are untouched; new team-scoped policies are added only to the *new* V2 tables.
- **`opportunities` / `sales_transactions` (new transactional tables)** — granular per-deal, per-rep data returns here, with `owner_id`/`team_id` scoping on these specific tables. V1's `monthly_*` tables can, at that point, optionally be *populated by* an aggregation job over `sales_transactions` instead of manual Excel upload — same schema, different ingestion source. The manual-upload pipeline in [IMPORT_PROCESS.md](IMPORT_PROCESS.md) doesn't have to be removed; it becomes one of two ways to populate the same tables.
- **`targets` (new table)** — quota/goal tracking reintroduced as its own table, joined against `monthly_kpi` or the new transactional data for attainment reporting; doesn't require touching existing V1 tables.
- **RLS** — V1's simple org-scoped policies remain correct for the V1 tables forever (they're still company-wide monthly rollups even after V2 ships). Only the *new* V2 tables need row-owner-aware policies, following the same pattern documented in this file's git history (the original CRM-draft policy in the prior version of this doc is a reasonable starting point to resurrect at that point).

---

## 8. Naming conventions

- Tables: plural snake_case (`monthly_product_summary`).
- Primary keys: always `id`, always `uuid`.
- Foreign keys: `<referenced_singular>_id`.
- Timestamps: `created_at`/`published_at`/`completed_at`, always `timestamptz`; `period_month` is a `date` (calendar semantics, not a point in time).
- Money: always `numeric(14,2)`; metric/KPI values that may need more precision (percentages, ratios) use `numeric(18,4)` or `numeric(6,3)`.
- Key/value metric tables (`monthly_kpi`, `monthly_company_customers`) use `*_key` (machine-stable) + `*_label` (human-readable) as a pair — never just a label, since labels may get copy-edited later and shouldn't break lookups.

---

## 9. Indexes

| Table | Index | Reason |
|---|---|---|
| `report_periods` | unique `(organization_id, period_month)` | one period per org per month |
| `import_batches` | `(organization_id, report_period_id)` | batch lookup per period |
| `products` | unique `(organization_id, name)` | stable product identity |
| `monthly_kpi` | unique `(organization_id, report_period_id, kpi_key)`; index `(organization_id, kpi_key)` | fast trend queries across months for one KPI |
| `monthly_product_summary` | unique `(organization_id, report_period_id, product_id)`; index `(organization_id, product_id)` | per-product trend across months |
| `monthly_top_products` | unique `(organization_id, report_period_id, rank)` and `(organization_id, report_period_id, product_id)` | ranked list integrity |
| `monthly_company_sales` | unique `(organization_id, report_period_id, dimension, dimension_value)` | breakdown integrity |
| `monthly_company_customers` | unique `(organization_id, report_period_id, metric_key)` | metric integrity |
| `monthly_company_returns` | unique `(organization_id, report_period_id, reason)` | breakdown integrity |

---

## 10. Migration policy

- Migrations live in `supabase/migrations/`, timestamp-prefixed, one logical change per file.
- Forward-only once merged — no editing a migration that's already landed on a shared branch.
- Every new table ships in the same migration as its RLS policies, never as a follow-up "add security later" migration.
- Destructive changes (drop/rename column, drop table) require a rollback note in the PR description and a heads-up in [CHANGELOG.md](CHANGELOG.md).
- `supabase gen types typescript` is re-run and the output committed (`src/types/database.ts`) in the same PR as any schema migration, so the frontend type layer never drifts from the real schema.
