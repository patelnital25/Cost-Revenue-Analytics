import { ReactNode } from 'react';
import { fmtCompact, fmtSignedPct } from '../lib/format';

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div className={`rounded-xl border border-slate-200 bg-white shadow-sm ${className}`}>{children}</div>
  );
}

export function ChartCard({
  title, description, children, right,
}: {
  title: string; description?: string; children: ReactNode; right?: ReactNode;
}) {
  return (
    <Card className="p-4">
      <div className="mb-3 flex items-start justify-between gap-4">
        <div>
          <h3 className="text-sm font-semibold text-slate-800">{title}</h3>
          {description && <p className="mt-0.5 text-xs text-slate-500">{description}</p>}
        </div>
        {right}
      </div>
      {children}
    </Card>
  );
}

// KPI tile with optional variance/margin footnote
export function KpiCard({
  label, value, sub, tone = 'neutral',
}: {
  label: string; value: string; sub?: { text: string; good?: boolean }; tone?: 'revenue' | 'expense' | 'profit' | 'neutral';
}) {
  const bar = {
    revenue: 'bg-[#0072B2]', expense: 'bg-[#D55E00]', profit: 'bg-[#009E73]', neutral: 'bg-slate-400',
  }[tone];
  return (
    <Card className="relative overflow-hidden p-4">
      <div className={`absolute left-0 top-0 h-full w-1 ${bar}`} />
      <div className="pl-2">
        <div className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</div>
        <div className="mt-1 text-2xl font-bold tabular-nums text-slate-900">{value}</div>
        {sub && (
          <div className={`mt-1 text-xs font-medium ${sub.good === undefined ? 'text-slate-500' : sub.good ? 'text-[#009E73]' : 'text-[#D55E00]'}`}>
            {sub.text}
          </div>
        )}
      </div>
    </Card>
  );
}

export function varianceSub(actual: number, budget: number, overIsBad = true) {
  const diff = actual - budget;
  const pct = budget ? (diff / budget) * 100 : 0;
  const over = diff >= 0;
  return {
    text: `${fmtCompact(diff)} vs budget (${fmtSignedPct(pct)})`,
    good: overIsBad ? !over : over,
  };
}

// Page header used on every report
export function ReportHeader({ title, question }: { title: string; question: string }) {
  return (
    <div className="mb-5">
      <h1 className="text-xl font-bold text-slate-900">{title}</h1>
      <p className="mt-1 text-sm text-slate-500">{question}</p>
    </div>
  );
}

export function Grid({ cols = 2, children }: { cols?: 1 | 2 | 3 | 4; children: ReactNode }) {
  const map = { 1: 'grid-cols-1', 2: 'grid-cols-2', 3: 'grid-cols-3', 4: 'grid-cols-4' };
  return <div className={`grid gap-4 ${map[cols]}`}>{children}</div>;
}

export function EmptyState({ message }: { message: string }) {
  return (
    <div className="flex h-64 items-center justify-center rounded-lg border border-dashed border-slate-300 bg-slate-50 text-sm text-slate-500">
      {message}
    </div>
  );
}
