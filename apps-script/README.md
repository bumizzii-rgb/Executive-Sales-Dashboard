# Apps Script Setup

Connects the dashboard's Google Sheets service layer (`src/services/googleSheets/*.ts`) to the real spreadsheet. Until this is done, every page runs on mock data (see `withMockFallback` in `appsScriptClient.ts`) — nothing breaks in the meantime.

**This dashboard's tabs already use dotted names** (`Monthly.KPI`, `Product.Department`, ...), not the generic placeholder names shown in earlier drafts of this doc. `Code.gs`'s `SHEET_NAMES` map is the single source of truth for the tab names Apps Script actually reads — if a tab gets renamed in the spreadsheet, update `SHEET_NAMES` there, not this doc.

## 1. Spreadsheet tabs

Row 1 of each tab is the header row — copy the column names exactly, they're read by name, not position, so column order doesn't matter.

Period values are `YYYY-MM` strings (e.g. `2026-07`), matching `src/lib/constants.ts`'s `MOCK_REPORT_PERIODS`. Add one row per KPI/company/product **per month** you want selectable in the dashboard's period dropdown.

### `Monthly.KPI`
Powers the Executive KPI cards on Dashboard/Monthly KPI, and (via `total_sales`/`customers`/`bus_count`) the three trend charts. Products' Sales % column also reads this tab's `total_sales` row for the selected period (see `useTopProducts` in `src/hooks/useProducts.ts`) — so it must be present for every period Top Products needs to show a percentage for.

| period | kpi_key | kpi_label | kpi_value | unit | trend_direction | trend_percent | trend_positive_direction |
|---|---|---|---|---|---|---|---|
| 2026-07 | bus_count | Bus Count | 142 | count | up | 2.2 | |
| 2026-07 | customers | Customers | 8420 | count | up | 5.2 | |
| 2026-07 | units_sold | Units Sold | 18420 | count | up | 4.1 | |
| 2026-07 | bills | Bills | 6150 | count | up | 6.8 | |
| 2026-07 | total_sales | Total Sales | 1284500 | currency | up | 8.4 | |
| 2026-07 | avg_sale_per_bill | Average Sale per Bill | 208.86 | currency | up | 1.6 | |
| 2026-07 | return_units | Return Units | 341 | count | down | 3.8 | down |
| 2026-07 | return_amount | Return Amount | 19450 | currency | down | 4.5 | down |
| 2026-07 | return_pct | Return % | 1.51 | percent | down | 0.3 | down |

- `unit` must be exactly `count`, `currency`, `percent`, or `number`.
- `trend_direction` is `up`, `down`, or blank (no trend badge shown).
- `trend_positive_direction` is only needed when a "down" movement is good news (returns, churn) — leave blank otherwise (defaults to `up`).
- Include this same 9-row block for every past month you want the trend charts and Month Comparison to have data for (12+ months recommended).

### `Product.Department`

| period | label | value | units |
|---|---|---|---|
| 2026-07 | Ticketing | 512000 | 11400 |
| 2026-07 | Charter | 328000 | 270 |
| 2026-07 | Freight | 246500 | 295 |
| 2026-07 | Onboard | 128000 | 7100 |
| 2026-07 | Maintenance | 70000 | 350 |

### `Product.Sale.RawData`

| period | product_code | product_name | units_sold | total_sale |
|---|---|---|---|---|
| 2026-07 | PRD-101 | City Heritage Tour | 620 | 217000 |
| 2026-07 | PRD-102 | Airport Express Transfer | 1450 | 188500 |

