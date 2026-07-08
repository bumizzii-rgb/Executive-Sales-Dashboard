import {
  LayoutDashboard,
  Upload,
  Gauge,
  Package,
  TrendingUp,
  Users,
  RotateCcw,
  Settings,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  label: string;
  path: string;
  icon: LucideIcon;
  description: string;
  /** Fixed per-item accent hex for the sidebar's colorful icon chip — display-only, never cycled/themed. */
  color: string;
}

// App navigation structure — not business data, see AI_RULES.md §1.
export const NAV_ITEMS: NavItem[] = [
  {
    label: "Dashboard",
    path: "/",
    icon: LayoutDashboard,
    description: "Monthly performance summary",
    color: "#3B82F6",
  },
  {
    label: "Import Data",
    path: "/import",
    icon: Upload,
    description: "Upload the monthly report workbook",
    color: "#06B6D4",
  },
  {
    label: "Monthly KPI",
    path: "/monthly-kpi",
    icon: Gauge,
    description: "Headline metrics for the selected month",
    color: "#8B5CF6",
  },
  {
    label: "Products",
    path: "/products",
    icon: Package,
    description: "Product summary and top performers",
    color: "#F59E0B",
  },
  {
    label: "Company Sales",
    path: "/company-sales",
    icon: TrendingUp,
    description: "Sales breakdown by region and channel",
    color: "#A855F7",
  },
  {
    label: "Company Customers",
    path: "/company-customers",
    icon: Users,
    description: "New, returning, and churned customers",
    color: "#10B981",
  },
  {
    label: "Company Returns",
    path: "/company-returns",
    icon: RotateCcw,
    description: "Returns volume and reasons",
    color: "#F43F5E",
  },
  {
    label: "Settings",
    path: "/settings",
    icon: Settings,
    description: "",
    color: "#64748B",
  },
];

export const APP_NAME = "Executive Sales Dashboard";

// Mock report periods for UI scaffolding — replaced by `report_periods` reads
// once the Core Data Layer (Phase 2) lands. See PeriodProvider. Spans two
// years so the Year/Month selector has something real to demonstrate — the
// schema already supports arbitrary years (DATABASE_SCHEMA.md §NFR-6).
export const MOCK_REPORT_PERIODS = [
  { value: "2026-07", label: "July 2026" },
  { value: "2026-06", label: "June 2026" },
  { value: "2026-05", label: "May 2026" },
  { value: "2026-04", label: "April 2026" },
  { value: "2026-03", label: "March 2026" },
  { value: "2026-02", label: "February 2026" },
  { value: "2026-01", label: "January 2026" },
  { value: "2025-12", label: "December 2025" },
  { value: "2025-11", label: "November 2025" },
  { value: "2025-10", label: "October 2025" },
  { value: "2025-09", label: "September 2025" },
  { value: "2025-08", label: "August 2025" },
  { value: "2025-07", label: "July 2025" },
  { value: "2025-06", label: "June 2025" },
  { value: "2025-05", label: "May 2025" },
  { value: "2025-04", label: "April 2025" },
  { value: "2025-03", label: "March 2025" },
  { value: "2025-02", label: "February 2025" },
  { value: "2025-01", label: "January 2025" },
];

// Single source of truth for the company's total monthly sales figure —
// referenced by the Total Sales KPI, Sales by Department, and any table that
// computes a "% of monthly total" column (e.g. Company Sales, Top Products),
// so those percentages are always measured against the same number.
export const MOCK_MONTHLY_TOTAL_SALES = 1284500;
