import { callAppsScript, withMockFallback } from "./appsScriptClient";
import {
  MOCK_COMPANY_SALES_RAW,
  type RawCompanySales,
} from "@/features/company-sales/mockData";

export function fetchCompanySales(period: string): Promise<RawCompanySales[]> {
  return withMockFallback(
    () => callAppsScript<RawCompanySales[]>("companySales/list", { period }),
    MOCK_COMPANY_SALES_RAW
  );
}
