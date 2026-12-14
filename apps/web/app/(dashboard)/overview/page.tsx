'use client';
import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import type { CSSProperties } from 'react';
import { financialHealth, generateBudgetTips } from '@slipp/logic';
import { ensureBusiness, spendByCategory, listBudgets, vatSummary, monthlySpend, listReceipts, listCategories } from '@slipp/api';
import type { SpendByCategory, Budget, VatSummary, MonthlySpend, Receipt, Category } from '@slipp/types';
import { createClient } from '@/lib/supabase/client';
import { recentMonthKeys, prevMonthKey, monthShort } from '@/lib/dates';

const ksh = (n: number) => 'KSh ' + Math.round(n).toLocaleString('en-KE');
const fmtDate = (d: string | null) => (d ? new Date(d + 'T00:00:00').toLocaleDateString('en-KE', { day: '2-digit', month: 'short', year: 'numeric' }) : '—');
const PAY: Record<string, string> = { mpesa: 'M-PESA', cash: 'Cash', card: 'Card', bank: 'Bank' };
const th: CSSProperties = { textAlign: 'left', fontSize: 11.5, color: 'var(--muted)', fontWeight: 700, padding: '0 14px 12px', letterSpacing: '.3px' };
const td: CSSProperties = { padding: '12px 14px', fontSize: 13.5, borderTop: '1px solid #F0EEE9', verticalAlign: 'middle' };

