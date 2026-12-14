'use client';
import { useCallback, useEffect, useState } from 'react';
import type { Receipt, Category, MonthlySpend } from '@slipp/types';
import { ensureBusiness, listReceipts, listCategories, monthlySpend } from '@slipp/api';
import { createClient } from '@/lib/supabase/client';
import { monthShort } from '@/lib/dates';

const ksh = (n: number) => 'KSh ' + Math.round(n).toLocaleString('en-KE');
const initials = (name: string) => name.split(/\s+/).slice(0, 2).map((w) => w[0] ?? '').join('').toUpperCase() || '—';

export default function AnalyticsPage() {
  const [supabase] = useState(() => createClient());
  const [receipts, setReceipts] = useState<Receipt[]>([]);
  const [catMap, setCatMap] = useState<Record<string, Category>>({});
  const [monthly, setMonthly] = useState<MonthlySpend[]>([]);
  const [loading, setLoading] = useState(true);
  const [mounted, setMounted] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const businessId = await ensureBusiness(supabase);
      const [r, cats, mon] = await Promise.all([
        listReceipts(supabase, businessId),
        listCategories(supabase, businessId),
        monthlySpend(supabase, businessId, 7),
      ]);
      setReceipts(r);
      setCatMap(Object.fromEntries(cats.map((c) => [c.id, c])));
      setMonthly(mon);
    } finally {
      setLoading(false);
    }
  }, [supabase]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => { const t = setTimeout(() => setMounted(true), 60); return () => clearTimeout(t); }, []);

  const total = receipts.reduce((s, r) => s + Number(r.total), 0);
  const count = receipts.length;
  const avg = count ? total / count : 0;

  // Top merchants
  const merchAgg = new Map<string, { amount: number; count: number }>();
  receipts.forEach((r) => {
    const name = r.merchant_name ?? 'Unknown merchant';
    const cur = merchAgg.get(name) ?? { amount: 0, count: 0 };
    merchAgg.set(name, { amount: cur.amount + Number(r.total), count: cur.count + 1 });
  });
  const merchants = [...merchAgg.entries()].map(([name, v]) => ({ name, ...v })).sort((a, b) => b.amount - a.amount).slice(0, 5);
  const maxMerch = Math.max(1, ...merchants.map((m) => m.amount));

  // Category split
  const catAgg = new Map<string, number>();
  receipts.forEach((r) => { const key = r.category_id ?? 'none'; catAgg.set(key, (catAgg.get(key) ?? 0) + Number(r.total)); });
  const split = [...catAgg.entries()]
    .map(([key, amount]) => ({
      key,
      name: key === 'none' ? 'Uncategorised' : (catMap[key]?.name ?? 'Uncategorised'),
      color: key === 'none' ? '#9A978F' : (catMap[key]?.color ?? '#9A978F'),
      pct: total > 0 ? Math.round((amount / total) * 100) : 0,
    }))
    .sort((a, b) => b.pct - a.pct)
    .slice(0, 6);

  // Donut segments (circumference ~100)
  let cum = 0;
  const donut = split.map((s) => { const seg = { color: s.color, len: s.pct, off: 25 - cum }; cum += s.pct; return seg; });

  const maxMonth = Math.max(1, ...monthly.map((m) => Number(m.total_spend)));

  return (
    <>
      <div style={{ marginBottom: 20 }}>
        <div style={{ fontSize: 13, color: 'var(--muted)' }}>Insights</div>
        <div style={{ fontSize: 26, fontWeight: 800, letterSpacing: '-.4px' }}>Spending analytics</div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,minmax(0,1fr))', gap: 14, marginBottom: 16 }}>
        {[['TOTAL (ALL TIME)', ksh(total)], ['AVG / RECEIPT', ksh(avg)], ['RECEIPTS', String(count)]].map(([l, v]) => (
          <div key={l} className="card" style={{ padding: 16 }}>
            <div style={{ fontSize: 12, color: 'var(--muted)', fontWeight: 600 }}>{l}</div>
            <div style={{ fontSize: 23, fontWeight: 800, marginTop: 4 }}>{loading ? '…' : v}</div>
          </div>
        ))}
      </div>

      <div className="card" style={{ marginBottom: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
          <span style={{ fontSize: 16, fontWeight: 700 }}>Spend trend</span>
          <span style={{ fontSize: 12, color: 'var(--muted)' }}><span style={{ color: 'var(--brand)' }}>●</span> Monthly spend</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: 16, height: 210 }}>
          {monthly.length === 0 && <div style={{ color: 'var(--muted)', fontSize: 13, alignSelf: 'center' }}>No spend recorded yet.</div>}
          {monthly.map((m) => (
            <div key={m.period_month} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, height: '100%', justifyContent: 'flex-end' }}>
              <div className="bar" style={{ width: '100%', maxWidth: 28, background: 'var(--brand)', borderRadius: '4px 4px 0 0', height: mounted ? `${(Number(m.total_spend) / maxMonth) * 180}px` : '0px' }} />
              <span style={{ fontSize: 11, color: 'var(--muted)', fontWeight: 600 }}>{monthShort(m.period_month)}</span>
            </div>
          ))}
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
        <div className="card">
          <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 16 }}>Top merchants</div>
          {merchants.length === 0 && <div style={{ color: 'var(--muted)', fontSize: 13 }}>No receipts yet.</div>}
          {merchants.map((m) => (
            <div key={m.name} style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 14 }}>
              <div style={{ width: 36, height: 36, borderRadius: 10, background: '#F4F3F0', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 700, color: '#6B7280', flexShrink: 0 }}>{initials(m.name)}</div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 13.5, fontWeight: 600 }}>{m.name}</div>
                <div style={{ height: 6, background: 'var(--panel)', borderRadius: 3, marginTop: 5, overflow: 'hidden' }}>
                  <div className="bar" style={{ width: mounted ? `${(m.amount / maxMerch) * 100}%` : '0%', height: '100%', background: 'var(--brand)', borderRadius: 3 }} />
                </div>
              </div>
              <div style={{ textAlign: 'right', flexShrink: 0 }}>
                <div style={{ fontSize: 13.5, fontWeight: 800 }}>{ksh(m.amount)}</div>
                <div style={{ fontSize: 11, color: 'var(--muted)' }}>{m.count} receipt{m.count === 1 ? '' : 's'}</div>
              </div>
            </div>
          ))}
        </div>

        <div className="card">
          <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 16 }}>Category split</div>
          {split.length === 0 ? (
            <div style={{ color: 'var(--muted)', fontSize: 13 }}>No receipts yet.</div>
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
              <svg width="150" height="150" viewBox="0 0 42 42" aria-hidden="true">
                <circle cx="21" cy="21" r="15.9" fill="none" stroke="#EDEAE4" strokeWidth="7" />
                {donut.map((d, i) => (
                  <circle key={i} cx="21" cy="21" r="15.9" fill="none" stroke={d.color} strokeWidth="7" strokeDasharray={`${d.len} ${100 - d.len}`} strokeDashoffset={d.off} />
                ))}
              </svg>
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 9, fontSize: 13 }}>
                {split.map((c) => (
                  <div key={c.key} style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span><span style={{ color: c.color }}>●</span> {c.name}</span><b>{c.pct}%</b>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
