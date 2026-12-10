'use client';
import { useMemo, useState } from 'react';
import type { CSSProperties } from 'react';
import Link from 'next/link';
import { DEMO_RECEIPTS } from '@/lib/demo';

type Filter = 'all' | 'tax' | 'unsynced';

const flt = (on: boolean): CSSProperties => ({
  border: `1.5px solid ${on ? 'var(--ink)' : '#E8E6E1'}`, background: on ? 'var(--ink)' : '#fff', color: on ? '#fff' : '#4B4842',
  borderRadius: 20, padding: '8px 14px', fontSize: 13, fontWeight: 600, cursor: 'pointer',
});
const th: CSSProperties = { textAlign: 'left', fontSize: 11.5, color: 'var(--muted)', fontWeight: 700, padding: '0 14px 12px', letterSpacing: '.3px' };
const td: CSSProperties = { padding: '12px 14px', fontSize: 13.5, borderTop: '1px solid #F0EEE9', verticalAlign: 'middle' };

export default function ReceiptsPage() {
  const [filter, setFilter] = useState<Filter>('all');
  const [q, setQ] = useState('');

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return DEMO_RECEIPTS.filter((r) => {
      if (filter === 'tax' && r.kind !== 'tax') return false;
      if (filter === 'unsynced' && r.synced) return false;
      if (!needle) return true;
      return [r.name, r.ref, r.total, r.cat].some((s) => s.toLowerCase().includes(needle));
    });
  }, [filter, q]);

  const filters: Array<[Filter, string]> = [['all', 'All'], ['tax', 'Tax invoices only'], ['unsynced', 'Unsynced']];

  return (
    <>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, marginBottom: 18 }}>
        <div>
          <div style={{ fontSize: 13, color: 'var(--muted)' }}>86 receipts · 3 unsynced</div>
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
        <button style={flt(false)}>Category ▾</button>
        <button style={flt(false)}>Date range ▾</button>
        <div style={{ marginLeft: 'auto' }}><Link href="/reports" style={{ ...flt(false), display: 'inline-block' }}>⤓ Export</Link></div>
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
              const tax = r.kind === 'tax';
              return (
                <tr key={r.ref + r.name}>
                  <td style={{ ...td, paddingLeft: 18 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 11 }}>
                      <div style={{ width: 40, height: 50, borderRadius: 7, background: '#EDE9E3', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#B4AFA6', fontSize: 8, flexShrink: 0 }}>{r.ab}</div>
                      <div><div style={{ fontWeight: 600 }}>{r.name}</div><div style={{ fontSize: 11, color: 'var(--muted)' }}>PIN · {r.ref}</div></div>
                    </div>
                  </td>
                  <td style={{ ...td, color: '#6B7280' }}>{r.date}</td>
                  <td style={td}><span style={{ color: r.color }}>●</span> {r.cat}</td>
                  <td style={{ ...td, color: '#6B7280' }}>{r.vat}</td>
                  <td style={td}>
                    <span style={{ fontSize: 10, fontWeight: 700, color: tax ? 'var(--green)' : '#9A4A17', background: tax ? '#E3F5EC' : '#FDEFCF', padding: '3px 8px', borderRadius: 20 }}>{tax ? 'TAX INVOICE' : 'RECEIPT'}</span>
                  </td>
                  <td style={{ ...td, textAlign: 'right', fontWeight: 800 }}>{r.total}</td>
                  <td style={{ ...td, textAlign: 'right', paddingRight: 18 }}>
                    <span style={{ fontSize: 11, fontWeight: 700, color: r.synced ? 'var(--green)' : '#C98A1E' }}>● {r.synced ? 'Synced' : 'Will sync'}</span>
                  </td>
                </tr>
              );
            })}
            {rows.length === 0 && (
              <tr><td colSpan={7} style={{ ...td, textAlign: 'center', color: 'var(--muted)' }}>No receipts match.</td></tr>
            )}
          </tbody>
        </table>
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 14, fontSize: 13, color: 'var(--muted)' }}>
        <span>Showing 1–{rows.length} of 86</span>
        <div style={{ display: 'flex', gap: 7 }}>
          <span style={flt(false)}>‹ Prev</span><span style={flt(true)}>1</span><span style={flt(false)}>2</span><span style={flt(false)}>3</span><span style={flt(false)}>Next ›</span>
        </div>
      </div>
    </>
  );
}
