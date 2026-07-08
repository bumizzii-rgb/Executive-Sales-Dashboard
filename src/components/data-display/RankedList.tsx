export interface RankedListItem {
  rank: number;
  label: string;
  value: string;
  /** 0–100, relative to the list's max value — pre-computed by the caller so this stays presentational. */
  percent: number;
}

export interface RankedListProps {
  items: RankedListItem[];
  /** CSS color (e.g. "var(--color-chart-1)") for the magnitude bar. */
  accentColor: string;
  emptyMessage?: string;
}

// Compact "Top N" widget — rank badge, label, value, and a relative
// magnitude bar. Props-only, no data fetching — see COMPONENT_GUIDELINES.md §2.
export function RankedList({
  items,
  accentColor,
  emptyMessage = "No data for this period.",
}: RankedListProps) {
  if (!items.length) {
    return <p className="text-muted-foreground text-sm">{emptyMessage}</p>;
  }

  return (
    <ul className="space-y-4">
      {items.map((item) => (
        <li key={item.rank}>
          <div className="mb-1.5 flex items-center gap-3">
            <span className="bg-muted text-muted-foreground flex size-5 shrink-0 items-center justify-center rounded-full text-xs font-semibold">
              {item.rank}
            </span>
            <span className="min-w-0 flex-1 truncate text-sm font-medium">
              {item.label}
            </span>
            <span className="text-sm font-semibold tabular-nums">
              {item.value}
            </span>
          </div>
          <div className="bg-muted ml-8 h-1.5 overflow-hidden rounded-full">
            <div
              className="h-full rounded-full"
              style={{
                width: `${item.percent}%`,
                backgroundColor: accentColor,
              }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}
