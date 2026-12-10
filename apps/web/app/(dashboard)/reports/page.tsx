'use client';
import { useState } from 'react';
import type { CSSProperties } from 'react';
import { DEMO_EXPORTS } from '@/lib/demo';

type Format = 'csv' | 'pdf';

const fld: CSSProperties = { border: '1.5px solid #E8E6E1', borderRadius: 11, padding: '11px 13px', fontSize: 14, width: '100%', boxSizing: 'border-box' };
const lbl: CSSProperties = { fontSize: 12.5, fontWeight: 600, color: '#6B7280', display: 'block', marginBottom: 8 };
const chip: CSSProperties = { border: '1px solid #E8E6E1', background: '#fff', borderRadius: 20, padding: '6px 13px', fontSize: 12, fontWeight: 600, cursor: 'pointer', color: '#4B4842' };
const opt = (on: boolean): CSSProperties => ({
  flex: 1, border: `1.5px solid ${on ? 'var(--brand)' : '#E8E6E1'}`, background: on ? '#FFF7F1' : '#fff', borderRadius: 12, padding: '13px 15px',
  fontSize: 13.5, fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 10,
});

export default function ReportsPage() {
  const [fmt, setFmt] = useState<Format>('pdf');

  return (
    <>
      <div style={{ marginBottom: 22 }}>
        <div style={{ fontSize: 13, color: 'var(--muted)' }}>Generate &amp; download</div>
        <div style={{ fontSize: 26, fontWeight: 800, letterSpacing: '-.4px' }}>Reports &amp; export</div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: 18 }}>
        <div className="card">
          <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 18 }}>New report</div>

          <label style={lbl} htmlFor="rtype">Report type</label>
          <select id="rtype" style={{ ...fld, marginBottom: 18 }}>
            <option>Expense summary</option><option>Full receipt register</option><option>VAT input (KRA)</option><option>Category breakdown</option><option>Per-merchant totals</option>
          </select>

          <label style={lbl}>Date range</label>
          <div style={{ display: 'flex', gap: 10, marginBottom: 12 }}>
            <input style={fld} defaultValue="01 Oct 2026" aria-label="From date" />
            <span style={{ alignSelf: 'center', color: 'var(--muted)' }}>→</span>
            <input style={fld} defaultValue="10 Dec 2026" aria-label="To date" />
          </div>
          <div style={{ display: 'flex', gap: 8, marginBottom: 18 }}>
            {['This month', 'Last quarter', 'This year'].map((l) => <button key={l} style={chip}>{l}</button>)}
          </div>

          <label style={lbl}>Include</label>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 9, fontSize: 13.5, marginBottom: 20 }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 10 }}><input type="checkbox" defaultChecked /> Line items &amp; VAT breakdown</label>
            <label style={{ display: 'flex', alignItems: 'center', gap: 10 }}><input type="checkbox" defaultChecked /> Receipt image thumbnails (PDF)</label>
            <label style={{ display: 'flex', alignItems: 'center', gap: 10 }}><input type="checkbox" /> Only reclaimable tax invoices</label>
          </div>

          <label style={lbl}>Format</label>
          <div style={{ display: 'flex', gap: 11, marginBottom: 22 }}>
            <button onClick={() => setFmt('csv')} style={opt(fmt === 'csv')}>📄 CSV (Excel)</button>
            <button onClick={() => setFmt('pdf')} style={opt(fmt === 'pdf')}>📕 PDF</button>
          </div>

          <div style={{ background: 'var(--brand)', color: '#fff', textAlign: 'center', padding: 14, borderRadius: 12, fontSize: 15, fontWeight: 700, cursor: 'pointer' }}>
            Generate {fmt.toUpperCase()} report
          </div>
        </div>

        <div className="card">
          <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 16 }}>Recent exports</div>
          {DEMO_EXPORTS.map((f) => (
            <div key={f.name} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 0', borderBottom: '1px solid var(--panel)' }}>
              <div style={{ width: 38, height: 38, borderRadius: 10, background: f.bg, color: f.fg, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 10, fontWeight: 800, flexShrink: 0 }}>{f.ext}</div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 13.5, fontWeight: 600 }}>{f.name}</div>
                <div style={{ fontSize: 11.5, color: 'var(--muted)' }}>{f.meta}</div>
              </div>
              <div style={{ color: 'var(--brand)', fontWeight: 700, cursor: 'pointer', fontSize: 18 }}>⤓</div>
            </div>
          ))}
          <div style={{ marginTop: 16, background: 'var(--bg)', borderRadius: 12, padding: 14, fontSize: 12.5, color: '#6B7280', lineHeight: 1.5 }}>
            💡 Scheduled reports: email a monthly expense summary to your accountant automatically. <span style={{ color: 'var(--brand)', fontWeight: 600 }}>Set up →</span>
          </div>
        </div>
      </div>
    </>
  );
}
