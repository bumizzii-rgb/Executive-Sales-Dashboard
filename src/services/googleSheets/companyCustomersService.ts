import { callAppsScript, withMockFallback } from "./appsScriptClient";
import { MOCK_COMPANY_CUSTOMERS } from "@/features/company-customers/mockData";
import type { CompanyCustomerMetric } from "@/features/company-customers/types";

export function fetchCompanyCustomerMetrics(
  period: string
): Promise<CompanyCustomerMetric[]> {
  return withMockFallback(
    () =>
      callAppsScript<CompanyCustomerMetric[]>("companyCustomers/metrics", {
        period,
      }),
    MOCK_COMPANY_CUSTOMERS
  );
}
