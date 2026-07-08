import { ChevronRight, Download } from "lucide-react";
import { Link } from "react-router-dom";
import { PageHeader } from "@/components/layout/PageHeader";
import { PageThemeScope } from "@/components/layout/PageThemeScope";
import { Section } from "@/components/layout/Section";
import { YearMonthSelector } from "@/components/layout/YearMonthSelector";
import { KpiCard } from "@/components/data-display/KpiCard";
import {
  CompanyRankList,
  type CompanyRankItem,
} from "@/components/data-display/CompanyRankList";
import { GoogleSheetsStatusCard } from "@/components/data-display/GoogleSheetsStatusCard";
import { ErrorState } from "@/components/data-display/ErrorState";
import { TrendLineChart } from "@/components/charts/TrendLineChart";
import { SalesByDepartmentCard } from "@/components/charts/SalesByDepartmentCard";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useMonthlyKpis } from "@/hooks/useMonthlyKPI";
import {
  useCompanySales,
  useTopCompanyCustomers,
} from "@/hooks/useCompanySales";
import { useCompanyReturns } from "@/hooks/useCompanyReturns";
import { useSheetsStatus } from "@/hooks/useSheetsStatus";
import {
  useBusTrend,
  useCustomerTrend,
  useRevenueTrend,
  useSalesByDepartment,
} from "@/hooks/useDashboard";
import {
  formatCompactCurrency,
  formatCurrency,
  formatDateTime,
  formatMetricValue,
  formatNumber,
  formatThb,
} from "@/utils/formatters";

function ViewAllLink({ to }: { to: string }) {
  return (
    <Link
      to={to}
      className="text-muted-foreground hover:text-foreground inline-flex items-center gap-0.5 text-xs font-medium transition-colors"
    >
      View All
      <ChevronRight className="size-3" aria-hidden="true" />
    </Link>
  );
}

// Number of Executive KPI cards once loaded (KPI_DISPLAY_META in
// useMonthlyKPI.ts) — used to size the skeleton grid while kpis is still [].
const KPI_CARD_COUNT = 9;

