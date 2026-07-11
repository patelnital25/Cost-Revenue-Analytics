import { useEffect, useRef, useState } from 'react';

export function MultiSelect({
  label, options, selected, onChange, width = 160,
}: {
  label: string; options: string[]; selected: string[]; onChange: (v: string[]) => void; width?: number;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onDoc(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, []);

  const toggle = (opt: string) => {
    onChange(selected.includes(opt) ? selected.filter((s) => s !== opt) : [...selected, opt]);
  };

  const summary = selected.length === 0 ? 'All' : selected.length === 1 ? selected[0] : `${selected.length} selected`;

  return (
    <div className="relative" ref={ref} style={{ width }}>
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center justify-between gap-2 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-left text-xs hover:border-slate-400"
      >
        <span className="truncate">
          <span className="text-slate-400">{label}: </span>
          <span className={selected.length ? 'font-medium text-slate-800' : 'text-slate-500'}>{summary}</span>
        </span>
        <span className="text-slate-400">▾</span>
      </button>
      {open && (
        <div className="absolute z-30 mt-1 max-h-72 w-64 overflow-auto rounded-md border border-slate-200 bg-white p-1 shadow-lg">
          <button
            onClick={() => onChange([])}
            className="mb-1 w-full rounded px-2 py-1 text-left text-xs text-brand-600 hover:bg-brand-50"
          >
            Clear (show all)
          </button>
          {options.map((opt) => (
            <label key={opt} className="flex cursor-pointer items-center gap-2 rounded px-2 py-1 text-xs hover:bg-slate-50">
              <input type="checkbox" checked={selected.includes(opt)} onChange={() => toggle(opt)} className="accent-brand-600" />
              <span className="truncate text-slate-700">{opt}</span>
            </label>
          ))}
        </div>
      )}
    </div>
  );
}
