import { useMemo } from 'react';
import { useFilters } from '../state/FilterContext';
import { filterRevenue, monthsInRange, monthMatrix, groupSum, sum, Point } from '../lib/aggregate';
import type { RevenueRecord } from '../types';
import { ChartCard, Grid, ReportHeader, EmptyState, KpiCard } from '../components/ui';
import { ColumnSeriesView, BarView, PieView, MultiLineView } from '../components/charts/Charts';
import { SeriesTable } from '../components/ReportBits';
import { fmtCurrency } from '../lib/format';

type RevDim = 'product' | 'region' | 'customerSegment' | 'revenueType';

function pointsBy(rev: RevenueRecord[], key: RevDim): Point[] {
  return [...groupSum(rev, (r) => String(r[key]), (r) => r.amountActual)]
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value);
}

function RevenueByDimension({
  title, question, dimKey, dimLabel,
}: {
  title: string; question: string; dimKey: RevDim; dimLabel: string;
}) {
  const { filters } = useFilters();
  const { points, matrix, series, total, recurringPct } = useMemo(() => {
    const rev = filterRevenue(filters);
    const months = monthsInRange(filters);
    const points = pointsBy(rev, dimKey);
    const { rows, series } = monthMatrix(rev, (r) => String(r[dimKey]), (r) => r.amountActual, months);
    const total = sum(rev, (r) => r.amountActual);
    const recurring = sum(rev.filter((r) => r.revenueType === 'Recurring'), (r) => r.amountActual);
    return { points, matrix: rows, series, total, recurringPct: total ? (recurring / total) * 100 : 0 };
  }, [filters, dimKey]);

  if (!points.length) return <div><ReportHeader title={title} question={question} /><EmptyState message="No revenue matches the current filters." /></div>;
  const top = points[0];
  return (
    <div>
      <ReportHeader title={title} question={question} />
      <Grid cols={3}>
        <KpiCard label="Total revenue (range)" value={fmtCurrency(total, { compact: true })} tone="revenue" />
        <KpiCard label={`Top ${dimLabel.toLowerCase()}`} value={top.name} sub={{ text: `${fmtCurrency(top.value, { compact: true })} · ${((top.value / total) * 100).toFixed(0)}%` }} />
        <KpiCard label="Recurring share" value={`${recurringPct.toFixed(0)}%`} sub={{ text: 'ARR quality', good: recurringPct >= 80 }} />
      </Grid>
      <div className="mt-4">
        <ChartCard title={`Monthly revenue by ${dimLabel.toLowerCase()}`} description="Stacked — total height is monthly revenue">
          <ColumnSeriesView rows={matrix} series={series} stacked height={340} />
        </ChartCard>
      </div>
      <Grid cols={2}>
        <div className="mt-4"><ChartCard title={`Total by ${dimLabel.toLowerCase()}`}><BarView data={points} height={300} /></ChartCard></div>
        <div className="mt-4"><ChartCard title="Share of revenue"><PieView data={points} height={300} /></ChartCard></div>
      </Grid>
      <div className="mt-4"><ChartCard title="Detail"><SeriesTable points={points} dimensionLabel={dimLabel} valueLabel="Revenue (actual)" /></ChartCard></div>
    </div>
  );
}

export function RevenueByProduct() {
  return <RevenueByDimension title="Revenue by Product" question="Which product lines drive revenue, and how are they trending?" dimKey="product" dimLabel="Product" />;
}
export function RevenueByRegion() {
  return <RevenueByDimension title="Revenue by Region" question="Where is our revenue coming from geographically?" dimKey="region" dimLabel="Region" />;
}

// 15. Revenue by Type — Recurring vs One-Time (plus segment context)
export function RevenueByType() {
  const { filters } = useFilters();
  const { typePoints, matrix, segPoints, total } = useMemo(() => {
    const rev = filterRevenue(filters);
    const months = monthsInRange(filters);
    const typePoints = pointsBy(rev, 'revenueType');
    const segPoints = pointsBy(rev, 'customerSegment');
    const { rows } = monthMatrix(rev, (r) => r.revenueType, (r) => r.amountActual, months);
    return { typePoints, matrix: rows, segPoints, total: sum(rev, (r) => r.amountActual) };
  }, [filters]);

  const recurring = typePoints.find((p) => p.name === 'Recurring')?.value ?? 0;
  if (!typePoints.length) return <div><ReportHeader title="Revenue by Type" question="" /><EmptyState message="No revenue for this selection." /></div>;
  return (
    <div>
      <ReportHeader title="Revenue by Type" question="How much revenue is recurring (predictable ARR) vs one-time?" />
      <Grid cols={3}>
        <KpiCard label="Total revenue (range)" value={fmtCurrency(total, { compact: true })} tone="revenue" />
        <KpiCard label="Recurring" value={fmtCurrency(recurring, { compact: true })} sub={{ text: `${((recurring / (total || 1)) * 100).toFixed(0)}% of revenue`, good: true }} />
        <KpiCard label="One-time" value={fmtCurrency(total - recurring, { compact: true })} tone="neutral" />
      </Grid>
      <Grid cols={2}>
        <div className="mt-4"><ChartCard title="Recurring vs One-Time" description="Share of revenue"><PieView data={typePoints} height={300} /></ChartCard></div>
        <div className="mt-4"><ChartCard title="Revenue by customer segment"><BarView data={segPoints} height={300} /></ChartCard></div>
      </Grid>
      <div className="mt-4">
        <ChartCard title="Recurring vs One-Time monthly" description="Stacked trend">
          <ColumnSeriesView rows={matrix} series={['Recurring', 'OneTime']} stacked height={320} />
        </ChartCard>
      </div>
      <div className="mt-4"><ChartCard title="Detail"><SeriesTable points={typePoints} dimensionLabel="Revenue type" valueLabel="Revenue (actual)" /></ChartCard></div>
    </div>
  );
}
