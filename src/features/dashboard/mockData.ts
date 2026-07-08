import type { DepartmentSales, TopCustomer, TrendPoint } from "./types";

// Mock data for UI scaffolding only — replaced by real cross-period reads in
// Phase 4. Series end at the same July 2026 figures as the Executive KPIs
// (features/monthly-kpi/mockData.ts) so the trend charts agree with the KPI
// cards above them.
export const MOCK_REVENUE_TREND: TrendPoint[] = [
  { label: "Aug", value: 980000 },
  { label: "Sep", value: 1005000 },
  { label: "Oct", value: 1042000 },
  { label: "Nov", value: 1088000 },
  { label: "Dec", value: 1150000 },
  { label: "Jan", value: 1020000 },
  { label: "Feb", value: 1065000 },
  { label: "Mar", value: 1110000 },
  { label: "Apr", value: 1155000 },
  { label: "May", value: 1190000 },
  { label: "Jun", value: 1230000 },
  { label: "Jul", value: 1284500 },
];

export const MOCK_CUSTOMER_TREND: TrendPoint[] = [
  { label: "Aug", value: 7150 },
  { label: "Sep", value: 7280 },
  { label: "Oct", value: 7410 },
  { label: "Nov", value: 7520 },
  { label: "Dec", value: 7690 },
  { label: "Jan", value: 7600 },
  { label: "Feb", value: 7750 },
  { label: "Mar", value: 7890 },
  { label: "Apr", value: 8020 },
  { label: "May", value: 8150 },
  { label: "Jun", value: 8290 },
  { label: "Jul", value: 8420 },
];

export const MOCK_BUS_TREND: TrendPoint[] = [
  { label: "Aug", value: 128 },
  { label: "Sep", value: 129 },
  { label: "Oct", value: 130 },
  { label: "Nov", value: 131 },
  { label: "Dec", value: 133 },
  { label: "Jan", value: 134 },
  { label: "Feb", value: 135 },
  { label: "Mar", value: 136 },
  { label: "Apr", value: 138 },
  { label: "May", value: 139 },
  { label: "Jun", value: 140 },
  { label: "Jul", value: 142 },
];

// Sums to the Total Sales KPI ($1,284,500) for the same reason. Labels kept
// short (one word) so all five fit on the X-axis without colliding — the
// full name can move to a tooltip-only field if the real report needs it.
export const MOCK_SALES_BY_DEPARTMENT: DepartmentSales[] = [
  { label: "Ticketing", value: 512000, units: 11400 },
  { label: "Charter", value: 328000, units: 270 },
  { label: "Freight", value: 246500, units: 295 },
  { label: "Onboard", value: 128000, units: 7100 },
  { label: "Maintenance", value: 70000, units: 350 },
];

// V1 has no named-customer table yet (DATABASE_SCHEMA.md §4.10 notes this
// pattern explicitly as anticipated future work — see the "monthly_top_customers"
// note surfaced alongside this feature). Mocked here for the UI only.
export const MOCK_TOP_CUSTOMERS: TopCustomer[] = [
  { rank: 1, name: "Horizon Logistics Co.", revenue: 186400 },
  { rank: 2, name: "Meridian Freight Partners", revenue: 154200 },
  { rank: 3, name: "Pacific Transit Group", revenue: 132800 },
  { rank: 4, name: "Coastal Express Ltd.", revenue: 118600 },
  { rank: 5, name: "Summit Distribution Inc.", revenue: 97300 },
];
