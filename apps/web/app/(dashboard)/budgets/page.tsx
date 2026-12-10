'use client';
import { useEffect, useState } from 'react';
import { DEMO_BUDGET_ROWS } from '@/lib/demo';

export default function BudgetsPage() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setMounted(true), 60);
    return () => clearTimeout(t);
  }, []);

  return (
    <>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, marginBottom: 20 }}>
        <div>
          <div style={{ fontSize: 13, color: 'var(--muted)' }}>December 2026</div>
          <div style={{ fontSize: 26, fontWeight: 800, letterSpacing: '-.4px' }}>Budgets</div>
        </div>
        <div style={{ background: 'var(--brand)', color: '#fff', borderRadius: 11, padding: '11px 17px', fontSize: 14, fontWeight: 700, cursor: 'pointer' }}>+ Create budget</div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1.3fr 1fr', gap: 16, marginBottom: 16 }}>
        <div className="card" style={{ background: 'var(--ink)', color: '#fff' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
            <span style={{ fontSize: 13, color: 'var(--muted)' }}>Total monthly budget</span>
            <span style={{ fontSize: 13, color: 'var(--muted)' }}>72% used</span>
          </div>
          <div style={{ fontSize: 30, fontWeight: 800, margin: '6px 0 14px' }}>KSh 86,400 <span style={{ fontSize: 16, color: '#6B6862', fontWeight: 600 }}>/ 120,000</span></div>
          <div style={{ height: 11, background: 'rgba(255,255,255,.14)', borderRadius: 6, overflow: 'hidden' }}>
            <div className="bar" style={{ width: mounted ? '72%' : '0%', height: '100%', background: 'var(--brand)', borderRadius: 6 }} />
          </div>
          <div style={{ fontSize: 13, color: '#2FBF84', marginTop: 11, fontWeight: 600 }}>KSh 33,600 remaining · 21 days left</div>
        </div>
        <div className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', background: '#FDECEC', borderColor: '#F3C3C3' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 9, marginBottom: 8 }}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 3 2 20h20L12 3Z" stroke="#C0392B" strokeWidth="1.7" strokeLinejoin="round" /><path d="M12 9v5M12 17h.01" stroke="#C0392B" strokeWidth="1.8" strokeLinecap="round" /></svg>
            <span style={{ fontSize: 15, fontWeight: 800, color: '#9B2C22' }}>1 category over budget</span>
          </div>
          <div style={{ fontSize: 13.5, color: '#9B2C22', lineHeight: 1.5 }}>Fuel &amp; transport is <b>KSh 2,300 over</b> its KSh 25,000 cap. Email &amp; push alerts sent.</div>
        </div>
      </div>

      <div className="card">
        <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 18 }}>Category budgets</div>
        {DEMO_BUDGET_ROWS.map((r) => (
          <div key={r.name} style={{ display: 'flex', alignItems: 'center', gap: 18, padding: '13px 0', borderBottom: '1px solid var(--panel)' }}>
            <div style={{ flex: '0 0 170px', fontSize: 14, fontWeight: 600 }}><span style={{ color: r.color }}>●</span> {r.name}</div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ height: 10, background: 'var(--panel)', borderRadius: 5, overflow: 'hidden' }}>
                <div className="bar" style={{ width: mounted ? `${r.pct}%` : '0%', height: '100%', background: r.bar, borderRadius: 5 }} />
              </div>
            </div>
            <div style={{ flex: '0 0 190px', textAlign: 'right', fontSize: 13.5 }}><b>{r.spent}</b> <span style={{ color: 'var(--muted)' }}>/ {r.cap}</span></div>
            <div style={{ flex: '0 0 120px', textAlign: 'right', fontSize: 12.5, fontWeight: 600, color: r.over ? '#C0392B' : 'var(--green)' }}>{r.status}</div>
            <div style={{ flex: '0 0 40px', textAlign: 'right', color: '#B4AFA6', cursor: 'pointer' }}>✎</div>
          </div>
        ))}
        <div style={{ padding: '14px 0 2px', color: 'var(--brand)', fontWeight: 600, fontSize: 13.5, cursor: 'pointer' }}>+ Add a category budget</div>
      </div>
    </>
  );
}
