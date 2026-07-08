import { useId } from "react";
import {
  Bar,
  BarChart,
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

export interface CategoryBarChartProps {
  title: string;
  description?: string;
  data: Array<{ label: string; value: number }>;
  /** One hue for the whole chart — category identity already comes from the axis label, so no rainbow-per-bar (dataviz skill anti-patterns). */
  color: string;
  /** Full-precision formatter for the tooltip, e.g. formatCurrency. */
  valueFormatter?: (value: number) => string;
  /** Compact formatter for Y-axis ticks — defaults to formatCompactNumber; never reuse the full valueFormatter here or long values clip. */
  tickFormatter?: (value: number) => string;
  height?: number;
  isLoading?: boolean;
  isError?: boolean;
  onRetry?: () => void;
}

// Generic single-metric-by-category bar chart — used for Sales by Department.
export function CategoryBarChart({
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
}: CategoryBarChartProps) {
  // useId (not a hardcoded string) so multiple charts on one page never
  // collide on the same <linearGradient> id and silently share one color.
  const gradientId = `bar-gradient-${useId().replace(/:/g, "")}`;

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
          <EmptyState title="No data yet" />
        ) : (
          <ResponsiveContainer
            width="100%"
            height={height}
            className="drop-shadow-lg"
          >
            <BarChart
              data={data}
              margin={{ top: 8, right: 8, left: 0, bottom: 16 }}
              barCategoryGap="35%"
            >
              <defs>
                <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={color} stopOpacity={1} />
                  <stop offset="100%" stopColor={color} stopOpacity={0.55} />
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
                interval={0}
                angle={-30}
                textAnchor="end"
                height={50}
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 12, fill: "var(--muted-foreground)" }}
                tickFormatter={tickFormatter}
                width={56}
              />
              <Tooltip
                cursor={{ fill: "var(--muted)" }}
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
              <Bar
                dataKey="value"
                fill={`url(#${gradientId})`}
                radius={[8, 8, 0, 0]}
                maxBarSize={32}
                isAnimationActive
                animationDuration={700}
                animationEasing="ease-out"
              />
            </BarChart>
          </ResponsiveContainer>
        )}
      </CardContent>
    </Card>
  );
}
