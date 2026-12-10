'use client';
import { useEffect, useMemo, useState } from 'react';
import { financialHealth, generateBudgetTips } from '@slipp/logic';
import { DEMO_MONTHLY, DEMO_CATEGORIES_BY_MONTH, DEMO_VAT } from '@/lib/demo';

const MONTHS = ['Oct', 'Nov', 'Dec'] as const;
type Month = (typeof MONTHS)[number];

const ksh = (n: number) => 'KSh ' + Math.round(n).toLocaleString('en-KE');

export default function OverviewPage() {
  const [month, setMonth] = useState<Month>('Dec');
  const [mounted, setMounted] = useState(false);
  const [score, setScore] = useState(0);

  const cats = DEMO_CATEGORIES_BY_MONTH[month]!;
  const totalSpend = cats.reduce((s, c) => s + c.spend, 0);
  const totalBudget = cats.reduce((s, c) => s + c.budget, 0);

  // Feature B: financial-health score from shared logic.
  const health = useMemo(
    () =>
      financialHealth({
        totalSpend,
        totalBudget,
        reclaimableInvoices: DEMO_VAT.validCount,
        nonCompliantInvoices: DEMO_VAT.nonCompliantCount,
        receiptsThisMonth: 18,
      }),
    [totalSpend, totalBudget]
  );

  // Feature A: budget tips from shared logic.
  const tips = useMemo(
    () =>
      generateBudgetTips(
        cats.map((c) => ({ categoryId: null, name: c.name, spend: c.spend, budget: c.budget, prevSpend: c.prevSpend })),
        { nonCompliantCount: DEMO_VAT.nonCompliantCount, recoverableVat: DEMO_VAT.recoverableVat }
      ),
    [cats]
  );

  useEffect(() => {
    setMounted(true);
    let v = 0;
    const target = health.score;
    const i = setInterval(() => {
      v += Math.ceil((target - v) / 6);
      if (v >= target) { v = target; clearInterval(i); }
      setScore(v);
    }, 55);
    return () => clearInterval(i);
  }, [health.score]);

  const maxCat = Math.max(...cats.map((c) => c.spend));
  const maxMonth = Math.max(...DEMO_MONTHLY.map((m) => m.total));
  const dash = 440 - 440 * (health.score / 100) * (mounted ? 1 : 0);
  const tipBg: Record<string, [string, string]> = {
    warn: ['#FDE7E5', '#C0392B'], info: ['#FDEFCF', '#B5760B'], opportunity: ['#E3F5EC', '#17A673'],
  };
  const tipIcon: Record<string, string> = { warn: '!', info: '%', opportunity: '↺' };

  return (
    <>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, marginBottom: 22 }}>
        <div>
          <div style={{ fontSize: 13, color: 'var(--muted)' }}>Financial position</div>
          <div style={{ fontSize: 26, fontWeight: 800, letterSpacing: '-.4px' }}>Overview</div>
        </div>
      </div>

      {/* Metrics */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,minmax(0,1fr))', gap: 14, marginBottom: 16 }}>
        <Metric label="TOTAL SPEND" value={ksh(totalSpend)} sub="↓ 8% vs last month" subColor="var(--green)" />
        <Metric label="LAST MONTH" value={ksh(93900)} sub="November 2026" />
        <Metric label="VAT RECLAIMABLE" value={ksh(DEMO_VAT.reclaimable)} sub={`${DEMO_VAT.validCount} valid invoices`} subColor="var(--brand)" />
        <Metric label="BUDGET HEALTH" value={`${health.components.budgetAdherence}%`} sub={health.band} subColor="var(--green)" />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1.6fr 1fr', gap: 16, marginBottom: 16 }}>
        {/* Spend over time */}
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
            <span style={{ fontSize: 16, fontWeight: 700 }}>Spend over time</span>
            <span style={{ fontSize: 12.5, color: 'var(--muted)' }}>Last 7 months</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 14, height: 200, paddingLeft: 4 }}>
            {DEMO_MONTHLY.map((m, i) => (
              <div key={m.label} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, height: '100%', justifyContent: 'flex-end' }}>
                <div className="bar" style={{ width: '100%', maxWidth: 38, background: i === 6 ? 'var(--brand)' : '#E4DFD6', borderRadius: '7px 7px 0 0', height: mounted ? `${(m.total / maxMonth) * 180}px` : '0px' }} />
                <span style={{ fontSize: 11.5, color: 'var(--muted)', fontWeight: 600 }}>{m.label}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Feature B: animated financial health */}
        <div className="card" style={{ background: 'var(--ink)', color: '#fff', position: 'relative', overflow: 'hidden' }}>
          <div style={{ position: 'absolute', top: -50, right: -40, width: 180, height: 180, borderRadius: '50%', background: 'radial-gradient(circle,rgba(242,100,30,.5) 0,rgba(242,100,30,0) 70%)' }} />
          <div style={{ fontSize: 16, fontWeight: 700, position: 'relative' }}>Financial health</div>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginTop: 8, position: 'relative' }}>
            <div style={{ position: 'relative', width: 170, height: 170 }}>
              <svg width="170" height="170" viewBox="0 0 170 170" aria-hidden="true">
                <circle cx="85" cy="85" r="70" fill="none" stroke="rgba(255,255,255,.12)" strokeWidth="14" />
                <circle className="gauge-arc" cx="85" cy="85" r="70" fill="none" stroke="#2FBF84" strokeWidth="14" strokeLinecap="round" strokeDasharray="440" strokeDashoffset={dash} transform="rotate(-90 85 85)" />
              </svg>
              <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                <div style={{ fontSize: 44, fontWeight: 800, lineHeight: 1 }}>{score}</div>
                <div style={{ fontSize: 12, color: 'var(--muted)' }}>of 100 · {health.band}</div>
              </div>
            </div>
            <div style={{ fontSize: 13, color: '#CFCEC9', textAlign: 'center', marginTop: 10, lineHeight: 1.45 }}>
              Budget {health.components.budgetAdherence}% · VAT {health.components.vatCompliance}% compliant.
            </div>
          </div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
        {/* Feature C: category breakdown with month filter */}
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
            <span style={{ fontSize: 16, fontWeight: 700 }}>Spend by category</span>
          </div>
          <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
            {MONTHS.map((m) => (
              <button key={m} onClick={() => setMonth(m)} className={`mo ${month === m ? 'on' : ''}`}>{m}</button>
            ))}
          </div>
          {cats.map((c) => (
            <div key={c.name} style={{ marginBottom: 14 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 6 }}>
                <span style={{ fontWeight: 600 }}><span style={{ color: c.color }}>●</span> {c.name}</span>
                <span style={{ color: '#6B7280' }}>{ksh(c.spend)}</span>
              </div>
              <div style={{ height: 9, background: 'var(--panel)', borderRadius: 5, overflow: 'hidden' }}>
                <div className="bar" style={{ width: mounted ? `${(c.spend / maxCat) * 100}%` : '0%', height: '100%', background: c.color, borderRadius: 5 }} />
              </div>
            </div>
          ))}
        </div>

        {/* Feature A: budget optimization tips */}
        <div className="card" style={{ background: '#FFF7F1', borderColor: '#F7D9C2' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 9, marginBottom: 14 }}>
            <div style={{ width: 30, height: 30, borderRadius: 9, background: 'var(--brand)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 1 4 10.5c-.6.6-1 1.3-1 2.2H9c0-.9-.4-1.6-1-2.2A6 6 0 0 1 12 3Z" stroke="#fff" strokeWidth="1.6" strokeLinejoin="round" /></svg>
            </div>
            <span style={{ fontSize: 16, fontWeight: 800 }}>Budget optimization tips</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {tips.map((t) => {
              const [bg, fg] = tipBg[t.severity]!;
              return (
                <div key={t.id} style={{ display: 'flex', gap: 11, background: '#fff', borderRadius: 12, padding: 12 }}>
                  <span style={{ width: 24, height: 24, borderRadius: 7, background: bg, color: fg, fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, fontSize: 13 }}>{tipIcon[t.severity]}</span>
                  <div style={{ fontSize: 13, color: '#5A3A22', lineHeight: 1.45 }}><b>{t.title}.</b> {t.detail}</div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </>
  );
}

function Metric({ label, value, sub, subColor }: { label: string; value: string; sub: string; subColor?: string }) {
  return (
    <div className="card" style={{ padding: 16 }}>
      <div style={{ fontSize: 12, color: 'var(--muted)', fontWeight: 600 }}>{label}</div>
      <div style={{ fontSize: 24, fontWeight: 800, marginTop: 5 }}>{value}</div>
      <div style={{ fontSize: 12, color: subColor ?? 'var(--muted)', fontWeight: 600, marginTop: 3 }}>{sub}</div>
    </div>
  );
}