(add the rest of the month's catalog — any number of rows, the dashboard ranks and slices Top 10 client-side)

### `Company.Sale.RawData`

| period | id | company | customers | total_sale |
|---|---|---|---|---|
| 2026-07 | cs1 | DX | 497 | 372505 |
| 2026-07 | cs2 | GTA | 360 | 251970 |

### `Company.Cust.RawData`

| period | id | metric_key | metric_label | metric_value | trend_direction | trend_percent | trend_positive_direction |
|---|---|---|---|---|---|---|---|
| 2026-07 | c1 | total_customers | Total Customers | 8420 | up | 5.2 | |
| 2026-07 | c2 | new_customers | New Customers | 312 | up | 12.5 | |
| 2026-07 | c3 | returning_customers | Returning Customers | 6180 | up | 3.8 | |
| 2026-07 | c4 | churned_customers | Churned Customers | 94 | down | 6.1 | down |

### `Company.Return.RawData`

| period | id | company | reason | returns_units | returns_value | return_rate_pct |
|---|---|---|---|---|---|---|
| 2026-07 | r1 | DX | Defective | 148 | 8420 | 1.2 |
| 2026-07 | r2 | Majestic Tours | Wrong Item Shipped | 62 | 3140 | 0.5 |

### `ImportHistory`
Not period-scoped — every row shows on the Import page regardless of the selected month.

| id | file_name | target_month | uploaded_by | status | row_count | success_count | error_count | created_at |
|---|---|---|---|---|---|---|---|---|
| b1 | 2026-06-monthly-report.xlsx | June 2026 | j.moreno@company.com | completed | 186 | 186 | 0 | 2026-07-01T14:22:00Z |

`status` must be one of the values `StatusBadge` supports (`completed`, `partial`, `failed`, `pending`, `processing` — see `src/components/data-display/StatusBadge.tsx`).

There's no tab for Google Sheets Status — it's computed live from the spreadsheet itself (sheet count, total data rows, current timestamp).

### `Company.Name`
Present in the spreadsheet but **not currently read by any endpoint** — no page in `src/pages` displays an org/company name sourced from Sheets today (the sidebar/top nav's "Executive Sales Dashboard" title is a static app name, not this tab). Listed in `SHEET_NAMES` for documentation purposes; wire up a `routeEndpoint` case for it if a future page needs to display it.

## 2. Add the script

In the spreadsheet: **Extensions → Apps Script**. Delete the placeholder `myFunction` boilerplate and paste in the full contents of [`Code.gs`](./Code.gs) and [`appsscript.json`](./appsscript.json) (the manifest — use **Project Settings → Show "appsscript.json"** if it isn't visible in the editor's file list). Save (Ctrl+S / Cmd+S).

## 3. Deploy as a Web App

1. **Deploy → New deployment**.
2. Click the gear icon next to "Select type" → **Web app**.
3. Description: anything (e.g. "Dashboard API").
4. **Execute as**: Me.
5. **Who has access**: **Anyone** — not "Anyone with a Google account". This is the single most common setup mistake (see the CORS entry below for what it looks like when this is wrong).
6. **Deploy**. Authorize the script when prompted (it only reads this spreadsheet).
7. Copy the **Web app URL** — it ends in `/exec`.

`appsscript.json` now declares `"webapp": { "access": "ANYONE_ANONYMOUS", "executeAs": "USER_DEPLOYING" }`, matching steps 4–5 above. This only sets the *default* for deployments created via `clasp deploy`/the Apps Script API — it does **not** retroactively change an already-existing deployment's access. If a deployment was created before this was added (or its access was ever hand-edited to something else), you must still open **Deploy → Manage deployments → edit (pencil)**, confirm "Who has access" reads **Anyone**, and publish a new version.

Whenever you edit `Code.gs` after this, use **Deploy → Manage deployments → edit (pencil) → New version** so the `/exec` URL picks up the change (a code-only save doesn't republish it).

## 4. Point the app at it

In the project root, create `.env.local` (already git-ignored):

```
VITE_APPS_SCRIPT_URL=https://script.google.com/macros/s/XXXXXXXXXXXX/exec
```

Restart `pnpm run dev` (Vite only reads env vars at startup). Every service now calls the real endpoint instead of the mock fallback — loading skeletons and error/retry states behave exactly as they did against mock data, since the whole point of `withMockFallback` was to make the two paths behave identically.

## Troubleshooting

- **Blank data / "No data for this period"**: the selected period (e.g. `2026-07`) has no matching rows in that tab — add them, or pick a period that exists.
- **`Sheet tab "X" not found`** (shown via the app's error card): a tab was renamed or is missing — tab names in `Code.gs`'s `SHEET_NAMES` must match exactly.
- **Stuck on error/retry after deploying**: you likely edited `Code.gs` without publishing a new version — see step 3's note on **Manage deployments → New version**.
- **CORS / network error in the browser console, or a request that resolves to an HTML sign-in page instead of JSON**: this is almost always the deployment's access level, not an actual CORS bug. Apps Script web apps serve their real response through a redirect (`script.google.com/.../exec` → `script.googleusercontent.com/...`); if "Who has access" isn't **Anyone**, that redirect lands on a Google sign-in page instead, and the browser can't read a cross-origin sign-in page's body — which surfaces as a CORS/network error even though the root cause is the access setting. To confirm: `curl -sL "<your /exec URL>?endpoint=sheetsStatus/current"` from a terminal — if you see `<!doctype html>` and a Google accounts page instead of `{"data": ...}`, that confirms it. Fix: **Manage deployments → edit → Who has access → Anyone → Deploy** (new version), then re-test the same `curl` command until it returns JSON. Also double check you're using the `/exec` URL, not `/dev`.
