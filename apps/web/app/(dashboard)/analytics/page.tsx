'use client';
import { useEffect, useState } from 'react';
import type { CSSProperties } from 'react';
import { DEMO_TREND, DEMO_MERCHANTS, DEMO_CATEGORY_SPLIT } from '@/lib/demo';

const pill: CSSProperties = { background: '#fff', border: '1px solid #E8E6E1', borderRadius: 11, padding: '10px 14px', fontSize: 13.5, fontWeight: 600, color: '#4B4842' };

// Donut segments: [color, dash length, offset] on a 100-unit circumference.
const DONUT: Array<[string, number, number]> = [
  ['#F2641E', 34, 25], ['#2F6BD6', 28, -9], ['#B5760B', 20, -37], ['#17A673', 18, -57],
];

export default function AnalyticsPage() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setMounted(true), 60);
    return () => clearTimeout(t);
  }, []);

  return (
    <>
      <div style={{ marginBottom: 20 }}>
        <div style={{ fontSize: 13, color: 'var(--muted)' }}>Insights</div>
        <div style={{ fontSize: 26, fontWeight: 800, letterSpacing: '-.4px' }}>Spending analytics</div>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginBottom: 20 }}>
        <div style={pill}>📅 1 Oct – 10 Dec ▾</div>
        <div style={pill}>🏷️ All categories ▾</div>
        <div style={pill}>🏬 All merchants ▾</div>
        <div style={pill}>💳 Payment: Any ▾</div>
        <div style={{ marginLeft: 'auto', background: 'var(--brand)', color: '#fff', borderRadius: 11, padding: '10px 16px', fontSize: 13.5, fontWeight: 700, cursor: 'pointer' }}>Apply filters</div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,minmax(0,1fr))', gap: 14, marginBottom: 16 }}>
        {[['TOTAL (PERIOD)', 'KSh 266,700'], ['AVG / RECEIPT', 'KSh 3,120'], ['RECEIPTS', '86']].map(([l, v]) => (
          <div key={l} className="card" style={{ padding: 16 }}>
            <div style={{ fontSize: 12, color: 'var(--muted)', fontWeight: 600 }}>{l}</div>
            <div style={{ fontSize: 23, fontWeight: 800, marginTop: 4 }}>{v}</div>
          </div>
        ))}
      </div>

      <div className="card" style={{ marginBottom: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
          <span style={{ fontSize: 16, fontWeight: 700 }}>Spend trend</span>
          <div style={{ display: 'flex', gap: 16, fontSize: 12 }}>
            <span><span style={{ color: 'var(--brand)' }}>●</span> This year</span>
            <span style={{ color: 'var(--muted)' }}><span style={{ color: '#D7D2C9' }}>●</span> Last year</span>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: 16, height: 210 }}>
          {DEMO_TREND.map((m) => (
            <div key={m.label} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, height: '100%', justifyContent: 'flex-end' }}>
              <div style={{ display: 'flex', gap: 3, alignItems: 'flex-end', width: '100%', justifyContent: 'center', height: '100%' }}>
                <div className="bar" style={{ width: 11, background: '#E4DFD6', borderRadius: '4px 4px 0 0', height: mounted ? `${m.lastYear * 1.9}px` : '0px' }} />
                <div className="bar" style={{ width: 11, background: 'var(--brand)', borderRadius: '4px 4px 0 0', height: mounted ? `${m.thisYear * 1.9}px` : '0px' }} />
              </div>
              <span style={{ fontSize: 11, color: 'var(--muted)', fontWeight: 600 }}>{m.label}</span>
            </div>
          ))}
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
        <div className="card">
          <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 16 }}>Top merchants</div>
          {DEMO_MERCHANTS.map((m) => (
            <div key={m.name} style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 14 }}>
              <div style={{ width: 36, height: 36, borderRadius: 10, background: '#F4F3F0', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 700, color: '#6B7280', flexShrink: 0 }}>{m.initials}</div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 13.5, fontWeight: 600 }}>{m.name}</div>
                <div style={{ height: 6, background: 'var(--panel)', borderRadius: 3, marginTop: 5, overflow: 'hidden' }}>
                  <div className="bar" style={{ width: mounted ? `${m.pct}%` : '0%', height: '100%', background: 'var(--brand)', borderRadius: 3 }} />
                </div>
              </div>
              <div style={{ textAlign: 'right', flexShrink: 0 }}>
                <div style={{ fontSize: 13.5, fontWeight: 800 }}>{m.amount}</div>
                <div style={{ fontSize: 11, color: 'var(--muted)' }}>{m.count}</div>
              </div>
            </div>
          ))}
        </div>

        <div className="card">
          <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 16 }}>Category split</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
            <svg width="150" height="150" viewBox="0 0 42 42" aria-hidden="true">
              {DONUT.map(([color, len, off]) => (
                <circle key={color} cx="21" cy="21" r="15.9" fill="none" stroke={color} strokeWidth="7" strokeDasharray={`${len} ${100 - len}`} strokeDashoffset={off} />
              ))}
            </svg>
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 9, fontSize: 13 }}>
              {DEMO_CATEGORY_SPLIT.map((c) => (
                <div key={c.name} style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span><span style={{ color: c.color }}>●</span> {c.name}</span><b>{c.pct}%</b>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
