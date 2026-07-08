import { useId } from "react";
import type { ColumnDef } from "@tanstack/react-table";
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
import { DataTable } from "@/components/data-display/DataTable";
import { RankBadge } from "@/components/data-display/RankBadge";
import { ChartSkeleton } from "@/components/charts/ChartSkeleton";
import { EmptyState } from "@/components/data-display/EmptyState";
import { ErrorState } from "@/components/data-display/ErrorState";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useTopProducts } from "@/hooks/useProducts";
import type { TopProduct } from "@/features/products/types";
import { PAGE_THEMES } from "@/lib/pageThemes";
import {
  formatCompactCurrency,
  formatCurrency,
  formatNumber,
  formatPercent2,
} from "@/utils/formatters";

const TOP_PRODUCTS_CHART_HEIGHT = 360;
const TOP_PRODUCTS_CHART_COLOR = PAGE_THEMES.products.colors[0];

function truncateProductName(name: string) {
  return name.length > 22 ? `${name.slice(0, 22)}…` : name;
}

interface TopProductsTooltipProps {
  active?: boolean;
  payload?: Array<{ payload: TopProduct }>;
}

// Same visual language as the shared ChartTooltip (bg-popover/95, rounded-xl
// border, shadow-xl, backdrop-blur-sm) but this chart's hover needs 5 fields
// at once (Product Code, Product Name, Total Sale, Units Sold, Sales %)
// rather than ChartTooltip's single label+value, so it's defined locally
// here instead of changing that shared component's contract.
function TopProductsTooltip({ active, payload }: TopProductsTooltipProps) {
  const row = payload?.[0]?.payload;
  if (!active || !row) return null;

  return (
    <div className="animate-fade-in bg-popover/95 text-popover-foreground min-w-48 rounded-xl border px-3.5 py-2.5 shadow-xl backdrop-blur-sm">
      <div className="flex items-center gap-1.5">
        <span
          aria-hidden="true"
          className="size-2 shrink-0 rounded-full"
          style={{ backgroundColor: TOP_PRODUCTS_CHART_COLOR }}
        />
        <p className="text-sm font-semibold">{row.product_name}</p>
      </div>
      <dl className="mt-1.5 space-y-1 text-xs">
        <div className="flex items-center justify-between gap-4">
          <dt className="text-muted-foreground">Product Code</dt>
          <dd className="font-semibold tabular-nums">{row.product_code}</dd>
        </div>
        <div className="flex items-center justify-between gap-4">
          <dt className="text-muted-foreground">Total Sale</dt>
          <dd className="font-semibold tabular-nums">
            {formatCurrency(row.total_sale)}
          </dd>
        </div>
        <div className="flex items-center justify-between gap-4">
          <dt className="text-muted-foreground">Units Sold</dt>
          <dd className="font-semibold tabular-nums">
            {formatNumber(row.units_sold)}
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

const topProductColumns: ColumnDef<TopProduct, unknown>[] = [
  {
    accessorKey: "rank",
    header: "Rank",
    cell: ({ getValue }) => <RankBadge rank={getValue<number>()} />,
  },
  { accessorKey: "product_code", header: "Product Code" },
  { accessorKey: "product_name", header: "Product Name" },
  {
    accessorKey: "units_sold",
    header: "Units Sold",
    cell: ({ getValue }) => formatNumber(getValue<number>()),
  },
  {
    accessorKey: "total_sale",
    header: "Total Sale",
    cell: ({ getValue }) => formatCurrency(getValue<number>()),
  },
  {
    accessorKey: "sales_pct",
    header: "Sales %",
    cell: ({ getValue }) => formatPercent2(getValue<number>()),
  },
];

export default function Products() {
  const {
    data: topProducts,
    isLoading,
    isError,
    refetch,
  } = useTopProducts();
  const gradientId = `top-products-bar-gradient-${useId().replace(/:/g, "")}`;
  // useTopProducts() already sorts by total_sale desc — this only takes the
  // top 10 of that existing, already-loaded array, no new data or calculation.
  const top10ByTotalSale = topProducts.slice(0, 10);

  return (
    <PageThemeScope theme="products" className="space-y-6">
      <PageHeader
        title="Products"
        description="Product performance for the selected month"
        actions={<PeriodSelector />}
      />

      <Tabs defaultValue="summary">
        <TabsList>
          <TabsTrigger value="summary">Product Summary</TabsTrigger>
          <TabsTrigger value="top-products">Top Products</TabsTrigger>
        </TabsList>

        <TabsContent value="summary" className="space-y-6">
          <DataTable
            columns={topProductColumns}
            data={topProducts}
            searchable
            searchPlaceholder="Search product..."
            initialSorting={[{ id: "total_sale", desc: true }]}
            topN={10}
            itemLabel="Products"
            isLoading={isLoading}
            isError={isError}
            onRetry={refetch}
          />
        </TabsContent>

        <TabsContent value="top-products" className="space-y-6">
          {isLoading ? (
            <ChartSkeleton height={TOP_PRODUCTS_CHART_HEIGHT} />
          ) : (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">
                  Top Products by Revenue
                </CardTitle>
                <p className="text-muted-foreground text-sm">
                  Ranked view of the report&apos;s curated top products
                </p>
              </CardHeader>
              <CardContent>
                {isError ? (
                  <ErrorState onRetry={refetch} />
                ) : top10ByTotalSale.length === 0 ? (
                  <EmptyState title="No data for this period." />
                ) : (
                  <ResponsiveContainer
                    width="100%"
                    height={TOP_PRODUCTS_CHART_HEIGHT}
                    className="drop-shadow-lg"
                  >
                    <BarChart
                      data={top10ByTotalSale}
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
                            stopColor={TOP_PRODUCTS_CHART_COLOR}
                            stopOpacity={0.55}
                          />
                          <stop
                            offset="100%"
                            stopColor={TOP_PRODUCTS_CHART_COLOR}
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
                        dataKey="total_sale"
                        axisLine={false}
                        tickLine={false}
                        tick={{ fontSize: 12, fill: "var(--muted-foreground)" }}
                        tickFormatter={formatCompactCurrency}
                      />
                      <YAxis
                        type="category"
                        dataKey="product_name"
                        axisLine={false}
                        tickLine={false}
                        tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                        width={160}
                        tickFormatter={truncateProductName}
                      />
                      <Tooltip
                        cursor={{ fill: "var(--muted)" }}
                        content={(props) => (
                          <TopProductsTooltip
                            active={props.active}
                            payload={
                              props.payload as unknown as
                                Array<{ payload: TopProduct }> | undefined
                            }
                          />
                        )}
                      />
                      <Bar
                        dataKey="total_sale"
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
          <DataTable
            columns={topProductColumns}
            data={topProducts}
            searchable
            searchPlaceholder="Search product..."
            initialSorting={[{ id: "total_sale", desc: true }]}
            topN={10}
            itemLabel="Products"
            isLoading={isLoading}
            isError={isError}
            onRetry={refetch}
          />
        </TabsContent>
      </Tabs>
    </PageThemeScope>
  );
}
