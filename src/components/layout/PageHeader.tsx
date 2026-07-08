import type { ReactNode } from "react";

interface PageHeaderProps {
  title: string;
  description?: string;
  actions?: ReactNode;
}

export function PageHeader({ title, description, actions }: PageHeaderProps) {
  return (
    <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
      <div className="flex items-start gap-3">
        <span
          aria-hidden="true"
          className="mt-1 block h-7 w-1 shrink-0 rounded-full"
          style={{
            background:
              "linear-gradient(var(--page-accent, var(--primary)), var(--page-accent-2, var(--chart-5)))",
          }}
        />
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
          {description ? (
            <p className="text-muted-foreground mt-1 text-sm">{description}</p>
          ) : null}
        </div>
      </div>
      {actions ? (
        <div className="flex min-w-0 items-center gap-2">{actions}</div>
      ) : null}
    </div>
  );
}
