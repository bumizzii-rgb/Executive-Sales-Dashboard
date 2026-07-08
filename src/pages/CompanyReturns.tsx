import { useState } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { Package, PackageX } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { PageThemeScope } from "@/components/layout/PageThemeScope";
import { PeriodSelector } from "@/components/layout/PeriodSelector";
import { DataTable } from "@/components/data-display/DataTable";
import { KpiCard } from "@/components/data-display/KpiCard";
import { RankBadge } from "@/components/data-display/RankBadge";
import { ChartPlaceholder } from "@/components/charts/ChartPlaceholder";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Card,
  CardHeader,
  CardTitle,
  CardAction,
  CardContent,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useCompanyReturns } from "@/hooks/useCompanyReturns";
import type { CompanyReturnRow } from "@/features/company-returns/types";
import { PAGE_THEMES } from "@/lib/pageThemes";
import { formatCurrency, formatNumber } from "@/utils/formatters";

const VISIBLE_ROW_COUNT = 10;

const columns: ColumnDef<CompanyReturnRow, unknown>[] = [
  {
    accessorKey: "rank",
    header: "Rank",
    cell: ({ getValue }) => <RankBadge rank={getValue<number>()} />,
  },
  { accessorKey: "company", header: "Company" },
  {
    accessorKey: "returns_units",
    header: "Return Units",
    // Not tracked by the real Google Sheet source (Company.Return.RawData
    // has no unit-count column) — render "—" rather than a fabricated
    // number.
    cell: ({ getValue }) => {
      const value = getValue<number | undefined>();
      return value === undefined ? "—" : formatNumber(value);
    },
  },
  {
    accessorKey: "returns_value",
    header: "Return Amount",
    cell: ({ getValue }) => formatCurrency(getValue<number>()),
  },
  {
    accessorKey: "return_rate_pct",
    header: "Return %",
    // Not tracked by the real Google Sheet source — see returns_units above.
    cell: ({ getValue }) => {
      const value = getValue<number | undefined>();
      return value === undefined ? "—" : `${value.toFixed(1)}%`;
    },
  },
];

export default function CompanyReturns() {
  const { data, isLoading, isError, refetch } = useCompanyReturns();
  const [isExpanded, setIsExpanded] = useState(false);
  const totalValue = data.reduce((sum, row) => sum + row.returns_value, 0);
  // returns_units isn't tracked by the real Google Sheet source — summing
  // absent values would misrepresent "unknown" as "zero returns", so the
  // total is only shown once at least one row actually has a real count.
  const rowsWithUnits = data.filter((row) => row.returns_units !== undefined);
  const totalUnits =
    rowsWithUnits.length > 0
      ? rowsWithUnits.reduce((sum, row) => sum + (row.returns_units ?? 0), 0)
      : undefined;

  return (
    <PageThemeScope theme="companyReturns" className="space-y-6">
      <PageHeader
        title="Company Returns"
        description="Returns volume and reasons"
        actions={<PeriodSelector />}
      />

      <Tabs defaultValue="overview">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="analysis">Analysis</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <KpiCard
              label="Total Returns Value"
              value={formatCurrency(totalValue)}
              icon={Package}
              gradient={PAGE_THEMES.companyReturns.colors}
              revealDelayMs={0}
              isLoading={isLoading}
            />
            <KpiCard
              label="Total Units Returned"
              value={totalUnits === undefined ? "—" : formatNumber(totalUnits)}
              icon={PackageX}
              gradient={PAGE_THEMES.companyReturns.colors}
              revealDelayMs={40}
              isLoading={isLoading}
            />
          </div>
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Companies</CardTitle>
              {data.length > VISIBLE_ROW_COUNT ? (
                <CardAction>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setIsExpanded((expanded) => !expanded)}
                  >
                    {isExpanded
                      ? `Show Top ${VISIBLE_ROW_COUNT}`
                      : `View All (${data.length} Companies)`}
                  </Button>
                </CardAction>
              ) : null}
            </CardHeader>
            <CardContent>
              <DataTable
                columns={columns}
                data={data}
                searchable
                searchPlaceholder="Search company..."
                initialSorting={[{ id: "returns_value", desc: true }]}
                topN={VISIBLE_ROW_COUNT}
                expanded={isExpanded}
                onExpandedChange={setIsExpanded}
                isLoading={isLoading}
                isError={isError}
                onRetry={refetch}
              />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="analysis" className="space-y-6">
          <ChartPlaceholder
            title="Returns Trend"
            description="Returns value across the last 12 published months"
          />
        </TabsContent>
      </Tabs>
    </PageThemeScope>
  );
}
