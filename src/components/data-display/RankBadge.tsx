import { cn } from "@/lib/utils";

// Fixed medal colors for ranks 1–3, dark gray beyond — a placement
// convention (like a podium), not a themed/categorical color, so it's
// hardcoded rather than drawn from the chart palette and stays the same in
// both light and dark mode. Shared by CompanyRankList and every ranked
// DataTable column ("Rank").
const RANK_BADGE_STYLE: Record<number, { background: string; color: string }> =
  {
    1: { background: "#D4AF37", color: "#3F2D00" }, // gold
    2: { background: "#C0C0C0", color: "#1F2937" }, // silver
    3: { background: "#CD7F32", color: "#2B1400" }, // bronze
  };
const DEFAULT_RANK_BADGE_STYLE = { background: "#4B5563", color: "#FFFFFF" }; // rank 4+

export interface RankBadgeProps {
  rank: number;
  className?: string;
}

export function RankBadge({ rank, className }: RankBadgeProps) {
  const style = RANK_BADGE_STYLE[rank] ?? DEFAULT_RANK_BADGE_STYLE;
  return (
    <span
      className={cn(
        "inline-flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-bold",
        className
      )}
      style={style}
    >
      {rank}
    </span>
  );
}
