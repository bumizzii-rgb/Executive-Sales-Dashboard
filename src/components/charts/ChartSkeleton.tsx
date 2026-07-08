import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export interface ChartSkeletonProps {
  height?: number;
}

// Loading placeholder for TrendLineChart/SalesByDepartmentCard/
// CategoryBarChart — same Card shape (title + description + plot area) so
// swapping to the real chart never shifts layout.
export function ChartSkeleton({ height = 260 }: ChartSkeletonProps) {
  return (
    <Card>
      <CardHeader>
        <Skeleton className="h-5 w-36" />
        <Skeleton className="mt-1.5 h-4 w-52" />
      </CardHeader>
      <CardContent>
        <Skeleton className="w-full" style={{ height }} />
      </CardContent>
    </Card>
  );
}
