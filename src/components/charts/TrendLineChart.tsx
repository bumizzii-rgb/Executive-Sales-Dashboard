import { useId } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ChartTooltip } from "./ChartTooltip";
import { ChartSkeleton } from "./ChartSkeleton";
import { EmptyState } from "@/components/data-display/EmptyState";
import { ErrorState } from "@/components/data-display/ErrorState";
import { formatCompactNumber } from "@/utils/formatters";

export interface TrendLineChartProps {
  title: string;
  description?: string;
  data: Array<{ label: string; value: number }>;
  /** CSS color, e.g. "var(--color-chart-1)" — single series, so no legend (dataviz skill marks-and-anatomy.md). */
  color: string;
  /** Full-precision formatter for the tooltip, e.g. formatCurrency. */
  valueFormatter?: (value: number) => string;
  /** Compact formatter for Y-axis ticks (e.g. "$1.4M") — defaults to formatCompactNumber. Axis space is narrow; never reuse the full valueFormatter here or long values clip. */
  tickFormatter?: (value: number) => string;
  height?: number;
  /** Shows a ChartSkeleton instead — none of today's hooks ever set this (all mock data resolves synchronously), but it's here for when a real fetch is wired in. */
  isLoading?: boolean;
  /** Shows a professional error card with an optional Retry button instead of the chart. */
  isError?: boolean;
  onRetry?: () => void;
}

// Generic single-series monthly trend chart — reused for Revenue Trend,
// Customer Trend, Bus Trend. Real Recharts render (not a placeholder); mark
// specs and interaction per the dataviz skill.
export function TrendLineChart({
  title,
  description,
  data,
  color,
  valueFormatter,
  tickFormatter = formatCompactNumber,
  height = 260,
  isLoading = false,
  isError = false,
  onRetry,
}: TrendLineChartProps) {
  // useId (not a hardcoded string) so multiple charts on one page never
  // collide on the same <linearGradient> id and silently share one color.
  const gradientId = `trend-gradient-${useId().replace(/:/g, "")}`;

  if (isLoading) {
    return <ChartSkeleton height={height} />;
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">{title}</CardTitle>
        {description ? (
          <p className="text-muted-foreground text-sm">{description}</p>
        ) : null}
      </CardHeader>
      <CardContent>
        {isError ? (
          <ErrorState onRetry={onRetry} />
        ) : data.length === 0 ? (
          <EmptyState title="No trend data yet" />
        ) : (
          <ResponsiveContainer width="100%" height={height}>
            <AreaChart
              data={data}
              margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
            >
              <defs>
                <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={color} stopOpacity={0.4} />
                  <stop offset="100%" stopColor={color} stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid
                vertical={false}
                stroke="var(--border)"
                strokeWidth={1}
              />
              <XAxis
                dataKey="label"
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 12, fill: "var(--muted-foreground)" }}
                interval="preserveStartEnd"
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 12, fill: "var(--muted-foreground)" }}
                tickFormatter={tickFormatter}
                width={56}
              />
              <Tooltip
                cursor={{
                  stroke: color,
                  strokeWidth: 1,
                  strokeDasharray: "4 4",
                }}
                content={(props) => (
                  <ChartTooltip
                    active={props.active}
                    payload={
                      props.payload as unknown as
                        Array<{ value: number }> | undefined
                    }
                    label={props.label as string | undefined}
                    valueFormatter={valueFormatter}
                    accentColor={color}
                  />
                )}
              />
              <Area
                type="monotone"
                dataKey="value"
                stroke={color}
                strokeWidth={3}
                strokeLinecap="round"
                strokeLinejoin="round"
                fill={`url(#${gradientId})`}
                dot={{
                  r: 3,
                  fill: color,
                  stroke: "var(--card)",
                  strokeWidth: 2,
                }}
                activeDot={{
                  r: 7,
                  strokeWidth: 2,
                  stroke: "var(--card)",
                  fill: color,
                }}
                isAnimationActive
                animationDuration={900}
                animationEasing="ease-out"
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </CardContent>
    </Card>
  );
}
