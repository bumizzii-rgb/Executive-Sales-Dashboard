import { useMemo } from "react";
import {
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Sector,
  Tooltip,
} from "recharts";
import type { PieSectorShapeProps } from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ChartSkeleton } from "./ChartSkeleton";
import { EmptyState } from "@/components/data-display/EmptyState";
import { ErrorState } from "@/components/data-display/ErrorState";
import type { DepartmentSales } from "@/features/dashboard/types";
import {
  formatCompactCurrency,
  formatCurrency,
  formatNumber,
  formatPercent2,
} from "@/utils/formatters";

export interface SalesByDepartmentCardProps {
  title: string;
  description?: string;
  data: DepartmentSales[];
  isLoading?: boolean;
  isError?: boolean;
  onRetry?: () => void;
}

// Fixed categorical order (dataviz skill: color follows the entity, never its
// rank) — assigned once from the source array's order, then looked up by
// label so re-sorting for display never repaints a department's color.
const SLICE_COLORS = [
  "var(--color-chart-1)",
  "var(--color-chart-2)",
  "var(--color-chart-3)",
  "var(--color-chart-4)",
  "var(--color-chart-5)",
  "var(--color-chart-6)",
];

interface DepartmentTooltipProps {
  active?: boolean;
  payload?: Array<{ payload: DepartmentSales }>;
  total: number;
}

function DepartmentTooltip({ active, payload, total }: DepartmentTooltipProps) {
  const row = payload?.[0]?.payload;
  if (!active || !row) return null;
  const percent = total > 0 ? (row.value / total) * 100 : 0;

  return (
    <div className="animate-fade-in bg-popover text-popover-foreground min-w-40 rounded-md border px-3 py-2 shadow-sm">
      <p className="text-sm font-semibold">{row.label}</p>
      <dl className="mt-1 space-y-0.5 text-xs">
        <div className="flex items-center justify-between gap-4">
          <dt className="text-muted-foreground">Sales</dt>
          <dd className="font-semibold tabular-nums">
            {formatCurrency(row.value)}
          </dd>
        </div>
        <div className="flex items-center justify-between gap-4">
          <dt className="text-muted-foreground">Units Sold</dt>
          <dd className="font-semibold tabular-nums">
            {formatNumber(row.units)}
          </dd>
        </div>
        <div className="flex items-center justify-between gap-4">
          <dt className="text-muted-foreground">Percentage</dt>
          <dd className="font-semibold tabular-nums">
            {formatPercent2(percent)}
          </dd>
        </div>
      </dl>
    </div>
  );
}

interface PercentLabelProps {
  cx?: number;
  cy?: number;
  midAngle?: number;
  innerRadius?: number;
  outerRadius?: number;
  percent?: number;
}

// Direct percentage labels at each slice's mid-radius — skipped below 6% so
// thin slices don't clutter with overlapping text.
function renderPercentLabel({
  cx,
  cy,
  midAngle,
  innerRadius,
  outerRadius,
  percent,
}: PercentLabelProps) {
  if (
    percent == null ||
    percent < 0.06 ||
    cx == null ||
    cy == null ||
    midAngle == null ||
    innerRadius == null ||
    outerRadius == null
  ) {
    return null;
  }
  const RADIAN = Math.PI / 180;
  const radius = innerRadius + (outerRadius - innerRadius) / 2;
  const x = cx + radius * Math.cos(-midAngle * RADIAN);
  const y = cy + radius * Math.sin(-midAngle * RADIAN);

  return (
    <text
      x={x}
      y={y}
      fill="#fff"
      stroke="rgba(0,0,0,0.35)"
      strokeWidth={3}
      paintOrder="stroke"
      textAnchor="middle"
      dominantBaseline="central"
      fontSize={11}
      fontWeight={700}
      pointerEvents="none"
    >
      {`${Math.round(percent * 100)}%`}
    </text>
  );
}

// Expands the hovered slice by 8px via the shape prop's `isActive` flag —
// Recharts 3's replacement for the deprecated activeShape API.
function renderSlice(props: PieSectorShapeProps) {
  const {
    cx,
    cy,
    innerRadius,
    outerRadius,
    startAngle,
    endAngle,
    cornerRadius,
    fill,
    stroke,
    strokeWidth,
    isActive,
  } = props;

  return (
    <Sector
      cx={cx}
      cy={cy}
      innerRadius={innerRadius}
      outerRadius={isActive ? outerRadius + 8 : outerRadius}
      startAngle={startAngle}
      endAngle={endAngle}
      cornerRadius={cornerRadius}
      fill={fill}
      stroke={stroke}
      strokeWidth={strokeWidth}
    />
  );
}

