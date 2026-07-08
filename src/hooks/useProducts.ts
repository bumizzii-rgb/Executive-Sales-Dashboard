import {
  fetchMonthlyKpis,
  type RawMonthlyKpi,
} from "@/services/googleSheets/monthlyKpiService";
import { fetchTopSellingProducts } from "@/services/googleSheets/productsService";
import type { RawTopSellingProduct } from "@/features/products/mockData";
import type { TopProduct } from "@/features/products/types";
import { usePeriodSelector } from "./usePeriodSelector";
import { useGoogleSheetsQuery } from "./useGoogleSheetsQuery";

const EMPTY_RAW_PRODUCTS: RawTopSellingProduct[] = [];
const EMPTY_KPIS: RawMonthlyKpi[] = [];

// Sales % is always calculated (never hardcoded) and the list is always
// re-sorted by total_sale before ranking, so both stay correct as the
// underlying Google Sheets data changes month to month.
// Returns every product for the month, ranked — DataTable's `topN` prop owns
// the Top 10/View All display slice, not this hook.
export function useTopProducts() {
  const { selectedPeriod } = usePeriodSelector();
  const result = useGoogleSheetsQuery(
    ["products", "topSelling", selectedPeriod.value],
    () => fetchTopSellingProducts(selectedPeriod.value),
    EMPTY_RAW_PRODUCTS
  );

  // Shares useMonthlyKpis()'s query cache (identical queryKey), so this never
  // issues its own network call when the KPI cards are already on screen.
  // The period's real `total_sales` KPI is the monthly-total denominator —
  // it must come from the selected period's own data, not a fixed constant,
  // since that total is different for every month.
  const { data: kpis } = useGoogleSheetsQuery(
    ["monthlyKpi", "kpis", selectedPeriod.value],
    () => fetchMonthlyKpis(selectedPeriod.value),
    EMPTY_KPIS
  );
  const monthlyTotalSales =
    kpis.find((kpi) => kpi.kpi_key === "total_sales")?.kpi_value ?? 0;

  const data: TopProduct[] = [...result.data]
    .sort((a, b) => b.total_sale - a.total_sale)
    .map((product, index) => ({
      id: product.product_code,
      rank: index + 1,
      product_code: product.product_code,
      product_name: product.product_name,
      units_sold: product.units_sold,
      total_sale: product.total_sale,
      sales_pct:
        monthlyTotalSales > 0
          ? (product.total_sale / monthlyTotalSales) * 100
          : 0,
    }));

  return { ...result, data };
}
