import expensesJson from '../data/expenses.json';
import revenueJson from '../data/revenue.json';
import headcountJson from '../data/headcount.json';
import metaJson from '../data/meta.json';
import type { ExpenseRecord, RevenueRecord, HeadcountRecord, Meta } from '../types';

export const expenses = expensesJson as ExpenseRecord[];
export const revenue = revenueJson as RevenueRecord[];
export const headcount = headcountJson as HeadcountRecord[];
export const meta = metaJson as Meta;

// Fast lookup: total headcount for a given month/department.
const hcMap = new Map<string, number>();
for (const h of headcount) hcMap.set(`${h.month}|${h.department}`, h.headcount);
export const headcountFor = (month: string, department: string): number =>
  hcMap.get(`${month}|${department}`) ?? 0;
