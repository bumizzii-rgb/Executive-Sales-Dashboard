import type { LucideIcon } from "lucide-react";
import type { TrendBadgeProps } from "@/components/data-display/TrendBadge";

// Field names mirror `monthly_kpi` in DATABASE_SCHEMA.md §4.6 so the mock
// hook below is a drop-in seam for the real Supabase query in Phase 4.
// `icon` is a display-only concern (not persisted) — set per key in mockData.
export interface MonthlyKpi {
  id: string;
  kpi_key: string;
  kpi_label: string;
  kpi_value: number;
  unit: "currency" | "percent" | "count" | "number";
  trend?: TrendBadgeProps;
  icon?: LucideIcon;
  /** [from, to] hex stops for the icon badge's gradient background — display-only, set per key in mockData. */
  gradient?: [string, string];
}

// Shape for the Month Comparison table — deliberately API-shaped (a plain
// row list keyed by `key`, nullable previous-period fields) so a real
// Apps Script/Google Sheets "previous period" read can replace
// useMonthComparison()'s derivation later without changing
// MonthComparisonCard or the page around it.
export interface MonthComparisonRow {
  key: string;
  label: string;
  unit: MonthlyKpi["unit"];
  currentValue: number;
  /** null when no prior-period figure is available yet — render a placeholder, never a fabricated number. */
  previousValue: number | null;
  changePercent: number | null;
  direction: "up" | "down" | "flat" | null;
  positiveDirection?: "up" | "down";
}
