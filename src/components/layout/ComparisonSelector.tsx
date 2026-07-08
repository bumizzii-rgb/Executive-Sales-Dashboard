import { GitCompare } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

// Only "Previous Month" is wired up today. The other modes are visible but
// disabled — scaffolding for Same Month Last Year (YoY), YTD, and Target vs
// Actual so this selector (and the Month Comparison table it drives) don't
// need a layout change when those land.
export function ComparisonSelector() {
  return (
    <Select defaultValue="previous-month">
      <SelectTrigger className="w-[210px]" aria-label="Comparison mode">
        <GitCompare className="size-4" />
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="previous-month">Previous Month</SelectItem>
        <SelectItem value="same-month-last-year" disabled>
          Same Month Last Year
        </SelectItem>
        <SelectItem value="ytd" disabled>
          YTD
        </SelectItem>
        <SelectItem value="target" disabled>
          Target
        </SelectItem>
      </SelectContent>
    </Select>
  );
}
