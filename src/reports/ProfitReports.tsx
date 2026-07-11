import { useMemo } from 'react';
import { ColumnDef } from '@tanstack/react-table';
import { useFilters } from '../state/FilterContext';
import { filterExpenses, filterRevenue, allocatedProfit, MarginRow } from '../lib/aggregate';
import { ChartCard, Grid, ReportHeader, KpiCard } from '../components/ui';
import { BarView } from '../components/charts/Charts';
import { DataTable } from '../components/DataTable';
import { fmtCurrency, fmtPct } from '../lib/format';

const right = { meta: { align: 'right' } };

// 17. Profit & Margin by Product
export function ProfitMarginByProduct() {
  const { filters } = useFilters();
  const rows = useMemo<MarginRow[]>(() => {
    const exp = filterExpenses(filters);
    const rev = filterRevenue(filters);
    return allocatedProfit(exp, rev, 'Product');
  }, [filters]);

  const best = [...rows].sort((a, b) => b.margin - a.margin)[0];
  const worst = [...rows].sort((a, b) => a.margin - b.margin)[0];

  const columns = useMemo<ColumnDef<MarginRow, any>[]>(() => [
    { accessorKey: 'name', header: 'Product' },
    { accessorKey: 'revenue', header: 'Revenue', ...right, cell: (c) => fmtCurrency(c.getValue()) },
    { accessorKey: 'directCost', header: 'Direct cost', ...right, cell: (c) => fmtCurrency(c.getValue()) },
    { accessorKey: 'allocatedOverhead', header: 'Allocated overhead', ...right, cell: (c) => fmtCurrency(c.getValue()) },
    { accessorKey: 'profit', header: 'Profit', ...right, cell: (c) => <span className={c.getValue() >= 0 ? 'text-[#009E73]' : 'font-semibold text-[#D55E00]'}>{fmtCurrency(c.getValue())}</span> },
    { accessorKey: 'margin', header: 'Margin %', ...right, cell: (c) => <span className={c.getValue() >= 0 ? 'text-[#009E73]' : 'font-semibold text-[#D55E00]'}>{fmtPct(c.getValue())}</span> },
  ], []);

  return (
    <div>
      <ReportHeader title="Profit & Margin by Product" question="Which products actually make money once direct cost and a fair share of overhead are allocated?" />
      <Grid cols={3}>
        <KpiCard label="Highest margin" value={best?.name ?? '—'} tone="profit" sub={{ text: fmtPct(best?.margin ?? 0), good: true }} />
        <KpiCard label="Lowest margin" value={worst?.name ?? '—'} tone="expense" sub={{ text: fmtPct(worst?.margin ?? 0), good: false }} />
        <KpiCard label="Products in the red" value={String(rows.filter((r) => r.profit < 0).length)} tone="neutral" sub={{ text: rows.some((r) => r.profit < 0) ? 'At least one loses money' : 'All profitable' }} />
      </Grid>
      <Grid cols={2}>
        <div className="mt-4"><ChartCard title="Margin % by product" description="After allocated overhead — red = loss-making"><BarView data={rows.map((r) => ({ name: r.name, value: r.margin }))} diverging positiveGood colorByPoint={false} height={300} /></ChartCard></div>
        <div className="mt-4"><ChartCard title="Profit by product" description="Absolute profit dollars"><BarView data={rows.map((r) => ({ name: r.name, value: r.profit }))} diverging positiveGood colorByPoint={false} height={300} /></ChartCard></div>
      </Grid>
      <div className="mt-4">
        <ChartCard title="Full P&L by product" description="Overhead allocated by each product's share of revenue">
          <DataTable columns={columns} data={rows} initialSort={[{ id: 'margin', desc: true }]} />
        </ChartCard>
      </div>
    </div>
  );
}
