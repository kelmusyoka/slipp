/** Month helpers for the web dashboard. A "month key" is the first day, YYYY-MM-01. */

export function monthKey(d: Date = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`;
}

/** Last `n` month keys, oldest first (e.g. [Oct, Nov, Dec]). */
export function recentMonthKeys(n: number): string[] {
  const out: string[] = [];
  const now = new Date();
  for (let i = n - 1; i >= 0; i--) {
    out.push(monthKey(new Date(now.getFullYear(), now.getMonth() - i, 1)));
  }
  return out;
}

export function prevMonthKey(key: string): string {
  const d = new Date(key + 'T00:00:00');
  return monthKey(new Date(d.getFullYear(), d.getMonth() - 1, 1));
}

/** "Oct" */
export function monthShort(key: string): string {
  return new Date(key + 'T00:00:00').toLocaleDateString('en-KE', { month: 'short' });
}

/** "December 2026" */
export function monthLong(key: string): string {
  return new Date(key + 'T00:00:00').toLocaleDateString('en-KE', { month: 'long', year: 'numeric' });
}
