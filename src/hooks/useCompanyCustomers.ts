import { fetchCompanyCustomerMetrics } from "@/services/googleSheets/companyCustomersService";
import type { CompanyCustomerMetric } from "@/features/company-customers/types";
import { usePeriodSelector } from "./usePeriodSelector";
import { useGoogleSheetsQuery } from "./useGoogleSheetsQuery";

const EMPTY_METRICS: CompanyCustomerMetric[] = [];

export function useCompanyCustomers() {
  const { selectedPeriod } = usePeriodSelector();
  return useGoogleSheetsQuery(
    ["companyCustomers", "metrics", selectedPeriod.value],
    () => fetchCompanyCustomerMetrics(selectedPeriod.value),
    EMPTY_METRICS
  );
}
