import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { usePeriodSelector } from "@/hooks/usePeriodSelector";

// Dashboard-Overview-specific split of the shared PeriodProvider state into
// separate Year/Month controls — other pages keep the single PeriodSelector.
// Both read/write the same selectedPeriod, so switching here still keeps
// every page in sync per ARCHITECTURE.md §7.2.
export function YearMonthSelector() {
  const { periods, selectedPeriod, setSelectedPeriod } = usePeriodSelector();

  const currentYear = selectedPeriod.value.slice(0, 4);
  const currentMonth = selectedPeriod.value.slice(5, 7);

  const years = [...new Set(periods.map((p) => p.value.slice(0, 4)))].sort(
    (a, b) => b.localeCompare(a)
  );

  const monthsInYear = periods
    .filter((p) => p.value.startsWith(currentYear))
    .sort((a, b) => a.value.localeCompare(b.value));

  function handleYearChange(year: string) {
    const candidates = periods.filter((p) => p.value.startsWith(year));
    const sameMonth = candidates.find(
      (p) => p.value.slice(5, 7) === currentMonth
    );
    const latestInYear = candidates[candidates.length - 1];
    const next = sameMonth ?? latestInYear;
    if (next) setSelectedPeriod(next);
  }

  function handleMonthChange(value: string) {
    const period = periods.find((p) => p.value === value);
    if (period) setSelectedPeriod(period);
  }

  return (
    <div className="flex items-center gap-2">
      <Select value={selectedPeriod.value} onValueChange={handleMonthChange}>
        <SelectTrigger className="w-[130px]" aria-label="Select month">
          <SelectValue>{selectedPeriod.label.split(" ")[0]}</SelectValue>
        </SelectTrigger>
        <SelectContent>
          {monthsInYear.map((period) => (
            <SelectItem key={period.value} value={period.value}>
              {period.label.split(" ")[0]}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select value={currentYear} onValueChange={handleYearChange}>
        <SelectTrigger className="w-[90px]" aria-label="Select year">
          <SelectValue>{currentYear}</SelectValue>
        </SelectTrigger>
        <SelectContent>
          {years.map((year) => (
            <SelectItem key={year} value={year}>
              {year}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
