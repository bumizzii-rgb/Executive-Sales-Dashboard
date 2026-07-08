import { useContext } from "react";
import { PeriodContext } from "@/app/providers/period-context";

export function usePeriodSelector() {
  const context = useContext(PeriodContext);
  if (!context) {
    throw new Error("usePeriodSelector must be used within a PeriodProvider");
  }
  return context;
}
