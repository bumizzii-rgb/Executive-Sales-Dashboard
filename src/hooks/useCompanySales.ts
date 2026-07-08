import { fetchCompanySales } from "@/services/googleSheets/companySalesService";
import type { RawCompanySales } from "@/features/company-sales/mockData";
import type { CompanySalesRow } from "@/features/company-sales/types";
import { usePeriodSelector } from "./usePeriodSelector";
import { useGoogleSheetsQuery } from "./useGoogleSheetsQuery";

const EMPTY_RAW_SALES: RawCompanySales[] = [];

// Per Head and Sales % are always calculated here, never hardcoded. Returns
// every company, unranked/unsorted — useCompanySales() and
// useTopCompanyCustomers() each sort and rank this independently by their
// own key, so ranking by total_sale vs. by customers never contaminate
// each other (e.g. a top-10-by-customers company that isn't top-10-by-sale
// still ranks correctly). Both share the same underlying query cache
// (identical queryKey), so switching between the two views never issues a
// second network call.
function useCompanySalesRows() {
  const { selectedPeriod } = usePeriodSelector();
  const { data: rawRows, isLoading, isError, refetch } = useGoogleSheetsQuery(
    ["companySales", "list", selectedPeriod.value],
    () => fetchCompanySales(selectedPeriod.value),
    EMPTY_RAW_SALES
  );

  const monthlyTotal = rawRows.reduce((sum, row) => sum + row.total_sale, 0);
  const rows: Array<Omit<CompanySalesRow, "rank">> = rawRows.map((row) => ({
    id: row.id,
    company: row.company,
    customers: row.customers,
    total_sale: row.total_sale,
    per_head: row.customers > 0 ? row.total_sale / row.customers : 0,
    sales_pct: monthlyTotal > 0 ? (row.total_sale / monthlyTotal) * 100 : 0,
  }));

  return { rows, isLoading, isError, refetch };
}

// Ranked by Total Sale (desc), every company for the month — DataTable's
// topN prop owns the Top 10/View All display slice, not this hook (mirrors
// useTopProducts()/useCompanyReturns()). Ranking changes automatically as
// the underlying Google Sheets data changes month to month rather than
// being fixed.
export function useCompanySales() {
  const { rows, ...rest } = useCompanySalesRows();
  const data: CompanySalesRow[] = [...rows]
    .sort((a, b) => b.total_sale - a.total_sale)
    .map((row, index) => ({ ...row, rank: index + 1 }));

  return { ...rest, data };
}

// Ranked by Customers (desc), every company for the month — for the "Top
// Company Customers" table on the Company Customers page. Same underlying
// companies and the same per_head/sales_pct math as useCompanySales(), just
// ranked by a different column, so the figures always agree between the two
// pages. DataTable's topN prop owns the Top 10/View All display slice.
export function useTopCompanyCustomers() {
  const { rows, ...rest } = useCompanySalesRows();
  const data: CompanySalesRow[] = [...rows]
    .sort((a, b) => b.customers - a.customers)
    .map((row, index) => ({ ...row, rank: index + 1 }));

  return { ...rest, data };
}
