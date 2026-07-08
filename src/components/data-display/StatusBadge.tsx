import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export type ImportStatus =
  "pending" | "processing" | "completed" | "failed" | "partial";

const STATUS_LABEL: Record<ImportStatus, string> = {
  pending: "Pending",
  processing: "Processing",
  completed: "Completed",
  failed: "Failed",
  partial: "Partial",
};

// Status colors are reserved and always paired with a label, never color
// alone. UI_DESIGN_SYSTEM.md §2.5.
const STATUS_CLASS: Record<ImportStatus, string> = {
  pending: "bg-muted text-muted-foreground",
  processing: "bg-secondary text-secondary-foreground",
  completed: "bg-status-good/15 text-status-good",
  failed: "bg-status-critical/15 text-status-critical",
  partial: "bg-status-warning/20 text-status-warning",
};

export function StatusBadge({ status }: { status: ImportStatus }) {
  return (
    <Badge
      variant="outline"
      className={cn("border-transparent font-medium", STATUS_CLASS[status])}
    >
      {STATUS_LABEL[status]}
    </Badge>
  );
}
