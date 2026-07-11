// Number / currency / percent formatting for the data area.

export function fmtCurrency(n: number, opts?: { compact?: boolean }): string {
  if (opts?.compact) return fmtCompact(n);
  return n.toLocaleString('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  });
}

// $1.2M / $940K style for axes and tiles
export function fmtCompact(n: number): string {
  const abs = Math.abs(n);
  const sign = n < 0 ? '-' : '';
  if (abs >= 1e9) return `${sign}$${(abs / 1e9).toFixed(2)}B`;
  if (abs >= 1e6) return `${sign}$${(abs / 1e6).toFixed(2)}M`;
  if (abs >= 1e3) return `${sign}$${(abs / 1e3).toFixed(0)}K`;
  return `${sign}$${abs.toFixed(0)}`;
}

export function fmtPct(n: number, digits = 1): string {
  return `${n >= 0 ? '' : ''}${n.toFixed(digits)}%`;
}

export function fmtSignedPct(n: number, digits = 1): string {
  return `${n >= 0 ? '+' : ''}${n.toFixed(digits)}%`;
}

export function fmtNumber(n: number): string {
  return Math.round(n).toLocaleString('en-US');
}

// "2025-06" -> "Jun 2025"
const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export function fmtMonth(m: string): string {
  const [y, mo] = m.split('-');
  return `${MONTH_NAMES[Number(mo) - 1]} ${y}`;
}
export function fmtMonthShort(m: string): string {
  const [y, mo] = m.split('-');
  return `${MONTH_NAMES[Number(mo) - 1]} '${y.slice(2)}`;
}
