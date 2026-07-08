import { callAppsScript, withMockFallback } from "./appsScriptClient";
import {
  MOCK_BUS_TREND,
  MOCK_CUSTOMER_TREND,
  MOCK_REVENUE_TREND,
  MOCK_SALES_BY_DEPARTMENT,
} from "@/features/dashboard/mockData";
import type { DepartmentSales, TrendPoint } from "@/features/dashboard/types";

export function fetchRevenueTrend(period: string): Promise<TrendPoint[]> {
  return withMockFallback(
    () => callAppsScript<TrendPoint[]>("dashboard/revenueTrend", { period }),
    MOCK_REVENUE_TREND
  );
}

export function fetchCustomerTrend(period: string): Promise<TrendPoint[]> {
  return withMockFallback(
    () => callAppsScript<TrendPoint[]>("dashboard/customerTrend", { period }),
    MOCK_CUSTOMER_TREND
  );
}

export function fetchBusTrend(period: string): Promise<TrendPoint[]> {
  return withMockFallback(
    () => callAppsScript<TrendPoint[]>("dashboard/busTrend", { period }),
    MOCK_BUS_TREND
  );
}

export function fetchSalesByDepartment(
  period: string
): Promise<DepartmentSales[]> {
  return withMockFallback(
    () =>
      callAppsScript<DepartmentSales[]>("dashboard/salesByDepartment", {
        period,
      }),
    MOCK_SALES_BY_DEPARTMENT
  );
}
