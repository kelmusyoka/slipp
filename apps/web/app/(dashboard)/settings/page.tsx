'use client';
import { useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import { DEMO_CATEGORY_RULES } from '@/lib/demo';

type Tab = 'profile' | 'categories' | 'billing';

const fld: CSSProperties = { border: '1.5px solid #E8E6E1', borderRadius: 11, padding: '11px 13px', fontSize: 14, width: '100%', boxSizing: 'border-box' };
const lbl: CSSProperties = { fontSize: 12.5, fontWeight: 600, color: '#6B7280', display: 'block', marginBottom: 7 };
const tabStyle = (on: boolean): CSSProperties => ({
  padding: '9px 15px', borderRadius: 10, fontSize: 13.5, fontWeight: 600, cursor: 'pointer', border: 'none',
  background: on ? 'var(--ink)' : 'transparent', color: on ? '#fff' : 'var(--muted)',
});

function Field({ label, children }: { label: string; children: ReactNode }) {
  return <div><label style={lbl}>{label}</label>{children}</div>;
}

export default function SettingsPage() {
  const [tab, setTab] = useState<Tab>('profile');
  const tabs: Array<[Tab, string]> = [['profile', 'Business profile'], ['categories', 'Categories'], ['billing', 'Billing']];

  return (
    <>
      <div style={{ marginBottom: 18 }}>
        <div style={{ fontSize: 13, color: 'var(--muted)' }}>Workspace</div>
        <div style={{ fontSize: 26, fontWeight: 800, letterSpacing: '-.4px' }}>Settings</div>
      </div>

      <div style={{ display: 'flex', gap: 6, background: 'var(--panel)', borderRadius: 12, padding: 5, marginBottom: 20, width: 'fit-content' }}>
        {tabs.map(([k, l]) => <button key={k} onClick={() => setTab(k)} style={tabStyle(tab === k)}>{l}</button>)}
      </div>

      {tab === 'profile' && (
        <div className="card" style={{ maxWidth: 760 }}>
          <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 18 }}>Business profile</div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
            <Field label="Business name"><input style={fld} defaultValue="Duka Labs Ltd" /></Field>
            <Field label="KRA PIN"><input style={{ ...fld, fontWeight: 600, letterSpacing: '.5px' }} defaultValue="P051234567X" /></Field>
            <Field label="VAT registered"><select style={fld}><option>Yes — registered</option><option>No</option></select></Field>
            <Field label="Default VAT rate"><select style={fld}><option>16%</option><option>8%</option><option>0%</option></select></Field>
            <Field label="Currency"><select style={fld}><option>KES — Kenyan Shilling</option><option>USD</option></select></Field>
            <Field label="VAT period"><select style={fld}><option>Monthly</option><option>Quarterly</option></select></Field>
            <Field label="Business email"><input style={fld} defaultValue="amina@dukalabs.co.ke" /></Field>
            <Field label="Sector"><select style={fld}><option>Retail &amp; trade</option><option>Professional services</option></select></Field>
          </div>
          <div style={{ display: 'flex', gap: 10, marginTop: 22 }}>
            <div style={{ background: 'var(--brand)', color: '#fff', borderRadius: 11, padding: '12px 20px', fontSize: 14, fontWeight: 700, cursor: 'pointer' }}>Save changes</div>
            <div style={{ border: '1.5px solid #E8E6E1', borderRadius: 11, padding: '12px 20px', fontSize: 14, fontWeight: 600, color: '#6B7280', cursor: 'pointer' }}>Cancel</div>
          </div>
        </div>
      )}

      {tab === 'categories' && (
        <div className="card" style={{ maxWidth: 620 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <span style={{ fontSize: 16, fontWeight: 700 }}>Categories &amp; auto-rules</span>
            <span style={{ color: 'var(--brand)', fontWeight: 700, fontSize: 13.5, cursor: 'pointer' }}>+ New category</span>
          </div>
          <div style={{ fontSize: 12.5, color: 'var(--muted)', marginBottom: 8 }}>Rules auto-assign a category when a receipt matches a merchant.</div>
          {DEMO_CATEGORY_RULES.map((c, i) => (
            <div key={c.name} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '11px 0', borderBottom: i === DEMO_CATEGORY_RULES.length - 1 ? 'none' : '1px solid #F0EEE9', fontSize: 13.5, fontWeight: 600 }}>
              <span style={{ color: c.color }}>●</span><span style={{ flex: 1 }}>{c.name}</span>
              <span style={{ fontSize: 12, color: 'var(--muted)', fontWeight: 500 }}>{c.rule}</span>
            </div>
          ))}
        </div>
      )}

      {tab === 'billing' && (
        <div className="card" style={{ maxWidth: 620 }}>
          <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 16 }}>Billing &amp; subscription</div>
          <div style={{ background: 'var(--ink)', color: '#fff', borderRadius: 14, padding: 18, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <div style={{ fontSize: 12, color: 'var(--muted)' }}>Current plan</div>
              <div style={{ fontSize: 20, fontWeight: 800, marginTop: 3 }}>Slipp Pro</div>
              <div style={{ fontSize: 12.5, color: 'var(--muted)', marginTop: 2 }}>Unlimited receipts · QuickBooks sync</div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: 22, fontWeight: 800 }}>KSh 1,500<span style={{ fontSize: 13, color: 'var(--muted)' }}>/mo</span></div>
              <div style={{ fontSize: 11.5, color: 'var(--muted)' }}>Renews 1 Jan 2027</div>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 16, padding: 14, border: '1px solid var(--line)', borderRadius: 12 }}>
            <div style={{ width: 38, height: 38, borderRadius: 9, background: '#E3F5EC', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, color: 'var(--green)', fontSize: 12 }}>M-P</div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 13.5, fontWeight: 600 }}>M-Pesa · 0712 ••• 345</div>
              <div style={{ fontSize: 11.5, color: 'var(--muted)' }}>Auto-billed monthly</div>
            </div>
            <span style={{ color: 'var(--brand)', fontWeight: 700, fontSize: 13, cursor: 'pointer' }}>Change</span>
          </div>
          <div style={{ marginTop: 16, fontSize: 13, color: 'var(--muted)' }}>
            Invoices: {['Nov 2026', 'Oct 2026', 'Sep 2026'].map((m, i) => (
              <span key={m}>{i > 0 && ' · '}<span style={{ color: 'var(--brand)', fontWeight: 600 }}>{m}</span></span>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
