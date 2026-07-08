export type MetricUnit = "currency" | "percent" | "count" | "number";

export function formatMetricValue(value: number, unit: MetricUnit): string {
  switch (unit) {
    case "currency":
      return new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: "USD",
        maximumFractionDigits: 0,
      }).format(value);
    case "percent":
      return `${value.toFixed(1)}%`;
    case "count":
    case "number":
    default:
      return new Intl.NumberFormat("en-US").format(value);
  }
}

export function formatCurrency(value: number): string {
  return formatMetricValue(value, "currency");
}

export function formatNumber(value: number): string {
  return formatMetricValue(value, "number");
}

// Two-decimal percent — distinct from formatMetricValue's 1-decimal
// "percent" unit (used by KPI cards elsewhere); some tables need more
// precision, e.g. Company Sales' Sales % column.
export function formatPercent2(value: number): string {
  return `${value.toFixed(2)}%`;
}

// Compact forms for chart axis ticks (marks-and-anatomy.md: "auto-compact:
// 1,284 / 12.9K / $4.2M") — tooltips still use the full formatters above.
export function formatCompactNumber(value: number): string {
  return new Intl.NumberFormat("en-US", {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(value);
}

export function formatCompactCurrency(value: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(value);
}

// Thai Baht formatting for the Executive Ranking cards only — the rest of
// the dashboard (KPIs, trend charts) stays in USD via formatCurrency, so
// this is deliberately separate rather than a locale switch on that helper.
export function formatThb(value: number): string {
  return `฿${new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format(Math.round(value))}`;
}

// 2-decimal Thai Baht — the Monthly KPI page's currency figures (Average
// Sale/Bill, Per Head) need cents precision; formatThb above stays
// integer-only since the Executive Ranking cards already render with it.
export function formatThb2(value: number): string {
  return `฿${new Intl.NumberFormat("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value)}`;
}

// Compact Thai Baht for chart axis ticks (e.g. "฿1.4M") — tooltips still use
// the full 2-decimal formatThb2 above.
export function formatCompactThb(value: number): string {
  return `฿${new Intl.NumberFormat("en-US", {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(value)}`;
}

// Dispatches a value to the right Thai-formatted string by its metric
// unit — used by the Monthly KPI page's KPI cards and Month Comparison
// table so both always agree on formatting.
export function formatThbByUnit(unit: MetricUnit, value: number): string {
  switch (unit) {
    case "currency":
      return formatThb2(value);
    case "percent":
      return formatPercent2(value);
    default:
      return formatNumber(value);
  }
}

export function formatDateTime(isoString: string): string {
  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(isoString));
}
