import { expenses, revenue, headcount, meta, headcountFor } from './data';
import type {
  ExpenseRecord, RevenueRecord, FilterState, Metric, Breakdown, WidgetFilters,
} from '../types';

// ---------------------------------------------------------------------------
// Range + filtering
// ---------------------------------------------------------------------------
export function monthsInRange(f: FilterState): string[] {
  return meta.months.filter((m) => m >= f.startMonth && m <= f.endMonth);
}

const has = (arr: string[] | undefined) => Array.isArray(arr) && arr.length > 0;

/**
 * Global + optional widget filters applied to expenses.
 * Region/product/category/department filters are STRICT: a record is kept only
 * if its own value is in the selected set. (So filtering Region=EMEA yields the
 * costs attributable to EMEA; company-wide "Shared/Corporate" costs drop out.)
 */
export function filterExpenses(f: FilterState, wf?: WidgetFilters): ExpenseRecord[] {
  const depts = has(wf?.departments) ? wf!.departments! : f.departments;
  const regions = has(wf?.regions) ? wf!.regions! : f.regions;
  const products = has(wf?.products) ? wf!.products! : f.products;
  const cats = has(wf?.categories) ? wf!.categories! : f.categories;
  return expenses.filter((e) => {
    if (e.month < f.startMonth || e.month > f.endMonth) return false;
    if (has(depts) && !depts.includes(e.department)) return false;
    if (has(regions) && !regions.includes(e.region)) return false;
    if (has(products) && !products.includes(e.product)) return false;
    if (has(cats) && !cats.includes(e.category)) return false;
    return true;
  });
}

/** Revenue has no department/category dimension, so those filters are ignored. */
export function filterRevenue(f: FilterState, wf?: WidgetFilters): RevenueRecord[] {
  const regions = has(wf?.regions) ? wf!.regions! : f.regions;
  const products = has(wf?.products) ? wf!.products! : f.products;
  return revenue.filter((r) => {
    if (r.month < f.startMonth || r.month > f.endMonth) return false;
    if (has(regions) && !regions.includes(r.region)) return false;
    if (has(products) && !products.includes(r.product)) return false;
    return true;
  });
}

// ---------------------------------------------------------------------------
// Small utilities
// ---------------------------------------------------------------------------
export const sum = <T>(arr: T[], f: (x: T) => number): number =>
  arr.reduce((s, x) => s + f(x), 0);

export function groupSum<T>(arr: T[], key: (x: T) => string, val: (x: T) => number): Map<string, number> {
  const m = new Map<string, number>();
  for (const x of arr) m.set(key(x), (m.get(key(x)) ?? 0) + val(x));
  return m;
}

// ---------------------------------------------------------------------------
// Dimension extractors
// ---------------------------------------------------------------------------
function expenseDim(b: Breakdown, e: ExpenseRecord): string | null {
  switch (b) {
    case 'Department': return e.department;
    case 'Region': return e.region;
    case 'Product': return e.product;
    case 'Category': return e.category;
    case 'Month': return e.month;
    case 'Cost Nature': return e.costNature;
    default: return null; // Segment / Revenue Type not on expenses
  }
}
function revenueDim(b: Breakdown, r: RevenueRecord): string | null {
  switch (b) {
    case 'Region': return r.region;
    case 'Product': return r.product;
    case 'Month': return r.month;
    case 'Customer Segment': return r.customerSegment;
    case 'Revenue Type': return r.revenueType;
    default: return null; // Department / Category / Cost Nature not on revenue
  }
}

// Which breakdowns make sense for a metric (drives the wizard's options).
export function allowedBreakdowns(metric: Metric): Breakdown[] {
  switch (metric) {
    case 'Expense (Actual)':
    case 'Expense (Budget)':
    case 'Budget Variance':
      return ['Department', 'Region', 'Product', 'Category', 'Month', 'Cost Nature'];
    case 'Revenue (Actual)':
    case 'Revenue (Budget)':
      return ['Region', 'Product', 'Month', 'Customer Segment', 'Revenue Type'];
    case 'Profit':
      return ['Region', 'Product', 'Month'];
    case 'Cost per Headcount':
      return ['Department', 'Month'];
    default:
      return ['Month'];
  }
}

export interface Point { name: string; value: number }

