import { fetchSheetsStatus } from "@/services/googleSheets/sheetsStatusService";
import type { SheetsStatus } from "@/features/sheets-status/types";
import { useGoogleSheetsQuery } from "./useGoogleSheetsQuery";

// Rendered only for the instant before the query settles (masked by the
// card's own Skeleton once wired) — deliberately not MOCK_SHEETS_STATUS's
// "Connected/Healthy" values, so a slow real endpoint never flashes a fake
// success state.
const LOADING_STATUS: SheetsStatus = {
  connectionStatus: "syncing",
  lastSyncedAt: new Date(0).toISOString(),
  connectedSheets: 0,
  rowsLoaded: 0,
  health: "Checking connection...",
};

export function useSheetsStatus() {
  return useGoogleSheetsQuery(
    ["sheetsStatus", "current"],
    () => fetchSheetsStatus(),
    LOADING_STATUS
  );
}
