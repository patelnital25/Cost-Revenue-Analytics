import { useMemo } from 'react';
import { useFilters } from '../state/FilterContext';
import { filterExpenses, monthsInRange, monthMatrix, groupSum, sum, Point } from '../lib/aggregate';
import type { ExpenseRecord } from '../types';
import { ChartCard, Grid, ReportHeader, EmptyState, KpiCard } from '../components/ui';
import { ColumnSeriesView, BarView, PieView } from '../components/charts/Charts';
import { SeriesTable } from '../components/ReportBits';
import { fmtCurrency } from '../lib/format';

type DimKey = 'department' | 'region' | 'product' | 'category';

function pointsBy(exp: ExpenseRecord[], key: DimKey): Point[] {
  const m = groupSum(exp, (e) => e[key], (e) => e.amountActual);
  return [...m].map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);
}

function CostByDimension({
  title, question, dimKey, dimLabel, excludeShared = false, stacked = true,
}: {
  title: string; question: string; dimKey: DimKey; dimLabel: string; excludeShared?: boolean; stacked?: boolean;
}) {
  const { filters } = useFilters();
  const { exp, months, matrix, series, points, total } = useMemo(() => {
    let exp = filterExpenses(filters);
    if (excludeShared) exp = exp.filter((e) => e[dimKey] !== 'Shared/Corporate');
    const months = monthsInRange(filters);
    const { rows, series } = monthMatrix(exp, (e) => e[dimKey], (e) => e.amountActual, months);
    const points = pointsBy(exp, dimKey);
    return { exp, months, matrix: rows, series, points, total: sum(exp, (e) => e.amountActual) };
  }, [filters, dimKey, excludeShared]);

  if (!points.length) return <div><ReportHeader title={title} question={question} /><EmptyState message="No expenses match the current filters." /></div>;

  const top = points[0];
  return (
    <div>
      <ReportHeader title={title} question={question} />
      <Grid cols={3}>
        <KpiCard label="Total cost (range)" value={fmtCurrency(total, { compact: true })} tone="expense" />
        <KpiCard label={`Largest ${dimLabel.toLowerCase()}`} value={top.name} sub={{ text: `${fmtCurrency(top.value, { compact: true })} · ${((top.value / total) * 100).toFixed(0)}% of total` }} />
        <KpiCard label={`${dimLabel} count`} value={String(points.length)} tone="neutral" />
      </Grid>

      <div className="mt-4">
        <ChartCard title={`Monthly cost by ${dimLabel.toLowerCase()}`} description={stacked ? 'Stacked — total height is monthly cost' : 'Grouped columns'}>
          {matrix.length ? <ColumnSeriesView rows={matrix} series={series} stacked={stacked} height={340} /> : <EmptyState message="No data." />}
        </ChartCard>
      </div>

      <Grid cols={2}>
        <div className="mt-4">
          <ChartCard title={`Total by ${dimLabel.toLowerCase()}`} description="Sum across the selected range">
            <BarView data={points} height={300} />
          </ChartCard>
        </div>
        <div className="mt-4">
          <ChartCard title="Share of total" description="Proportion of cost">
            <PieView data={points} height={300} />
          </ChartCard>
        </div>
      </Grid>

      <div className="mt-4">
        <ChartCard title="Detail" description="Sortable table">
          <SeriesTable points={points} dimensionLabel={dimLabel} valueLabel="Cost (actual)" />
        </ChartCard>
      </div>
    </div>
  );
}

export function CostByDepartment() {
  return <CostByDimension title="Cost by Department" question="Which departments spend the most, and how is it trending month to month?" dimKey="department" dimLabel="Department" />;
}
export function CostByRegion() {
  return <CostByDimension title="Cost by Region" question="How is region-attributable cost (cloud, facilities) distributed? Company-wide costs are excluded." dimKey="region" dimLabel="Region" excludeShared />;
}
export function CostByProduct() {
  return <CostByDimension title="Cost by Product" question="How much direct cost (cloud, LLM) does each product line consume? Shared overhead is excluded here." dimKey="product" dimLabel="Product" excludeShared />;
}

// Cost by Category is specialised: Fixed vs Variable split + category breakdown.
export function CostByCategory() {
  const { filters } = useFilters();
  const { catPoints, naturePoints, matrix, series, total } = useMemo(() => {
    const exp = filterExpenses(filters);
    const months = monthsInRange(filters);
    const catPoints = pointsBy(exp, 'category');
    const nm = groupSum(exp, (e) => e.costNature, (e) => e.amountActual);
    const naturePoints = [...nm].map(([name, value]) => ({ name, value }));
    const { rows, series } = monthMatrix(exp, (e) => e.category, (e) => e.amountActual, months);
    return { catPoints, naturePoints, matrix: rows, series, total: sum(exp, (e) => e.amountActual) };
  }, [filters]);

  const variable = naturePoints.find((p) => p.name === 'Variable')?.value ?? 0;
  return (
    <div>
      <ReportHeader title="Cost by Category" question="Where does the money go by type, and how much is fixed vs variable (i.e. easier to cut)?" />
      <Grid cols={3}>
        <KpiCard label="Total cost (range)" value={fmtCurrency(total, { compact: true })} tone="expense" />
        <KpiCard label="Variable share" value={`${((variable / (total || 1)) * 100).toFixed(0)}%`} sub={{ text: 'Variable cost flexes down faster', good: true }} />
        <KpiCard label="Categories" value={String(catPoints.length)} tone="neutral" />
      </Grid>
      <Grid cols={2}>
        <div className="mt-4">
          <ChartCard title="Cost by category" description="Sum across the range">
            <BarView data={catPoints} height={320} />
          </ChartCard>
        </div>
        <div className="mt-4">
          <ChartCard title="Fixed vs Variable" description="Share of total cost">
            <PieView data={naturePoints} height={320} />
          </ChartCard>
        </div>
      </Grid>
      <div className="mt-4">
        <ChartCard title="Monthly cost by category" description="Stacked trend">
          <ColumnSeriesView rows={matrix} series={series} stacked height={340} />
        </ChartCard>
      </div>
      <div className="mt-4">
        <ChartCard title="Category detail" description="Sortable table">
          <SeriesTable points={catPoints} dimensionLabel="Category" valueLabel="Cost (actual)" />
        </ChartCard>
      </div>
    </div>
  );
}
