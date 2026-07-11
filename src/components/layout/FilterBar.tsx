import { useFilters } from '../../state/FilterContext';
import { meta } from '../../lib/data';
import { fmtMonth } from '../../lib/format';
import { MultiSelect } from './MultiSelect';

export function FilterBar() {
  const { filters, patch, reset, isDefault } = useFilters();

  return (
    <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 bg-white px-6 py-2.5">
      <span className="mr-1 text-xs font-semibold uppercase tracking-wide text-slate-400">Filters</span>

      {/* Date range */}
      <div className="flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2 py-1 text-xs">
        <select
          value={filters.startMonth}
          onChange={(e) => patch({ startMonth: e.target.value > filters.endMonth ? filters.endMonth : e.target.value })}
          className="bg-transparent font-medium text-slate-800 outline-none"
        >
          {meta.months.map((m) => <option key={m} value={m}>{fmtMonth(m)}</option>)}
        </select>
        <span className="text-slate-400">→</span>
        <select
          value={filters.endMonth}
          onChange={(e) => patch({ endMonth: e.target.value < filters.startMonth ? filters.startMonth : e.target.value })}
          className="bg-transparent font-medium text-slate-800 outline-none"
        >
          {meta.months.map((m) => <option key={m} value={m}>{fmtMonth(m)}</option>)}
        </select>
      </div>

      <MultiSelect label="Dept" options={meta.departments} selected={filters.departments} onChange={(v) => patch({ departments: v })} />
      <MultiSelect label="Region" options={meta.regions} selected={filters.regions} onChange={(v) => patch({ regions: v })} />
      <MultiSelect label="Product" options={meta.products} selected={filters.products} onChange={(v) => patch({ products: v })} />
      <MultiSelect label="Category" options={meta.categories} selected={filters.categories} onChange={(v) => patch({ categories: v })} width={200} />

      {!isDefault && (
        <button onClick={reset} className="rounded-md border border-slate-300 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50">
          Reset
        </button>
      )}
      <div className="ml-auto text-xs text-slate-400">
        {fmtMonth(filters.startMonth)} – {fmtMonth(filters.endMonth)}
      </div>
    </div>
  );
}
