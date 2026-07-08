// Raw mock inputs only — `rank` is never stored here, always computed (see
// hooks.ts) so it can't drift out of sync with returns_value. `company`
// reuses "DX"/"GTA" from company-sales/mockData.ts where the same partner
// company recurs across pages.
// reason/returns_units/return_rate_pct are optional because the real Apps
// Script source (Company.Return.RawData) has no columns for them — see
// CompanyReturnRow's comment in ../company-returns/types.ts. Still required
// here on the mock data itself, since mocks are hand-authored with every
// field filled in.
export interface RawCompanyReturn {
  id: string;
  company: string;
  reason?: string;
  returns_units?: number;
  returns_value: number;
  return_rate_pct?: number;
}

export const MOCK_COMPANY_RETURNS_RAW: RawCompanyReturn[] = [
  {
    id: "r1",
    company: "DX",
    reason: "Defective",
    returns_units: 148,
    returns_value: 8420,
    return_rate_pct: 1.2,
  },
  {
    id: "r2",
    company: "Majestic Tours",
    reason: "Wrong Item Shipped",
    returns_units: 62,
    returns_value: 3140,
    return_rate_pct: 0.5,
  },
  {
    id: "r3",
    company: "Fareast Travel",
    reason: "Customer Changed Mind",
    returns_units: 94,
    returns_value: 5680,
    return_rate_pct: 0.8,
  },
  {
    id: "r4",
    company: "GTA",
    reason: "Not As Described",
    returns_units: 37,
    returns_value: 2210,
    return_rate_pct: 0.3,
  },
];
