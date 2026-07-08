import { useId, useState } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { Users, Building2, Crown, Percent } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { PageHeader } from "@/components/layout/PageHeader";
import { PageThemeScope } from "@/components/layout/PageThemeScope";
import { PeriodSelector } from "@/components/layout/PeriodSelector";
import { KpiCard } from "@/components/data-display/KpiCard";
import { DataTable } from "@/components/data-display/DataTable";
import { RankBadge } from "@/components/data-display/RankBadge";
import { ErrorState } from "@/components/data-display/ErrorState";
import { EmptyState } from "@/components/data-display/EmptyState";
import { ChartSkeleton } from "@/components/charts/ChartSkeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardAction,
  CardContent,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useTopCompanyCustomers } from "@/hooks/useCompanySales";
import type { CompanySalesRow } from "@/features/company-sales/types";
import { PAGE_THEMES } from "@/lib/pageThemes";
import {
  formatCompactNumber,
  formatCurrency,
  formatNumber,
  formatPercent2,
} from "@/utils/formatters";

const VISIBLE_ROW_COUNT = 10;
const CUSTOMERS_CHART_HEIGHT = 360;
const CUSTOMERS_CHART_COLOR = PAGE_THEMES.companyCustomers.colors[0];

function truncateCompanyName(name: string) {
  return name.length > 22 ? `${name.slice(0, 22)}…` : name;
}

interface TopCustomersTooltipProps {
  active?: boolean;
  payload?: Array<{ payload: CompanySalesRow }>;
}

// Same visual language as the shared ChartTooltip (bg-popover/95, rounded-xl
// border, shadow-xl, backdrop-blur-sm) but this chart's hover needs 5 fields
// at once (Company, Customers, Total Sale, Per Head, Sales %) rather than
// ChartTooltip's single label+value, so it's defined locally here instead of
// changing that shared component's contract.
function TopCustomersTooltip({ active, payload }: TopCustomersTooltipProps) {
  const row = payload?.[0]?.payload;
  if (!active || !row) return null;

  return (
    <div className="animate-fade-in bg-popover/95 text-popover-foreground min-w-48 rounded-xl border px-3.5 py-2.5 shadow-xl backdrop-blur-sm">
      <div className="flex items-center gap-1.5">
        <span
          aria-hidden="true"
          className="size-2 shrink-0 rounded-full"
          style={{ backgroundColor: CUSTOMERS_CHART_COLOR }}
        />
        <p className="text-sm font-semibold">{row.company}</p>
      </div>
      <dl className="mt-1.5 space-y-1 text-xs">
        <div className="flex items-center justify-between gap-4">
          <dt className="text-muted-foreground">Customers</dt>
          <dd className="font-semibold tabular-nums">
            {formatNumber(row.customers)}
          </dd>
        </div>
        <div className="flex items-center justify-between gap-4">
          <dt className="text-muted-foreground">Total Sale</dt>
          <dd className="font-semibold tabular-nums">
            {formatCurrency(row.total_sale)}
          </dd>
        </div>
        <div className="flex items-center justify-between gap-4">
          <dt className="text-muted-foreground">Per Head</dt>
          <dd className="font-semibold tabular-nums">
            {formatCurrency(row.per_head)}
          </dd>
        </div>
        <div className="flex items-center justify-between gap-4">
          <dt className="text-muted-foreground">Sales %</dt>
          <dd className="font-semibold tabular-nums">
            {formatPercent2(row.sales_pct)}
          </dd>
        </div>
      </dl>
    </div>
  );
}

// Same column formatting as Company Sales, plus Rank — see
// pages/CompanySales.tsx.
const topCustomerColumns: ColumnDef<CompanySalesRow, unknown>[] = [
  {
    accessorKey: "rank",
    header: "Rank",
    cell: ({ getValue }) => <RankBadge rank={getValue<number>()} />,
  },
  { accessorKey: "company", header: "Company" },
  {
    accessorKey: "customers",
    header: "Customers",
    cell: ({ getValue }) => formatNumber(getValue<number>()),
  },
  {
    accessorKey: "total_sale",
    header: "Total Sale",
    cell: ({ getValue }) => formatCurrency(getValue<number>()),
  },
  {
    accessorKey: "per_head",
    header: "Per Head",
    cell: ({ getValue }) => formatCurrency(getValue<number>()),
  },
  {
    accessorKey: "sales_pct",
    header: "Sales %",
    cell: ({ getValue }) => formatPercent2(getValue<number>()),
  },
];

// Total Customers / Total Companies / Top Company / Top Company Share — used
// to size the skeleton grid while topCompanyCustomers is still loading.
const KPI_CARD_COUNT = 4;

