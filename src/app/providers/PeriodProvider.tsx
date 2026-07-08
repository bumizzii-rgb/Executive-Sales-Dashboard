import { useState, type ReactNode } from "react";
import { MOCK_REPORT_PERIODS } from "@/lib/constants";
import { PeriodContext, type ReportPeriod } from "./period-context";

// Report period is shared across the whole dashboard section so switching
// months on one page keeps the same month selected on the next
// (ARCHITECTURE.md §7.2). Periods are mocked for now — real data arrives
// from `report_periods` in Phase 2.
export function PeriodProvider({ children }: { children: ReactNode }) {
  const [selectedPeriod, setSelectedPeriod] = useState<ReportPeriod>(
    MOCK_REPORT_PERIODS[0]
  );

  return (
    <PeriodContext.Provider
      value={{
        periods: MOCK_REPORT_PERIODS,
        selectedPeriod,
        setSelectedPeriod,
      }}
    >
      {children}
    </PeriodContext.Provider>
  );
}
