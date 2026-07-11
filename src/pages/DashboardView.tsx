import { useState } from 'react';
import { useParams, useNavigate, Navigate } from 'react-router-dom';
import { useDashboards, dashboardStore } from '../state/dashboards';
import type { Widget, Dashboard } from '../types';
import { Card, ChartCard, ReportHeader, EmptyState } from '../components/ui';
import { WidgetRenderer } from '../components/WidgetRenderer';
import { AddWidgetModal } from '../dashboards/AddWidgetModal';

export default function DashboardView() {
  const { id } = useParams();
  const navigate = useNavigate();
  const dashboards = useDashboards();
  const dashboard = dashboards.find((d) => d.id === id);
  const [adding, setAdding] = useState(false);

  if (!dashboard) return <Navigate to="/" replace />;

  const update = (patch: Partial<Dashboard>) => dashboardStore.save({ ...dashboard, ...patch });
  const addWidget = (w: Widget) => { update({ widgets: [...dashboard.widgets, w] }); setAdding(false); };
  const removeWidget = (wid: string) => update({ widgets: dashboard.widgets.filter((w) => w.id !== wid) });
  const move = (idx: number, dir: -1 | 1) => {
    const next = [...dashboard.widgets];
    const j = idx + dir;
    if (j < 0 || j >= next.length) return;
    [next[idx], next[j]] = [next[j], next[idx]];
    update({ widgets: next });
  };
  const del = () => {
    if (confirm(`Delete dashboard "${dashboard.name}"? This cannot be undone.`)) {
      dashboardStore.remove(dashboard.id);
      navigate('/');
    }
  };

  return (
    <div>
      <div className="mb-4 flex items-start justify-between gap-4">
        <div className="flex-1">
          <input
            value={dashboard.name}
            onChange={(e) => update({ name: e.target.value })}
            className="w-full max-w-xl rounded-md border border-transparent px-1 text-xl font-bold text-slate-900 outline-none hover:border-slate-200 focus:border-brand-500 focus:bg-white"
          />
          <p className="mt-1 px-1 text-sm text-slate-500">
            {dashboard.widgets.length} widget{dashboard.widgets.length === 1 ? '' : 's'} ·
            {dashboard.builtIn ? ' example dashboard (editable)' : ' saved to this browser'} · responds to the global filter bar
          </p>
        </div>
        <div className="flex shrink-0 gap-2">
          <button onClick={() => setAdding(true)} className="rounded-md bg-brand-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-brand-700">+ Add widget</button>
          <button onClick={del} className="rounded-md border border-slate-300 px-3 py-1.5 text-sm text-[#D55E00] hover:bg-red-50">Delete</button>
        </div>
      </div>

      {dashboard.widgets.length === 0 ? (
        <EmptyState message="No widgets yet. Click “+ Add widget” to build your first chart." />
      ) : (
        <div className="grid grid-cols-2 gap-4">
          {dashboard.widgets.map((w, i) => (
            <ChartCard
              key={w.id}
              title={w.title}
              description={`${w.metric} · ${w.breakdown} · ${w.chartType}`}
              right={
                <div className="flex items-center gap-1 text-slate-400">
                  <button onClick={() => move(i, -1)} disabled={i === 0} className="rounded px-1.5 py-0.5 hover:bg-slate-100 disabled:opacity-30" title="Move up">↑</button>
                  <button onClick={() => move(i, 1)} disabled={i === dashboard.widgets.length - 1} className="rounded px-1.5 py-0.5 hover:bg-slate-100 disabled:opacity-30" title="Move down">↓</button>
                  <button onClick={() => removeWidget(w.id)} className="rounded px-1.5 py-0.5 hover:bg-red-50 hover:text-[#D55E00]" title="Remove">✕</button>
                </div>
              }
            >
              <WidgetRenderer widget={w} height={260} />
            </ChartCard>
          ))}
        </div>
      )}

      {adding && <AddWidgetModal onAdd={addWidget} onClose={() => setAdding(false)} />}
    </div>
  );
}
