import type { CompanyCustomerMetric } from "./types";

// Mock data for UI scaffolding only — replaced by real reads in Phase 4.
export const MOCK_COMPANY_CUSTOMERS: CompanyCustomerMetric[] = [
  {
    id: "c1",
    metric_key: "total_customers",
    metric_label: "Total Customers",
    metric_value: 8420,
    trend: { direction: "up", percent: 5.2 },
  },
  {
    id: "c2",
    metric_key: "new_customers",
    metric_label: "New Customers",
    metric_value: 312,
    trend: { direction: "up", percent: 12.5 },
  },
  {
    id: "c3",
    metric_key: "returning_customers",
    metric_label: "Returning Customers",
    metric_value: 6180,
    trend: { direction: "up", percent: 3.8 },
  },
  {
    id: "c4",
    metric_key: "churned_customers",
    metric_label: "Churned Customers",
    metric_value: 94,
    trend: { direction: "down", percent: 6.1, positiveDirection: "down" },
  },
];
