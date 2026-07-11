import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { dashboardStore, newId } from '../state/dashboards';

// Creates a blank dashboard, persists it, and hands off to the editor.
export default function NewDashboard() {
  const navigate = useNavigate();
  const done = useRef(false);
  useEffect(() => {
    if (done.current) return;
    done.current = true;
    const count = dashboardStore.getAll().filter((d) => !d.builtIn).length + 1;
    const id = newId();
    dashboardStore.save({ id, name: `My Dashboard ${count}`, widgets: [] });
    navigate(`/dashboards/${id}`, { replace: true });
  }, [navigate]);
  return <div className="p-6 text-sm text-slate-500">Creating dashboard…</div>;
}