// Chronological sort for months, value-desc otherwise.
function sortPoints(points: Point[], breakdown: Breakdown): Point[] {
  if (breakdown === 'Month') return points.sort((a, b) => a.name.localeCompare(b.name));
  return points.sort((a, b) => b.value - a.value);
}

// ---------------------------------------------------------------------------
// The core: compute a metric broken down by a dimension, under filters.
// ---------------------------------------------------------------------------
export function computeSeries(
  metric: Metric,
  breakdown: Breakdown,
  f: FilterState,
  wf?: WidgetFilters,
): Point[] {
  const exp = filterExpenses(f, wf);
  const rev = filterRevenue(f, wf);

  switch (metric) {
    case 'Expense (Actual)':
    case 'Expense (Budget)': {
      const pick = metric === 'Expense (Actual)' ? (e: ExpenseRecord) => e.amountActual : (e: ExpenseRecord) => e.amountBudget;
      const m = new Map<string, number>();
      for (const e of exp) {
        const k = expenseDim(breakdown, e);
        if (k == null) continue;
        m.set(k, (m.get(k) ?? 0) + pick(e));
      }
      return sortPoints([...m].map(([name, value]) => ({ name, value })), breakdown);
    }
    case 'Revenue (Actual)':
    case 'Revenue (Budget)': {
      const pick = metric === 'Revenue (Actual)' ? (r: RevenueRecord) => r.amountActual : (r: RevenueRecord) => r.amountBudget;
      const m = new Map<string, number>();
      for (const r of rev) {
        const k = revenueDim(breakdown, r);
        if (k == null) continue;
        m.set(k, (m.get(k) ?? 0) + pick(r));
      }
      return sortPoints([...m].map(([name, value]) => ({ name, value })), breakdown);
    }
    case 'Budget Variance': {
      // Expense variance: Actual - Budget (positive = over budget)
      const m = new Map<string, number>();
      for (const e of exp) {
        const k = expenseDim(breakdown, e);
        if (k == null) continue;
        m.set(k, (m.get(k) ?? 0) + (e.amountActual - e.amountBudget));
      }
      return sortPoints([...m].map(([name, value]) => ({ name, value })), breakdown);
    }
    case 'Profit': {
      if (breakdown === 'Month') {
        // Clean at month level: all revenue and all expense fall in the month.
        const rMap = groupSum(rev, (r) => r.month, (r) => r.amountActual);
        const eMap = groupSum(exp, (e) => e.month, (e) => e.amountActual);
        const keys = new Set<string>([...rMap.keys(), ...eMap.keys()]);
        return sortPoints([...keys].map((k) => ({ name: k, value: (rMap.get(k) ?? 0) - (eMap.get(k) ?? 0) })), breakdown);
      }
      // Product / Region: use allocated cost so shared overhead is fairly charged.
      const dim = breakdown === 'Product' ? 'Product' : 'Region';
      return allocatedProfit(exp, rev, dim).map((r) => ({ name: r.name, value: r.profit }));
    }
    case 'Cost per Headcount': {
      if (breakdown === 'Month') {
        const months = monthsInRange(f);
        return months.map((mo) => {
          const cost = sum(exp.filter((e) => e.month === mo), (e) => e.amountActual);
          const hc = sum(headcount.filter((h) => h.month === mo && (!has(f.departments) || f.departments.includes(h.department))), (h) => h.headcount);
          return { name: mo, value: hc ? cost / hc : 0 };
        });
      }
      // by Department: total expense / average monthly headcount over the range
      const months = monthsInRange(f);
      const byDept = groupSum(exp, (e) => e.department, (e) => e.amountActual);
      const points: Point[] = [];
      for (const [dept, cost] of byDept) {
        const avgHc = sum(months, (mo) => headcountFor(mo, dept)) / (months.length || 1);
        points.push({ name: dept, value: avgHc ? cost / avgHc : 0 });
      }
      return sortPoints(points, breakdown);
    }
  }
  return [];
}

