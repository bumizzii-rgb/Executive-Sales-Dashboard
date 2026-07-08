import {
  fetchBusTrend,
  fetchCustomerTrend,
  fetchRevenueTrend,
  fetchSalesByDepartment,
} from "@/services/googleSheets/dashboardService";
import type { DepartmentSales, TrendPoint } from "@/features/dashboard/types";
import { usePeriodSelector } from "./usePeriodSelector";
import { useGoogleSheetsQuery } from "./useGoogleSheetsQuery";

const EMPTY_TREND: TrendPoint[] = [];
const EMPTY_DEPARTMENTS: DepartmentSales[] = [];

export function useRevenueTrend() {
  const { selectedPeriod } = usePeriodSelector();
  return useGoogleSheetsQuery(
    ["dashboard", "revenueTrend", selectedPeriod.value],
    () => fetchRevenueTrend(selectedPeriod.value),
    EMPTY_TREND
  );
}

export function useCustomerTrend() {
  const { selectedPeriod } = usePeriodSelector();
  return useGoogleSheetsQuery(
    ["dashboard", "customerTrend", selectedPeriod.value],
    () => fetchCustomerTrend(selectedPeriod.value),
    EMPTY_TREND
  );
}

export function useBusTrend() {
  const { selectedPeriod } = usePeriodSelector();
  return useGoogleSheetsQuery(
    ["dashboard", "busTrend", selectedPeriod.value],
    () => fetchBusTrend(selectedPeriod.value),
    EMPTY_TREND
  );
}

export function useSalesByDepartment() {
  const { selectedPeriod } = usePeriodSelector();
  return useGoogleSheetsQuery(
    ["dashboard", "salesByDepartment", selectedPeriod.value],
    () => fetchSalesByDepartment(selectedPeriod.value),
    EMPTY_DEPARTMENTS
  );
}
