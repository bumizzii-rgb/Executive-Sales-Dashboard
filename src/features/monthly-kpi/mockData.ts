import {
  Bus,
  Users,
  ShoppingBag,
  Receipt,
  Coins,
  Calculator,
  PackageX,
  Package,
  Percent,
} from "lucide-react";
import { MOCK_MONTHLY_TOTAL_SALES } from "@/lib/constants";
import type { MonthlyKpi } from "./types";

// Mock data for UI scaffolding only — replaced by a `monthly_kpi` read in
// Phase 4. This is the company's real Executive KPI set (9 KPIs, fixed
// order) — not a generic placeholder set. Order is the canonical 3x3 grid
// order shared by both the Dashboard Overview and Monthly KPI pages.
// Total Sales/Return Amount/Return Units reuse the same figures as the
// Company Sales/Returns mock data so the numbers agree everywhere on the
// dashboard, per the dataviz skill's filter rule ("every chart, stat, and
// table re-renders against the same slice").
export const MOCK_MONTHLY_KPIS: MonthlyKpi[] = [
  {
    id: "1",
    kpi_key: "bus_count",
    kpi_label: "Bus Count",
    kpi_value: 142,
    unit: "count",
    icon: Bus,
    gradient: ["#0891B2", "#22D3EE"],
    trend: { direction: "up", percent: 2.2 },
  },
  {
    id: "2",
    kpi_key: "customers",
    kpi_label: "Customers",
    kpi_value: 8420,
    unit: "count",
    icon: Users,
    gradient: ["#2563EB", "#3B82F6"],
    trend: { direction: "up", percent: 5.2 },
  },
  {
    id: "3",
    kpi_key: "units_sold",
    kpi_label: "Units Sold",
    kpi_value: 18420,
    unit: "count",
    icon: ShoppingBag,
    gradient: ["#10B981", "#22C55E"],
    trend: { direction: "up", percent: 4.1 },
  },
  {
    id: "4",
    kpi_key: "bills",
    kpi_label: "Bills",
    kpi_value: 6150,
    unit: "count",
    icon: Receipt,
    gradient: ["#4F46E5", "#818CF8"],
    trend: { direction: "up", percent: 6.8 },
  },
  {
    id: "5",
    kpi_key: "total_sales",
    kpi_label: "Total Sales",
    kpi_value: MOCK_MONTHLY_TOTAL_SALES,
    unit: "currency",
    icon: Coins,
    gradient: ["#7C3AED", "#A855F7"],
    trend: { direction: "up", percent: 8.4 },
  },
  {
    id: "6",
    kpi_key: "avg_sale_per_bill",
    kpi_label: "Average Sale per Bill",
    kpi_value: 208.86,
    unit: "currency",
    icon: Calculator,
    gradient: ["#475569", "#64748B"],
    trend: { direction: "up", percent: 1.6 },
  },
  {
    id: "7",
    kpi_key: "return_units",
    kpi_label: "Return Units",
    kpi_value: 341,
    unit: "count",
    icon: PackageX,
    gradient: ["#DC2626", "#F87171"],
    trend: { direction: "down", percent: 3.8, positiveDirection: "down" },
  },
  {
    id: "8",
    kpi_key: "return_amount",
    kpi_label: "Return Amount",
    kpi_value: 19450,
    unit: "currency",
    icon: Package,
    gradient: ["#F59E0B", "#F97316"],
    trend: { direction: "down", percent: 4.5, positiveDirection: "down" },
  },
  {
    id: "9",
    kpi_key: "return_pct",
    kpi_label: "Return %",
    kpi_value: 1.51,
    unit: "percent",
    icon: Percent,
    gradient: ["#EC4899", "#F43F5E"],
    trend: { direction: "down", percent: 0.3, positiveDirection: "down" },
  },
];
