import { useSyncExternalStore } from 'react';
import type { Dashboard } from '../types';

const STORAGE_KEY = 'meridian.dashboards.v1';

// Two example dashboards seeded on first load so the feature isn't empty.
function seed(): Dashboard[] {
  return [
    {
      id: 'builtin-regional',
      name: 'Regional Leadership View',
      builtIn: true,
      widgets: [
        { id: 'w1', title: 'Revenue by Region', metric: 'Revenue (Actual)', breakdown: 'Region', chartType: 'Bar' },
        { id: 'w2', title: 'Revenue mix by region', metric: 'Revenue (Actual)', breakdown: 'Region', chartType: 'Pie' },
        { id: 'w3', title: 'Attributable cost by region', metric: 'Expense (Actual)', breakdown: 'Region', chartType: 'Bar' },
        { id: 'w4', title: 'Revenue trend', metric: 'Revenue (Actual)', breakdown: 'Month', chartType: 'Line' },
      ],
    },
    {
      id: 'builtin-warroom',
      name: 'Cost-Cutting War Room',
      builtIn: true,
      widgets: [
        { id: 'w1', title: 'Budget variance by department', metric: 'Budget Variance', breakdown: 'Department', chartType: 'Bar' },
        { id: 'w2', title: 'Budget variance by category', metric: 'Budget Variance', breakdown: 'Category', chartType: 'Bar' },
        { id: 'w3', title: 'Fixed vs Variable cost', metric: 'Expense (Actual)', breakdown: 'Cost Nature', chartType: 'Pie' },
        { id: 'w4', title: 'Cost per headcount by department', metric: 'Cost per Headcount', breakdown: 'Department', chartType: 'Bar' },
        { id: 'w5', title: 'Total cost trend', metric: 'Expense (Actual)', breakdown: 'Month', chartType: 'Line' },
      ],
    },
  ];
}

let cache: Dashboard[] = load();
const listeners = new Set<() => void>();

function load(): Dashboard[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const s = seed();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
      return s;
    }
    return JSON.parse(raw) as Dashboard[];
  } catch {
    return seed();
  }
}

function persist(next: Dashboard[]) {
  cache = next;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  listeners.forEach((l) => l());
}

export const dashboardStore = {
  getAll(): Dashboard[] {
    return cache;
  },
  get(id: string): Dashboard | undefined {
    return cache.find((d) => d.id === id);
  },
  save(d: Dashboard) {
    const idx = cache.findIndex((x) => x.id === d.id);
    if (idx >= 0) {
      const next = [...cache];
      next[idx] = d;
      persist(next);
    } else {
      persist([...cache, d]);
    }
  },
  remove(id: string) {
    persist(cache.filter((d) => d.id !== id));
  },
  subscribe(cb: () => void) {
    listeners.add(cb);
    return () => listeners.delete(cb);
  },
};

export function useDashboards(): Dashboard[] {
  return useSyncExternalStore(
    (cb) => dashboardStore.subscribe(cb),
    () => dashboardStore.getAll(),
  );
}

export function newId(): string {
  return 'db-' + Math.random().toString(36).slice(2, 10);
}
