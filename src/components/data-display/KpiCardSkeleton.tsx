import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

// Matches KpiCard's real layout (icon + label row, value + trend row,
// footnote line) so swapping loading -> loaded never shifts the grid.
export function KpiCardSkeleton() {
  return (
    <Card>
      <CardHeader className="pb-2">
        <div className="flex items-center gap-3">
          <Skeleton className="size-16 shrink-0 rounded-full" />
          <Skeleton className="h-4 w-24" />
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-1.5">
        <div className="flex items-end justify-between gap-2">
          <Skeleton className="h-9 w-28" />
          <Skeleton className="h-6 w-14 rounded-full" />
        </div>
        <Skeleton className="h-3 w-20" />
      </CardContent>
    </Card>
  );
}
