import { RankBadge } from "./RankBadge";
import { EmptyState } from "./EmptyState";

export interface CompanyRankItem {
  rank: number;
  company: string;
  /** 0–100, relative to the list's max value — pre-computed by the caller so this stays presentational. */
  percent: number;
  /** Bold line shown directly under the bar — the metric the list is sorted by. */
  headline: string;
  /** 0–2 supplementary lines shown below the headline, e.g. "👥 97 Customers". */
  detailLines?: string[];
}

export interface CompanyRankListProps {
  items: CompanyRankItem[];
  /** CSS `background` value for the magnitude bar, e.g. a gradient string. */
  barGradient: string;
  emptyMessage?: string;
}

// Compact "Top N" widget for the Executive Ranking cards — medal rank badge,
// company, a relative magnitude bar, and a headline metric with optional
// detail lines so Company Sales/Customers/Returns can each surface their
// own metrics from one shared layout.
export function CompanyRankList({
  items,
  barGradient,
  emptyMessage = "No data for this period.",
}: CompanyRankListProps) {
  if (!items.length) {
    return <EmptyState title={emptyMessage} className="py-6" />;
  }

  return (
    <ul className="space-y-5">
      {items.map((item) => {
        return (
          <li key={item.rank}>
            <div className="mb-2 flex items-center gap-3">
              <RankBadge rank={item.rank} className="text-sm" />
              <span className="min-w-0 flex-1 truncate text-base font-medium">
                {item.company}
              </span>
            </div>
            <div className="bg-muted ml-9 h-[9px] overflow-hidden rounded-full">
              <div
                className="h-full rounded-full transition-[width] duration-700 ease-out"
                style={{ width: `${item.percent}%`, background: barGradient }}
              />
            </div>
            <div className="mt-2 ml-9 space-y-1">
              <p className="text-base font-semibold tabular-nums">
                {item.headline}
              </p>
              {item.detailLines?.map((line) => (
                <p
                  key={line}
                  className="text-muted-foreground text-sm tabular-nums"
                >
                  {line}
                </p>
              ))}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
