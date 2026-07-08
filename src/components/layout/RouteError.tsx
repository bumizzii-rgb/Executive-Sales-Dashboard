import { isRouteErrorResponse, useRouteError } from "react-router-dom";
import { Button } from "@/components/ui/button";

// Per AI_RULES.md §3 — every route is wrapped so a rendering error in one
// section doesn't take down the whole app shell.
export function RouteError() {
  const error = useRouteError();
  const message = isRouteErrorResponse(error)
    ? `${error.status} ${error.statusText}`
    : error instanceof Error
      ? error.message
      : "Something went wrong.";

  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center gap-3 text-center">
      <h2 className="text-lg font-semibold">This page couldn't load</h2>
      <p className="text-muted-foreground max-w-sm text-sm">{message}</p>
      <Button onClick={() => window.location.assign("/")}>
        Back to Dashboard
      </Button>
    </div>
  );
}
