import { useState } from 'react';
import { NavLink } from 'react-router-dom';
import { REPORTS } from '../../reports/registry';
import { useDashboards } from '../../state/dashboards';
import { meta } from '../../lib/data';

const linkBase = 'block rounded-md px-3 py-1.5 text-sm transition-colors';
function cls({ isActive }: { isActive: boolean }) {
  return `${linkBase} ${isActive ? 'bg-brand-600 text-white font-medium' : 'text-slate-300 hover:bg-shell-800 hover:text-white'}`;
}

export function Sidebar() {
  const [reportsOpen, setReportsOpen] = useState(true);
  const [dashOpen, setDashOpen] = useState(true);
  const dashboards = useDashboards();

  return (
    <aside className="flex h-screen w-64 flex-col overflow-y-auto bg-shell-900 text-slate-200">
      <div className="border-b border-shell-700 px-5 py-4">
        <div className="text-lg font-bold text-white">Meridian</div>
        <div className="text-xs text-slate-400">Cost &amp; Revenue Analytics</div>
      </div>

      <nav className="flex-1 space-y-1 px-3 py-3">
        <NavLink to="/" end className={cls}>Home — P&amp;L Summary</NavLink>

        <div className="pt-2">
          <button
            onClick={() => setReportsOpen((o) => !o)}
            className="flex w-full items-center justify-between px-3 py-1.5 text-xs font-semibold uppercase tracking-wide text-slate-400 hover:text-slate-200"
          >
            <span>Standard Reports</span>
            <span>{reportsOpen ? '▾' : '▸'}</span>
          </button>
          {reportsOpen && (
            <div className="mt-1 space-y-0.5">
              {REPORTS.map((r) => (
                <NavLink key={r.id} to={`/reports/${r.path}`} className={cls}>{r.title}</NavLink>
              ))}
            </div>
          )}
        </div>

        <div className="pt-2">
          <button
            onClick={() => setDashOpen((o) => !o)}
            className="flex w-full items-center justify-between px-3 py-1.5 text-xs font-semibold uppercase tracking-wide text-slate-400 hover:text-slate-200"
          >
            <span>Custom Dashboards</span>
            <span>{dashOpen ? '▾' : '▸'}</span>
          </button>
          {dashOpen && (
            <div className="mt-1 space-y-0.5">
              {dashboards.map((d) => (
                <NavLink key={d.id} to={`/dashboards/${d.id}`} className={cls}>{d.name}</NavLink>
              ))}
              <NavLink to="/dashboards/new" className={({ isActive }) => `${cls({ isActive })} mt-1 border border-dashed border-shell-700`}>
                + New Dashboard
              </NavLink>
            </div>
          )}
        </div>

        <div className="pt-2">
          <NavLink to="/glossary" className={cls}>Data &amp; Glossary</NavLink>
        </div>
      </nav>

      <div className="border-t border-shell-700 px-5 py-3 text-[11px] leading-relaxed text-slate-500">
        {meta.company}<br />
        {meta.months[0]} – {meta.months[meta.months.length - 1]} · {meta.currency}<br />
        <span className="text-slate-600">Prototype · synthetic data</span>
      </div>
    </aside>
  );
}
