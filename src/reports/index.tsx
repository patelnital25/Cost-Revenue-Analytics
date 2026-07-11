import { ComponentType } from 'react';
import { CostByDepartment, CostByCategory, CostByRegion, CostByProduct } from './CostReports';
import { PersonnelCost, CloudInfra, LlmUsage, SoftwareLicenses, Contractors, FacilitiesTravel } from './CategoryReports';
import { BudgetVsActualExpense, BudgetVsActualRevenue } from './BudgetReports';
import { RevenueByProduct, RevenueByRegion, RevenueByType } from './RevenueReports';
import { ProfitMarginByProduct } from './ProfitReports';
import { CostCutting } from './CostCutting';

// Maps a report registry id -> its component.
export const REPORT_COMPONENTS: Record<string, ComponentType> = {
  'cost-by-department': CostByDepartment,
  'cost-by-category': CostByCategory,
  'cost-by-region': CostByRegion,
  'cost-by-product': CostByProduct,
  'personnel-cost': PersonnelCost,
  'cloud-infra': CloudInfra,
  'llm-usage': LlmUsage,
  'software-licenses': SoftwareLicenses,
  'contractors': Contractors,
  'facilities-travel': FacilitiesTravel,
  'budget-vs-actual-expense': BudgetVsActualExpense,
  'revenue-by-product': RevenueByProduct,
  'revenue-by-region': RevenueByRegion,
  'revenue-by-type': RevenueByType,
  'budget-vs-actual-revenue': BudgetVsActualRevenue,
  'profit-margin-product': ProfitMarginByProduct,
  'cost-cutting': CostCutting,
};
