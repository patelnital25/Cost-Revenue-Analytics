import { useMemo } from 'react';
import { ColumnDef } from '@tanstack/react-table';
import { useFilters } from '../state/FilterContext';
import { filterExpenses, monthsInRange, sum } from '../lib/aggregate';
import type { ExpenseRecord } from '../types';
import { ChartCard, Grid, ReportHeader, KpiCard, Card } from '../components/ui';
import { BarView } from '../components/charts/Charts';
import { DataTable } from '../components/DataTable';
import { fmtCurrency, fmtSignedPct } from '../lib/format';

interface OppRow {
  name: string;
  actual: number;
  budget: number;
  overage: number;
  variablePct: number; // 0..1
  trendPct: number; // recent vs earlier
  score: number; // 0..100
}

// Build opportunity rows for a grouping (department or category).
function buildOpps(exp: ExpenseRecord[], months: string[], key: (e: ExpenseRecord) => string): OppRow[] {
  const groups = new Map<string, ExpenseRecord[]>();
  for (const e of exp) {
    const k = key(e);
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k)!.push(e);
  }
  const third = Math.max(1, Math.floor(months.length / 3));
  const earlyMonths = new Set(months.slice(0, third));
  const lateMonths = new Set(months.slice(-third));

  const raw = [...groups].map(([name, recs]) => {
    const actual = sum(recs, (e) => e.amountActual);
    const budget = sum(recs, (e) => e.amountBudget);
    const overage = actual - budget;
    const variable = sum(recs.filter((e) => e.costNature === 'Variable'), (e) => e.amountActual);
    const variablePct = actual ? variable / actual : 0;
    const early = sum(recs.filter((e) => earlyMonths.has(e.month)), (e) => e.amountActual) / third;
    const late = sum(recs.filter((e) => lateMonths.has(e.month)), (e) => e.amountActual) / third;
    const trendPct = early ? ((late - early) / early) * 100 : 0;
    return { name, actual, budget, overage, variablePct, trendPct, score: 0 };
  });

  // Normalise the three signals and combine (overage 50%, variable 30%, trend 20%).
  const maxOver = Math.max(1, ...raw.map((r) => Math.max(0, r.overage)));
  const maxTrend = Math.max(1, ...raw.map((r) => Math.max(0, r.trendPct)));
  for (const r of raw) {
    const overScore = Math.max(0, r.overage) / maxOver;
    const varScore = r.variablePct;
    const trendScore = Math.max(0, r.trendPct) / maxTrend;
    r.score = Math.round((0.5 * overScore + 0.3 * varScore + 0.2 * trendScore) * 100);
  }
  return raw.sort((a, b) => b.score - a.score);
}

const right = { meta: { align: 'right' } };

function OppTable({ rows, label }: { rows: OppRow[]; label: string }) {
  const columns = useMemo<ColumnDef<OppRow, any>[]>(() => [
    { accessorKey: 'name', header: label },
    { accessorKey: 'score', header: 'Opportunity', ...right, cell: (c) => {
      const v = c.getValue() as number;
      const color = v >= 60 ? '#D55E00' : v >= 35 ? '#E69F00' : '#94a3b8';
      return (
        <div className="flex items-center justify-end gap-2">
          <div className="h-1.5 w-16 overflow-hidden rounded bg-slate-200"><div style={{ width: `${v}%`, background: color }} className="h-full" /></div>
          <span className="w-7 tabular-nums">{v}</span>
        </div>
      );
    } },
    { accessorKey: 'overage', header: 'Over budget', ...right, cell: (c) => <span className={c.getValue() > 0 ? 'text-[#D55E00]' : 'text-[#009E73]'}>{fmtCurrency(c.getValue())}</span> },
    { accessorKey: 'variablePct', header: '% Variable', ...right, cell: (c) => `${(c.getValue() * 100).toFixed(0)}%` },
    { accessorKey: 'trendPct', header: 'Trend', ...right, cell: (c) => <span className={c.getValue() > 0 ? 'text-[#D55E00]' : 'text-[#009E73]'}>{fmtSignedPct(c.getValue())}</span> },
    { accessorKey: 'actual', header: 'Total spend', ...right, cell: (c) => fmtCurrency(c.getValue()) },
  ], [label]);
  return <DataTable columns={columns} data={rows} initialSort={[{ id: 'score', desc: true }]} />;
}

export function CostCutting() {
  const { filters } = useFilters();
  const { deptOpps, catOpps } = useMemo(() => {
    const exp = filterExpenses(filters);
    const months = monthsInRange(filters);
    return {
      deptOpps: buildOpps(exp, months, (e) => e.department),
      catOpps: buildOpps(exp, months, (e) => e.category),
    };
  }, [filters]);

  const top = deptOpps[0];
  const topCat = catOpps[0];

  return (
    <div>
      <ReportHeader
        title="Cost-Cutting Opportunity Report"
        question="If we had to cut, where would it help most and hurt least? Ranked by budget overage (50%), how variable the spend is (30%), and whether it's rising (20%)."
      />
      <Grid cols={3}>
        <KpiCard label="Top department opportunity" value={top?.name ?? '—'} tone="expense" sub={{ text: `Score ${top?.score ?? 0}/100 · ${fmtCurrency(top?.overage ?? 0, { compact: true })} over`, good: false }} />
        <KpiCard label="Top category opportunity" value={topCat?.name ?? '—'} tone="expense" sub={{ text: `Score ${topCat?.score ?? 0}/100`, good: false }} />
        <KpiCard label="Total over budget" value={fmtCurrency(sum(deptOpps.filter((d) => d.overage > 0), (d) => d.overage), { compact: true })} tone="neutral" sub={{ text: 'Sum of overages', good: false }} />
      </Grid>

      <Card className="mt-4 border-l-4 border-l-[#D55E00] bg-orange-50/40 p-4">
        <div className="text-sm font-semibold text-slate-800">How to read this</div>
        <p className="mt-1 text-xs leading-relaxed text-slate-600">
          A high opportunity score means the spend is <strong>over budget</strong>, largely <strong>variable</strong> (so it can be cut
          without layoffs or breaking fixed contracts), and <strong>trending up</strong>. Fixed, on-budget, flat spend scores low —
          cutting it hurts more and saves less. Start at the top of each list.
        </p>
      </Card>

      <div className="mt-4">
        <ChartCard title="Opportunity score by department" description="Higher = better place to cut">
          <BarView data={deptOpps.map((d) => ({ name: d.name, value: d.score }))} height={300} colorByPoint />
        </ChartCard>
      </div>

      <Grid cols={2}>
        <div className="mt-4"><ChartCard title="Departments ranked" description="Sorted by opportunity score"><OppTable rows={deptOpps} label="Department" /></ChartCard></div>
        <div className="mt-4"><ChartCard title="Categories ranked" description="Sorted by opportunity score"><OppTable rows={catOpps} label="Category" /></ChartCard></div>
      </Grid>
    </div>
  );
}
