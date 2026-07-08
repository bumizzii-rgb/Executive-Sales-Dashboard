export interface ChartTooltipProps {
  active?: boolean;
  payload?: Array<{ value: number }>;
  label?: string;
  valueFormatter?: (value: number) => string;
  /** Optional identity dot color — omit for single-series charts where the title already names the series. */
  accentColor?: string;
}

// Shared custom tooltip for TrendLineChart/CategoryBarChart — value leads
// (Strong, high-contrast), label follows (secondary). See dataviz skill's
// interaction.md: "values lead, labels follow."
export function ChartTooltip({
  active,
  payload,
  label,
  valueFormatter,
  accentColor,
}: ChartTooltipProps) {
  if (!active || !payload || !payload.length) return null;
  const value = payload[0]?.value ?? 0;

  return (
    <div className="animate-fade-in bg-popover/95 text-popover-foreground min-w-28 rounded-xl border px-3.5 py-2.5 shadow-xl backdrop-blur-sm">
      <div className="flex items-center gap-1.5">
        {accentColor ? (
          <span
            aria-hidden="true"
            className="size-2 shrink-0 rounded-full"
            style={{ backgroundColor: accentColor }}
          />
        ) : null}
        <p className="text-muted-foreground text-xs">{label}</p>
      </div>
      <p className="mt-0.5 text-base font-semibold tabular-nums">
        {valueFormatter ? valueFormatter(value) : value}
      </p>
    </div>
  );
}
