import { useMemo } from 'react';
import { ColumnDef } from '@tanstack/react-table';
import { useFilters } from '../state/FilterContext';
import { filterExpenses, monthsInRange, monthMatrix, groupSum, sum, Point } from '../lib/aggregate';
import { meta, headcountFor } from '../lib/data';
import type { ExpenseRecord } from '../types';
import { ChartCard, Grid, ReportHeader, EmptyState, KpiCard } from '../components/ui';
import { MultiLineView, BarView, PieView, ColumnSeriesView } from '../components/charts/Charts';
import { SeriesTable } from '../components/ReportBits';
import { DataTable } from '../components/DataTable';
import { fmtCurrency, fmtNumber } from '../lib/format';

const CAT = meta.categories;
const right = { meta: { align: 'right' } };

function useCat(catNames: string[]) {
  const { filters } = useFilters();
  return useMemo(() => {
    const exp = filterExpenses(filters).filter((e) => catNames.includes(e.category));
    const months = monthsInRange(filters);
    const total = sum(exp, (e) => e.amountActual);
    const allExp = filterExpenses(filters);
    const companyTotal = sum(allExp, (e) => e.amountActual);
    const companyByMonth = groupSum(allExp, (e) => e.month, (e) => e.amountActual);
    const trend = months.map((mo) => ({ month: mo, value: sum(exp.filter((e) => e.month === mo), (e) => e.amountActual) }));
    return { filters, exp, months, total, companyTotal, companyByMonth, trend };
  }, [filters, catNames.join('|')]);
}

const byField = (exp: ExpenseRecord[], f: keyof ExpenseRecord): Point[] =>
  [...groupSum(exp, (e) => String(e[f]), (e) => e.amountActual)]
    .map(([name, value]) => ({ name, value }))
    .filter((p) => p.name !== 'Shared/Corporate')
    .sort((a, b) => b.value - a.value);

// ---- 6. Personnel Cost Detail ---------------------------------------------
export function PersonnelCost() {
  const { filters, exp, months, total } = useCat([CAT[0]]);
  const rows = useMemo(() => {
    const byDept = groupSum(exp, (e) => e.department, (e) => e.amountActual);
    return [...byDept].map(([dept, cost]) => {
      const avgHc = sum(months, (mo) => headcountFor(mo, dept)) / (months.length || 1);
      return { name: dept, cost, headcount: avgHc, perHead: avgHc ? cost / (avgHc * months.length) : 0 };
    }).sort((a, b) => b.cost - a.cost);
  }, [exp, months]);

  const columns = useMemo<ColumnDef<typeof rows[number], any>[]>(() => [
    { accessorKey: 'name', header: 'Department' },
    { accessorKey: 'cost', header: 'Personnel cost', ...right, cell: (c) => fmtCurrency(c.getValue()) },
    { accessorKey: 'headcount', header: 'Avg headcount', ...right, cell: (c) => fmtNumber(c.getValue()) },
    { accessorKey: 'perHead', header: 'Cost / head / mo', ...right, cell: (c) => fmtCurrency(c.getValue()) },
  ], []);

  if (!exp.length) return <div><ReportHeader title="Personnel Cost Detail" question="" /><EmptyState message="No personnel cost for this selection." /></div>;
  return (
    <div>
      <ReportHeader title="Personnel Cost Detail" question="What does headcount cost by department, and what is the loaded cost per head?" />
      <Grid cols={3}>
        <KpiCard label="Personnel cost (range)" value={fmtCurrency(total, { compact: true })} tone="expense" />
        <KpiCard label="Most expensive dept" value={rows[0].name} sub={{ text: fmtCurrency(rows[0].cost, { compact: true }) }} />
        <KpiCard label="Highest cost/head" value={[...rows].sort((a, b) => b.perHead - a.perHead)[0].name} sub={{ text: fmtCurrency([...rows].sort((a, b) => b.perHead - a.perHead)[0].perHead) + ' / mo' }} />
      </Grid>
      <Grid cols={2}>
        <div className="mt-4"><ChartCard title="Personnel cost by department" description="Sum across range"><BarView data={rows.map((r) => ({ name: r.name, value: r.cost }))} height={320} /></ChartCard></div>
        <div className="mt-4"><ChartCard title="Cost per head by department" description="Loaded monthly cost / avg headcount"><BarView data={rows.map((r) => ({ name: r.name, value: r.perHead }))} height={320} /></ChartCard></div>
      </Grid>
      <div className="mt-4"><ChartCard title="Detail" description="Sortable"><DataTable columns={columns} data={rows} /></ChartCard></div>
    </div>
  );
}

