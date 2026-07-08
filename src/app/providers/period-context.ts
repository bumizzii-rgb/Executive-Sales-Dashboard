import { createContext } from "react";

export interface ReportPeriod {
  value: string;
  label: string;
}

export interface PeriodContextValue {
  periods: ReportPeriod[];
  selectedPeriod: ReportPeriod;
  setSelectedPeriod: (period: ReportPeriod) => void;
}

export const PeriodContext = createContext<PeriodContextValue | undefined>(
  undefined
);
