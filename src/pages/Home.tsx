import { useMemo } from 'react';
import { ColumnDef } from '@tanstack/react-table';
import { useFilters } from '../state/FilterContext';
import { kpis, pnlByMonth, PnlPoint, computeSeries } from '../lib/aggregate';
import { meta } from '../lib/data';
import { KpiCard, ChartCard, Grid, ReportHeader, varianceSub } from '../components/ui';
import { PnlView, BarView } from '../components/charts/Charts';
import { DataTable } from '../components/DataTable';
import { fmtCurrency, fmtMonth, fmtPct } from '../lib/format';

const right = { meta: { align: 'right' } };

export default function Home() {
  const { filters } = useFilters();
  const k = useMemo(() => kpis(filters), [filters]);
  const pnl = useMemo(() => pnlByMonth(filters), [filters]);
  const byProductProfit = useMemo(() => computeSeries('Profit', 'Product', filters), [filters]);

  const columns = useMemo<ColumnDef<PnlPoint, any>[]>(() => [
    { accessorKey: 'month', header: 'Month', cell: (c) => fmtMonth(c.getValue()) },
    { accessorKey: 'revenue', header: 'Revenue', ...right, cell: (c) => fmtCurrency(c.getValue()) },
    { accessorKey: 'expense', header: 'Expense', ...right, cell: (c) => fmtCurrency(c.getValue()) },
    { accessorKey: 'profit', header: 'Profit', ...right, cell: (c) => (
      <span className={c.getValue() >= 0 ? 'text-[#009E73]' : 'text-[#D55E00]'}>{fmtCurrency(c.getValue())}</span>
    ) },
    { id: 'margin', header: 'Margin', ...right, accessorFn: (r) => (r.revenue ? (r.profit / r.revenue) * 100 : 0), cell: (c) => fmtPct(c.getValue()) },
  ], []);

  return (
    <div>
      <ReportHeader title={`${meta.company} — Company P&L Summary`} question="Revenue, expense and profit across the selected period. This is the leadership front page." />

      <Grid cols={4}>
        <KpiCard label="Revenue" value={fmtCurrency(k.revenue, { compact: true })} tone="revenue" sub={varianceSub(k.revenue, k.revenueBudget, false)} />
        <KpiCard label="Expenses" value={fmtCurrency(k.expense, { compact: true })} tone="expense" sub={varianceSub(k.expense, k.expenseBudget, true)} />
        <KpiCard label="Profit" value={fmtCurrency(k.profit, { compact: true })} tone="profit" sub={{ text: `Net margin ${k.margin.toFixed(1)}%`, good: k.margin >= 15 }} />
        <KpiCard label="Net Margin" value={`${k.margin.toFixed(1)}%`} tone="neutral" sub={{ text: k.margin >= 20 ? 'Healthy' : k.margin >= 10 ? 'Moderate' : 'Thin', good: k.margin >= 15 }} />
      </Grid>

      <div className="mt-4">
        <ChartCard title="Revenue · Expense · Profit trend" description="Monthly actuals over the selected range">
          <PnlView rows={pnl} />
        </ChartCard>
      </div>

      <Grid cols={2}>
        <div className="mt-4">
          <ChartCard title="Profit by product" description="Revenue minus direct + shared allocated cost">
            <BarView data={byProductProfit} diverging colorByPoint={false} height={280} />
          </ChartCard>
        </div>
        <div className="mt-4">
          <ChartCard title="Monthly P&L detail" description="Sortable — click a column header">
            <DataTable columns={columns} data={pnl} maxHeight={280} />
          </ChartCard>
        </div>
      </Grid>
    </div>
  );
}
