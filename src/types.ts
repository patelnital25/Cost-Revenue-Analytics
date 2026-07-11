// Domain types for the Meridian Analytics prototype.

export type CostNature = 'Fixed' | 'Variable';
export type RevenueType = 'Recurring' | 'OneTime';
export type Segment = 'Enterprise' | 'Mid-Market' | 'SMB';

export interface ExpenseRecord {
  month: string; // YYYY-MM
  department: string;
  category: string;
  costNature: CostNature;
  region: string; // may be "Shared/Corporate"
  product: string; // may be "Shared/Corporate"
  amountActual: number;
  amountBudget: number;
}

export interface RevenueRecord {
  month: string;
  product: string;
  region: string;
  customerSegment: Segment;
  revenueType: RevenueType;
  amountActual: number;
  amountBudget: number;
}

export interface HeadcountRecord {
  month: string;
  department: string;
  headcount: number;
}

export interface Meta {
  company: string;
  currency: string;
  generatedFrom: string;
  generatedTo: string;
  months: string[];
  departments: string[];
  regions: string[];
  products: string[];
  segments: Segment[];
  revenueTypes: RevenueType[];
  categories: string[];
  shared: string;
}

// ---- Global filter state --------------------------------------------------
export interface FilterState {
  startMonth: string;
  endMonth: string;
  departments: string[]; // empty = all
  regions: string[];
  products: string[];
  categories: string[];
}

// ---- Custom dashboard model ----------------------------------------------
export type Metric =
  | 'Expense (Actual)'
  | 'Expense (Budget)'
  | 'Revenue (Actual)'
  | 'Revenue (Budget)'
  | 'Profit'
  | 'Budget Variance'
  | 'Cost per Headcount';

export type Breakdown =
  | 'Department'
  | 'Region'
  | 'Product'
  | 'Category'
  | 'Month'
  | 'Cost Nature'
  | 'Customer Segment'
  | 'Revenue Type';

export type ChartType = 'Bar' | 'Line' | 'Pie';

export interface WidgetFilters {
  departments?: string[];
  regions?: string[];
  products?: string[];
  categories?: string[];
}

export interface Widget {
  id: string;
  title: string;
  metric: Metric;
  breakdown: Breakdown;
  chartType: ChartType;
  filters?: WidgetFilters;
}

export interface Dashboard {
  id: string;
  name: string;
  widgets: Widget[];
  builtIn?: boolean;
}
