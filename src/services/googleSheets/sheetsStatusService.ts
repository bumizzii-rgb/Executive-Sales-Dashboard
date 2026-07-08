import { callAppsScript, withMockFallback } from "./appsScriptClient";
import { MOCK_SHEETS_STATUS } from "@/features/sheets-status/mockData";
import type { SheetsStatus } from "@/features/sheets-status/types";

export function fetchSheetsStatus(): Promise<SheetsStatus> {
  return withMockFallback(
    () => callAppsScript<SheetsStatus>("sheetsStatus/current"),
    MOCK_SHEETS_STATUS
  );
}