export default function OverviewPage() {
  const [supabase] = useState(() => createClient());
  const months = useMemo(() => recentMonthKeys(3), []);
  const [sel, setSel] = useState<string>(months[months.length - 1]!);
  const [loading, setLoading] = useState(true);

  const [spendByMonth, setSpendByMonth] = useState<Record<string, SpendByCategory[]>>({});
  const [budgetsByMonth, setBudgetsByMonth] = useState<Record<string, Budget[]>>({});
  const [vatByMonth, setVatByMonth] = useState<Record<string, VatSummary | null>>({});
  const [monthly, setMonthly] = useState<MonthlySpend[]>([]);
  const [recent, setRecent] = useState<Receipt[]>([]);
  const [catMap, setCatMap] = useState<Record<string, Category>>({});

  const [mounted, setMounted] = useState(false);
  const [score, setScore] = useState(0);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const businessId = await ensureBusiness(supabase);
      const [spendArr, budgetArr, vatArr, mon, allReceipts, cats] = await Promise.all([
        Promise.all(months.map((m) => spendByCategory(supabase, businessId, m))),
        Promise.all(months.map((m) => listBudgets(supabase, businessId, m))),
        Promise.all(months.map((m) => vatSummary(supabase, businessId, m))),
        monthlySpend(supabase, businessId, 7),
        listReceipts(supabase, businessId),
        listCategories(supabase, businessId),
      ]);
      setSpendByMonth(Object.fromEntries(months.map((m, i) => [m, spendArr[i] ?? []])));
      setBudgetsByMonth(Object.fromEntries(months.map((m, i) => [m, budgetArr[i] ?? []])));
      setVatByMonth(Object.fromEntries(months.map((m, i) => [m, vatArr[i] ?? null])));
      setMonthly(mon);
      setRecent([...allReceipts].sort((a, b) => (b.created_at ?? '').localeCompare(a.created_at ?? '')).slice(0, 6));
      setCatMap(Object.fromEntries(cats.map((c) => [c.id, c])));
    } finally {
      setLoading(false);
    }
  }, [supabase, months]);

  useEffect(() => { load(); }, [load]);

  const spend = spendByMonth[sel] ?? [];
  const budgets = budgetsByMonth[sel] ?? [];
  const vat = vatByMonth[sel] ?? null;
  const prevSpend = spendByMonth[prevMonthKey(sel)] ?? [];

  const totalSpend = spend.reduce((s, c) => s + Number(c.total_spend), 0);
  const totalBudget = budgets.reduce((s, b) => s + Number(b.amount), 0);
  const budgetMap: Record<string, number> = {};
  budgets.forEach((b) => { if (b.category_id) budgetMap[b.category_id] = Number(b.amount); });
  const prevMap: Record<string, number> = {};
  prevSpend.forEach((c) => { if (c.category_id) prevMap[c.category_id] = Number(c.total_spend); });

  const lastMonthTotal = monthly.find((m) => m.period_month === prevMonthKey(sel))?.total_spend ?? prevSpend.reduce((s, c) => s + Number(c.total_spend), 0);
  const receiptsThisMonth = monthly.find((m) => m.period_month === sel)?.receipt_count ?? spend.reduce((s, c) => s + Number(c.receipt_count), 0);
  const recoverableVat = Math.max(0, Number(vat?.total_vat ?? 0) - Number(vat?.reclaimable_vat ?? 0));
  const deltaPct = lastMonthTotal > 0 ? Math.round(((totalSpend - lastMonthTotal) / lastMonthTotal) * 100) : 0;

  const health = useMemo(
    () => financialHealth({
      totalSpend,
      totalBudget,
      reclaimableInvoices: Number(vat?.valid_invoice_count ?? 0),
      nonCompliantInvoices: Number(vat?.non_compliant_count ?? 0),
      receiptsThisMonth: Number(receiptsThisMonth),
    }),
    [totalSpend, totalBudget, vat, receiptsThisMonth]
  );

  const tips = useMemo(
    () => generateBudgetTips(
      spend.map((c) => ({
        categoryId: c.category_id,
        name: c.category_name ?? 'Uncategorised',
        spend: Number(c.total_spend),
        budget: budgetMap[c.category_id ?? ''] ?? 0,
        prevSpend: prevMap[c.category_id ?? ''] ?? 0,
      })),
      { nonCompliantCount: Number(vat?.non_compliant_count ?? 0), recoverableVat }
    ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [spend, vat]
  );

  useEffect(() => {
    setMounted(true);
    let v = 0;
    const target = health.score;
    if (target <= 0) { setScore(0); return; }
    const i = setInterval(() => {
      v += Math.ceil((target - v) / 6);
      if (v >= target) { v = target; clearInterval(i); }
      setScore(v);
    }, 55);
    return () => clearInterval(i);
  }, [health.score]);

  const sortedCats = [...spend].sort((a, b) => Number(b.total_spend) - Number(a.total_spend));
  const maxCat = Math.max(1, ...sortedCats.map((c) => Number(c.total_spend)));
  const maxMonth = Math.max(1, ...monthly.map((m) => Number(m.total_spend)));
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
        {loading && <div style={{ fontSize: 13, color: 'var(--muted)' }}>Loading…</div>}
      </div>

      {/* Metrics */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,minmax(0,1fr))', gap: 14, marginBottom: 16 }}>
        <Metric label="TOTAL SPEND" value={ksh(totalSpend)} sub={lastMonthTotal > 0 ? `${deltaPct <= 0 ? '↓' : '↑'} ${Math.abs(deltaPct)}% vs last month` : 'This month'} subColor={deltaPct <= 0 ? 'var(--green)' : '#C0392B'} />
        <Metric label="LAST MONTH" value={ksh(lastMonthTotal)} sub={monthShort(prevMonthKey(sel))} />
        <Metric label="VAT RECLAIMABLE" value={ksh(Number(vat?.reclaimable_vat ?? 0))} sub={`${Number(vat?.valid_invoice_count ?? 0)} valid invoices`} subColor="var(--brand)" />
        <Metric label="BUDGET HEALTH" value={`${health.components.budgetAdherence}%`} sub={health.band} subColor="var(--green)" />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1.6fr 1fr', gap: 16, marginBottom: 16 }}>
        {/* Spend over time */}
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
            <span style={{ fontSize: 16, fontWeight: 700 }}>Spend over time</span>
            <span style={{ fontSize: 12.5, color: 'var(--muted)' }}>Last {monthly.length || 7} months</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 14, height: 200, paddingLeft: 4 }}>
            {monthly.length === 0 && <div style={{ color: 'var(--muted)', fontSize: 13, alignSelf: 'center' }}>No spend recorded yet.</div>}
            {monthly.map((m) => (
              <div key={m.period_month} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, height: '100%', justifyContent: 'flex-end' }}>
                <div className="bar" style={{ width: '100%', maxWidth: 38, background: m.period_month === sel ? 'var(--brand)' : '#E4DFD6', borderRadius: '7px 7px 0 0', height: mounted ? `${(Number(m.total_spend) / maxMonth) * 180}px` : '0px' }} />
                <span style={{ fontSize: 11.5, color: 'var(--muted)', fontWeight: 600 }}>{monthShort(m.period_month)}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Financial health */}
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
        {/* Category breakdown with month filter */}
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
            <span style={{ fontSize: 16, fontWeight: 700 }}>Spend by category</span>
          </div>
          <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
            {months.map((m) => (
              <button
                key={m}
                onClick={() => setSel(m)}
                style={{ border: `1.5px solid ${sel === m ? 'var(--ink)' : '#E8E6E1'}`, background: sel === m ? 'var(--ink)' : '#fff', color: sel === m ? '#fff' : '#4B4842', borderRadius: 18, padding: '6px 14px', fontSize: 12.5, fontWeight: 700, cursor: 'pointer' }}
              >
                {monthShort(m)}
              </button>
            ))}
          </div>
          {sortedCats.length === 0 && <div style={{ color: 'var(--muted)', fontSize: 13 }}>No spend for this month.</div>}
          {sortedCats.map((c) => {
            const color = c.category_color ?? '#9A978F';
            return (
              <div key={c.category_id ?? 'none'} style={{ marginBottom: 14 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 6 }}>
                  <span style={{ fontWeight: 600 }}><span style={{ color }}>●</span> {c.category_name ?? 'Uncategorised'}</span>
                  <span style={{ color: '#6B7280' }}>{ksh(Number(c.total_spend))}</span>
                </div>
                <div style={{ height: 9, background: 'var(--panel)', borderRadius: 5, overflow: 'hidden' }}>
                  <div className="bar" style={{ width: mounted ? `${(Number(c.total_spend) / maxCat) * 100}%` : '0%', height: '100%', background: color, borderRadius: 5 }} />
                </div>
              </div>
            );
          })}
        </div>

        {/* Budget optimization tips */}
        <div className="card" style={{ background: '#FFF7F1', borderColor: '#F7D9C2' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 9, marginBottom: 14 }}>
            <div style={{ width: 30, height: 30, borderRadius: 9, background: 'var(--brand)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 1 4 10.5c-.6.6-1 1.3-1 2.2H9c0-.9-.4-1.6-1-2.2A6 6 0 0 1 12 3Z" stroke="#fff" strokeWidth="1.6" strokeLinejoin="round" /></svg>
            </div>
            <span style={{ fontSize: 16, fontWeight: 800 }}>Budget optimization tips</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {tips.length === 0 && <div style={{ fontSize: 13, color: '#5A3A22' }}>No tips right now — set category budgets to get tailored suggestions.</div>}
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

      {/* Latest receipts */}
      <div className="card" style={{ marginTop: 16, padding: '18px 6px 6px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0 12px', marginBottom: 14 }}>
          <span style={{ fontSize: 16, fontWeight: 700 }}>Latest receipts</span>
          <Link href="/receipts" style={{ fontSize: 13, fontWeight: 700, color: 'var(--brand)' }}>View all →</Link>
        </div>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr>
              <th style={{ ...th, paddingLeft: 18 }}>MERCHANT</th><th style={th}>DATE</th><th style={th}>CATEGORY</th><th style={th}>TYPE</th><th style={th}>PAYMENT</th>
              <th style={{ ...th, textAlign: 'right' }}>VAT</th><th style={{ ...th, textAlign: 'right' }}>TOTAL</th><th style={{ ...th, textAlign: 'right', paddingRight: 18 }}>STATUS</th>
            </tr>
          </thead>
          <tbody>
            {recent.map((r) => {
              const cat = r.category_id ? catMap[r.category_id] : undefined;
              const synced = r.status === 'synced';
              return (
                <tr key={r.id}>
                  <td style={{ ...td, paddingLeft: 18 }}>
                    <div style={{ fontWeight: 600 }}>{r.merchant_name ?? 'Unknown merchant'}</div>
                    <div style={{ fontSize: 11, color: 'var(--muted)' }}>{r.merchant_kra_pin ? `PIN · ${r.merchant_kra_pin}` : (r.invoice_no ?? '—')}</div>
                  </td>
                  <td style={{ ...td, color: '#6B7280' }}>{fmtDate(r.receipt_date)}</td>
                  <td style={td}><span style={{ color: cat?.color ?? '#9A978F' }}>●</span> {cat?.name ?? 'Uncategorised'}</td>
                  <td style={td}><span style={{ fontSize: 10, fontWeight: 700, color: r.tax_invoice_valid ? 'var(--green)' : '#9A4A17', background: r.tax_invoice_valid ? '#E3F5EC' : '#FDEFCF', padding: '3px 8px', borderRadius: 20 }}>{r.tax_invoice_valid ? 'TAX INVOICE' : 'RECEIPT'}</span></td>
                  <td style={{ ...td, color: '#6B7280' }}>{r.payment_method ? PAY[r.payment_method] : '—'}</td>
                  <td style={{ ...td, textAlign: 'right', color: '#6B7280' }}>{ksh(Number(r.vat_amount))}</td>
                  <td style={{ ...td, textAlign: 'right', fontWeight: 800 }}>{ksh(Number(r.total))}</td>
                  <td style={{ ...td, textAlign: 'right', paddingRight: 18 }}><span style={{ fontSize: 11, fontWeight: 700, color: synced ? 'var(--green)' : '#C98A1E' }}>● {synced ? 'Synced' : 'Not synced'}</span></td>
                </tr>
              );
            })}
            {!loading && recent.length === 0 && (
              <tr><td colSpan={8} style={{ ...td, textAlign: 'center', color: 'var(--muted)', paddingLeft: 18 }}>No receipts yet — capture one in the Slipp app, or use Upload receipt.</td></tr>
            )}
          </tbody>
        </table>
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
