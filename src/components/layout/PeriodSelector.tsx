import { Calendar } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { usePeriodSelector } from "@/hooks/usePeriodSelector";

export function PeriodSelector() {
  const { periods, selectedPeriod, setSelectedPeriod } = usePeriodSelector();

  return (
    <Select
      value={selectedPeriod.value}
      onValueChange={(value) => {
        const period = periods.find((p) => p.value === value);
        if (period) setSelectedPeriod(period);
      }}
    >
      <SelectTrigger className="w-[180px]" aria-label="Select report period">
        <Calendar className="size-4" />
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {periods.map((period) => (
          <SelectItem key={period.value} value={period.value}>
            {period.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
