/** Date/month helpers for the live dashboards. */

/** First day of a month as YYYY-MM-01 (matches the reporting views' period_month). */
export function monthKey(d = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`;
}

/** The last `n` month keys, oldest first, ending with the current month. */
export function recentMonthKeys(n: number): string[] {
  const now = new Date();
  const out: string[] = [];
  for (let i = n - 1; i >= 0; i--) {
    out.push(monthKey(new Date(now.getFullYear(), now.getMonth() - i, 1)));
  }
  return out;
}

/** Short month label, e.g. "Dec", from a YYYY-MM-01 key. */
export function monthShort(key: string): string {
  const parts = key.split('-').map(Number);
  const y = parts[0] ?? new Date().getFullYear();
  const m = parts[1] ?? 1;
  return new Date(y, m - 1, 1).toLocaleDateString('en-KE', { month: 'short' });
}

/** Day grouping label: TODAY / YESTERDAY / "09 DEC". */
export function dayLabel(dateStr: string | null): string {
  if (!dateStr) return 'UNDATED';
  const dt = new Date(dateStr + 'T00:00:00');
  if (Number.isNaN(dt.getTime())) return 'UNDATED';
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const diff = Math.round((today.getTime() - dt.getTime()) / 86400000);
  if (diff === 0) return 'TODAY';
  if (diff === 1) return 'YESTERDAY';
  return dt.toLocaleDateString('en-KE', { day: '2-digit', month: 'short' }).toUpperCase();
}
