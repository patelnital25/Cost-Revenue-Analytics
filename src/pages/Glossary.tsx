import { meta, expenses, revenue, headcount } from '../lib/data';
import { Card, ReportHeader, Grid, KpiCard } from '../components/ui';

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Card className="p-5">
      <h3 className="mb-2 text-sm font-semibold text-slate-800">{title}</h3>
      <div className="text-sm leading-relaxed text-slate-600">{children}</div>
    </Card>
  );
}
const Chip = ({ children }: { children: React.ReactNode }) => (
  <span className="mr-1.5 mb-1.5 inline-block rounded-full bg-slate-100 px-2.5 py-1 text-xs text-slate-700">{children}</span>
);

export default function Glossary() {
  return (
    <div>
      <ReportHeader title="Data & Glossary" question={`How ${meta.company}'s analytics data is structured. All figures are synthetic and generated for this prototype.`} />

      <Grid cols={4}>
        <KpiCard label="Expense records" value={expenses.length.toLocaleString()} tone="expense" />
        <KpiCard label="Revenue records" value={revenue.length.toLocaleString()} tone="revenue" />
        <KpiCard label="Headcount records" value={headcount.length.toLocaleString()} tone="neutral" />
        <KpiCard label="Time range" value={`${meta.months.length} months`} sub={{ text: `${meta.months[0]} – ${meta.months[meta.months.length - 1]}` }} />
      </Grid>

      <div className="mt-4 grid grid-cols-2 gap-4">
        <Section title="Dimensions">
          <div className="mb-2"><div className="text-xs font-medium uppercase text-slate-400">Departments ({meta.departments.length})</div>{meta.departments.map((d) => <Chip key={d}>{d}</Chip>)}</div>
          <div className="mb-2"><div className="text-xs font-medium uppercase text-slate-400">Regions ({meta.regions.length})</div>{meta.regions.map((d) => <Chip key={d}>{d}</Chip>)}</div>
          <div className="mb-2"><div className="text-xs font-medium uppercase text-slate-400">Products ({meta.products.length})</div>{meta.products.map((d) => <Chip key={d}>{d}</Chip>)}</div>
          <div><div className="text-xs font-medium uppercase text-slate-400">Customer segments</div>{meta.segments.map((d) => <Chip key={d}>{d}</Chip>)}</div>
        </Section>

        <Section title="Cost categories">
          {meta.categories.map((c) => <Chip key={c}>{c}</Chip>)}
        </Section>

        <Section title="Derived measures (computed live, never stored)">
          <ul className="list-inside list-disc space-y-1">
            <li><strong>Profit</strong> = Revenue − Expenses</li>
            <li><strong>Budget variance</strong> = Actual − Budget (over/under)</li>
            <li><strong>Cost per headcount</strong> = Department expense ÷ headcount</li>
            <li><strong>Margin %</strong> = (Revenue − allocated cost) ÷ Revenue, where shared overhead is allocated to products by revenue share</li>
          </ul>
        </Section>

        <Section title="Notes & conventions">
          <ul className="list-inside list-disc space-y-1">
            <li>Currency is <strong>USD</strong>; fiscal year = calendar year.</li>
            <li>Region/Product filters are <strong>strict</strong>: cost-by-region shows only region-attributable spend (cloud, facilities); company-wide costs are tagged <em>Shared/Corporate</em>.</li>
            <li>Revenue has no department/category, so those filters don't affect revenue figures.</li>
            <li>Budget Variance in the dashboard builder refers to <strong>expense</strong> variance.</li>
            <li>Data is deterministic — regenerating produces the same numbers.</li>
          </ul>
        </Section>
      </div>
    </div>
  );
}
