import type { SheetsStatus } from "./types";

// Mock data for UI scaffolding only — replaced by the Apps Script sync API
// (lastSyncedAt, connectedSheets, rowsLoaded) once it's wired up.
export const MOCK_SHEETS_STATUS: SheetsStatus = {
  connectionStatus: "connected",
  lastSyncedAt: "2026-07-03T21:15:08Z",
  connectedSheets: 7,
  rowsLoaded: 5824,
  health: "Healthy",
};