export default function CompanyCustomers() {
  const {
    data: topCompanyCustomers,
    isLoading: tableLoading,
    isError: tableError,
    refetch: refetchTable,
  } = useTopCompanyCustomers();
  const [isExpanded, setIsExpanded] = useState(false);
  const gradientId = `top-customers-bar-gradient-${useId().replace(/:/g, "")}`;
  // useTopCompanyCustomers() already sorts by customers desc — this only
  // takes the top 10 of that existing, already-loaded array, no new data or
  // calculation.
  const top10ByCustomers = topCompanyCustomers.slice(0, 10);

  // All 4 KPI cards below are derived from topCompanyCustomers — the same
  // already-loaded dataset the table/chart use — with no new API calls and
  // no invented figures: a sum, a count, the existing sort order's first
  // element, and one ratio of two real numbers already in that element.
  const totalCustomers = topCompanyCustomers.reduce(
    (sum, row) => sum + row.customers,
    0
  );
  const totalCompanies = topCompanyCustomers.length;
  // useTopCompanyCustomers() already sorts by customers desc, so the first
  // row is already the company with the highest Customers — no re-sort.
  const topCompany = topCompanyCustomers[0];
  const topCompanyShare =
    topCompany && totalCustomers > 0
      ? (topCompany.customers / totalCustomers) * 100
      : 0;

  return (
    <PageThemeScope theme="companyCustomers" className="space-y-6">
      <PageHeader
        title="Company Customers"
        description="New, returning, and churned customers"
        actions={<PeriodSelector />}
      />

      <Tabs defaultValue="overview">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="analysis">Analysis</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {tableLoading ? (
              Array.from({ length: KPI_CARD_COUNT }, (_, index) => (
                <KpiCard
                  key={index}
                  label=""
                  value=""
                  isLoading
                  revealDelayMs={index * 40}
                />
              ))
            ) : (
              <>
                <KpiCard
                  label="Total Customers"
                  value={formatNumber(totalCustomers)}
                  icon={Users}
                  gradient={PAGE_THEMES.companyCustomers.colors}
                  revealDelayMs={0}
                />
                <KpiCard
                  label="Total Companies"
                  value={formatNumber(totalCompanies)}
                  icon={Building2}
                  gradient={PAGE_THEMES.companyCustomers.colors}
                  revealDelayMs={40}
                />
                <KpiCard
                  label="Top Company"
                  value={topCompany ? topCompany.company : "—"}
                  footnote={
                    topCompany
                      ? `${formatNumber(topCompany.customers)} Customers`
                      : undefined
                  }
                  icon={Crown}
                  gradient={PAGE_THEMES.companyCustomers.colors}
                  revealDelayMs={80}
                />
                <KpiCard
                  label="Top Company Share"
                  value={formatPercent2(topCompanyShare)}
                  icon={Percent}
                  gradient={PAGE_THEMES.companyCustomers.colors}
                  revealDelayMs={120}
                />
              </>
            )}
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Top Company Customers</CardTitle>
              <CardDescription>
                Compare customer volume and sales performance by company.
              </CardDescription>
              {topCompanyCustomers.length > VISIBLE_ROW_COUNT ? (
                <CardAction>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setIsExpanded((expanded) => !expanded)}
                  >
                    {isExpanded
                      ? `Show Top ${VISIBLE_ROW_COUNT}`
                      : `View All (${topCompanyCustomers.length} Companies)`}
                  </Button>
                </CardAction>
              ) : null}
            </CardHeader>
            <CardContent>
              <DataTable
                columns={topCustomerColumns}
                data={topCompanyCustomers}
                searchable
                searchPlaceholder="Search company..."
                exportable
                initialSorting={[{ id: "customers", desc: true }]}
                emptyMessage="No customer data for this period."
                topN={VISIBLE_ROW_COUNT}
                expanded={isExpanded}
                onExpandedChange={setIsExpanded}
                isLoading={tableLoading}
                isError={tableError}
                onRetry={refetchTable}
              />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="analysis" className="space-y-6">
          {tableLoading ? (
            <ChartSkeleton height={CUSTOMERS_CHART_HEIGHT} />
          ) : (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Customer Trend</CardTitle>
                <p className="text-muted-foreground text-sm">
                  Top 10 companies by customers for the selected month
                </p>
              </CardHeader>
              <CardContent>
                {tableError ? (
                  <ErrorState onRetry={refetchTable} />
                ) : top10ByCustomers.length === 0 ? (
                  <EmptyState title="No data for this period." />
                ) : (
                  <ResponsiveContainer
                    width="100%"
                    height={CUSTOMERS_CHART_HEIGHT}
                    className="drop-shadow-lg"
                  >
                    <BarChart
                      data={top10ByCustomers}
                      layout="vertical"
                      margin={{ top: 8, right: 24, left: 0, bottom: 8 }}
                      barCategoryGap="25%"
                    >
                      <defs>
                        <linearGradient
                          id={gradientId}
                          x1="0"
                          y1="0"
                          x2="1"
                          y2="0"
                        >
                          <stop
                            offset="0%"
                            stopColor={CUSTOMERS_CHART_COLOR}
                            stopOpacity={0.55}
                          />
                          <stop
                            offset="100%"
                            stopColor={CUSTOMERS_CHART_COLOR}
                            stopOpacity={1}
                          />
                        </linearGradient>
                      </defs>
                      <CartesianGrid
                        horizontal={false}
                        stroke="var(--border)"
                        strokeWidth={1}
                      />
                      <XAxis
                        type="number"
                        dataKey="customers"
                        axisLine={false}
                        tickLine={false}
                        tick={{ fontSize: 12, fill: "var(--muted-foreground)" }}
                        tickFormatter={formatCompactNumber}
                      />
                      <YAxis
                        type="category"
                        dataKey="company"
                        axisLine={false}
                        tickLine={false}
                        tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                        width={160}
                        tickFormatter={truncateCompanyName}
                      />
                      <Tooltip
                        cursor={{ fill: "var(--muted)" }}
                        content={(props) => (
                          <TopCustomersTooltip
                            active={props.active}
                            payload={
                              props.payload as unknown as
                                Array<{ payload: CompanySalesRow }> | undefined
                            }
                          />
                        )}
                      />
                      <Bar
                        dataKey="customers"
                        fill={`url(#${gradientId})`}
                        radius={[0, 8, 8, 0]}
                        maxBarSize={28}
                        isAnimationActive
                        animationDuration={700}
                        animationEasing="ease-out"
                      />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>
    </PageThemeScope>
  );
}
