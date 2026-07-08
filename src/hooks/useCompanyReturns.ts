import { fetchCompanyReturns } from "@/services/googleSheets/companyReturnsService";
import type { RawCompanyReturn } from "@/features/company-returns/mockData";
import type { CompanyReturnRow } from "@/features/company-returns/types";
import { usePeriodSelector } from "./usePeriodSelector";
import { useGoogleSheetsQuery } from "./useGoogleSheetsQuery";

const EMPTY_RAW_RETURNS: RawCompanyReturn[] = [];

// Ranked by Return Amount (returns_value) desc, every company for the
// month — mirrors the rank pattern in useCompanySales()/useTopProducts().
export function useCompanyReturns() {
  const { selectedPeriod } = usePeriodSelector();
  const result = useGoogleSheetsQuery(
    ["companyReturns", "list", selectedPeriod.value],
    () => fetchCompanyReturns(selectedPeriod.value),
    EMPTY_RAW_RETURNS
  );

  const data: CompanyReturnRow[] = [...result.data]
    .sort((a, b) => b.returns_value - a.returns_value)
    .map((row, index) => ({ ...row, rank: index + 1 }));

  return { ...result, data };
}
