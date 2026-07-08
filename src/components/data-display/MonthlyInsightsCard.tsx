import { Sparkles } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

// Placeholder copy only — these will be generated from Google Sheets data
// once the Apps Script sync is wired up. Not computed from any KPI here on
// purpose, so nothing on this card implies a real reading yet.
const PLACEHOLDER_INSIGHTS: string[] = [
  "Sales increased compared to last month.",
  "Customer count increased.",
  "Return Rate decreased.",
  "Jewelry generated the highest revenue.",
  "DX achieved the highest sales.",
];

export function MonthlyInsightsCard() {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Monthly Insights</CardTitle>
        <p className="text-muted-foreground text-sm">
          Auto-generated highlights — coming soon from Google Sheets.
        </p>
      </CardHeader>
      <CardContent>
        <ul className="space-y-3">
          {PLACEHOLDER_INSIGHTS.map((insight) => (
            <li key={insight} className="flex items-start gap-2.5 text-sm">
              <Sparkles
                className="mt-0.5 size-4 shrink-0"
                style={{ color: "var(--page-accent, var(--primary))" }}
                aria-hidden="true"
              />
              <span>{insight}</span>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
