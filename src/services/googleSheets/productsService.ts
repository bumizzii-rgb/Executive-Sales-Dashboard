import { callAppsScript, withMockFallback } from "./appsScriptClient";
import {
  MOCK_TOP_SELLING_PRODUCTS_RAW,
  type RawTopSellingProduct,
} from "@/features/products/mockData";

export function fetchTopSellingProducts(
  period: string
): Promise<RawTopSellingProduct[]> {
  return withMockFallback(
    () =>
      callAppsScript<RawTopSellingProduct[]>("products/topSelling", {
        period,
      }),
    MOCK_TOP_SELLING_PRODUCTS_RAW
  );
}
