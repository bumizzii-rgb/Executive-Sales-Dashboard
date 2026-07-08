import type { ColumnDef } from "@tanstack/react-table";
import { UploadCloud } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { PageThemeScope } from "@/components/layout/PageThemeScope";
import { Section } from "@/components/layout/Section";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { DataTable } from "@/components/data-display/DataTable";
import { StatusBadge } from "@/components/data-display/StatusBadge";
import { useImportHistory } from "@/hooks/useImportHistory";
import type { ImportBatch } from "@/features/import/types";
import { formatDateTime, formatNumber } from "@/utils/formatters";

const columns: ColumnDef<ImportBatch, unknown>[] = [
  { accessorKey: "file_name", header: "File" },
  { accessorKey: "target_month", header: "Month" },
  { accessorKey: "uploaded_by", header: "Uploaded By" },
  {
    accessorKey: "status",
    header: "Status",
    cell: ({ getValue }) => (
      <StatusBadge status={getValue<ImportBatch["status"]>()} />
    ),
  },
  {
    id: "rows",
    header: "Rows",
    cell: ({ row }) =>
      `${formatNumber(row.original.success_count)} / ${formatNumber(row.original.row_count)}`,
  },
  {
    accessorKey: "created_at",
    header: "Imported",
    cell: ({ getValue }) => formatDateTime(getValue<string>()),
  },
];

export default function Import() {
  const { data: history, isLoading, isError, refetch } = useImportHistory();

  return (
    <PageThemeScope theme="import" className="space-y-8">
      <PageHeader
        title="Import Monthly Excel"
        description="Upload the monthly report workbook to populate this month's dashboard"
      />

      <Section>
        <Card>
          <CardContent className="flex flex-col items-center justify-center gap-3 border-2 border-dashed py-12 text-center">
            <UploadCloud
              className="size-10"
              style={{ color: "var(--page-accent, var(--muted-foreground))" }}
              aria-hidden="true"
            />
            <div>
              <p className="font-medium">
                Drag and drop your monthly report here
              </p>
              <p className="text-muted-foreground text-sm">
                Supports .xlsx and .csv, up to 10 MB
              </p>
            </div>
            <Button disabled>Select File</Button>
            <p className="text-muted-foreground text-xs">
              Import will be available once the Core Data Layer (Phase 2) is
              complete.
            </p>
          </CardContent>
        </Card>
      </Section>

      <Section
        title="Import History"
        description="Audit trail of previous uploads"
      >
        <DataTable
          columns={columns}
          data={history}
          pageSize={5}
          isLoading={isLoading}
          isError={isError}
          onRetry={refetch}
        />
      </Section>
    </PageThemeScope>
  );
}
