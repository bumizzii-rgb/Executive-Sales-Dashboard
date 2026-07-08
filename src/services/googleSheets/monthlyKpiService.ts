import { callAppsScript, withMockFallback } from "./appsScriptClient";
import { MOCK_MONTHLY_KPIS } from "@/features/monthly-kpi/mockData";
import type { MonthlyKpi } from "@/features/monthly-kpi/types";

// The shape a real Apps Script endpoint returns — raw values only, no
// icon/gradient. Those are a display-only concern (a UI icon component
// can't be serialized over JSON) attached client-side by useMonthlyKPI.
export type RawMonthlyKpi = Omit<MonthlyKpi, "icon" | "gradient">;

export function fetchMonthlyKpis(period: string): Promise<RawMonthlyKpi[]> {
  return withMockFallback(
    () => callAppsScript<RawMonthlyKpi[]>("monthlyKpi/kpis", { period }),
    MOCK_MONTHLY_KPIS
  );
}
