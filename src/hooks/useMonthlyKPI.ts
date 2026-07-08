import {
  Bus,
  Calculator,
  Coins,
  Package,
  PackageX,
  Percent,
  Receipt,
  ShoppingBag,
  Users,
  type LucideIcon,
} from "lucide-react";
import {
  fetchMonthlyKpis,
  type RawMonthlyKpi,
} from "@/services/googleSheets/monthlyKpiService";
import type { MonthComparisonRow, MonthlyKpi } from "@/features/monthly-kpi/types";
import { usePeriodSelector } from "./usePeriodSelector";
import { useGoogleSheetsQuery } from "./useGoogleSheetsQuery";

const EMPTY_KPIS: RawMonthlyKpi[] = [];

// Display-only metadata (icon + gradient), keyed by kpi_key — can't come
// from the API (a UI icon component isn't JSON-serializable), so it's
// attached here, client-side, to whatever raw KPI rows the service
// returns. Keep this in sync with the KPI set the sheet exposes.
const KPI_DISPLAY_META: Record<
  string,
  { icon: LucideIcon; gradient: [string, string] }
> = {
  bus_count: { icon: Bus, gradient: ["#0891B2", "#22D3EE"] },
  customers: { icon: Users, gradient: ["#2563EB", "#3B82F6"] },
  units_sold: { icon: ShoppingBag, gradient: ["#10B981", "#22C55E"] },
  bills: { icon: Receipt, gradient: ["#4F46E5", "#818CF8"] },
  total_sales: { icon: Coins, gradient: ["#7C3AED", "#A855F7"] },
  avg_sale_per_bill: { icon: Calculator, gradient: ["#475569", "#64748B"] },
  return_units: { icon: PackageX, gradient: ["#DC2626", "#F87171"] },
  return_amount: { icon: Package, gradient: ["#F59E0B", "#F97316"] },
  return_pct: { icon: Percent, gradient: ["#EC4899", "#F43F5E"] },
};

function attachDisplayMeta(rows: RawMonthlyKpi[]): MonthlyKpi[] {
  return rows.map((row) => ({
    ...row,
    icon: KPI_DISPLAY_META[row.kpi_key]?.icon,
    gradient: KPI_DISPLAY_META[row.kpi_key]?.gradient,
  }));
}

export function useMonthlyKpis() {
  const { selectedPeriod } = usePeriodSelector();
  const result = useGoogleSheetsQuery(
    ["monthlyKpi", "kpis", selectedPeriod.value],
    () => fetchMonthlyKpis(selectedPeriod.value),
    EMPTY_KPIS
  );
  return { ...result, data: attachDisplayMeta(result.data) };
}

// Total Sales / Customers — used for both the "Per Head" KPI card and its
// Month Comparison row so the two never disagree. Not its own stored KPI
// (no dedicated trend history exists for it yet), so it's derived here
// rather than added as a 10th row from the sheet, which would also change
// the Dashboard's Executive KPI grid (it reads the same query).
export function getPerHeadValue(kpis: MonthlyKpi[]): number | null {
  const totalSales = kpis.find((kpi) => kpi.kpi_key === "total_sales");
  const customers = kpis.find((kpi) => kpi.kpi_key === "customers");
  if (!totalSales || !customers || customers.kpi_value <= 0) return null;
  return totalSales.kpi_value / customers.kpi_value;
}

const COMPARISON_ROWS: ReadonlyArray<{ key: string; label: string }> = [
  { key: "total_sales", label: "Sales" },
  { key: "customers", label: "Customers" },
  { key: "bills", label: "Bills" },
  { key: "units_sold", label: "Units Sold" },
  { key: "avg_sale_per_bill", label: "Average Sale/Bill" },
  { key: "per_head", label: "Per Head" },
  { key: "return_amount", label: "Return Amount" },
  { key: "return_pct", label: "Return %" },
];

// Derives each row's previous-month value from the existing kpi_value +
// trend.percent (both already stored per KPI) — there's no separate
// historical series to read from yet, so this is the seam to swap for a
// real Apps Script/Google Sheets "previous period" read later. The row
// shape (MonthComparisonRow) is what that API should return, so
// MonthComparisonCard wouldn't need to change when it arrives. "Per Head"
// has no trend of its own, so it always renders the "not available yet"
// placeholder rather than a fabricated comparison. Shares useMonthlyKpis()'s
// query cache (same queryKey), so this never issues its own network call.
export function useMonthComparison(): { data: MonthComparisonRow[] } {
  const { data: kpis } = useMonthlyKpis();
  const perHeadValue = getPerHeadValue(kpis);

  const data: MonthComparisonRow[] = COMPARISON_ROWS.map(({ key, label }) => {
    if (key === "per_head") {
      return {
        key,
        label,
        unit: "currency",
        currentValue: perHeadValue ?? 0,
        previousValue: null,
        changePercent: null,
        direction: null,
      };
    }

    const kpi = kpis.find((row) => row.kpi_key === key);
    if (!kpi) {
      return {
        key,
        label,
        unit: "number",
        currentValue: 0,
        previousValue: null,
        changePercent: null,
        direction: null,
      };
    }

    const trend = kpi.trend;
    let previousValue: number | null = null;
    if (trend) {
      if (kpi.unit === "percent") {
        // A percent-unit KPI's own trend.percent is a percentage-POINT
        // delta (e.g. Return % "down 0.3" means 1.81% -> 1.51%), not a
        // relative percent-of-a-percent change — so it's added/subtracted,
        // never divided.
        previousValue =
          trend.direction === "up"
            ? kpi.kpi_value - trend.percent
            : trend.direction === "down"
              ? kpi.kpi_value + trend.percent
              : kpi.kpi_value;
      } else {
        const raw =
          trend.direction === "up"
            ? kpi.kpi_value / (1 + trend.percent / 100)
            : trend.direction === "down"
              ? kpi.kpi_value / (1 - trend.percent / 100)
              : kpi.kpi_value;
        // Counts can't be fractional — round before display.
        previousValue = kpi.unit === "currency" ? raw : Math.round(raw);
      }
    }

    return {
      key,
      label,
      unit: kpi.unit,
      currentValue: kpi.kpi_value,
      previousValue,
      changePercent: trend?.percent ?? null,
      direction: trend?.direction ?? null,
      positiveDirection: trend?.positiveDirection,
    };
  });

  return { data };
}
