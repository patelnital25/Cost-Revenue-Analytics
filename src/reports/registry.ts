// Metadata for the 18 standard reports. Drives the sidebar list and routes.
export interface ReportMeta {
  id: string;
  path: string; // under /reports/
  title: string;
  question: string; // the "what does this answer" line
  group: 'Cost' | 'Revenue' | 'Budget' | 'Profitability' | 'Action';
}

export const REPORTS: ReportMeta[] = [
  { id: 'cost-by-department', path: 'cost-by-department', title: 'Cost by Department', question: 'Which departments spend the most, and how is it trending?', group: 'Cost' },
  { id: 'cost-by-category', path: 'cost-by-category', title: 'Cost by Category', question: 'Where does the money go by type, and how much is fixed vs variable?', group: 'Cost' },
  { id: 'cost-by-region', path: 'cost-by-region', title: 'Cost by Region', question: 'How is attributable cost distributed across regions?', group: 'Cost' },
  { id: 'cost-by-product', path: 'cost-by-product', title: 'Cost by Product', question: 'How much direct cost does each product line consume?', group: 'Cost' },
  { id: 'personnel-cost', path: 'personnel-cost', title: 'Personnel Cost Detail', question: 'What does headcount cost by department, per head?', group: 'Cost' },
  { id: 'cloud-infra', path: 'cloud-infra', title: 'Cloud Infrastructure Spend', question: 'How is cloud spend trending, and where is it concentrated?', group: 'Cost' },
  { id: 'llm-usage', path: 'llm-usage', title: 'LLM / AI Usage Cost', question: 'How fast is AI spend growing as a share of total cost?', group: 'Cost' },
  { id: 'software-licenses', path: 'software-licenses', title: 'Software Licenses & SaaS Spend', question: 'What are we paying for tooling, by department?', group: 'Cost' },
  { id: 'contractors', path: 'contractors', title: 'Contractor & Vendor Spend', question: 'How much are we spending on outside contractors?', group: 'Cost' },
  { id: 'facilities-travel', path: 'facilities-travel', title: 'Facilities & Travel Cost', question: 'What do offices and travel cost across the business?', group: 'Cost' },
  { id: 'budget-vs-actual-expense', path: 'budget-vs-actual-expense', title: 'Budget vs Actual — Expenses', question: 'Where are we over budget, biggest overages first?', group: 'Budget' },
  { id: 'revenue-by-product', path: 'revenue-by-product', title: 'Revenue by Product', question: 'Which products drive revenue, and how are they trending?', group: 'Revenue' },
  { id: 'revenue-by-region', path: 'revenue-by-region', title: 'Revenue by Region', question: 'Where is our revenue coming from geographically?', group: 'Revenue' },
  { id: 'revenue-by-type', path: 'revenue-by-type', title: 'Revenue by Type', question: 'How much revenue is recurring vs one-time?', group: 'Revenue' },
  { id: 'budget-vs-actual-revenue', path: 'budget-vs-actual-revenue', title: 'Budget vs Actual — Revenue', question: 'Are we hitting revenue plan, and where are the gaps?', group: 'Budget' },
  { id: 'profit-margin-product', path: 'profit-margin-product', title: 'Profit & Margin by Product', question: 'Which products actually make money once cost is allocated?', group: 'Profitability' },
  { id: 'cost-cutting', path: 'cost-cutting', title: 'Cost-Cutting Opportunity Report', question: 'If we had to cut, where would it help most and hurt least?', group: 'Action' },
];

// Home is report #1 (P&L Summary) and lives at "/".
export const HOME_META: ReportMeta = {
  id: 'pnl-summary', path: '', title: 'Company P&L Summary',
  question: 'Revenue, expense and profit across the last 24 months.', group: 'Cost',
};
