import { Link } from "react-router-dom";
import { ChevronRight, type LucideIcon } from "lucide-react";
import { Card } from "@/components/ui/card";

export interface LinkCardProps {
  label: string;
  description: string;
  path: string;
  icon: LucideIcon;
}

export function LinkCard({
  label,
  description,
  path,
  icon: Icon,
}: LinkCardProps) {
  return (
    <Link to={path}>
      <Card className="hover:bg-accent flex flex-row items-center gap-3 p-4 transition-colors">
        <div className="bg-primary/10 text-primary flex size-9 shrink-0 items-center justify-center rounded-md">
          <Icon className="size-4" aria-hidden="true" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium">{label}</p>
          <p className="text-muted-foreground truncate text-xs">
            {description}
          </p>
        </div>
        <ChevronRight
          className="text-muted-foreground size-4 shrink-0"
          aria-hidden="true"
        />
      </Card>
    </Link>
  );
}
