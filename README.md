# Meridian Cost & Revenue Analytics

A clickable, frontend-only **BI prototype** for a fictional B2B software company,
*Meridian Software Inc.* It lets a leadership team see where money goes, where
revenue comes from, and where to cut — the way MicroStrategy / Power BI / Tableau
would, scoped to one purpose.

Everything runs client-side. All data is synthetic, generated once into static JSON.

## Features

- **Home / P&L Summary** — revenue, expense, profit and margin over 24 months
- **17 more standard reports** — cost by department / category / region / product,
  personnel, cloud, LLM/AI, licenses, contractors, facilities & travel, budget vs
  actual (expense & revenue), revenue by product / region / type, profit & margin
  by product, and a **Cost-Cutting Opportunity** report that ranks where to cut
- **Custom dashboard builder** — a guided wizard (metric → breakdown → chart type
  → optional filters) with saved dashboards persisted to your browser
- **Global filter bar** — date range, department, region, product, category —
  cross-filters every chart and persists across reloads

## Tech

React + Vite + TypeScript · Recharts · TanStack Table · React Router · Tailwind CSS.

## Run locally

```bash
npm install
npm run generate-data   # (re)build the synthetic dataset — optional, already committed
npm run dev             # open http://localhost:5173
npm run build           # production build into dist/
```

## Data model

See the in-app **Data & Glossary** page, or `scripts/generate-data.mjs` for the
generator. Numbers are deterministic and reconcile across every slice.

*Prototype with synthetic data — not real financials.*
