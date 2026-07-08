import { callAppsScript, withMockFallback } from "./appsScriptClient";
import {
  MOCK_COMPANY_RETURNS_RAW,
  type RawCompanyReturn,
} from "@/features/company-returns/mockData";

export function fetchCompanyReturns(
  period: string
): Promise<RawCompanyReturn[]> {
  return withMockFallback(
    () =>
      callAppsScript<RawCompanyReturn[]>("companyReturns/list", { period }),
    MOCK_COMPANY_RETURNS_RAW
  );
}
