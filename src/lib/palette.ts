// Colorblind-safe categorical palette (Okabe–Ito), chosen for high contrast
// on a light canvas. Series colors cycle through CATEGORICAL.

export const CATEGORICAL = [
  '#0072B2', // blue
  '#E69F00', // orange
  '#009E73', // bluish green
  '#D55E00', // vermillion
  '#CC79A7', // reddish purple
  '#56B4E9', // sky blue
  '#8C6D31', // brown
  '#7B3294', // purple
  '#666666', // grey
  '#117733', // dark green
];

export const colorAt = (i: number): string => CATEGORICAL[i % CATEGORICAL.length];

// Semantic colors
export const SEMANTIC = {
  revenue: '#0072B2',
  expense: '#D55E00',
  profit: '#009E73',
  budget: '#94a3b8',
  positive: '#009E73', // under budget / good
  negative: '#D55E00', // over budget / bad
  neutral: '#64748b',
};

// Map a dimension key -> stable color so the same department/product keeps its
// color across every chart in the app.
const stableCache = new Map<string, string>();
export function stableColor(key: string, universe: string[]): string {
  if (stableCache.has(key)) return stableCache.get(key)!;
  const idx = universe.indexOf(key);
  const c = colorAt(idx >= 0 ? idx : stableCache.size);
  stableCache.set(key, c);
  return c;
}
