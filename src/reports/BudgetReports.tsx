import { useMemo } from 'react';
import { useFilters } from '../state/FilterContext';
import { filterExpenses, filterRevenue, sum } from '../lib/aggregate';
import { ChartCard, Grid, ReportHeader, KpiCard } from '../components/ui';
import { BarView } from '../components/charts/Charts';
import { VarianceTable, VarRow } from '../components/ReportBits';
import { fmtCurrency, fmtSignedPct } from '../lib/format';

function varRows<T>(arr: T[], key: (x: T) => string, actual: (x: T) => number, budget: (x: T) => number): VarRow[] {
  const m = new Map<string, { actual: number; budget: number }>();
  for (const x of arr) {
    const k = key(x);
    const cur = m.get(k) ?? { actual: 0, budget: 0 };
    cur.actual += actual(x); cur.budget += budget(x);
    m.set(k, cur);
  }
  return [...m].map(([name, v]) => ({ name, ...v })).sort((a, b) => (b.actual - b.budget) - (a.actual - a.budget));
}

// ---- 12. Budget vs Actual — Expenses --------------------------------------
export function BudgetVsActualExpense() {
  const { filters } = useFilters();
  const { deptRows, catRows, totalA, totalB } = useMemo(() => {
    const exp = filterExpenses(filters);
    return {
      deptRows: varRows(exp, (e) => e.department, (e) => e.amountActual, (e) => e.amountBudget),
      catRows: varRows(exp, (e) => e.category, (e) => e.amountActual, (e) => e.amountBudget),
      totalA: sum(exp, (e) => e.amountActual),
      totalB: sum(exp, (e) => e.amountBudget),
    };
  }, [filters]);

  const variance = totalA - totalB;
  const worst = deptRows[0];
  return (
    <div>
      <ReportHeader title="Budget vs Actual — Expenses" question="Where are we over budget? Biggest overages are surfaced first." />
      <Grid cols={3}>
        <KpiCard label="Total variance" value={fmtCurrency(variance, { compact: true })} tone="expense" sub={{ text: `${fmtSignedPct((variance / (totalB || 1)) * 100)} vs budget`, good: variance <= 0 }} />
        <KpiCard label="Biggest overage" value={worst?.name ?? '—'} sub={{ text: fmtCurrency((worst?.actual ?? 0) - (worst?.budget ?? 0), { compact: true }) + ' over', good: false }} />
        <KpiCard label="Departments over budget" value={String(deptRows.filter((r) => r.actual > r.budget).length)} tone="neutral" />
      </Grid>
      <div className="mt-4">
        <ChartCard title="Variance by department" description="Red = over budget, green = under. Sorted worst-first.">
          <BarView data={deptRows.map((r) => ({ name: r.name, value: r.actual - r.budget }))} diverging colorByPoint={false} height={320} />
        </ChartCard>
      </div>
      <Grid cols={2}>
        <div className="mt-4"><ChartCard title="By department" description="Budget vs actual"><VarianceTable rows={deptRows} dimensionLabel="Department" overIsBad /></ChartCard></div>
        <div className="mt-4"><ChartCard title="By category" description="Budget vs actual"><VarianceTable rows={catRows} dimensionLabel="Category" overIsBad /></ChartCard></div>
      </Grid>
    </div>
  );
}

// ---- 16. Budget vs Actual — Revenue ---------------------------------------
export function BudgetVsActualRevenue() {
  const { filters } = useFilters();
  const { productRows, regionRows, totalA, totalB } = useMemo(() => {
    const rev = filterRevenue(filters);
    return {
      productRows: varRows(rev, (r) => r.product, (r) => r.amountActual, (r) => r.amountBudget),
      regionRows: varRows(rev, (r) => r.region, (r) => r.amountActual, (r) => r.amountBudget),
      totalA: sum(rev, (r) => r.amountActual),
      totalB: sum(rev, (r) => r.amountBudget),
    };
  }, [filters]);

  const variance = totalA - totalB;
  return (
    <div>
      <ReportHeader title="Budget vs Actual — Revenue" question="Are we hitting revenue plan? For revenue, under budget is the concern." />
      <Grid cols={3}>
        <KpiCard label="Revenue vs plan" value={fmtCurrency(variance, { compact: true })} tone="revenue" sub={{ text: `${fmtSignedPct((variance / (totalB || 1)) * 100)} vs budget`, good: variance >= 0 }} />
        <KpiCard label="Actual revenue" value={fmtCurrency(totalA, { compact: true })} tone="revenue" />
        <KpiCard label="Budgeted revenue" value={fmtCurrency(totalB, { compact: true })} tone="neutral" />
      </Grid>
      <div className="mt-4">
        <ChartCard title="Revenue variance by product" description="Green = ahead of plan, red = behind">
          <BarView data={productRows.map((r) => ({ name: r.name, value: r.actual - r.budget }))} diverging positiveGood colorByPoint={false} height={320} />
        </ChartCard>
      </div>
      <Grid cols={2}>
        <div className="mt-4"><ChartCard title="By product"><VarianceTable rows={productRows} dimensionLabel="Product" overIsBad={false} /></ChartCard></div>
        <div className="mt-4"><ChartCard title="By region"><VarianceTable rows={regionRows} dimensionLabel="Region" overIsBad={false} /></ChartCard></div>
      </Grid>
    </div>
  );
}