// ---- 7. Cloud Infrastructure Spend ----------------------------------------
export function CloudInfra() {
  const { exp, trend, total } = useCat([CAT[1]]);
  const byProduct = byField(exp, 'product');
  const byRegion = byField(exp, 'region');
  const peak = [...trend].sort((a, b) => b.value - a.value)[0];
  if (!exp.length) return <div><ReportHeader title="Cloud Infrastructure Spend" question="" /><EmptyState message="No cloud spend for this selection." /></div>;
  return (
    <div>
      <ReportHeader title="Cloud Infrastructure Spend" question="How is cloud spend trending, and where is it concentrated by product and region?" />
      <Grid cols={3}>
        <KpiCard label="Cloud cost (range)" value={fmtCurrency(total, { compact: true })} tone="expense" />
        <KpiCard label="Peak month" value={peak?.month ?? '—'} sub={{ text: fmtCurrency(peak?.value ?? 0, { compact: true }), good: false }} />
        <KpiCard label="Heaviest product" value={byProduct[0]?.name ?? '—'} sub={{ text: fmtCurrency(byProduct[0]?.value ?? 0, { compact: true }) }} />
      </Grid>
      <div className="mt-4"><ChartCard title="Monthly cloud spend" description="Watch for the late-2025 migration spike"><MultiLineView rows={trend} series={['value']} height={300} /></ChartCard></div>
      <Grid cols={2}>
        <div className="mt-4"><ChartCard title="By product" description="Which product drives cloud cost"><BarView data={byProduct} height={300} /></ChartCard></div>
        <div className="mt-4"><ChartCard title="By region" description="Where infra is hosted"><PieView data={byRegion} height={300} /></ChartCard></div>
      </Grid>
      <div className="mt-4"><ChartCard title="By product detail"><SeriesTable points={byProduct} dimensionLabel="Product" valueLabel="Cloud cost" /></ChartCard></div>
    </div>
  );
}

// ---- 8. LLM / AI Usage Cost -----------------------------------------------
export function LlmUsage() {
  const { exp, trend, total, companyTotal, companyByMonth } = useCat([CAT[2]]);
  const byDept = byField(exp, 'department');
  const pctTrend = useMemo(
    () => trend.map((t) => ({ month: t.month, value: companyByMonth.get(t.month) ? (t.value / (companyByMonth.get(t.month) as number)) * 100 : 0 })),
    [trend, companyByMonth],
  );
  if (!exp.length) return <div><ReportHeader title="LLM / AI Usage Cost" question="" /><EmptyState message="No LLM/AI cost for this selection." /></div>;
  return (
    <div>
      <ReportHeader title="LLM / AI Usage Cost" question="How fast is AI spend growing, and how big is it as a share of total company cost?" />
      <Grid cols={3}>
        <KpiCard label="LLM/AI cost (range)" value={fmtCurrency(total, { compact: true })} tone="expense" />
        <KpiCard label="% of total company cost" value={`${((total / (companyTotal || 1)) * 100).toFixed(1)}%`} sub={{ text: 'Rising quickly', good: false }} />
        <KpiCard label="Heaviest department" value={byDept[0]?.name ?? '—'} sub={{ text: fmtCurrency(byDept[0]?.value ?? 0, { compact: true }) }} />
      </Grid>
      <Grid cols={2}>
        <div className="mt-4"><ChartCard title="Monthly LLM/AI spend" description="Adoption curve"><MultiLineView rows={trend} series={['value']} height={300} /></ChartCard></div>
        <div className="mt-4"><ChartCard title="LLM as % of total cost" description="Monthly share"><MultiLineView rows={pctTrend} series={['value']} height={300} /></ChartCard></div>
      </Grid>
      <div className="mt-4"><ChartCard title="By department"><SeriesTable points={byDept} dimensionLabel="Department" valueLabel="LLM/AI cost" /></ChartCard></div>
    </div>
  );
}

