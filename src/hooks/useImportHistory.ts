import { fetchImportHistory } from "@/services/googleSheets/importService";
import type { ImportBatch } from "@/features/import/types";
import { useGoogleSheetsQuery } from "./useGoogleSheetsQuery";

const EMPTY_BATCHES: ImportBatch[] = [];

export function useImportHistory() {
  return useGoogleSheetsQuery(
    ["import", "history"],
    () => fetchImportHistory(),
    EMPTY_BATCHES
  );
}
