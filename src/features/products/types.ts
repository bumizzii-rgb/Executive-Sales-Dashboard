// Mirrors `monthly_product_summary` / `monthly_top_products` in
// DATABASE_SCHEMA.md §4.7–4.8.
export interface ProductSummary {
  id: string;
  product_name: string;
  category: string;
  units_sold: number;
  revenue: number;
  returns_units: number;
  returns_value: number;
}

// Top 10 best-selling products for the selected month. `sales_pct` is
// always derived (product total_sale ÷ MOCK_MONTHLY_TOTAL_SALES × 100),
// never stored raw — see features/products/hooks.ts.
export interface TopProduct {
  id: string;
  rank: number;
  product_code: string;
  product_name: string;
  units_sold: number;
  total_sale: number;
  sales_pct: number;
}
