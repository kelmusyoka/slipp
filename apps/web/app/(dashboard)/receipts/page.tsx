'use client';
import { useCallback, useEffect, useMemo, useState } from 'react';
import type { CSSProperties } from 'react';
import type { Receipt, Category } from '@slipp/types';
import { ensureBusiness, listReceipts, listCategories } from '@slipp/api';
import { createClient } from '@/lib/supabase/client';

type Filter = 'all' | 'tax' | 'unsynced';

const flt = (on: boolean): CSSProperties => ({
  border: `1.5px solid ${on ? 'var(--ink)' : '#E8E6E1'}`, background: on ? 'var(--ink)' : '#fff', color: on ? '#fff' : '#4B4842',
  borderRadius: 20, padding: '8px 14px', fontSize: 13, fontWeight: 600, cursor: 'pointer',
});
const th: CSSProperties = { textAlign: 'left', fontSize: 11.5, color: 'var(--muted)', fontWeight: 700, padding: '0 14px 12px', letterSpacing: '.3px' };
const td: CSSProperties = { padding: '12px 14px', fontSize: 13.5, borderTop: '1px solid #F0EEE9', verticalAlign: 'middle' };

const money = (n: number) => 'KSh ' + Number(n).toLocaleString('en-KE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const fmtDate = (d: string | null) => (d ? new Date(d + 'T00:00:00').toLocaleDateString('en-KE', { day: '2-digit', month: 'short', year: 'numeric' }) : '—');

export default function ReceiptsPage() {
  const [supabase] = useState(() => createClient());
  const [receipts, setReceipts] = useState<Receipt[]>([]);
  const [catMap, setCatMap] = useState<Record<string, Category>>({});
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<Filter>('all');
  const [q, setQ] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const businessId = await ensureBusiness(supabase);
      const [r, cats] = await Promise.all([
        listReceipts(supabase, businessId),
        listCategories(supabase, businessId),
      ]);
      setReceipts(r);
      setCatMap(Object.fromEntries(cats.map((c) => [c.id, c])));
    } catch {
      setReceipts([]);
    } finally {
      setLoading(false);
    }
  }, [supabase]);

  useEffect(() => { load(); }, [load]);

  const unsynced = receipts.filter((r) => r.status !== 'synced').length;

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return receipts.filter((r) => {
      if (filter === 'tax' && !r.tax_invoice_valid) return false;
      if (filter === 'unsynced' && r.status === 'synced') return false;
      if (!needle) return true;
      return [r.merchant_name, r.merchant_kra_pin, String(r.total), r.etims_invoice_no].some((s) => (s ?? '').toLowerCase().includes(needle));
    });
  }, [receipts, filter, q]);

  const filters: Array<[Filter, string]> = [['all', 'All'], ['tax', 'Tax invoices only'], ['unsynced', 'Unsynced']];

  return (
    <>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, marginBottom: 18 }}>
        <div>
          <div style={{ fontSize: 13, color: 'var(--muted)' }}>{receipts.length} receipts{unsynced > 0 ? ` · ${unsynced} unsynced` : ''}</div>
          <div style={{ fontSize: 26, fontWeight: 800, letterSpacing: '-.4px' }}>Receipts</div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 9, background: '#fff', border: '1px solid #E8E6E1', borderRadius: 11, padding: '9px 13px', minWidth: 280 }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="11" cy="11" r="7" stroke="#9A978F" strokeWidth="1.8" /><path d="m20 20-3.5-3.5" stroke="#9A978F" strokeWidth="1.8" strokeLinecap="round" /></svg>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search merchant, amount, PIN, ETIMS no.…" aria-label="Search receipts" style={{ border: 'none', outline: 'none', fontSize: 13.5, width: '100%' }} />
        </div>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 9, marginBottom: 16 }}>
        {filters.map(([key, label]) => (
          <button key={key} onClick={() => setFilter(key)} style={flt(filter === key)}>{label}</button>
        ))}
      </div>

      <div className="card" style={{ padding: '18px 6px 6px' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr>
              <th style={{ ...th, paddingLeft: 18 }}>RECEIPT</th><th style={th}>DATE</th><th style={th}>CATEGORY</th><th style={th}>VAT</th><th style={th}>TYPE</th>
              <th style={{ ...th, textAlign: 'right' }}>TOTAL</th><th style={{ ...th, textAlign: 'right', paddingRight: 18 }}>SYNC</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const tax = r.tax_invoice_valid;
              const cat = r.category_id ? catMap[r.category_id] : undefined;
              const synced = r.status === 'synced';
              return (
                <tr key={r.id}>
                  <td style={{ ...td, paddingLeft: 18 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 11 }}>
                      <div style={{ width: 40, height: 50, borderRadius: 7, background: '#EDE9E3', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#B4AFA6', fontSize: 14, flexShrink: 0 }}>🧾</div>
                      <div><div style={{ fontWeight: 600 }}>{r.merchant_name ?? 'Unknown merchant'}</div><div style={{ fontSize: 11, color: 'var(--muted)' }}>{r.merchant_kra_pin ? `PIN · ${r.merchant_kra_pin}` : (r.invoice_no ?? '—')}</div></div>
                    </div>
                  </td>
                  <td style={{ ...td, color: '#6B7280' }}>{fmtDate(r.receipt_date)}</td>
                  <td style={td}><span style={{ color: cat?.color ?? '#9A978F' }}>●</span> {cat?.name ?? 'Uncategorised'}</td>
                  <td style={{ ...td, color: '#6B7280' }}>{money(r.vat_amount)}</td>
                  <td style={td}>
                    <span style={{ fontSize: 10, fontWeight: 700, color: tax ? 'var(--green)' : '#9A4A17', background: tax ? '#E3F5EC' : '#FDEFCF', padding: '3px 8px', borderRadius: 20 }}>{tax ? 'TAX INVOICE' : 'RECEIPT'}</span>
                  </td>
                  <td style={{ ...td, textAlign: 'right', fontWeight: 800 }}>{money(r.total)}</td>
                  <td style={{ ...td, textAlign: 'right', paddingRight: 18 }}>
                    <span style={{ fontSize: 11, fontWeight: 700, color: synced ? 'var(--green)' : '#C98A1E' }}>● {synced ? 'Synced' : 'Not synced'}</span>
                  </td>
                </tr>
              );
            })}
            {!loading && rows.length === 0 && (
              <tr><td colSpan={7} style={{ ...td, textAlign: 'center', color: 'var(--muted)' }}>{receipts.length === 0 ? 'No receipts yet — capture one in the Slipp app, or use Upload receipt.' : 'No receipts match.'}</td></tr>
            )}
            {loading && (
              <tr><td colSpan={7} style={{ ...td, textAlign: 'center', color: 'var(--muted)' }}>Loading…</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}
