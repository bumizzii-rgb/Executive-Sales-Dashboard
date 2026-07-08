import { callAppsScript, withMockFallback } from "./appsScriptClient";
import { MOCK_IMPORT_HISTORY } from "@/features/import/mockData";
import type { ImportBatch } from "@/features/import/types";

export function fetchImportHistory(): Promise<ImportBatch[]> {
  return withMockFallback(
    () => callAppsScript<ImportBatch[]>("import/history"),
    MOCK_IMPORT_HISTORY
  );
}
