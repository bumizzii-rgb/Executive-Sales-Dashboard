import { ArrowDown, ArrowUp, Minus } from "lucide-react";
import { cn } from "@/lib/utils";

export interface TrendBadgeProps {
  direction: "up" | "down" | "flat";
  percent: number;
  /** Which direction counts as "good" for this metric — e.g. "down" for churn or returns. Defaults to "up". */
  positiveDirection?: "up" | "down";
  /** Decimal places for the percent label. Defaults to 1 (existing call sites); pages needing finer precision (e.g. Monthly KPI's 12.45%-style figures) can pass 2. */
  precision?: number;
}

// Trend is always icon + color + text — never color alone.
// UI_DESIGN_SYSTEM.md §7 (identity/status is never color-only). Color is
// driven by whether this metric's movement is good news, not by the raw
// direction — a falling churn rate is good, a falling revenue is not.
export function TrendBadge({
  direction,
  percent,
  positiveDirection = "up",
  precision = 1,
}: TrendBadgeProps) {
  const Icon =
    direction === "up" ? ArrowUp : direction === "down" ? ArrowDown : Minus;
  const label = `${direction === "up" ? "+" : direction === "down" ? "-" : ""}${Math.abs(percent).toFixed(precision)}%`;
  const isGood = direction === positiveDirection;

  return (
    <span
      className={cn(
        // Simple fade-in only — no slide, no pulse, no repeat.
        "animate-fade-in inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs font-semibold tabular-nums",
        direction === "flat"
          ? "bg-muted text-muted-foreground"
          : isGood
            ? "bg-status-good/15 text-status-good"
            : "bg-status-critical/15 text-status-critical"
      )}
    >
      <Icon className="size-3.5" aria-hidden="true" />
      {label}
    </span>
  );
}
