// ============================================================================
// Meridian Software Inc. — synthetic BI data generator
// Run once:  node scripts/generate-data.mjs
// Outputs internally-consistent static JSON into src/data/
//
// Design goals:
//  - Every total reconciles across every slice (numbers are generated, never
//    hand-typed, so department/region/product/category sums always agree).
//  - Deliberate "stories" are baked in so the analytical reports surface real
//    findings, not flat noise:
//      * Cloud Infrastructure spike in 2025-11 / 2025-12 (a big migration)
//      * Marketing chronically over budget on programs
//      * "Meridian AI Copilot" is the low-margin product (heavy cloud + LLM)
//  - Deterministic: a seeded PRNG means re-running produces identical data.
// ============================================================================

import { writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT_DIR = join(__dirname, '..', 'src', 'data');
mkdirSync(OUT_DIR, { recursive: true });

// ---- Seeded PRNG (mulberry32) so output is reproducible -------------------
function mulberry32(seed) {
  return function () {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = mulberry32(20260711);
// jitter: multiplier in [1-p, 1+p]
const jitter = (p) => 1 + (rand() * 2 - 1) * p;
const round = (n) => Math.round(n);

// ---- Dimensions ------------------------------------------------------------
const COMPANY = 'Meridian Software Inc.';

const DEPARTMENTS = [
  'Engineering', 'Product Management', 'QA', 'DevOps/Infrastructure',
  'Data & Analytics', 'Design/UX', 'Sales', 'Marketing',
  'Customer Success', 'G&A',
];

const REGIONS = ['North America', 'EMEA', 'APAC', 'LATAM'];

const PRODUCTS = [
  'Meridian Core Platform',   // flagship, high margin
  'Meridian Analytics Cloud', // healthy margin
  'Meridian AI Copilot',      // LOW margin: heavy cloud + LLM cost
  'Meridian Connect',         // integrations hub, small + modest margin
];
const SHARED = 'Shared/Corporate';

const SEGMENTS = ['Enterprise', 'Mid-Market', 'SMB'];
const REVENUE_TYPES = ['Recurring', 'OneTime'];

const CATEGORIES = [
  'Personnel (Salary & Benefits)',
  'Cloud Infrastructure',
  'LLM/AI Usage',
  'Software Licenses & SaaS Tools',
  'Third-Party Contractors/Vendors',
  'Facilities & Office',
  'Travel & Expenses',
  'Marketing & Sales Programs',
  'Professional Services (Legal/Audit/Consulting)',
];

// ---- Time axis: 24 months ending 2026-06 (last full month before today) ----
const MONTHS = [];
{
  // Start at 2024-07, go through 2026-06
  let y = 2024, m = 7; // 1-based month
  for (let i = 0; i < 24; i++) {
    MONTHS.push(`${y}-${String(m).padStart(2, '0')}`);
    m++; if (m > 12) { m = 1; y++; }
  }
}
const monthIndex = (mo) => MONTHS.indexOf(mo);
// growth factor 0..1 across the 24 months (with one flat quarter mid-series)
function growth(mo) {
  const i = monthIndex(mo);
  let g = i / 23; // 0 -> 1
  // flat quarter around months 10-12 (hiring freeze) -> clamp
  if (i >= 10 && i <= 12) g = 10 / 23;
  return g;
}

// ============================================================================
// 1) HEADCOUNT  (month × department)
// ============================================================================
// Target headcount at the most recent month = 450, distributed unevenly.
const HEADCOUNT_NOW = {
  'Engineering': 140, 'Product Management': 35, 'QA': 40,
  'DevOps/Infrastructure': 30, 'Data & Analytics': 28, 'Design/UX': 22,
  'Sales': 60, 'Marketing': 30, 'Customer Success': 45, 'G&A': 20,
};
const headcount = [];
for (const mo of MONTHS) {
  const g = growth(mo);
  for (const dept of DEPARTMENTS) {
    const now = HEADCOUNT_NOW[dept];
    const start = Math.round(now * 0.82); // ~18% smaller 2 years ago
    const hc = Math.round(start + (now - start) * g);
    headcount.push({ month: mo, department: dept, headcount: hc });
  }
}
// helper: headcount lookup
const hcOf = (mo, dept) =>
  headcount.find((h) => h.month === mo && h.department === dept)?.headcount ?? 0;

// ============================================================================
// 2) EXPENSES
// ============================================================================
const expenses = [];
function addExpense(rec) {
  // budget is a smooth target; actual is budget * story/variance multipliers
  expenses.push({
    month: rec.month,
    department: rec.department,
    category: rec.category,
    costNature: rec.costNature,
    region: rec.region ?? SHARED,
    product: rec.product ?? SHARED,
    amountActual: round(rec.actual),
    amountBudget: round(rec.budget),
  });
}

// --- 2a) Personnel (Salary & Benefits): month × department, mostly Fixed ----
// loaded monthly cost per head varies a bit by department seniority
const LOADED_PER_HEAD = {
  'Engineering': 13500, 'Product Management': 14500, 'QA': 10000,
  'DevOps/Infrastructure': 14000, 'Data & Analytics': 14000, 'Design/UX': 12500,
  'Sales': 12000, 'Marketing': 11500, 'Customer Success': 10500, 'G&A': 12500,
};
for (const mo of MONTHS) {
  for (const dept of DEPARTMENTS) {
    const hc = hcOf(mo, dept);
    const perHead = LOADED_PER_HEAD[dept];
    const budget = hc * perHead;
    // actual: small merit creep + tiny variance, occasionally under (open reqs)
    const actual = budget * jitter(0.03) * (1 + monthIndex(mo) * 0.0015);
    addExpense({ month: mo, department: dept, category: CATEGORIES[0], costNature: 'Fixed', actual, budget });
  }
}

// --- 2b) Cloud Infrastructure: month × product × region (DevOps owns it) ----
// Variable. AI Copilot is by far the heaviest. Spike in 2025-11/2025-12.
const CLOUD_PRODUCT_BASE = {
  'Meridian Core Platform': 180000,
  'Meridian Analytics Cloud': 140000,
  'Meridian AI Copilot': 260000,   // heavy GPU / inference infra
  'Meridian Connect': 45000,
};
const REGION_WEIGHT = { 'North America': 0.45, 'EMEA': 0.30, 'APAC': 0.18, 'LATAM': 0.07 };
const CLOUD_SPIKE = { '2025-11': 1.55, '2025-12': 1.70 }; // migration overrun
for (const mo of MONTHS) {
  const g = growth(mo);
  for (const product of PRODUCTS) {
    for (const region of REGIONS) {
      const base = CLOUD_PRODUCT_BASE[product] * REGION_WEIGHT[region];
      const budget = base * (0.85 + 0.4 * g); // grows with usage
      const spike = CLOUD_SPIKE[mo] ?? 1;
      const actual = budget * jitter(0.06) * spike;
      addExpense({
        month: mo, department: 'DevOps/Infrastructure', category: CATEGORIES[1],
        costNature: 'Variable', region, product, actual, budget,
      });
    }
  }
}

// --- 2c) LLM/AI Usage: month × dept (3), high-level total, Variable ---------
// Rising fast. Tagged to a plausible product. No model/team breakdown.
const LLM_DEPTS = {
  'Engineering': { base: 120000, product: 'Meridian AI Copilot' },
  'Product Management': { base: 45000, product: 'Meridian Core Platform' },
  'Customer Success': { base: 60000, product: 'Meridian AI Copilot' },
};
for (const mo of MONTHS) {
  const g = growth(mo);
  for (const [dept, cfg] of Object.entries(LLM_DEPTS)) {
    const budget = cfg.base * (0.5 + 1.1 * g); // steep adoption curve
    const actual = budget * jitter(0.10) * 1.06; // consistently a bit over
    addExpense({
      month: mo, department: dept, category: CATEGORIES[2],
      costNature: 'Variable', product: cfg.product, actual, budget,
    });
  }
}

// --- 2d) Software Licenses & SaaS: month × department, mix ------------------
const LICENSE_PER_HEAD = 650; // per head per month, scales with size
for (const mo of MONTHS) {
  for (const dept of DEPARTMENTS) {
    const hc = hcOf(mo, dept);
    const budget = hc * LICENSE_PER_HEAD;
    const actual = budget * jitter(0.05);
    // roughly half fixed (annual contracts) / half variable (seats)
    const nature = ['Sales', 'Marketing', 'Data & Analytics', 'Engineering'].includes(dept)
      ? 'Variable' : 'Fixed';
    addExpense({ month: mo, department: dept, category: CATEGORIES[3], costNature: nature, actual, budget });
  }
}

// --- 2e) Third-Party Contractors/Vendors: Eng/Product/Marketing, Variable --
const CONTRACTOR_BASE = { 'Engineering': 220000, 'Product Management': 90000, 'Marketing': 130000 };
for (const mo of MONTHS) {
  const g = growth(mo);
  for (const [dept, base] of Object.entries(CONTRACTOR_BASE)) {
    const budget = base * (0.9 + 0.2 * g);
    const actual = budget * jitter(0.18); // lumpy
    addExpense({ month: mo, department: dept, category: CATEGORIES[4], costNature: 'Variable', actual, budget });
  }
}

// --- 2f) Facilities & Office: month × region, mostly Fixed, G&A owns --------
const FACILITIES_BASE = 380000; // company total per month
for (const mo of MONTHS) {
  for (const region of REGIONS) {
    const budget = FACILITIES_BASE * REGION_WEIGHT[region];
    const actual = budget * jitter(0.02);
    addExpense({
      month: mo, department: 'G&A', category: CATEGORIES[5],
      costNature: 'Fixed', region, product: SHARED, actual, budget,
    });
  }
}

// --- 2g) Travel & Expenses: Sales/CS/Marketing heavier, Variable -----------
const TRAVEL_BASE = { 'Sales': 140000, 'Customer Success': 80000, 'Marketing': 60000 };
for (const mo of MONTHS) {
  const i = monthIndex(mo);
  const seasonal = 1 + 0.25 * Math.sin((i / 12) * Math.PI * 2); // conference seasons
  for (const [dept, base] of Object.entries(TRAVEL_BASE)) {
    const budget = base;
    const actual = base * seasonal * jitter(0.12);
    addExpense({ month: mo, department: dept, category: CATEGORIES[6], costNature: 'Variable', actual, budget });
  }
}

// --- 2h) Marketing & Sales Programs: Sales/Marketing, Variable, OVER budget -
const PROGRAM_BASE = { 'Marketing': 420000, 'Sales': 180000 };
for (const mo of MONTHS) {
  const g = growth(mo);
  for (const [dept, base] of Object.entries(PROGRAM_BASE)) {
    const budget = base * (0.9 + 0.25 * g);
    // Marketing chronically overspends programs; Sales closer to plan
    const overrun = dept === 'Marketing' ? 1.18 : 1.03;
    const actual = budget * overrun * jitter(0.08);
    addExpense({ month: mo, department: dept, category: CATEGORIES[7], costNature: 'Variable', actual, budget });
  }
}

// --- 2i) Professional Services: G&A mostly, mix, lumpy (audit spikes) -------
for (const mo of MONTHS) {
  const i = monthIndex(mo);
  const auditSpike = i % 12 === 5 ? 2.2 : 1; // annual audit bump
  const budget = 150000;
  const actual = budget * auditSpike * jitter(0.15);
  addExpense({ month: mo, department: 'G&A', category: CATEGORIES[8], costNature: 'Fixed', actual, budget });
}

// ============================================================================
// 3) REVENUE  (month × product × region × segment × revenueType)
// ============================================================================
// SMB is recurring-only (realistic self-serve). Recurring dominates overall.
const revenue = [];
// base monthly recurring by product (most recent-ish), grows over time
const PRODUCT_REV_BASE = {
  'Meridian Core Platform': 5200000,
  'Meridian Analytics Cloud': 2600000,
  'Meridian AI Copilot': 2100000,  // fast-growing but expensive to run
  'Meridian Connect': 700000,
};
const SEGMENT_WEIGHT = { 'Enterprise': 0.55, 'Mid-Market': 0.32, 'SMB': 0.13 };
// AI Copilot skews to region NA + EMEA (early adopter regions)
const PRODUCT_REGION_WEIGHT = {
  'Meridian AI Copilot': { 'North America': 0.5, 'EMEA': 0.3, 'APAC': 0.15, 'LATAM': 0.05 },
};
function regionWeight(product, region) {
  const map = PRODUCT_REGION_WEIGHT[product] ?? REGION_WEIGHT;
  return map[region];
}
for (const mo of MONTHS) {
  const g = growth(mo);
  for (const product of PRODUCTS) {
    // AI Copilot grows faster than the rest
    const growthMult = product === 'Meridian AI Copilot' ? (0.55 + 0.9 * g) : (0.8 + 0.35 * g);
    for (const region of REGIONS) {
      for (const segment of SEGMENTS) {
        for (const rtype of REVENUE_TYPES) {
          // SMB has no meaningful one-time revenue -> skip row
          if (segment === 'SMB' && rtype === 'OneTime') continue;
          // one-time is a small fraction of recurring
          const typeShare = rtype === 'Recurring' ? 1 : 0.12;
          const base =
            PRODUCT_REV_BASE[product] *
            regionWeight(product, region) *
            SEGMENT_WEIGHT[segment] *
            typeShare;
          const budget = base * growthMult;
          const actual = budget * jitter(0.05);
          revenue.push({
            month: mo, product, region, customerSegment: segment,
            revenueType: rtype,
            amountActual: round(actual), amountBudget: round(budget),
          });
        }
      }
    }
  }
}

// ============================================================================
// 4) META
// ============================================================================
const meta = {
  company: COMPANY,
  currency: 'USD',
  generatedFrom: MONTHS[0],
  generatedTo: MONTHS[MONTHS.length - 1],
  months: MONTHS,
  departments: DEPARTMENTS,
  regions: REGIONS,
  products: PRODUCTS,
  segments: SEGMENTS,
  revenueTypes: REVENUE_TYPES,
  categories: CATEGORIES,
  shared: SHARED,
};

// ---- write files -----------------------------------------------------------
writeFileSync(join(OUT_DIR, 'expenses.json'), JSON.stringify(expenses));
writeFileSync(join(OUT_DIR, 'revenue.json'), JSON.stringify(revenue));
writeFileSync(join(OUT_DIR, 'headcount.json'), JSON.stringify(headcount));
writeFileSync(join(OUT_DIR, 'meta.json'), JSON.stringify(meta, null, 2));

// ============================================================================
// 5) RECONCILIATION REPORT (printed to console for sanity-checking)
// ============================================================================
const sum = (arr, f) => arr.reduce((s, x) => s + f(x), 0);
const fmt = (n) => '$' + (n / 1e6).toFixed(2) + 'M';
const fmtK = (n) => '$' + Math.round(n).toLocaleString();

const totExpAct = sum(expenses, (e) => e.amountActual);
const totRevAct = sum(revenue, (r) => r.amountActual);

console.log('\n================ MERIDIAN SOFTWARE INC. — DATA GENERATED ================\n');
console.log(`Months:            ${MONTHS[0]} .. ${MONTHS[MONTHS.length - 1]} (${MONTHS.length})`);
console.log(`Expense records:   ${expenses.length}`);
console.log(`Revenue records:   ${revenue.length}`);
console.log(`Headcount records: ${headcount.length}`);
console.log(`TOTAL records:     ${expenses.length + revenue.length + headcount.length}`);
console.log(`Headcount (latest month ${MONTHS[23]}): ${sum(headcount.filter(h => h.month === MONTHS[23]), h => h.headcount)}`);

console.log('\n---- 24-month totals ----');
console.log(`Revenue (actual):  ${fmt(totRevAct)}`);
console.log(`Expenses (actual): ${fmt(totExpAct)}`);
console.log(`Profit:            ${fmt(totRevAct - totExpAct)}  (net margin ${((1 - totExpAct / totRevAct) * 100).toFixed(1)}%)`);

console.log('\n---- Reconciliation check: does expense-by-department sum to grand total? ----');
let deptSum = 0;
for (const d of DEPARTMENTS) {
  const v = sum(expenses.filter((e) => e.department === d), (e) => e.amountActual);
  deptSum += v;
  console.log(`  ${d.padEnd(24)} ${fmt(v)}`);
}
console.log(`  ${'SUM of departments'.padEnd(24)} ${fmt(deptSum)}  ${deptSum === totExpAct ? 'OK == grand total' : 'MISMATCH!'}`);

console.log('\n---- Expense by category (24-mo actual) ----');
for (const c of CATEGORIES) {
  const v = sum(expenses.filter((e) => e.category === c), (e) => e.amountActual);
  console.log(`  ${c.padEnd(46)} ${fmt(v)}  (${((v / totExpAct) * 100).toFixed(1)}%)`);
}

console.log('\n---- Revenue vs allocated-ish cost by product (margin story) ----');
for (const p of PRODUCTS) {
  const rev = sum(revenue.filter((r) => r.product === p), (r) => r.amountActual);
  // direct product-tagged cost (cloud + LLM) — real allocation happens in-app
  const directCost = sum(expenses.filter((e) => e.product === p), (e) => e.amountActual);
  console.log(`  ${p.padEnd(26)} rev ${fmt(rev).padStart(9)}  direct cloud+LLM ${fmt(directCost).padStart(9)}  (${((directCost / rev) * 100).toFixed(0)}% of rev)`);
}

console.log('\n---- Story check: Cloud Infrastructure monthly trend (spike months?) ----');
for (const mo of ['2025-09', '2025-10', '2025-11', '2025-12', '2026-01']) {
  const v = sum(expenses.filter((e) => e.category === CATEGORIES[1] && e.month === mo), (e) => e.amountActual);
  console.log(`  ${mo}  ${fmt(v)}`);
}

console.log('\n---- Story check: Marketing budget vs actual on Programs (24-mo) ----');
const mktProg = expenses.filter((e) => e.category === CATEGORIES[7] && e.department === 'Marketing');
const mpA = sum(mktProg, (e) => e.amountActual), mpB = sum(mktProg, (e) => e.amountBudget);
console.log(`  Budget ${fmt(mpB)}  Actual ${fmt(mpA)}  Variance ${fmt(mpA - mpB)} (${(((mpA - mpB) / mpB) * 100).toFixed(1)}% over)`);

console.log('\n=========================================================================\n');
