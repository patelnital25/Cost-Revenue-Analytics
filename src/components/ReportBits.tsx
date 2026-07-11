import { useMemo } from 'react';
import { ColumnDef } from '@tanstack/react-table';
import { DataTable } from './DataTable';
import type { Point } from '../lib/aggregate';
import { fmtCurrency, fmtMonth, fmtSignedPct } from '../lib/format';

const right = { meta: { align: 'right' } };

// Table for a single-metric breakdown, with share-of-total.
export function SeriesTable({
  points, dimensionLabel, valueLabel = 'Amount', isMonth = false,
}: {
  points: Point[]; dimensionLabel: string; valueLabel?: string; isMonth?: boolean;
}) {
  const total = points.reduce((s, p) => s + p.value, 0) || 1;
  const columns = useMemo<ColumnDef<Point, any>[]>(() => [
    { accessorKey: 'name', header: dimensionLabel, cell: (c) => (isMonth ? fmtMonth(c.getValue()) : c.getValue()) },
    { accessorKey: 'value', header: valueLabel, ...right, cell: (c) => fmtCurrency(c.getValue()) },
    { id: 'share', header: '% of total', ...right, accessorFn: (r) => r.value / total, cell: (c) => `${(c.getValue() * 100).toFixed(1)}%` },
  ], [dimensionLabel, valueLabel, isMonth, total]);
  return <DataTable columns={columns} data={points} initialSort={isMonth ? [] : [{ id: 'value', desc: true }]} />;
}

export interface VarRow { name: string; actual: number; budget: number }

// Budget-vs-actual table with variance + % variance, colored.
export function VarianceTable({
  rows, dimensionLabel, overIsBad = true, isMonth = false,
}: {
  rows: VarRow[]; dimensionLabel: string; overIsBad?: boolean; isMonth?: boolean;
}) {
  const columns = useMemo<ColumnDef<VarRow, any>[]>(() => [
    { accessorKey: 'name', header: dimensionLabel, cell: (c) => (isMonth ? fmtMonth(c.getValue()) : c.getValue()) },
    { accessorKey: 'budget', header: 'Budget', ...right, cell: (c) => fmtCurrency(c.getValue()) },
    { accessorKey: 'actual', header: 'Actual', ...right, cell: (c) => fmtCurrency(c.getValue()) },
    { id: 'variance', header: 'Variance', ...right, accessorFn: (r) => r.actual - r.budget, cell: (c) => {
      const v = c.getValue() as number;
      const bad = overIsBad ? v > 0 : v < 0;
      return <span className={bad ? 'font-semibold text-[#D55E00]' : 'text-[#009E73]'}>{fmtCurrency(v)}</span>;
    } },
    { id: 'pct', header: '% var', ...right, accessorFn: (r) => (r.budget ? (r.actual - r.budget) / r.budget : 0), cell: (c) => {
      const v = (c.getValue() as number) * 100;
      const bad = overIsBad ? v > 0 : v < 0;
      return <span className={bad ? 'text-[#D55E00]' : 'text-[#009E73]'}>{fmtSignedPct(v)}</span>;
    } },
  ], [dimensionLabel, overIsBad, isMonth]);
  return <DataTable columns={columns} data={rows} initialSort={[{ id: 'variance', desc: true }]} />;
}
