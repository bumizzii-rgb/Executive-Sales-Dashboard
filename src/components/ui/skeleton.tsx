import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

export type SkeletonProps = ComponentProps<"div">;

// Base shimmer block for loading placeholders — no spinners, per the
// Animation & Loading System brief. Compose into KpiCardSkeleton,
// ChartSkeleton, TableSkeleton, etc. rather than hand-rolling `animate-pulse`
// divs at each call site.
export function Skeleton({ className, ...props }: SkeletonProps) {
  return (
    <div
      data-slot="skeleton"
      className={cn("animate-shimmer rounded-md", className)}
      {...props}
    />
  );
}