// ---------------------------------------------------------------------------
// Allocated profitability by Product or Region.
//   allocatedCost = direct cost (tagged to the dim) + share of shared overhead
//   overhead is split across dimension members by their revenue share.
// This is what makes the "AI Copilot is the low-margin product" story real.
// ---------------------------------------------------------------------------
export interface MarginRow {
  name: string; revenue: number; directCost: number; allocatedOverhead: number;
  totalCost: number; profit: number; margin: number;
}
export function allocatedProfit(exp: ExpenseRecord[], rev: RevenueRecord[], dim: 'Product' | 'Region'): MarginRow[] {
  const field: 'product' | 'region' = dim === 'Product' ? 'product' : 'region';
  const universe = dim === 'Product' ? meta.products : meta.regions;

  const revByDim = new Map<string, number>();
  for (const r of rev) revByDim.set(r[field], (revByDim.get(r[field]) ?? 0) + r.amountActual);
  const totalRev = sum([...revByDim.values()], (v) => v) || 1;

  const directByDim = new Map<string, number>();
  let sharedPool = 0;
  for (const e of exp) {
    const v = e[field];
    if (universe.includes(v)) directByDim.set(v, (directByDim.get(v) ?? 0) + e.amountActual);
    else sharedPool += e.amountActual; // "Shared/Corporate"
  }

  return universe.map((name) => {
    const revenue = revByDim.get(name) ?? 0;
    const directCost = directByDim.get(name) ?? 0;
    const allocatedOverhead = sharedPool * (revenue / totalRev);
    const totalCost = directCost + allocatedOverhead;
    const profit = revenue - totalCost;
    return { name, revenue, directCost, allocatedOverhead, totalCost, profit, margin: revenue ? (profit / revenue) * 100 : 0 };
  }).sort((a, b) => b.revenue - a.revenue);
}

// ---------------------------------------------------------------------------
// P&L trend: revenue / expense / profit per month over the range.
// ---------------------------------------------------------------------------
export interface PnlPoint { month: string; revenue: number; expense: number; profit: number; revenueBudget: number; expenseBudget: number }
export function pnlByMonth(f: FilterState): PnlPoint[] {
  const exp = filterExpenses(f);
  const rev = filterRevenue(f);
  const months = monthsInRange(f);
  const eA = groupSum(exp, (e) => e.month, (e) => e.amountActual);
  const eB = groupSum(exp, (e) => e.month, (e) => e.amountBudget);
  const rA = groupSum(rev, (r) => r.month, (r) => r.amountActual);
  const rB = groupSum(rev, (r) => r.month, (r) => r.amountBudget);
  return months.map((m) => {
    const revenueA = rA.get(m) ?? 0;
    const expenseA = eA.get(m) ?? 0;
    return {
      month: m,
      revenue: revenueA,
      expense: expenseA,
      profit: revenueA - expenseA,
      revenueBudget: rB.get(m) ?? 0,
      expenseBudget: eB.get(m) ?? 0,
    };
  });
}

// KPI totals for the current filter context.
export function kpis(f: FilterState) {
  const exp = filterExpenses(f);
  const rev = filterRevenue(f);
  const revenueA = sum(rev, (r) => r.amountActual);
  const expenseA = sum(exp, (e) => e.amountActual);
  const revenueB = sum(rev, (r) => r.amountBudget);
  const expenseB = sum(exp, (e) => e.amountBudget);
  return {
    revenue: revenueA,
    expense: expenseA,
    profit: revenueA - expenseA,
    margin: revenueA ? ((revenueA - expenseA) / revenueA) * 100 : 0,
    revenueBudget: revenueB,
    expenseBudget: expenseB,
    expenseVariance: expenseA - expenseB,
  };
}

// ---------------------------------------------------------------------------
// A time-series matrix: rows = months, one numeric column per series key.
// Used by stacked/grouped bar + multi-line report charts.
// ---------------------------------------------------------------------------
export interface MatrixRow { month: string; [series: string]: number | string }
export function monthMatrix(
  records: { month: string }[],
  seriesKey: (r: any) => string,
  value: (r: any) => number,
  months: string[],
): { rows: MatrixRow[]; series: string[] } {
  const seriesSet = new Set<string>();
  const perMonth = new Map<string, Map<string, number>>();
  for (const m of months) perMonth.set(m, new Map());
  for (const r of records) {
    const k = seriesKey(r);
    seriesSet.add(k);
    const mm = perMonth.get(r.month);
    if (mm) mm.set(k, (mm.get(k) ?? 0) + value(r));
  }
  const series = [...seriesSet];
  const rows: MatrixRow[] = months.map((m) => {
    const row: MatrixRow = { month: m };
    const mm = perMonth.get(m)!;
    for (const s of series) row[s] = mm.get(s) ?? 0;
    return row;
  });
  return { rows, series };
}
