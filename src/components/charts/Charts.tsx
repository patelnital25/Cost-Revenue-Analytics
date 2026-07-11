import {
  ResponsiveContainer, BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ReferenceLine,
} from 'recharts';
import type { Point } from '../../lib/aggregate';
import { fmtCompact, fmtMonthShort } from '../../lib/format';
import { colorAt, SEMANTIC } from '../../lib/palette';

const AXIS = { fontSize: 12, fill: '#475569' };
const GRID = '#e2e8f0';

const tooltipStyle = {
  contentStyle: { fontSize: 12, borderRadius: 8, border: '1px solid #e2e8f0', boxShadow: '0 4px 12px rgba(0,0,0,0.08)' },
  labelStyle: { fontWeight: 600, color: '#0f172a' },
};

const isMonth = (s: string) => /^\d{4}-\d{2}$/.test(s);
const tickFmt = (s: string) => (isMonth(s) ? fmtMonthShort(s) : s);

// ---- Single-series bar (comparison) ---------------------------------------
export function BarView({
  data, height = 300, colorByPoint = true, diverging = false, positiveGood = false,
}: {
  data: Point[]; height?: number; colorByPoint?: boolean; diverging?: boolean; positiveGood?: boolean;
}) {
  const posColor = positiveGood ? SEMANTIC.positive : SEMANTIC.negative;
  const negColor = positiveGood ? SEMANTIC.negative : SEMANTIC.positive;
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} margin={{ top: 8, right: 16, left: 8, bottom: 8 }}>
        <CartesianGrid strokeDasharray="3 3" stroke={GRID} vertical={false} />
        <XAxis dataKey="name" tick={AXIS} tickFormatter={tickFmt} interval={0} angle={data.length > 6 ? -20 : 0} textAnchor={data.length > 6 ? 'end' : 'middle'} height={data.length > 6 ? 60 : 30} />
        <YAxis tick={AXIS} tickFormatter={fmtCompact} width={70} />
        <Tooltip {...tooltipStyle} formatter={(v: number) => fmtCompact(v)} labelFormatter={tickFmt} />
        {diverging && <ReferenceLine y={0} stroke="#94a3b8" />}
        <Bar dataKey="value" radius={[4, 4, 0, 0]} isAnimationActive={false}>
          {data.map((d, i) => (
            <Cell
              key={i}
              fill={diverging ? (d.value >= 0 ? posColor : negColor) : colorByPoint ? colorAt(i) : SEMANTIC.revenue}
            />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

// ---- Pie (share of whole) --------------------------------------------------
export function PieView({ data, height = 300 }: { data: Point[]; height?: number }) {
  const total = data.reduce((s, d) => s + d.value, 0) || 1;
  return (
    <ResponsiveContainer width="100%" height={height}>
      <PieChart>
        <Pie
          data={data}
          dataKey="value"
          nameKey="name"
          cx="50%"
          cy="50%"
          outerRadius={height * 0.32}
          label={(e: any) => `${((e.value / total) * 100).toFixed(0)}%`}
          labelLine={false}
          isAnimationActive={false}
        >
          {data.map((_, i) => <Cell key={i} fill={colorAt(i)} />)}
        </Pie>
        <Tooltip {...tooltipStyle} formatter={(v: number, n: string) => [`${fmtCompact(v)} (${((v / total) * 100).toFixed(1)}%)`, n]} />
        <Legend wrapperStyle={{ fontSize: 12 }} />
      </PieChart>
    </ResponsiveContainer>
  );
}

// ---- Multi-line (trend) ----------------------------------------------------
export function MultiLineView({
  rows, series, xKey = 'month', height = 300, colors,
}: {
  rows: any[]; series: string[]; xKey?: string; height?: number; colors?: Record<string, string>;
}) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={rows} margin={{ top: 8, right: 16, left: 8, bottom: 8 }}>
        <CartesianGrid strokeDasharray="3 3" stroke={GRID} vertical={false} />
        <XAxis dataKey={xKey} tick={AXIS} tickFormatter={tickFmt} minTickGap={16} />
        <YAxis tick={AXIS} tickFormatter={fmtCompact} width={70} />
        <Tooltip {...tooltipStyle} formatter={(v: number) => fmtCompact(v)} labelFormatter={tickFmt} />
        {series.length > 1 && <Legend wrapperStyle={{ fontSize: 12 }} />}
        {series.map((s, i) => (
          <Line key={s} type="monotone" dataKey={s} stroke={colors?.[s] ?? colorAt(i)} strokeWidth={2} dot={false} isAnimationActive={false} />
        ))}
      </LineChart>
    </ResponsiveContainer>
  );
}

// ---- Stacked / grouped bar over months ------------------------------------
export function ColumnSeriesView({
  rows, series, xKey = 'month', height = 320, stacked = true, colors,
}: {
  rows: any[]; series: string[]; xKey?: string; height?: number; stacked?: boolean; colors?: Record<string, string>;
}) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={rows} margin={{ top: 8, right: 16, left: 8, bottom: 8 }}>
        <CartesianGrid strokeDasharray="3 3" stroke={GRID} vertical={false} />
        <XAxis dataKey={xKey} tick={AXIS} tickFormatter={tickFmt} minTickGap={12} />
        <YAxis tick={AXIS} tickFormatter={fmtCompact} width={70} />
        <Tooltip {...tooltipStyle} formatter={(v: number) => fmtCompact(v)} labelFormatter={tickFmt} />
        <Legend wrapperStyle={{ fontSize: 12 }} />
        {series.map((s, i) => (
          <Bar key={s} dataKey={s} stackId={stacked ? 'a' : undefined} fill={colors?.[s] ?? colorAt(i)} radius={stacked ? 0 : [3, 3, 0, 0]} isAnimationActive={false} />
        ))}
      </BarChart>
    </ResponsiveContainer>
  );
}

// ---- Revenue / Expense / Profit combo (P&L home) --------------------------
export function PnlView({ rows, height = 340 }: { rows: any[]; height?: number }) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={rows} margin={{ top: 8, right: 16, left: 8, bottom: 8 }}>
        <CartesianGrid strokeDasharray="3 3" stroke={GRID} vertical={false} />
        <XAxis dataKey="month" tick={AXIS} tickFormatter={fmtMonthShort} minTickGap={16} />
        <YAxis tick={AXIS} tickFormatter={fmtCompact} width={70} />
        <Tooltip {...tooltipStyle} formatter={(v: number) => fmtCompact(v)} labelFormatter={fmtMonthShort} />
        <Legend wrapperStyle={{ fontSize: 12 }} />
        <Line type="monotone" dataKey="revenue" name="Revenue" stroke={SEMANTIC.revenue} strokeWidth={2.5} dot={false} isAnimationActive={false} />
        <Line type="monotone" dataKey="expense" name="Expense" stroke={SEMANTIC.expense} strokeWidth={2.5} dot={false} isAnimationActive={false} />
        <Line type="monotone" dataKey="profit" name="Profit" stroke={SEMANTIC.profit} strokeWidth={2.5} dot={false} isAnimationActive={false} />
      </LineChart>
    </ResponsiveContainer>
  );
}
