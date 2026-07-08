import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { TrendBadge } from "./TrendBadge";
import type { MonthComparisonRow } from "@/features/monthly-kpi/types";
import { formatThbByUnit } from "@/utils/formatters";

export interface MonthComparisonCardProps {
  rows: MonthComparisonRow[];
  previousLabel: string | null;
  currentLabel: string;
}

// Month-over-month comparison table below the Executive KPI cards — see
// useMonthComparison() for how rows are derived today and the seam for a
// real Google Sheets/Apps Script "previous period" read later.
export function MonthComparisonCard({
  rows,
  previousLabel,
  currentLabel,
}: MonthComparisonCardProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Month Comparison</CardTitle>
        <p className="text-muted-foreground text-sm">
          {previousLabel
            ? `${previousLabel} vs ${currentLabel}`
            : `Comparing against ${currentLabel}`}
        </p>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>KPI</TableHead>
              <TableHead className="text-right">Previous Month</TableHead>
              <TableHead className="text-right">Current Month</TableHead>
              <TableHead className="text-right">Change</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => (
              <TableRow key={row.key}>
                <TableCell className="font-medium">{row.label}</TableCell>
                <TableCell className="text-right tabular-nums">
                  {row.previousValue == null ? (
                    <span className="text-muted-foreground text-xs italic">
                      Not available yet
                    </span>
                  ) : (
                    formatThbByUnit(row.unit, row.previousValue)
                  )}
                </TableCell>
                <TableCell className="text-right font-semibold tabular-nums">
                  {formatThbByUnit(row.unit, row.currentValue)}
                </TableCell>
                <TableCell className="text-right">
                  {row.direction == null || row.changePercent == null ? (
                    <span className="text-muted-foreground text-xs">—</span>
                  ) : (
                    <span className="inline-flex justify-end">
                      <TrendBadge
                        direction={row.direction}
                        percent={row.changePercent}
                        positiveDirection={row.positiveDirection}
                        precision={2}
                      />
                    </span>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
