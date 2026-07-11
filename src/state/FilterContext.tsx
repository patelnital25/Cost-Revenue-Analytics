import { createContext, useContext, useEffect, useMemo, useState, ReactNode } from 'react';
import type { FilterState } from '../types';
import { meta } from '../lib/data';

const STORAGE_KEY = 'meridian.filters.v1';

function defaultFilters(): FilterState {
  return {
    startMonth: meta.months[0],
    endMonth: meta.months[meta.months.length - 1],
    departments: [],
    regions: [],
    products: [],
    categories: [],
  };
}

function load(): FilterState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultFilters();
    const parsed = JSON.parse(raw) as FilterState;
    // guard against stale months
    if (!meta.months.includes(parsed.startMonth) || !meta.months.includes(parsed.endMonth)) {
      return defaultFilters();
    }
    return { ...defaultFilters(), ...parsed };
  } catch {
    return defaultFilters();
  }
}

interface Ctx {
  filters: FilterState;
  setFilters: (f: FilterState) => void;
  patch: (p: Partial<FilterState>) => void;
  reset: () => void;
  isDefault: boolean;
}

const FilterCtx = createContext<Ctx | null>(null);

export function FilterProvider({ children }: { children: ReactNode }) {
  const [filters, setFilters] = useState<FilterState>(load);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(filters));
  }, [filters]);

  const value = useMemo<Ctx>(() => {
    const d = defaultFilters();
    const isDefault =
      filters.startMonth === d.startMonth &&
      filters.endMonth === d.endMonth &&
      !filters.departments.length &&
      !filters.regions.length &&
      !filters.products.length &&
      !filters.categories.length;
    return {
      filters,
      setFilters,
      patch: (p) => setFilters((prev) => ({ ...prev, ...p })),
      reset: () => setFilters(defaultFilters()),
      isDefault,
    };
  }, [filters]);

  return <FilterCtx.Provider value={value}>{children}</FilterCtx.Provider>;
}

export function useFilters(): Ctx {
  const c = useContext(FilterCtx);
  if (!c) throw new Error('useFilters must be used within FilterProvider');
  return c;
}
