import type { CSSProperties, ReactNode } from "react";
import { PAGE_THEMES, type PageThemeName } from "@/lib/pageThemes";

interface PageThemeScopeProps {
  theme: PageThemeName;
  className?: string;
  children: ReactNode;
}

// Scopes a page's color identity to a handful of CSS custom properties that
// cascade down to every shared component rendered inside — Button, Input/
// Select focus glow, Table header/row-hover, PageHeader's accent, KpiCard
// gradients. Each component falls back to the global token (--primary,
// --ring, --muted, --accent) when a var isn't set, so nothing outside a
// themed page changes. This keeps one shared component set while giving
// each route its own identity, instead of prop-drilling a color through
// every Button/Input/Table call site.
export function PageThemeScope({
  theme,
  className,
  children,
}: PageThemeScopeProps) {
  const [primary, secondary] = PAGE_THEMES[theme].colors;

  const style = {
    "--page-accent": primary,
    "--page-accent-2": secondary,
    "--page-tint": `color-mix(in oklab, ${primary} 12%, var(--muted))`,
    "--page-row-hover": `color-mix(in oklab, ${primary} 10%, transparent)`,
    "--page-glow": `color-mix(in oklab, ${primary} 55%, transparent)`,
  } as CSSProperties;

  return (
    <div className={className} style={style}>
      {children}
    </div>
  );
}
