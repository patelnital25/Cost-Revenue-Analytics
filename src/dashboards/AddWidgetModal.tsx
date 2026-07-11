import { useMemo, useState } from 'react';
import type { Widget, Metric, Breakdown, ChartType } from '../types';
import { allowedBreakdowns } from '../lib/aggregate';
import { meta } from '../lib/data';
import { MultiSelect } from '../components/layout/MultiSelect';
import { WidgetRenderer } from '../components/WidgetRenderer';

const METRICS: Metric[] = [
  'Expense (Actual)', 'Expense (Budget)', 'Revenue (Actual)', 'Revenue (Budget)',
  'Profit', 'Budget Variance', 'Cost per Headcount',
];
const CHART_TYPES: ChartType[] = ['Bar', 'Line', 'Pie'];

// Chart-type availability rules from the spec.
function chartAllowed(ct: ChartType, breakdown: Breakdown): boolean {
  if (ct === 'Line') return breakdown === 'Month'; // trend only
  if (ct === 'Pie') return breakdown !== 'Month'; // share of a single slice, not a trend
  return true; // Bar always
}

export function AddWidgetModal({ onAdd, onClose }: { onAdd: (w: Widget) => void; onClose: () => void }) {
  const [metric, setMetric] = useState<Metric>('Expense (Actual)');
  const breakdowns = useMemo(() => allowedBreakdowns(metric), [metric]);
  const [breakdown, setBreakdown] = useState<Breakdown>(breakdowns[0]);
  const [chartType, setChartType] = useState<ChartType>('Bar');
  const [title, setTitle] = useState('');
  const [departments, setDepts] = useState<string[]>([]);
  const [regions, setRegions] = useState<string[]>([]);
  const [products, setProducts] = useState<string[]>([]);
  const [categories, setCats] = useState<string[]>([]);

  // Keep selections valid when metric changes.
  function onMetric(m: Metric) {
    setMetric(m);
    const bs = allowedBreakdowns(m);
    if (!bs.includes(breakdown)) setBreakdown(bs[0]);
    if (!chartAllowed(chartType, bs.includes(breakdown) ? breakdown : bs[0])) setChartType('Bar');
  }
  function onBreakdown(b: Breakdown) {
    setBreakdown(b);
    if (!chartAllowed(chartType, b)) setChartType('Bar');
  }

  const preview: Widget = {
    id: 'preview', title: title || `${metric} by ${breakdown}`, metric, breakdown, chartType,
    filters: { departments, regions, products, categories },
  };

  const Segmented = <T extends string>({ options, value, onChange, disabled }: { options: T[]; value: T; onChange: (v: T) => void; disabled?: (v: T) => boolean }) => (
    <div className="flex flex-wrap gap-1.5">
      {options.map((o) => {
        const dis = disabled?.(o);
        return (
          <button key={o} disabled={dis} onClick={() => onChange(o)}
            className={`rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors ${
              value === o ? 'border-brand-600 bg-brand-600 text-white'
                : dis ? 'cursor-not-allowed border-slate-200 bg-slate-50 text-slate-300'
                : 'border-slate-300 bg-white text-slate-700 hover:border-slate-400'
            }`}>{o}</button>
        );
      })}
    </div>
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-6" onClick={onClose}>
      <div className="flex max-h-[90vh] w-[900px] flex-col overflow-hidden rounded-xl bg-white shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3">
          <h2 className="text-base font-semibold text-slate-800">Add widget</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-700">✕</button>
        </div>

        <div className="grid flex-1 grid-cols-2 gap-5 overflow-y-auto p-5">
          {/* Left: choices */}
          <div className="space-y-4">
            <div>
              <div className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-slate-400">1 · Metric</div>
              <Segmented options={METRICS} value={metric} onChange={onMetric} />
            </div>
            <div>
              <div className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-slate-400">2 · Breakdown</div>
              <Segmented options={breakdowns} value={breakdown} onChange={onBreakdown} />
            </div>
            <div>
              <div className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-slate-400">3 · Chart type</div>
              <Segmented options={CHART_TYPES} value={chartType} onChange={setChartType} disabled={(ct) => !chartAllowed(ct, breakdown)} />
              <p className="mt-1 text-[11px] text-slate-400">Line needs a Month breakdown; Pie can't be used on a trend.</p>
            </div>
            <div>
              <div className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-slate-400">4 · Widget filters (optional)</div>
              <div className="flex flex-wrap gap-2">
                <MultiSelect label="Dept" options={meta.departments} selected={departments} onChange={setDepts} />
                <MultiSelect label="Region" options={meta.regions} selected={regions} onChange={setRegions} />
                <MultiSelect label="Product" options={meta.products} selected={products} onChange={setProducts} />
                <MultiSelect label="Category" options={meta.categories} selected={categories} onChange={setCats} width={200} />
              </div>
            </div>
            <div>
              <div className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-slate-400">Title</div>
              <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder={`${metric} by ${breakdown}`}
                className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-sm outline-none focus:border-brand-500" />
            </div>
          </div>

          {/* Right: live preview */}
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
            <div className="mb-2 text-xs font-semibold text-slate-600">Preview</div>
            <div className="rounded-md bg-white p-2"><WidgetRenderer widget={preview} height={300} /></div>
          </div>
        </div>

        <div className="flex justify-end gap-2 border-t border-slate-200 px-5 py-3">
          <button onClick={onClose} className="rounded-md border border-slate-300 px-3 py-1.5 text-sm text-slate-600 hover:bg-slate-50">Cancel</button>
          <button onClick={() => onAdd({ ...preview, id: 'w-' + Math.random().toString(36).slice(2, 9), title: title || `${metric} by ${breakdown}` })}
            className="rounded-md bg-brand-600 px-4 py-1.5 text-sm font-medium text-white hover:bg-brand-700">Add to dashboard</button>
        </div>
      </div>
    </div>
  );
}
