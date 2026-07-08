// Mirrors `monthly_company_returns` in DATABASE_SCHEMA.md §4.11, reshaped to
// a per-company breakdown for the Company Returns page — consistent with
// Company Sales/Customers, which are also company-indexed.
//
// Company.Return.RawData (the real Apps Script source) only tracks Company
// + a single return-value figure per month — no reason, unit count, or rate
// exists anywhere in that sheet, so those three are optional here rather
// than fabricated by the backend. Callers must render a "no data" fallback
// when absent instead of assuming a number — see CompanyReturns.tsx and
// Dashboard.tsx.
export interface CompanyReturnRow {
  id: string;
  /** Position in the currently-sorted view (1-based), ranked by
   * returns_value — recomputed in hooks.ts, never stored. */
  rank: number;
  company: string;
  reason?: string;
  returns_units?: number;
  returns_value: number;
  return_rate_pct?: number;
}
