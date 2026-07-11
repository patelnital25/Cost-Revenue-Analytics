import '@tanstack/react-table';

declare module '@tanstack/react-table' {
  // Allow a per-column text alignment hint used by DataTable.
  interface ColumnMeta<TData extends unknown, TValue> {
    align?: 'left' | 'right';
  }
}
