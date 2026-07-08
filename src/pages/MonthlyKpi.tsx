import { Wallet } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { PageThemeScope } from "@/components/layout/PageThemeScope";
import { PeriodSelector } from "@/components/layout/PeriodSelector";
import { ComparisonSelector } from "@/components/layout/ComparisonSelector";
import { Section } from "@/components/layout/Section";
import { KpiCard } from "@/components/data-display/KpiCard";
import { MonthComparisonCard } from "@/components/data-display/MonthComparisonCard";
import { MonthlyInsightsCard } from "@/components/data-display/MonthlyInsightsCard";
import { ErrorState } from "@/components/data-display/ErrorState";
import { TrendLineChart } from "@/components/charts/TrendLineChart";
import {
  getPerHeadValue,
  useMonthComparison,
  useMonthlyKpis,
} from "@/hooks/useMonthlyKPI";
import type { MonthlyKpi as MonthlyKpiRow } from "@/features/monthly-kpi/types";
import { useCustomerTrend, useRevenueTrend } from "@/hooks/useDashboard";
import { usePeriodSelector } from "@/hooks/usePeriodSelector";
import type { ReportPeriod } from "@/app/providers/period-context";
import { PAGE_THEMES } from "@/lib/pageThemes";
import {
  formatCompactThb,
  formatNumber,
  formatThbByUnit,
} from "@/utils/formatters";

// Row 1: Total Sales, Customers, Bills, Units Sold — Row 2 is built
// explicitly below since "Per Head" isn't one of the stored KPIs (see
// getPerHeadValue). Bus Count and Return Units exist in the shared KPI set
// (Dashboard still shows all 9) but aren't part of this page's 8-card layout.
const ROW_1_KEYS = ["total_sales", "customers", "bills", "units_sold"];

function getPreviousPeriodLabel(
  periods: ReportPeriod[],
  selected: ReportPeriod
): string | null {
  const index = periods.findIndex((period) => period.value === selected.value);
  const previous = index >= 0 ? periods[index + 1] : undefined;
  return previous?.label ?? null;
}

// Row 1 (4) + Average Sale/Bill + Per Head + Return Amount + Return % once
// loaded — used to size the skeleton grid while kpis is still [].
const MONTHLY_KPI_CARD_COUNT = 8;

export default function MonthlyKpi() {
  const {
    data: kpis,
    isLoading: kpisLoading,
    isError: kpisError,
    refetch: refetchKpis,
  } = useMonthlyKpis();
  const { data: comparisonRows } = useMonthComparison();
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
  const { periods, selectedPeriod } = usePeriodSelector();

  const previousLabel = getPreviousPeriodLabel(periods, selectedPeriod);
  const compareFootnote = previousLabel
    ? `vs ${previousLabel}`
    : "No prior-month data yet";
  const theme = PAGE_THEMES.monthlyKpi.colors;

  const row1 = ROW_1_KEYS.map((key) =>
    kpis.find((kpi) => kpi.kpi_key === key)
  ).filter((kpi): kpi is MonthlyKpiRow => kpi != null);
  const avgSaleKpi = kpis.find((kpi) => kpi.kpi_key === "avg_sale_per_bill");
  const returnAmountKpi = kpis.find((kpi) => kpi.kpi_key === "return_amount");
  const returnPctKpi = kpis.find((kpi) => kpi.kpi_key === "return_pct");
  const perHeadValue = getPerHeadValue(kpis);

  return (
    <PageThemeScope theme="monthlyKpi" className="space-y-8">
      <PageHeader
        title="Monthly KPI"
        description="Headline metrics for the selected month"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <PeriodSelector />
            <ComparisonSelector />
          </div>
        }
      />

      <Section title="Executive KPI">
        {kpisError ? (
          <ErrorState
            title="Couldn't load Executive KPI data"
            onRetry={refetchKpis}
          />
        ) : kpisLoading ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: MONTHLY_KPI_CARD_COUNT }, (_, index) => (
              <KpiCard
                key={index}
                label=""
                value=""
                isLoading
                revealDelayMs={index * 40}
              />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {row1.map((kpi, index) => (
              <KpiCard
                key={kpi.id}
                label={kpi.kpi_label}
                value={formatThbByUnit(kpi.unit, kpi.kpi_value)}
                trend={kpi.trend}
                icon={kpi.icon}
                gradient={theme}
                footnote={compareFootnote}
                revealDelayMs={index * 40}
              />
            ))}

            {avgSaleKpi ? (
              <KpiCard
                label={avgSaleKpi.kpi_label}
                value={formatThbByUnit(avgSaleKpi.unit, avgSaleKpi.kpi_value)}
                trend={avgSaleKpi.trend}
                icon={avgSaleKpi.icon}
                gradient={theme}
                footnote={compareFootnote}
                revealDelayMs={160}
              />
            ) : null}

            <KpiCard
              label="Per Head"
              value={
                perHeadValue != null
                  ? formatThbByUnit("currency", perHeadValue)
                  : "—"
              }
              icon={Wallet}
              gradient={theme}
              footnote="Comparison data not available yet"
              revealDelayMs={200}
            />

            {returnAmountKpi ? (
              <KpiCard
                label={returnAmountKpi.kpi_label}
                value={formatThbByUnit(
                  returnAmountKpi.unit,
                  returnAmountKpi.kpi_value
                )}
                trend={returnAmountKpi.trend}
                icon={returnAmountKpi.icon}
                gradient={theme}
                footnote={compareFootnote}
                revealDelayMs={240}
              />
            ) : null}

            {returnPctKpi ? (
              <KpiCard
                label={returnPctKpi.kpi_label}
                value={formatThbByUnit(
                  returnPctKpi.unit,
                  returnPctKpi.kpi_value
                )}
                trend={returnPctKpi.trend}
                icon={returnPctKpi.icon}
                gradient={theme}
                footnote={compareFootnote}
                revealDelayMs={280}
              />
            ) : null}
          </div>
        )}
      </Section>

      <Section title="Month Comparison">
        <MonthComparisonCard
          rows={comparisonRows}
          previousLabel={previousLabel}
          currentLabel={selectedPeriod.label}
        />
      </Section>

      <Section title="Trend Analysis">
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <TrendLineChart
            title="Revenue Trend"
            description="Total sales over the last 12 months"
            data={revenueTrend}
            color="var(--page-accent, var(--color-chart-5))"
            valueFormatter={(value) => formatThbByUnit("currency", value)}
            tickFormatter={formatCompactThb}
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
        </div>
      </Section>

      <Section title="Monthly Insights">
        <MonthlyInsightsCard />
      </Section>
    </PageThemeScope>
  );
}
