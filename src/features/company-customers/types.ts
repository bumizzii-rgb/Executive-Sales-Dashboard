import type { TrendBadgeProps } from "@/components/data-display/TrendBadge";

// Mirrors `monthly_company_customers` in DATABASE_SCHEMA.md §4.10.
export interface CompanyCustomerMetric {
  id: string;
  metric_key: string;
  metric_label: string;
  metric_value: number;
  trend?: TrendBadgeProps;
}
