import { useEffect } from "react";
import {
  CheckCircle2,
  RefreshCw,
  XCircle,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { showToast } from "@/components/ui/toaster";
import { ErrorState } from "./ErrorState";
import { cn } from "@/lib/utils";
import type {
  SheetsConnectionStatus,
  SheetsStatus,
} from "@/features/sheets-status/types";
import { formatNumber } from "@/utils/formatters";

// Module-level (not component state) so revisiting the Dashboard later in
// the same session doesn't re-show the toast — it should announce a sync
// once, not nag on every navigation back to this page.
let hasAnnouncedSync = false;

export interface GoogleSheetsStatusCardProps {
  status: SheetsStatus;
  /** Shows a skeleton in place of the stat grid — none of today's hooks ever set this (all mock data resolves synchronously), but it's here for when a real fetch is wired in. */
  isLoading?: boolean;
  /** Shows a professional error card with an optional Retry button instead of the stat grid. */
  isError?: boolean;
  onRetry?: () => void;
}

// Matches the real 4-stat grid layout so swapping loading -> loaded never
// shifts the card.
function StatGridSkeleton() {
  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
      {Array.from({ length: 4 }, (_, i) => (
        <div key={i} className="space-y-2">
          <Skeleton className="h-4 w-20" />
          <Skeleton className="h-6 w-16" />
        </div>
      ))}
    </div>
  );
}

interface ConnectionConfig {
  label: string;
  icon: LucideIcon;
  /** [from, to] hex stops for the status chip's gradient — decorative only (paired with textClass for the actual accessible label), so it can use vivid mid-tone hues without a contrast check. */
  gradient: [string, string];
  /** Text color for the label itself — a separate, contrast-checked color rather than reusing the (decorative) gradient hex directly. */
  textClass: string;
  spin?: boolean;
}

// Status is always icon + color + label, never color alone —
// UI_DESIGN_SYSTEM.md §2.5 / same convention as StatusBadge.
const CONNECTION_CONFIG: Record<SheetsConnectionStatus, ConnectionConfig> = {
  connected: {
    label: "Connected",
    icon: CheckCircle2,
    gradient: ["#10B981", "#22C55E"],
    textClass: "text-status-good",
  },
  syncing: {
    label: "Syncing",
    icon: RefreshCw,
    gradient: ["#F59E0B", "#F97316"],
    textClass: "text-orange-700 dark:text-orange-400",
    spin: true,
  },
  disconnected: {
    label: "Disconnected",
    icon: XCircle,
    gradient: ["#EF4444", "#DC2626"],
    textClass: "text-status-critical",
  },
};

function formatSyncDate(iso: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(iso));
}

function formatSyncTime(iso: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).format(new Date(iso));
}

// Connection health snapshot for the Google Sheets data source — replaces
// the old file-import history card now that reports are read from Sheets
// rather than uploaded workbooks.
export function GoogleSheetsStatusCard({
  status,
  isLoading = false,
  isError = false,
  onRetry,
}: GoogleSheetsStatusCardProps) {
  const config = CONNECTION_CONFIG[status.connectionStatus];

  // Deliberately mount-only: reacts to whatever `status.connectionStatus`
  // is the first time this card renders, not to later prop changes — a
  // sync-succeeded toast should announce once, not replay on re-render.
  // Skipped while loading/errored so a still-resolving (or failed) fetch
  // never fires a false "synchronized" toast off the placeholder status.
  useEffect(() => {
    if (
      !isLoading &&
      !isError &&
      !hasAnnouncedSync &&
      status.connectionStatus === "connected"
    ) {
      hasAnnouncedSync = true;
      showToast("Data synchronized successfully");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle className="text-base">Google Sheets</CardTitle>
          <div
            className="flex items-center gap-2 rounded-full py-1 pr-3 pl-1"
            style={{ background: `${config.gradient[0]}14` }}
          >
            <span
              className="flex size-7 shrink-0 items-center justify-center rounded-full shadow-sm"
              style={{
                background: `linear-gradient(135deg, ${config.gradient[0]}, ${config.gradient[1]})`,
                boxShadow: `0 2px 12px -3px ${config.gradient[1]}b3`,
              }}
            >
              <config.icon
                className={cn(
                  "size-4 text-white",
                  config.spin && "animate-spin"
                )}
                aria-hidden="true"
              />
            </span>
            <span className={cn("text-sm font-semibold", config.textClass)}>
              {config.label}
            </span>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <StatGridSkeleton />
        ) : isError ? (
          <ErrorState onRetry={onRetry} />
        ) : (
          <>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <div>
                <p className="text-muted-foreground text-sm font-medium">
                  Last Sync
                </p>
                <p className="text-sm font-semibold">
                  {formatSyncDate(status.lastSyncedAt)}
                </p>
                <p className="text-muted-foreground text-sm tabular-nums">
                  {formatSyncTime(status.lastSyncedAt)}
                </p>
              </div>
              <div>
                <p className="text-muted-foreground text-sm font-medium">
                  Connected Sheets
                </p>
                <p className="text-2xl font-semibold tabular-nums">
                  {status.connectedSheets}
                </p>
              </div>
              <div>
                <p className="text-muted-foreground text-sm font-medium">
                  Rows Loaded
                </p>
                <p className="text-2xl font-semibold tabular-nums">
                  {formatNumber(status.rowsLoaded)}
                </p>
              </div>
              <div>
                <p className="text-muted-foreground text-sm font-medium">
                  Status
                </p>
                <p className="text-sm font-semibold">{status.health}</p>
              </div>
            </div>
            <Button
              variant="outline"
              disabled
              className="mt-4"
              title="Manual refresh will be available once the Apps Script sync API is connected"
            >
              <RefreshCw className="size-4" aria-hidden="true" />
              Refresh Now
            </Button>
          </>
        )}
      </CardContent>
    </Card>
  );
}
