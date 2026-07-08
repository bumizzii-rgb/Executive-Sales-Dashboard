export interface TrendPoint {
  label: string;
  value: number;
}

export interface DepartmentSales {
  label: string;
  value: number;
  /** Units sold for the department in the selected month — shown in the donut tooltip and side table. */
  units: number;
}

export interface TopCustomer {
  rank: number;
  name: string;
  revenue: number;
}
