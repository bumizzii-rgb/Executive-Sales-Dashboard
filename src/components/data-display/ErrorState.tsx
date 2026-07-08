import { AlertTriangle, RotateCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export interface ErrorStateProps {
  title?: string;
  description?: string;
  /** Shows a Retry button when provided. */
  onRetry?: () => void;
  className?: string;
}

// Reusable "this failed to load" card — icon + message + optional Retry,
// swapped in wherever a data hook reports isError instead of a raw table/chart.
export function ErrorState({
  title = "Something went wrong",
  description = "We couldn't load this data. Please try again.",
  onRetry,
  className,
}: ErrorStateProps) {
  return (
    <div
      className={cn(
        "animate-fade-in flex flex-col items-center justify-center gap-3 py-12 text-center",
        className
      )}
    >
      <span className="bg-status-critical/10 text-status-critical flex size-12 items-center justify-center rounded-full">
        <AlertTriangle className="size-5" aria-hidden="true" />
      </span>
      <div>
        <p className="text-sm font-medium">{title}</p>
        <p className="text-muted-foreground text-sm">{description}</p>
      </div>
      {onRetry ? (
        <Button variant="outline" size="sm" onClick={onRetry}>
          <RotateCw className="size-4" aria-hidden="true" />
          Retry
        </Button>
      ) : null}
    </div>
  );
}