// Donut replacement for the former CategoryBarChart-based "Sales by
// Department" card — center total, hover-expand slice, and a compact
// sales/units/% table sorted to match the chart's visual ranking.
export function SalesByDepartmentCard({
  title,
  description,
  data,
  isLoading = false,
  isError = false,
  onRetry,
}: SalesByDepartmentCardProps) {
  const colorByLabel = useMemo(() => {
    const map = new Map<string, string>();
    data.forEach((row, i) =>
      map.set(row.label, SLICE_COLORS[i % SLICE_COLORS.length])
    );
    return map;
  }, [data]);

  const total = useMemo(
    () => data.reduce((sum, row) => sum + row.value, 0),
    [data]
  );

  const sorted = useMemo(
    () => [...data].sort((a, b) => b.value - a.value),
    [data]
  );

  if (isLoading) {
    return <ChartSkeleton height={288} />;
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">{title}</CardTitle>
        {description ? (
          <p className="text-muted-foreground text-sm">{description}</p>
        ) : null}
      </CardHeader>
      <CardContent className="@container">
        {isError ? (
          <ErrorState onRetry={onRetry} />
        ) : data.length === 0 ? (
          <EmptyState title="No department sales yet" />
        ) : (
          /* Row-vs-stacked is driven by this card's own rendered width (container
            query), not the viewport — the card can be much narrower than the
            viewport when it sits in a multi-column grid, and a viewport
            breakpoint would flip to a row layout the card has no room for. */
          <div className="flex flex-col gap-6 @xl:flex-row @xl:items-center">
            <div className="relative mx-auto aspect-square w-full max-w-72 shrink-0 drop-shadow-xl @xl:max-w-56 @3xl:max-w-72">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={sorted}
                    dataKey="value"
                    nameKey="label"
                    cx="50%"
                    cy="50%"
                    innerRadius="58%"
                    outerRadius="92%"
                    paddingAngle={2}
                    cornerRadius={4}
                    stroke="var(--card)"
                    strokeWidth={2}
                    isAnimationActive
                    animationDuration={700}
                    animationEasing="ease-out"
                    shape={renderSlice}
                    label={renderPercentLabel}
                    labelLine={false}
                  >
                    {sorted.map((row) => (
                      <Cell
                        key={row.label}
                        fill={colorByLabel.get(row.label)}
                      />
                    ))}
                  </Pie>
                  <Tooltip content={<DepartmentTooltip total={total} />} />
                </PieChart>
              </ResponsiveContainer>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-muted-foreground text-xs font-medium tracking-wide uppercase">
                  Total Sales
                </span>
                <span className="text-2xl font-bold tabular-nums">
                  {formatCompactCurrency(total)}
                </span>
              </div>
            </div>

            <div className="min-w-0 flex-1">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="h-8 px-2 text-xs">
                      Department
                    </TableHead>
                    <TableHead className="h-8 px-2 text-right text-xs">
                      Sales
                    </TableHead>
                    <TableHead className="h-8 px-2 text-right text-xs">
                      Units
                    </TableHead>
                    <TableHead className="h-8 px-2 text-right text-xs">
                      %
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {sorted.map((row) => {
                    const percent = total > 0 ? (row.value / total) * 100 : 0;
                    return (
                      <TableRow key={row.label}>
                        <TableCell className="px-2 py-1.5 text-xs">
                          <span className="flex items-center gap-1.5">
                            <span
                              aria-hidden
                              className="size-2 shrink-0 rounded-full"
                              style={{
                                backgroundColor: colorByLabel.get(row.label),
                              }}
                            />
                            {row.label}
                          </span>
                        </TableCell>
                        <TableCell className="px-2 py-1.5 text-right text-xs tabular-nums">
                          {formatCurrency(row.value)}
                        </TableCell>
                        <TableCell className="px-2 py-1.5 text-right text-xs tabular-nums">
                          {formatNumber(row.units)}
                        </TableCell>
                        <TableCell className="px-2 py-1.5 text-right text-xs tabular-nums">
                          {formatPercent2(percent)}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
