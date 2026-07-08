export interface PageTheme {
  /** Human-readable purpose, shown nowhere yet but documents intent — see PageThemeScope. */
  purpose: string;
  /** [primary, secondary] hex — primary drives buttons/focus rings/table highlights, secondary is the second gradient stop for icons/header accents. */
  colors: [string, string];
}

export type PageThemeName =
  | "dashboard"
  | "import"
  | "monthlyKpi"
  | "products"
  | "companySales"
  | "companyCustomers"
  | "companyReturns"
  | "settings";

// One color identity per page/route — UI-only, not business data. Reused
// hexes intentionally match the fixed metric colors established elsewhere
// (e.g. Company Sales' purple already matches the Top-Company-Sales ranking
// gradient) so the same hue always means the same thing across the app.
export const PAGE_THEMES: Record<PageThemeName, PageTheme> = {
  dashboard: { purpose: "Executive Overview", colors: ["#7C3AED", "#2563EB"] },
  import: {
    purpose: "Import / Synchronization",
    colors: ["#2563EB", "#3B82F6"],
  },
  monthlyKpi: { purpose: "Business Analytics", colors: ["#6366F1", "#A855F7"] },
  products: {
    purpose: "Products / Departments",
    colors: ["#10B981", "#22C55E"],
  },
  companySales: { purpose: "Revenue Analysis", colors: ["#7C3AED", "#A855F7"] },
  companyCustomers: {
    purpose: "Customer Analysis",
    colors: ["#2563EB", "#3B82F6"],
  },
  companyReturns: {
    purpose: "Returns Analysis",
    colors: ["#F97316", "#EF4444"],
  },
  settings: { purpose: "System Configuration", colors: ["#64748B", "#3B82F6"] },
};
