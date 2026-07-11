import { useMemo } from 'react';
import type { Widget } from '../types';
import { useFilters } from '../state/FilterContext';
import { computeSeries } from '../lib/aggregate';
import { BarView, PieView, MultiLineView } from './charts/Charts';
import { EmptyState } from './ui';

// Renders a single dashboard widget from its (metric, breakdown, chartType) spec.
export function WidgetRenderer({ widget, height = 260 }: { widget: Widget; height?: number }) {
  const { filters } = useFilters();
  const data = useMemo(
    () => computeSeries(widget.metric, widget.breakdown, filters, widget.filters),
    [widget, filters],
  );

  if (!data.length) return <EmptyState message="No data for this selection." />;

  const diverging = widget.metric === 'Budget Variance' || widget.metric === 'Profit';

  if (widget.chartType === 'Pie') return <PieView data={data} height={height} />;
  if (widget.chartType === 'Line') {
    const rows = data.map((p) => ({ name: p.name, [widget.metric]: p.value }));
    return <MultiLineView rows={rows} series={[widget.metric]} xKey="name" height={height} />;
  }
  return <BarView data={data} height={height} diverging={diverging} colorByPoint={!diverging} />;
}
