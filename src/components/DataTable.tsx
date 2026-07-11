import { useState } from 'react';
import {
  useReactTable, getCoreRowModel, getSortedRowModel, flexRender,
  ColumnDef, SortingState,
} from '@tanstack/react-table';

export function DataTable<T>({
  columns, data, initialSort, maxHeight = 420,
}: {
  columns: ColumnDef<T, any>[];
  data: T[];
  initialSort?: SortingState;
  maxHeight?: number;
}) {
  const [sorting, setSorting] = useState<SortingState>(initialSort ?? []);
  const table = useReactTable({
    data,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  return (
    <div className="overflow-auto rounded-lg border border-slate-200" style={{ maxHeight }}>
      <table className="w-full border-collapse text-sm">
        <thead className="sticky top-0 z-10 bg-slate-100">
          {table.getHeaderGroups().map((hg) => (
            <tr key={hg.id}>
              {hg.headers.map((h) => {
                const sorted = h.column.getIsSorted();
                const align = (h.column.columnDef.meta as any)?.align ?? 'left';
                return (
                  <th
                    key={h.id}
                    onClick={h.column.getToggleSortingHandler()}
                    className={`select-none border-b border-slate-200 px-3 py-2 font-semibold text-slate-600 ${
                      h.column.getCanSort() ? 'cursor-pointer hover:bg-slate-200' : ''
                    } ${align === 'right' ? 'text-right' : 'text-left'}`}
                  >
                    {flexRender(h.column.columnDef.header, h.getContext())}
                    {sorted === 'asc' ? ' ▲' : sorted === 'desc' ? ' ▼' : ''}
                  </th>
                );
              })}
            </tr>
          ))}
        </thead>
        <tbody>
          {table.getRowModel().rows.map((row) => (
            <tr key={row.id} className="odd:bg-white even:bg-slate-50 hover:bg-brand-50">
              {row.getVisibleCells().map((cell) => {
                const align = (cell.column.columnDef.meta as any)?.align ?? 'left';
                return (
                  <td
                    key={cell.id}
                    className={`border-b border-slate-100 px-3 py-1.5 text-slate-700 ${align === 'right' ? 'text-right tabular-nums' : 'text-left'}`}
                  >
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
