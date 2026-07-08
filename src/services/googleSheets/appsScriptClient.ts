// The ONLY file in this app allowed to fetch the Google Apps Script Web
// App. Every service in this folder calls `callAppsScript` — never
// `fetch()` directly, and never the Google Sheets API from the browser.
// Swapping Google Sheets for a SQL-backed API later means changing this
// file's implementation (and each service's endpoint strings), not the
// hooks or pages built on top of it.

export class AppsScriptApiError extends Error {
  readonly cause?: unknown;

  constructor(message: string, cause?: unknown) {
    super(message);
    this.name = "AppsScriptApiError";
    this.cause = cause;
  }
}

interface AppsScriptEnvelope<T> {
  data: T;
  error?: string;
}

const APPS_SCRIPT_URL = import.meta.env.VITE_APPS_SCRIPT_URL;
console.log("Apps Script URL =", APPS_SCRIPT_URL);
console.log("Configured =", Boolean(APPS_SCRIPT_URL));

/** True once a real Apps Script Web App URL is configured — services use this to decide between the live call and the dev-only mock fallback. */
export const isAppsScriptConfigured = Boolean(APPS_SCRIPT_URL);

/**
 * Calls one endpoint of the Apps Script Web App, e.g.
 * `callAppsScript<TrendPoint[]>("dashboard/revenueTrend", { period })`.
 *
 * Expects the Apps Script `doGet` to respond with `{ data: T }` on success
 * or `{ data: null, error: "message" }` on failure — a thin, stable
 * contract so the endpoint's internal implementation (which sheet, which
 * range, which transform) can change freely without touching this client.
 */
export async function callAppsScript<T>(
  endpoint: string,
  params: Record<string, string> = {}
): Promise<T> {
  if (!APPS_SCRIPT_URL) {
    throw new AppsScriptApiError(
      `Apps Script is not configured — set VITE_APPS_SCRIPT_URL to call "${endpoint}".`
    );
  }

  const url = new URL(APPS_SCRIPT_URL);
  url.searchParams.set("endpoint", endpoint);
  for (const [key, value] of Object.entries(params)) {
    url.searchParams.set(key, value);
  }

  let response: Response;
  try {
    response = await fetch(url.toString(), { method: "GET" });
  } catch (cause) {
    throw new AppsScriptApiError(
      `Network error calling Apps Script endpoint "${endpoint}".`,
      cause
    );
  }

  if (!response.ok) {
    throw new AppsScriptApiError(
      `Apps Script endpoint "${endpoint}" returned ${response.status} ${response.statusText}.`
    );
  }

  const body = (await response.json()) as AppsScriptEnvelope<T>;
  if (body.error) {
    throw new AppsScriptApiError(body.error);
  }
  return body.data;
}

// Dev-only convenience: simulated network latency so the loading skeletons
// this app already ships are visibly exercised instead of resolving
// instantly. Only used by the mock fallback below — real Apps Script calls
// have their own real latency.
const MOCK_LATENCY_MS = 500;

/**
 * Wraps a service function's live `callAppsScript` call: runs it for real
 * once `VITE_APPS_SCRIPT_URL` is set, otherwise resolves to `mockValue`
 * after a short simulated delay. Every service function should go through
 * this so mock vs. live is a single, consistent switch, not a per-service
 * decision.
 */
export async function withMockFallback<T>(
  liveCall: () => Promise<T>,
  mockValue: T
): Promise<T> {
  if (!isAppsScriptConfigured) {
    await new Promise((resolve) => setTimeout(resolve, MOCK_LATENCY_MS));
    return mockValue;
  }
  return liveCall();
}
