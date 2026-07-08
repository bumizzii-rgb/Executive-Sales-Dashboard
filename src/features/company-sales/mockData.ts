// Raw mock inputs only — `per_head` and `sales_pct` are never stored here,
// they're always computed (see hooks.ts) so they can't drift out of sync
// with `total_sale`/`customers`. Sums to the $1,284,500 Total Sales KPI
// (features/monthly-kpi/mockData.ts) for the same reason every other mock
// dataset in this app reconciles to that figure.
export interface RawCompanySales {
  id: string;
  company: string;
  customers: number;
  total_sale: number;
}

export const MOCK_COMPANY_SALES_RAW: RawCompanySales[] = [
  { id: "cs1", company: "DX", customers: 497, total_sale: 372505 },
  { id: "cs2", company: "GTA", customers: 360, total_sale: 251970 },
  {
    id: "cs3",
    company: "Silver Line Tours",
    customers: 305,
    total_sale: 198340,
  },
  { id: "cs4", company: "Metro Holidays", customers: 274, total_sale: 164220 },
  { id: "cs5", company: "Pacific Tours", customers: 234, total_sale: 128450 },
  {
    id: "cs6",
    company: "Golden Gate Tours",
    customers: 180,
    total_sale: 89915,
  },
  { id: "cs7", company: "KTS", customers: 122, total_sale: 54890 },
  { id: "cs8", company: "Sunrise Travels", customers: 61, total_sale: 24210 },
];
