import { BarChart3 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface ChartPlaceholderProps {
  title: string;
  description?: string;
  height?: number;
}

// Placeholder only — real charts (Recharts) are wired in Phase 4 once
// aggregate data exists. See ROADMAP.md Phase 4.
export function ChartPlaceholder({
  title,
  description,
  height = 280,
}: ChartPlaceholderProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">{title}</CardTitle>
        {description ? (
          <p className="text-muted-foreground text-sm">{description}</p>
        ) : null}
      </CardHeader>
      <CardContent>
        <div
          className="text-muted-foreground flex flex-col items-center justify-center gap-2 rounded-md border border-dashed border-[var(--page-accent,var(--border))]/30"
          style={{ height }}
        >
          <BarChart3
            className="size-8"
            style={{ color: "var(--page-accent, var(--muted-foreground))" }}
            aria-hidden="true"
          />
          <p className="text-sm">Chart coming soon</p>
        </div>
      </CardContent>
    </Card>
  );
}