// ---- 9. Software Licenses & SaaS ------------------------------------------
export function SoftwareLicenses() {
  const { exp, trend, total } = useCat([CAT[3]]);
  const byDept = byField(exp, 'department');
  const byNature = [...groupSum(exp, (e) => e.costNature, (e) => e.amountActual)].map(([name, value]) => ({ name, value }));
  if (!exp.length) return <div><ReportHeader title="Software Licenses & SaaS Spend" question="" /><EmptyState message="No license spend for this selection." /></div>;
  return (
    <div>
      <ReportHeader title="Software Licenses & SaaS Spend" question="What are we paying for tooling and SaaS, broken down by department?" />
      <Grid cols={3}>
        <KpiCard label="License cost (range)" value={fmtCurrency(total, { compact: true })} tone="expense" />
        <KpiCard label="Top department" value={byDept[0]?.name ?? '—'} sub={{ text: fmtCurrency(byDept[0]?.value ?? 0, { compact: true }) }} />
        <KpiCard label="Departments" value={String(byDept.length)} tone="neutral" />
      </Grid>
      <Grid cols={2}>
        <div className="mt-4"><ChartCard title="Monthly license spend"><MultiLineView rows={trend} series={['value']} height={300} /></ChartCard></div>
        <div className="mt-4"><ChartCard title="Fixed vs Variable"><PieView data={byNature} height={300} /></ChartCard></div>
      </Grid>
      <div className="mt-4"><ChartCard title="By department"><SeriesTable points={byDept} dimensionLabel="Department" valueLabel="License cost" /></ChartCard></div>
    </div>
  );
}

// ---- 10. Contractor & Vendor Spend ----------------------------------------
export function Contractors() {
  const { exp, trend, total } = useCat([CAT[4]]);
  const byDept = byField(exp, 'department');
  if (!exp.length) return <div><ReportHeader title="Contractor & Vendor Spend" question="" /><EmptyState message="No contractor spend for this selection." /></div>;
  return (
    <div>
      <ReportHeader title="Contractor & Vendor Spend" question="How much are we spending on outside contractors and vendors, and where?" />
      <Grid cols={3}>
        <KpiCard label="Contractor cost (range)" value={fmtCurrency(total, { compact: true })} tone="expense" />
        <KpiCard label="Top department" value={byDept[0]?.name ?? '—'} sub={{ text: fmtCurrency(byDept[0]?.value ?? 0, { compact: true }) }} />
        <KpiCard label="Nature" value="100% Variable" sub={{ text: 'Fully flexible spend', good: true }} />
      </Grid>
      <div className="mt-4"><ChartCard title="Monthly contractor spend" description="Lumpy by nature"><MultiLineView rows={trend} series={['value']} height={300} /></ChartCard></div>
      <Grid cols={2}>
        <div className="mt-4"><ChartCard title="By department"><BarView data={byDept} height={300} /></ChartCard></div>
        <div className="mt-4"><ChartCard title="Share"><PieView data={byDept} height={300} /></ChartCard></div>
      </Grid>
    </div>
  );
}

// ---- 11. Facilities & Travel Cost -----------------------------------------
export function FacilitiesTravel() {
  const { exp, months, total } = useCat([CAT[5], CAT[6]]);
  const facilities = exp.filter((e) => e.category === CAT[5]);
  const travel = exp.filter((e) => e.category === CAT[6]);
  const facByRegion = byField(facilities, 'region');
  const travByDept = byField(travel, 'department');
  const trend = months.map((mo) => ({
    month: mo,
    Facilities: sum(facilities.filter((e) => e.month === mo), (e) => e.amountActual),
    Travel: sum(travel.filter((e) => e.month === mo), (e) => e.amountActual),
  }));
  if (!exp.length) return <div><ReportHeader title="Facilities & Travel Cost" question="" /><EmptyState message="No facilities/travel cost for this selection." /></div>;
  return (
    <div>
      <ReportHeader title="Facilities & Travel Cost" question="What do offices (fixed) and travel (variable, seasonal) cost across the business?" />
      <Grid cols={3}>
        <KpiCard label="Facilities + Travel (range)" value={fmtCurrency(total, { compact: true })} tone="expense" />
        <KpiCard label="Facilities" value={fmtCurrency(sum(facilities, (e) => e.amountActual), { compact: true })} sub={{ text: 'Mostly fixed' }} />
        <KpiCard label="Travel" value={fmtCurrency(sum(travel, (e) => e.amountActual), { compact: true })} sub={{ text: 'Variable, seasonal', good: true }} />
      </Grid>
      <div className="mt-4"><ChartCard title="Facilities vs Travel monthly" description="Grouped columns"><ColumnSeriesView rows={trend} series={['Facilities', 'Travel']} stacked={false} height={320} /></ChartCard></div>
      <Grid cols={2}>
        <div className="mt-4"><ChartCard title="Facilities by region"><PieView data={facByRegion} height={300} /></ChartCard></div>
        <div className="mt-4"><ChartCard title="Travel by department"><BarView data={travByDept} height={300} /></ChartCard></div>
      </Grid>
    </div>
  );
}
