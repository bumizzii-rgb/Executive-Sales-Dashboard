export type SheetsConnectionStatus = "connected" | "syncing" | "disconnected";

// Health/connection snapshot for the Google Sheets data source, shown on the
// Dashboard in place of the old file-import history — this project reads
// from Google Sheets, not uploaded workbooks.
export interface SheetsStatus {
  connectionStatus: SheetsConnectionStatus;
  /** ISO timestamp of the last successful sync — will come from the Apps Script sync API. */
  lastSyncedAt: string;
  /** Will come from the Apps Script sync API. */
  connectedSheets: number;
  /** Will come from the Apps Script sync API. */
  rowsLoaded: number;
  health: string;
}
