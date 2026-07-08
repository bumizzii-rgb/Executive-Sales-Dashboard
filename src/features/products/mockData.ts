import type { ProductSummary } from "./types";

// Mock data for UI scaffolding only — replaced by real reads in Phase 4.
export const MOCK_PRODUCT_SUMMARY: ProductSummary[] = [
  {
    id: "p1",
    product_name: "Aurora Desk Lamp",
    category: "Home Office",
    units_sold: 2140,
    revenue: 96300,
    returns_units: 42,
    returns_value: 1890,
  },
  {
    id: "p2",
    product_name: "Cascade Water Bottle",
    category: "Outdoor",
    units_sold: 3820,
    revenue: 68760,
    returns_units: 58,
    returns_value: 1044,
  },
  {
    id: "p3",
    product_name: "Nimbus Office Chair",
    category: "Home Office",
    units_sold: 640,
    revenue: 224000,
    returns_units: 31,
    returns_value: 10850,
  },
  {
    id: "p4",
    product_name: "Solstice Backpack",
    category: "Outdoor",
    units_sold: 1510,
    revenue: 90600,
    returns_units: 22,
    returns_value: 1320,
  },
  {
    id: "p5",
    product_name: "Halcyon Keyboard",
    category: "Electronics",
    units_sold: 2980,
    revenue: 178800,
    returns_units: 87,
    returns_value: 5220,
  },
  {
    id: "p6",
    product_name: "Ember Desk Fan",
    category: "Home Office",
    units_sold: 1120,
    revenue: 44800,
    returns_units: 19,
    returns_value: 760,
  },
  {
    id: "p7",
    product_name: "Meridian Monitor Stand",
    category: "Electronics",
    units_sold: 980,
    revenue: 58800,
    returns_units: 12,
    returns_value: 720,
  },
  {
    id: "p8",
    product_name: "Tundra Insulated Mug",
    category: "Outdoor",
    units_sold: 4210,
    revenue: 63150,
    returns_units: 65,
    returns_value: 975,
  },
];

// Raw inputs for the Top 10 best-selling products table — `sales_pct` is
// never stored here, only computed (see hooks.ts). The full catalog is 13
// items on purpose so "Top 10" is a genuine ranked subset, not the whole
// list; the 3 not shown still count toward MOCK_MONTHLY_TOTAL_SALES so the
// displayed Sales % values realistically don't sum to 100%.
export interface RawTopSellingProduct {
  product_code: string;
  product_name: string;
  units_sold: number;
  total_sale: number;
}

export const MOCK_TOP_SELLING_PRODUCTS_RAW: RawTopSellingProduct[] = [
  {
    product_code: "PRD-101",
    product_name: "City Heritage Tour",
    units_sold: 620,
    total_sale: 217000,
  },
  {
    product_code: "PRD-102",
    product_name: "Airport Express Transfer",
    units_sold: 1450,
    total_sale: 188500,
  },
  {
    product_code: "PRD-103",
    product_name: "Day Trip – Wine Country",
    units_sold: 410,
    total_sale: 164000,
  },
  {
    product_code: "PRD-104",
    product_name: "Mountain Adventure Package",
    units_sold: 280,
    total_sale: 154000,
  },
  {
    product_code: "PRD-105",
    product_name: "Overnight Highland Tour",
    units_sold: 190,
    total_sale: 133000,
  },
  {
    product_code: "PRD-106",
    product_name: "Sunset Bay Cruise Add-on",
    units_sold: 540,
    total_sale: 108000,
  },
  {
    product_code: "PRD-107",
    product_name: "Express Intercity Ticket",
    units_sold: 980,
    total_sale: 88200,
  },
  {
    product_code: "PRD-108",
    product_name: "Family Day Pass",
    units_sold: 310,
    total_sale: 74400,
  },
  {
    product_code: "PRD-109",
    product_name: "Premium Seat Upgrade",
    units_sold: 620,
    total_sale: 55800,
  },
  {
    product_code: "PRD-110",
    product_name: "VIP Lounge Access",
    units_sold: 240,
    total_sale: 43200,
  },
  {
    product_code: "PRD-111",
    product_name: "Onboard Snack Pack",
    units_sold: 890,
    total_sale: 26700,
  },
  {
    product_code: "PRD-112",
    product_name: "Travel Insurance Add-on",
    units_sold: 210,
    total_sale: 18900,
  },
  {
    product_code: "PRD-113",
    product_name: "Group Charter Booking",
    units_sold: 45,
    total_sale: 12800,
  },
];
