import type { CSSProperties } from 'react';
import { DEMO_CATEGORY_MAPPING, DEMO_SYNC_HISTORY } from '@/lib/demo';

const th: CSSProperties = { textAlign: 'left', fontSize: 11.5, color: 'var(--muted)', fontWeight: 700, padding: '0 14px 12px' };
const td: CSSProperties = { padding: '11px 14px', fontSize: 13, borderTop: '1px solid #F0EEE9' };
const mapRow: CSSProperties = { display: 'flex', alignItems: 'center', gap: 12, padding: '12px 0', borderBottom: '1px solid #F0EEE9', fontSize: 13.5 };

const RESULT = {
  synced: { label: '● Synced', color: '#17A673', cursor: 'default' },
  failed: { label: 'Failed · Retry', color: '#C0392B', cursor: 'pointer' },
  queued: { label: '● Queued', color: '#C98A1E', cursor: 'default' },
} as const;

const STATS: Array<[string, string, string | undefined]> = [
  ['Last sync', 'Today · 14:33', undefined],
  ['Synced receipts', '45', undefined],
  ['Pending', '3', '#C98A1E'],
  ['Failed', '1', '#C0392B'],
];

export default function IntegrationsPage() {
  return (
    <>
      <div style={{ marginBottom: 22 }}>
        <div style={{ fontSize: 13, color: 'var(--muted)' }}>Accounting &amp; sync</div>
        <div style={{ fontSize: 26, fontWeight: 800, letterSpacing: '-.4px' }}>Integrations</div>
      </div>

      <div className="card" style={{ marginBottom: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
          <div style={{ width: 54, height: 54, borderRadius: 14, background: '#2CA01C', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontWeight: 800, fontSize: 19 }}>qb</div>
          <div style={{ flex: 1, minWidth: 180 }}>
            <div style={{ fontSize: 17, fontWeight: 800 }}>QuickBooks Online</div>
            <div style={{ fontSize: 13, color: 'var(--green)', fontWeight: 600 }}>● Connected to Duka Labs Ltd · auto-sync on</div>
          </div>
          <div style={{ display: 'flex', gap: 10 }}>
            <div style={{ background: 'var(--brand)', color: '#fff', borderRadius: 11, padding: '11px 16px', fontSize: 13.5, fontWeight: 700, cursor: 'pointer' }}>Sync now</div>
            <div style={{ border: '1.5px solid #E8E6E1', borderRadius: 11, padding: '11px 16px', fontSize: 13.5, fontWeight: 600, color: '#6B7280', cursor: 'pointer' }}>Disconnect</div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 30, background: 'var(--bg)', borderRadius: 12, padding: '14px 18px', marginTop: 16, fontSize: 13 }}>
          {STATS.map(([l, v, c]) => (
            <div key={l}><div style={{ color: 'var(--muted)' }}>{l}</div><div style={{ fontWeight: 700, marginTop: 3, color: c }}>{v}</div></div>
          ))}
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.1fr', gap: 16 }}>
        <div className="card">
          <div style={{ fontSize: 16, fontWeight: 700 }}>Category mapping</div>
          <div style={{ fontSize: 12, color: 'var(--muted)', margin: '3px 0 10px' }}>Slipp category → QuickBooks account</div>
          {DEMO_CATEGORY_MAPPING.map((m, i) => (
            <div key={m.name} style={{ ...mapRow, borderBottom: i === DEMO_CATEGORY_MAPPING.length - 1 ? 'none' : mapRow.borderBottom }}>
              <span style={{ flex: 1, fontWeight: 600 }}><span style={{ color: m.color }}>●</span> {m.name}</span>
              <span style={{ color: '#B4AFA6' }}>→</span>
              {m.account
                ? <span style={{ flex: 1, textAlign: 'right', color: '#4B4842' }}>{m.account}</span>
                : <span style={{ flex: 1, textAlign: 'right', color: '#C98A1E', fontWeight: 600 }}>Choose account ▾</span>}
            </div>
          ))}
        </div>

        <div className="card" style={{ padding: '20px 6px 8px' }}>
          <div style={{ padding: '0 14px', fontSize: 16, fontWeight: 700, marginBottom: 12 }}>Sync history</div>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr><th style={{ ...th, paddingLeft: 18 }}>RECEIPT</th><th style={th}>TIME</th><th style={{ ...th, textAlign: 'right', paddingRight: 18 }}>RESULT</th></tr>
            </thead>
            <tbody>
              {DEMO_SYNC_HISTORY.map((h) => {
                const r = RESULT[h.result];
                return (
                  <tr key={h.name + h.time}>
                    <td style={{ ...td, paddingLeft: 18, fontWeight: 600 }}>{h.name}</td>
                    <td style={{ ...td, color: '#6B7280' }}>{h.time}</td>
                    <td style={{ ...td, textAlign: 'right', paddingRight: 18 }}><span style={{ color: r.color, fontWeight: 700, cursor: r.cursor }}>{r.label}</span></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card" style={{ marginTop: 16, display: 'flex', alignItems: 'center', gap: 16, opacity: 0.75 }}>
        <div style={{ width: 48, height: 48, borderRadius: 13, background: 'var(--line)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, color: '#6B7280' }}>X</div>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 15, fontWeight: 700 }}>Xero</div>
          <div style={{ fontSize: 12.5, color: 'var(--muted)' }}>Not connected</div>
        </div>
        <div style={{ border: '1.5px solid #E8E6E1', borderRadius: 11, padding: '10px 16px', fontSize: 13.5, fontWeight: 700, color: 'var(--brand)', cursor: 'pointer' }}>Connect</div>
      </div>
    </>
  );
}