export default function Dashboard() {
  const {
    data: kpis,
    isLoading: kpisLoading,
    isError: kpisError,
    refetch: refetchKpis,
  } = useMonthlyKpis();
  const {
    data: revenueTrend,
    isLoading: revenueTrendLoading,
    isError: revenueTrendError,
    refetch: refetchRevenueTrend,
  } = useRevenueTrend();
  const {
    data: customerTrend,
    isLoading: customerTrendLoading,
    isError: customerTrendError,
    refetch: refetchCustomerTrend,
  } = useCustomerTrend();
  const {
    data: busTrend,
    isLoading: busTrendLoading,
    isError: busTrendError,
    refetch: refetchBusTrend,
  } = useBusTrend();
  const {
    data: departmentSales,
    isLoading: departmentSalesLoading,
    isError: departmentSalesError,
    refetch: refetchDepartmentSales,
  } = useSalesByDepartment();
  const { data: companySales } = useCompanySales();
  const { data: topCompanyCustomers } = useTopCompanyCustomers();
  const { data: companyReturns } = useCompanyReturns();
  const {
    data: sheetsStatus,
    isLoading: sheetsStatusLoading,
    isError: sheetsStatusError,
    refetch: refetchSheetsStatus,
  } = useSheetsStatus();

  // Each hook already sorts + ranks by its own key (total_sale / customers /
  // returns_value) — see the feature hooks.ts files — so this only trims to
  // the top 5 for the card, it never re-sorts.
  const topSales = companySales.slice(0, 5);
  const maxSalesValue = topSales[0]?.total_sale ?? 1;
  const topSalesItems: CompanyRankItem[] = topSales.map((row) => ({
    rank: row.rank,
    company: row.company,
    percent: (row.total_sale / maxSalesValue) * 100,
    headline: formatThb(row.total_sale),
    detailLines: [
      `👥 ${formatNumber(row.customers)} Customers`,
      `💰 ${formatThb(row.per_head)} / Head`,
    ],
  }));

  const topCustomers = topCompanyCustomers.slice(0, 5);
  const maxCustomersValue = topCustomers[0]?.customers ?? 1;
  const topCustomerItems: CompanyRankItem[] = topCustomers.map((row) => ({
    rank: row.rank,
    company: row.company,
    percent: (row.customers / maxCustomersValue) * 100,
    headline: `👥 ${formatNumber(row.customers)} Customers`,
    detailLines: [
      `💰 ${formatThb(row.total_sale)} Sales`,
      `💰 ${formatThb(row.per_head)} / Head`,
    ],
  }));

  const topReturns = companyReturns.slice(0, 5);
  const maxReturnsValue = topReturns[0]?.returns_value ?? 1;
  const topReturnItems: CompanyRankItem[] = topReturns.map((row) => ({
    rank: row.rank,
    company: row.company,
    percent: (row.returns_value / maxReturnsValue) * 100,
    headline: formatThb(row.returns_value),
    // return_rate_pct isn't tracked by the real Google Sheet source — omit
    // the detail line entirely rather than show a fabricated rate.
    detailLines:
      row.return_rate_pct !== undefined
        ? [`⚠️ ${formatMetricValue(row.return_rate_pct, "percent")} Return Rate`]
        : [],
  }));

  const lastUpdated =
    sheetsStatusLoading || sheetsStatusError ? null : sheetsStatus.lastSyncedAt;

  return (
    <PageThemeScope theme="dashboard" className="space-y-8">
      <PageHeader
        title="Dashboard Overview"
        description="Monthly performance summary"
        actions={
          <div className="flex flex-col items-end gap-2">
            {lastUpdated ? (
              <p className="text-muted-foreground text-xs">
                Last updated {formatDateTime(lastUpdated)}
              </p>
            ) : null}
            <div className="flex flex-wrap items-center justify-end gap-2">
              <YearMonthSelector />
              <Button
                variant="outline"
                disabled
                title="Export will be available once reporting data is live"
              >
                <Download className="size-4" />
                Export Report
              </Button>
            </div>
          </div>
        }
      />

      <Section title="Executive KPI">
        {kpisError ? (
          <ErrorState
            title="Couldn't load Executive KPI data"
            onRetry={refetchKpis}
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {kpisLoading
              ? Array.from({ length: KPI_CARD_COUNT }, (_, index) => (
                  <KpiCard
                    key={index}
                    label=""
                    value=""
                    isLoading
                    revealDelayMs={index * 40}
                  />
                ))
              : kpis.map((kpi, index) => (
                  <KpiCard
                    key={kpi.id}
                    label={kpi.kpi_label}
                    value={formatMetricValue(kpi.kpi_value, kpi.unit)}
                    numericValue={kpi.kpi_value}
                    format={(value) => formatMetricValue(value, kpi.unit)}
                    animate
                    trend={kpi.trend}
                    icon={kpi.icon}
                    gradient={kpi.gradient}
                    revealDelayMs={index * 40}
                  />
                ))}
          </div>
        )}
      </Section>

      <Section title="Trends">
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <TrendLineChart
            title="Revenue Trend"
            description="Total sales over the last 12 months"
            data={revenueTrend}
            color="var(--page-accent, var(--color-chart-1))"
            valueFormatter={formatCurrency}
            tickFormatter={formatCompactCurrency}
            isLoading={revenueTrendLoading}
            isError={revenueTrendError}
            onRetry={refetchRevenueTrend}
          />
          <TrendLineChart
            title="Customer Trend"
            description="Total customers over the last 12 months"
            data={customerTrend}
            color="var(--page-accent-2, var(--color-chart-2))"
            valueFormatter={formatNumber}
            isLoading={customerTrendLoading}
            isError={customerTrendError}
            onRetry={refetchCustomerTrend}
          />
          <TrendLineChart
            title="Bus Trend"
            description="Active bus count over the last 12 months"
            data={busTrend}
            color="var(--color-chart-5)"
            valueFormatter={formatNumber}
            isLoading={busTrendLoading}
            isError={busTrendError}
            onRetry={refetchBusTrend}
          />
          <SalesByDepartmentCard
            title="Sales by Department"
            description="Total sales for the selected month"
            data={departmentSales}
            isLoading={departmentSalesLoading}
            isError={departmentSalesError}
            onRetry={refetchDepartmentSales}
          />
        </div>
      </Section>

      <Section title="Executive Ranking">
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Top 5 Company Sales</CardTitle>
              <CardAction>
                <ViewAllLink to="/company-sales" />
              </CardAction>
            </CardHeader>
            <CardContent>
              <CompanyRankList
                items={topSalesItems}
                barGradient="linear-gradient(90deg, #7C3AED, #A855F7)"
              />
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                Top 5 Company Customers
              </CardTitle>
              <CardAction>
                <ViewAllLink to="/company-customers" />
              </CardAction>
            </CardHeader>
            <CardContent>
              <CompanyRankList
                items={topCustomerItems}
                barGradient="linear-gradient(90deg, #10B981, #22C55E)"
              />
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Top 5 Company Returns</CardTitle>
              <CardAction>
                <ViewAllLink to="/company-returns" />
              </CardAction>
            </CardHeader>
            <CardContent>
              <CompanyRankList
                items={topReturnItems}
                barGradient="linear-gradient(90deg, #EF4444, #F97316)"
              />
            </CardContent>
          </Card>
        </div>
      </Section>

      <Section title="Google Sheets Status">
        <GoogleSheetsStatusCard
          status={sheetsStatus}
          isLoading={sheetsStatusLoading}
          isError={sheetsStatusError}
          onRetry={refetchSheetsStatus}
        />
      </Section>
    </PageThemeScope>
  );
}
