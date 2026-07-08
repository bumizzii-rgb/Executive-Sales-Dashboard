import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { TrendBadge, type TrendBadgeProps } from "./TrendBadge";
import { KpiCardSkeleton } from "./KpiCardSkeleton";
import { AnimatedNumber } from "@/components/animation/AnimatedNumber";

export interface KpiCardProps {
  label: string;
  /** Pre-formatted fallback — always required (used as-is when numericValue/format are omitted). */
  value: string;
  /** Raw number to count up from 0 on first render — pair with `format` and `animate` to actually animate; omit for a static value (e.g. a "—" placeholder). */
  numericValue?: number;
  /** Formats `numericValue` at every animation frame — must match how `value` was formatted. */
  format?: (value: number) => string;
  /** Opt-in to the count-up animation — only the Dashboard's Executive KPI grid sets this; every other page renders `value` immediately with no counting. Defaults to false. */
  animate?: boolean;
  trend?: TrendBadgeProps;
  icon?: LucideIcon;
  /** [from, to] hex stops for a gradient icon badge — omit to fall back to the flat monochrome badge. */
  gradient?: [string, string];
  /** Small caption below the value/trend row, e.g. "vs June 2026" or a data-availability note. */
  footnote?: ReactNode;
  /** Entrance-animation stagger delay in ms — pass `index * 40` when rendering a KPI grid. */
  revealDelayMs?: number;
  isLoading?: boolean;
}

// Props-only, no data fetching — see COMPONENT_GUIDELINES.md §2.
// `icon` is optional so existing call sites without one are unaffected.
export function KpiCard({
  label,
  value,
  numericValue,
  format,
  animate = false,
  trend,
  icon: Icon,
  gradient,
  footnote,
  revealDelayMs = 0,
  isLoading,
}: KpiCardProps) {
  if (isLoading) {
    return <KpiCardSkeleton />;
  }

  return (
    <Card
      className="group hover:scale-[1.02]"
      style={{ animationDelay: `${revealDelayMs}ms` }}
    >
      <CardHeader className="pb-2">
        <div className="flex min-w-0 items-center gap-3">
          {Icon ? (
            gradient ? (
              <span
                className="relative flex size-16 shrink-0 items-center justify-center rounded-full border border-white/25 shadow-lg backdrop-blur-sm transition-all duration-300 ease-out group-hover:scale-110 group-hover:brightness-110"
                style={{
                  background: `linear-gradient(135deg, ${gradient[0]}, ${gradient[1]})`,
                  boxShadow: `0 4px 24px -6px ${gradient[1]}99`,
                }}
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 rounded-full"
                  style={{
                    background:
                      "radial-gradient(circle at 32% 28%, rgba(255,255,255,0.45), transparent 60%)",
                  }}
                />
                <Icon
                  className="relative size-10 text-white"
                  aria-hidden="true"
                  strokeWidth={1.75}
                />
              </span>
            ) : (
              <span className="bg-primary/10 text-primary flex size-7 shrink-0 items-center justify-center rounded-md">
                <Icon className="size-4" aria-hidden="true" />
              </span>
            )
          ) : null}
          <p className="text-muted-foreground truncate text-sm font-medium">
            {label}
          </p>
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-1.5">
        <div className="flex items-end justify-between gap-2">
          <p className="text-3xl font-semibold tabular-nums">
            {animate && numericValue != null && format ? (
              <AnimatedNumber value={numericValue} format={format} />
            ) : (
              value
            )}
          </p>
          {trend ? <TrendBadge {...trend} /> : null}
        </div>
        {footnote ? (
          <p className="text-muted-foreground text-xs">{footnote}</p>
        ) : null}
      </CardContent>
    </Card>
  );
}
