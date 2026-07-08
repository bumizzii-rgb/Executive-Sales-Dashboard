# Import Process

Full specification for the monthly Excel/CSV report import pipeline — the system's only data ingestion path (see [ARCHITECTURE.md §1.3.A](ARCHITECTURE.md#13-core-request-flows) and [ROADMAP.md Phase 3](ROADMAP.md#phase-3--report-ingestion)). This is the implementation spec for `supabase/functions/import-monthly-report/`.

**V1 model:** one workbook = one month. A single upload populates a `report_periods` row and, from its recognized sheets, the six `monthly_*` category tables in [DATABASE_SCHEMA.md](DATABASE_SCHEMA.md). There is no per-transaction/per-customer import in V1 — each sheet is already a report-level rollup, not a raw transaction log.

---

## 1. Supported formats

- `.xlsx` (primary format — one workbook, up to six recognized sheets, one per report category)
- `.csv` (secondary — a single category at a time, uploaded one file per category when a workbook isn't available)
- Max file size: 10 MB (enforced client-side before upload and re-checked server-side) — applies per upload, across all sheets in a workbook
- Max rows per sheet: 10,000 (generous for a monthly rollup — these are report tables, not transaction logs, so row counts should be small; revisit only if a real report exceeds this)

## 2. Recognized sheets and required columns

Each sheet is matched by name (case-insensitive) and parsed independently — a workbook missing a sheet simply doesn't populate that category for the month (not a hard failure), so a partial report can still be reviewed and completed later via a follow-up import for the same month (see §7).

**These column layouts are draft assumptions, not derived from a real sample file — confirm against your actual monthly Excel template before Phase 3 starts (see the open item in [ARCHITECTURE.md](ARCHITECTURE.md#open-items-for-your-review)).**

### Sheet: "KPI" → `monthly_kpi`
| Column header | Maps to | Type | Required | Notes |
|---|---|---|---|---|
| `metric_name` | `kpi_label` | text | yes | e.g. "Total Revenue" |
| `value` | `kpi_value` | decimal | yes | |
| `unit` | `unit` | text | no (default `number`) | `currency` \| `percent` \| `count` \| `number` |

`kpi_key` is derived by slugifying `metric_name` (lowercase, spaces → underscores) — this assumes the report uses consistent metric naming month to month. If naming drifts, the same metric would be recorded under two different keys; flag this as a fidelity risk to watch once real data is imported.

### Sheet: "Product Summary" → `monthly_product_summary`
| Column header | Maps to | Type | Required | Notes |
|---|---|---|---|---|
| `product_name` | `products.name` (matched/created) | text | yes | |
| `category` | `products.category` | text | no | only set on first sighting of a product |
| `units_sold` | `units_sold` | integer | yes | ≥ 0 |
| `revenue` | `revenue` | decimal | yes | ≥ 0 |
| `returns_units` | `returns_units` | integer | no (default 0) | ≥ 0 |
| `returns_value` | `returns_value` | decimal | no (default 0) | ≥ 0 |

### Sheet: "Top Products" → `monthly_top_products`
| Column header | Maps to | Type | Required | Notes |
|---|---|---|---|---|
| `rank` | `rank` | integer | yes | > 0, unique within the sheet |
| `product_name` | `products.name` (matched/created) | text | yes | |
| `revenue` | `revenue` | decimal | yes | |
| `units_sold` | `units_sold` | integer | no | |

### Sheet: "Company Sales" → `monthly_company_sales`
| Column header | Maps to | Type | Required | Notes |
|---|---|---|---|---|
| `dimension` | `dimension` | text | no (default `overall`) | e.g. `region`, `channel` |
| `dimension_value` | `dimension_value` | text | no (default `Overall`) | e.g. `Northeast`, `Online` |
| `gross_sales` | `gross_sales` | decimal | yes | |
| `net_sales` | `net_sales` | decimal | no | |
| `units_sold` | `units_sold` | integer | no | |

### Sheet: "Company Customers" → `monthly_company_customers`
| Column header | Maps to | Type | Required | Notes |
|---|---|---|---|---|
| `metric_name` | `metric_label` | text | yes | e.g. "New Customers" |
| `value` | `metric_value` | decimal | yes | |

`metric_key` derived the same way as `kpi_key` above, same fidelity caveat applies.

### Sheet: "Company Returns" → `monthly_company_returns`
| Column header | Maps to | Type | Required | Notes |
|---|---|---|---|---|
| `reason` | `reason` | text | no (default `Overall`) | |
| `returns_units` | `returns_units` | integer | no (default 0) | ≥ 0 |
| `returns_value` | `returns_value` | decimal | no (default 0) | ≥ 0 |
| `return_rate_pct` | `return_rate_pct` | decimal | no | |

Unknown/extra columns on any sheet are ignored with a warning, not an error — keeps minor template drift from blocking a whole import.

## 3. End-to-end flow

1. **Client-side pre-check** — file type and size validated in the browser before upload begins; obviously-wrong files are rejected immediately with no server round-trip.
2. **Month selection** — uploader picks (or confirms an auto-detected) target month for the workbook. This determines the `report_periods` row the import writes into.
3. **Upload** — file goes to Supabase Storage bucket `raw-uploads/{organization_id}/{report_period_id}/{filename}`.
4. **Period + batch records created** — `report_periods` is created if it doesn't yet exist for that org+month (see §6 for what happens if it does); an `import_batches` row is inserted with `status = 'pending'`, linked to that period.
5. **Edge Function invoked** (`import-monthly-report`), passed the batch ID, period ID, and storage path.
6. **Parse** — each recognized sheet (§2) is read via `exceljs` (workbook) or matched by filename convention (individual CSVs); a `.csv` upload is treated as a single-sheet workbook for the category it represents.
7. **Validate** — each row checked against the Zod schema for its sheet (§5). Product rows resolve/create `products` entries by name within the org.
8. **Write** — valid rows are inserted into the matching `monthly_*` table inside one transaction per sheet, tagged with `report_period_id`. Invalid rows are skipped and recorded in `error_report` with their originating sheet, not silently dropped.
9. **Finalize batch** — `import_batches.status` set to `completed` (0 errors across all sheets), `partial` (some rows failed), or `failed` (the file couldn't be parsed at all); `success_count`/`error_count`/`completed_at` set.
10. **Client polls or subscribes** for batch status and renders the per-sheet summary (§6) once terminal.
11. **Review and publish** — a manager/admin reviews the imported month (data is visible to them via RLS even while `is_published = false`), then explicitly calls `publish-report-period` to make it visible to broader roles. Nothing is publish-visible automatically on import completion — see [DATABASE_SCHEMA.md §6](DATABASE_SCHEMA.md#6-row-level-security-policy-matrix).

## 4. Validation rules (Zod, one schema per sheet, shared client/server)

```ts
const kpiRowSchema = z.object({
  metric_name: z.string().trim().min(1),
  value: z.coerce.number(),
  unit: z.enum(['currency', 'percent', 'count', 'number']).default('number'),
});

const productSummaryRowSchema = z.object({
  product_name: z.string().trim().min(1),
  category: z.string().trim().optional(),
  units_sold: z.coerce.number().int().min(0),
  revenue: z.coerce.number().min(0),
  returns_units: z.coerce.number().int().min(0).default(0),
  returns_value: z.coerce.number().min(0).default(0),
});

const topProductRowSchema = z.object({
  rank: z.coerce.number().int().positive(),
  product_name: z.string().trim().min(1),
  revenue: z.coerce.number(),
  units_sold: z.coerce.number().int().optional(),
});

const companySalesRowSchema = z.object({
  dimension: z.string().trim().default('overall'),
  dimension_value: z.string().trim().default('Overall'),
  gross_sales: z.coerce.number(),
  net_sales: z.coerce.number().optional(),
  units_sold: z.coerce.number().int().optional(),
});

const companyCustomersRowSchema = z.object({
  metric_name: z.string().trim().min(1),
  value: z.coerce.number(),
});

const companyReturnsRowSchema = z.object({
  reason: z.string().trim().default('Overall'),
  returns_units: z.coerce.number().int().min(0).default(0),
  returns_value: z.coerce.number().min(0).default(0),
  return_rate_pct: z.coerce.number().optional(),
});
```

Each schema is defined once (e.g. `features/imports/schemas/*.ts`) and imported by both the client-side pre-upload preview and the Edge Function, so the two never drift.

## 5. Error reporting format

`import_batches.error_report` is a JSON array, with a `sheet` field distinguishing which category a row error belongs to:

```json
[
  { "sheet": "Product Summary", "row": 14, "field": "units_sold", "message": "Must be zero or greater" },
  { "sheet": "Top Products", "row": 3, "field": "rank", "message": "Duplicate rank 3 in this sheet" },
  { "sheet": "KPI", "row": 7, "field": "value", "message": "Value is required" }
]
```

The Data Import page (Phase 3, [ROADMAP.md](ROADMAP.md)) renders this grouped by sheet, with a per-sheet and overall count summary ("Product Summary: 48/50 rows imported, 2 errors") at the top. Users can download the full error report as CSV to fix and re-upload.

## 6. Re-importing a month (correction handling)

Unlike a transaction log, a monthly report table should reflect **one current state per month**, not an accumulating history of every upload attempt. Re-importing therefore replaces, not appends:

- If `report_periods` already exists for the target org+month and **is not yet published**: the new import's sheets **replace** all rows tied to that `report_period_id` in the affected tables (delete-then-insert within the write transaction, per sheet). A previous mistake is corrected by re-uploading, not by manually deleting rows.
- If the existing period **is already published**: re-importing still replaces the data, but `is_published` is automatically reset to `false` and `published_at` cleared — a correction can never silently change numbers an executive is currently viewing. The month re-enters the review state and must be explicitly re-published (§3, step 11).
- A sheet omitted from a re-upload is left untouched (its existing rows for that period are not deleted) — a partial correction (e.g. "just fix Company Returns") doesn't wipe out the sheets that were already correct.
- Every import attempt still gets its own `import_batches` row (full audit trail of who imported what, when, with what error rate) even though the underlying report data is replaced, not accumulated.
- Within a single sheet, exact duplicate rows (same natural key — e.g. two "Total Revenue" rows in one KPI sheet) are rejected as a validation error (violates the table's unique constraint), not silently merged — the uploader must fix the source file.

## 7. Security notes (see [SECURITY.md](SECURITY.md) for full policy)

- Uploaded files are parsed in the Edge Function sandbox, never executed — `.xlsx` formulas are never evaluated, only static cell values are read.
- File content is validated (size, type, structure) before any row is trusted — malformed files fail fast with a `failed` batch status rather than partially processing garbage.
- Only `manager` and `admin` roles (per [DATABASE_SCHEMA.md §6](DATABASE_SCHEMA.md#6-row-level-security-policy-matrix)) can access the Data Import page and trigger `publish-report-period`; `executive` and `sales_rep` cannot upload or publish.
