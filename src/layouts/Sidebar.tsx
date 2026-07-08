import { NavLink } from "react-router-dom";
import { cn } from "@/lib/utils";
import { APP_NAME, NAV_ITEMS } from "@/lib/constants";

interface SidebarProps {
  onNavigate?: () => void;
}

export function Sidebar({ onNavigate }: SidebarProps) {
  return (
    <div className="bg-background/70 flex h-full flex-col backdrop-blur-xl">
      <div className="flex h-16 shrink-0 items-center gap-2.5 border-b px-5">
        <span
          aria-hidden="true"
          className="flex size-8 shrink-0 items-center justify-center rounded-lg text-sm font-bold text-white shadow-sm"
          style={{
            background:
              "linear-gradient(135deg, var(--primary), var(--chart-5))",
          }}
        >
          E
        </span>
        <span className="truncate text-sm font-semibold">{APP_NAME}</span>
      </div>
      <nav className="flex-1 space-y-1.5 overflow-y-auto p-4">
        {NAV_ITEMS.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            end={item.path === "/"}
            onClick={onNavigate}
            className={({ isActive }) =>
              cn(
                "group relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-200 ease-out",
                isActive
                  ? "text-foreground"
                  : "text-muted-foreground hover:bg-accent/60 hover:text-foreground hover:translate-x-0.5"
              )
            }
          >
            {({ isActive }) => (
              <>
                <span
                  aria-hidden="true"
                  className={cn(
                    "absolute inset-0 rounded-lg transition-opacity duration-300 ease-out",
                    isActive ? "opacity-100" : "opacity-0"
                  )}
                  style={{
                    background: `linear-gradient(135deg, ${item.color}26, ${item.color}08)`,
                    boxShadow: `inset 2px 0 0 0 ${item.color}`,
                  }}
                />
                <span
                  className="relative flex size-8 shrink-0 items-center justify-center rounded-lg transition-all duration-200 ease-out group-hover:brightness-125"
                  style={{
                    backgroundColor: isActive
                      ? `${item.color}26`
                      : `${item.color}14`,
                    color: item.color,
                  }}
                >
                  <item.icon className="size-4" aria-hidden="true" />
                </span>
                <span className="relative truncate">{item.label}</span>
              </>
            )}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
