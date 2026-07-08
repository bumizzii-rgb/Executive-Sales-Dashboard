import type { ElementType, ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface RevealProps {
  children: ReactNode;
  /** Stagger delay in ms — pass `index * 40` when rendering a grid/list so items cascade in. */
  delayMs?: number;
  className?: string;
  as?: ElementType;
}

// Shared entrance animation (fade + slide up, 350ms) for anything that
// should animate in on load — KPI card grids, one-off sections, etc.
// Singular cards (charts, ranking cards, status cards) get the same
// animation for free via the shared Card component instead of this wrapper;
// use Reveal where a per-item stagger delay is needed. Respects
// prefers-reduced-motion via the global override in index.css.
export function Reveal({
  children,
  delayMs = 0,
  className,
  as: Tag = "div",
}: RevealProps) {
  return (
    <Tag
      className={cn("animate-fade-slide-up", className)}
      style={{ animationDelay: `${delayMs}ms` }}
    >
      {children}
    </Tag>
  );
}
