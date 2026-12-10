import type { CSSProperties } from 'react';
import Link from 'next/link';
import { DEMO_VAT, DEMO_VAT_SUMMARY, DEMO_VAT_INVOICES } from '@/lib/demo';
import type { DemoVatInvoice } from '@/lib/demo';

const th: CSSProperties = { textAlign: 'left', fontSize: 11.5, color: 'var(--muted)', fontWeight: 700, padding: '0 14px 12px' };
const td: CSSProperties = { padding: '11px 14px', fontSize: 13, borderTop: '1px solid #F0EEE9' };

const STATUS: Record<DemoVatInvoice['status'], { label: string; color: string }> = {
  valid: { label: 'Valid', color: '#17A673' },
  invalid: { label: 'Not a tax invoice', color: '#C0392B' },
  review: { label: 'Needs ETIMS no.', color: '#C98A1E' },
};

const ksh = (n: number) => 'KSh ' + n.toLocaleString('en-KE');

export default function VatPage() {
  const pct = DEMO_VAT_SUMMARY.compliantPct;
  return (
    <>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, marginBottom: 20 }}>
        <div>
          <div style={{ fontSize: 13, color: 'var(--muted)' }}>For KRA filing</div>
          <div style={{ fontSize: 26, fontWeight: 800, letterSpacing: '-.4px' }}>VAT / Tax report</div>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <div style={{ background: '#fff', border: '1px solid #E8E6E1', borderRadius: 11, padding: '10px 15px', fontSize: 13.5, fontWeight: 600 }}>Period: Dec 2026 ▾</div>
          <Link href="/reports" style={{ background: 'var(--brand)', color: '#fff', borderRadius: 11, padding: '11px 16px', fontSize: 13.5, fontWeight: 700 }}>⤓ Export for KRA</Link>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,minmax(0,1fr))', gap: 14, marginBottom: 16 }}>
        <div className="card" style={{ background: 'var(--ink)', color: '#fff' }}>
          <div style={{ fontSize: 12, color: 'var(--muted)', fontWeight: 600 }}>RECLAIMABLE INPUT VAT</div>
          <div style={{ fontSize: 28, fontWeight: 800, marginTop: 5 }}>{ksh(DEMO_VAT.reclaimable)}</div>
          <div style={{ fontSize: 12, color: '#2FBF84', fontWeight: 600, marginTop: 3 }}>From {DEMO_VAT.validCount} valid invoices</div>
        </div>
        <div className="card">
          <div style={{ fontSize: 12, color: 'var(--muted)', fontWeight: 600 }}>OUTPUT VAT (SALES)</div>
          <div style={{ fontSize: 28, fontWeight: 800, marginTop: 5 }}>{DEMO_VAT_SUMMARY.outputVat}</div>
          <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 3 }}>Imported from QuickBooks</div>
        </div>
        <div className="card" style={{ borderColor: '#F7D9C2', background: '#FFF7F1' }}>
          <div style={{ fontSize: 12, color: '#B5760B', fontWeight: 600 }}>NET VAT PAYABLE</div>
          <div style={{ fontSize: 28, fontWeight: 800, marginTop: 5, color: '#9A4A17' }}>{DEMO_VAT_SUMMARY.netPayable}</div>
          <div style={{ fontSize: 12, color: '#B5760B', marginTop: 3 }}>{DEMO_VAT_SUMMARY.due}</div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.1fr', gap: 16, marginBottom: 16 }}>
        <div className="card">
          <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 16 }}>Invoice compliance</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 22 }}>
            <svg width="130" height="130" viewBox="0 0 42 42" aria-hidden="true">
              <circle cx="21" cy="21" r="15.9" fill="none" stroke="#E7E4DE" strokeWidth="7" />
              <circle cx="21" cy="21" r="15.9" fill="none" stroke="#17A673" strokeWidth="7" strokeDasharray={`${pct} ${100 - pct}`} strokeDashoffset="25" />
            </svg>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 30, fontWeight: 800 }}>{pct}%</div>
              <div style={{ fontSize: 12.5, color: 'var(--muted)', marginBottom: 12 }}>compliant for reclaim</div>
              <div style={{ fontSize: 13, marginBottom: 7 }}><span style={{ color: '#17A673' }}>●</span> {DEMO_VAT.validCount} valid tax invoices</div>
              <div style={{ fontSize: 13 }}><span style={{ color: '#C0392B' }}>●</span> {DEMO_VAT.nonCompliantCount} non-compliant</div>
            </div>
          </div>
        </div>
        <div className="card" style={{ background: '#FDECEC', borderColor: '#F3C3C3' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 9, marginBottom: 10 }}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 3 2 20h20L12 3Z" stroke="#C0392B" strokeWidth="1.7" strokeLinejoin="round" /><path d="M12 9v5M12 17h.01" stroke="#C0392B" strokeWidth="1.8" strokeLinecap="round" /></svg>
            <span style={{ fontSize: 15, fontWeight: 800, color: '#9B2C22' }}>{DEMO_VAT.nonCompliantCount} receipts can&apos;t be reclaimed</span>
          </div>
          <div style={{ fontSize: 13, color: '#9B2C22', lineHeight: 1.55, marginBottom: 12 }}>
            Missing ETIMS number, seller PIN, or not a tax invoice. Worth ~<b>{ksh(DEMO_VAT.recoverableVat)}</b> in VAT if corrected.
          </div>
          <Link href="/receipts" style={{ background: '#fff', color: '#C0392B', borderRadius: 10, padding: '10px 14px', fontSize: 13, fontWeight: 700, display: 'inline-block' }}>Review non-compliant →</Link>
        </div>
      </div>

      <div className="card" style={{ padding: '18px 6px 10px' }}>
        <div style={{ padding: '0 14px', fontSize: 16, fontWeight: 700, marginBottom: 14 }}>Input VAT by invoice — December</div>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr>
              <th style={{ ...th, paddingLeft: 18 }}>SUPPLIER</th><th style={th}>ETIMS NO.</th><th style={th}>SELLER PIN</th>
              <th style={{ ...th, textAlign: 'right' }}>NET</th><th style={{ ...th, textAlign: 'right' }}>VAT 16%</th>
              <th style={{ ...th, textAlign: 'right', paddingRight: 18 }}>STATUS</th>
            </tr>
          </thead>
          <tbody>
            {DEMO_VAT_INVOICES.map((r) => {
              const st = STATUS[r.status];
              return (
                <tr key={r.name}>
                  <td style={{ ...td, paddingLeft: 18, fontWeight: 600 }}>{r.name}</td>
                  <td style={{ ...td, color: '#6B7280' }}>{r.etims}</td>
                  <td style={{ ...td, color: '#6B7280' }}>{r.pin}</td>
                  <td style={{ ...td, textAlign: 'right' }}>{r.net}</td>
                  <td style={{ ...td, textAlign: 'right', fontWeight: 700, color: 'var(--brand)' }}>{r.vat}</td>
                  <td style={{ ...td, textAlign: 'right', paddingRight: 18 }}><span style={{ fontSize: 11, fontWeight: 700, color: st.color }}>{st.label}</span></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}
