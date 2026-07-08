import type { ImportBatch } from "./types";

// Mock data for UI scaffolding only — replaced by real reads in Phase 3.
export const MOCK_IMPORT_HISTORY: ImportBatch[] = [
  {
    id: "b1",
    file_name: "2026-06-monthly-report.xlsx",
    target_month: "June 2026",
    uploaded_by: "j.moreno@company.com",
    status: "completed",
    row_count: 186,
    success_count: 186,
    error_count: 0,
    created_at: "2026-07-01T14:22:00Z",
  },
  {
    id: "b2",
    file_name: "2026-05-monthly-report.xlsx",
    target_month: "May 2026",
    uploaded_by: "j.moreno@company.com",
    status: "partial",
    row_count: 179,
    success_count: 174,
    error_count: 5,
    created_at: "2026-06-02T09:10:00Z",
  },
  {
    id: "b3",
    file_name: "2026-04-monthly-report.xlsx",
    target_month: "April 2026",
    uploaded_by: "a.chen@company.com",
    status: "completed",
    row_count: 191,
    success_count: 191,
    error_count: 0,
    created_at: "2026-05-01T11:47:00Z",
  },
  {
    id: "b4",
    file_name: "2026-03-monthly-report-v2.xlsx",
    target_month: "March 2026",
    uploaded_by: "a.chen@company.com",
    status: "failed",
    row_count: 0,
    success_count: 0,
    error_count: 1,
    created_at: "2026-04-01T16:05:00Z",
  },
];
