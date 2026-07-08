import type { ImportStatus } from "@/components/data-display/StatusBadge";

// Mirrors `import_batches` in DATABASE_SCHEMA.md §4.5.
export interface ImportBatch {
  id: string;
  file_name: string;
  target_month: string;
  uploaded_by: string;
  status: ImportStatus;
  row_count: number;
  success_count: number;
  error_count: number;
  created_at: string;
}
