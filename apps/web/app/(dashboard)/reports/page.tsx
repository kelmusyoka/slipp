'use client';
import { useCallback, useEffect, useMemo, useState } from 'react';
import type { CSSProperties } from 'react';
import type { Receipt, Category } from '@slipp/types';
import { ensureBusiness, listReceipts, listCategories } from '@slipp/api';
import { checkReclaimable } from '@slipp/logic';
import { createClient } from '@/lib/supabase/client';
import { monthKey } from '@/lib/dates';

type Format = 'csv' | 'pdf';
type ReportType = 'register' | 'summary' | 'vat' | 'category' | 'merchant';

const fld: CSSProperties = { border: '1.5px solid #E8E6E1', borderRadius: 11, padding: '11px 13px', fontSize: 14, width: '100%', boxSizing: 'border-box' };
const lbl: CSSProperties = { fontSize: 12.5, fontWeight: 600, color: '#6B7280', display: 'block', marginBottom: 8 };
const chip: CSSProperties = { border: '1px solid #E8E6E1', background: '#fff', borderRadius: 20, padding: '6px 13px', fontSize: 12, fontWeight: 600, cursor: 'pointer', color: '#4B4842' };
const opt = (on: boolean): CSSProperties => ({
  flex: 1, border: `1.5px solid ${on ? 'var(--brand)' : '#E8E6E1'}`, background: on ? '#FFF7F1' : '#fff', borderRadius: 12, padding: '13px 15px',
  fontSize: 13.5, fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 10,
});

const todayISO = () => new Date().toISOString().slice(0, 10);
const ksh = (n: number) => 'KSh ' + Math.round(n).toLocaleString('en-KE');
const money = (n: number) => Number(n).toFixed(2);

const REPORT_LABELS: Record<ReportType, string> = {
  register: 'Full receipt register',
  summary: 'Expense summary',
  vat: 'VAT input (KRA)',
  category: 'Category breakdown',
  merchant: 'Per-merchant totals',
};

function toCsv(rows: (string | number)[][]): string {
  return rows
    .map((r) => r.map((cell) => {
      const s = String(cell ?? '');
      return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    }).join(','))
    .join('\r\n');
}

function download(filename: string, text: string) {
  const blob = new Blob([text], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export default function ReportsPage() {
  const [supabase] = useState(() => createClient());
  const [fmt, setFmt] = useState<Format>('csv');
  const [type, setType] = useState<ReportType>('register');
  const [from, setFrom] = useState<string>(monthKey().slice(0, 10));
  const [to, setTo] = useState<string>(todayISO());
  const [onlyReclaimable, setOnlyReclaimable] = useState(false);

  const [receipts, setReceipts] = useState<Receipt[]>([]);
  const [catMap, setCatMap] = useState<Record<string, Category>>({});
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const businessId = await ensureBusiness(supabase);
      const [r, cats] = await Promise.all([listReceipts(supabase, businessId), listCategories(supabase, businessId)]);
      setReceipts(r);
      setCatMap(Object.fromEntries(cats.map((c) => [c.id, c])));
    } finally {
      setLoading(false);
    }
  }, [supabase]);

  useEffect(() => { load(); }, [load]);

  const isReclaimable = (r: Receipt) => checkReclaimable({ document_type: r.document_type, etims_invoice_no: r.etims_invoice_no, cu_serial: r.cu_serial, merchant_kra_pin: r.merchant_kra_pin, vat_amount: r.vat_amount }).valid;

  const filtered = useMemo(() => receipts.filter((r) => {
    const d = r.receipt_date ?? '';
    if (from && d < from) return false;
    if (to && d > to) return false;
    if (onlyReclaimable && !isReclaimable(r)) return false;
    return true;
  }), [receipts, from, to, onlyReclaimable]);

  const totals = useMemo(() => ({
    count: filtered.length,
    total: filtered.reduce((s, r) => s + Number(r.total), 0),
    vat: filtered.reduce((s, r) => s + Number(r.vat_amount), 0),
    reclaimable: filtered.filter(isReclaimable).length,
  }), [filtered]);

  function buildRows(): (string | number)[][] {
    const catName = (id: string | null) => (id ? catMap[id]?.name ?? 'Uncategorised' : 'Uncategorised');
    if (type === 'vat') {
      const header = ['Date', 'Supplier', 'ETIMS No.', 'Seller PIN', 'Net', 'VAT', 'Total', 'Status'];
      const body = filtered.filter((r) => Number(r.vat_amount) > 0).map((r) => [
        r.receipt_date ?? '', r.merchant_name ?? '', r.etims_invoice_no ?? '', r.merchant_kra_pin ?? '',
        money(r.subtotal), money(r.vat_amount), money(r.total), isReclaimable(r) ? 'Reclaimable' : 'Non-compliant',
      ]);
      return [header, ...body];
    }
    if (type === 'category') {
      const agg = new Map<string, { total: number; count: number }>();
      filtered.forEach((r) => { const k = catName(r.category_id); const c = agg.get(k) ?? { total: 0, count: 0 }; agg.set(k, { total: c.total + Number(r.total), count: c.count + 1 }); });
      return [['Category', 'Receipts', 'Total'], ...[...agg.entries()].sort((a, b) => b[1].total - a[1].total).map(([k, v]) => [k, v.count, money(v.total)])];
    }
    if (type === 'merchant') {
      const agg = new Map<string, { total: number; count: number }>();
      filtered.forEach((r) => { const k = r.merchant_name ?? 'Unknown'; const c = agg.get(k) ?? { total: 0, count: 0 }; agg.set(k, { total: c.total + Number(r.total), count: c.count + 1 }); });
      return [['Merchant', 'Receipts', 'Total'], ...[...agg.entries()].sort((a, b) => b[1].total - a[1].total).map(([k, v]) => [k, v.count, money(v.total)])];
    }
    // register / summary — one row per receipt
    const header = ['Date', 'Merchant', 'Seller PIN', 'Document', 'ETIMS No.', 'Category', 'Subtotal', 'VAT', 'Total', 'Reclaimable'];
    const body = filtered.map((r) => [
      r.receipt_date ?? '', r.merchant_name ?? '', r.merchant_kra_pin ?? '', r.document_type, r.etims_invoice_no ?? '',
      catName(r.category_id), money(r.subtotal), money(r.vat_amount), money(r.total), isReclaimable(r) ? 'Yes' : 'No',
    ]);
    return [header, ...body];
  }

  function generate() {
    if (fmt === 'pdf') return;
    const rows = buildRows();
    download(`slipp-${type}-${from}-to-${to}.csv`, toCsv(rows));
  }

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
          <select id="rtype" value={type} onChange={(e) => setType(e.target.value as ReportType)} style={{ ...fld, marginBottom: 18 }}>
            {(Object.keys(REPORT_LABELS) as ReportType[]).map((k) => <option key={k} value={k}>{REPORT_LABELS[k]}</option>)}
          </select>

          <label style={lbl}>Date range</label>
          <div style={{ display: 'flex', gap: 10, marginBottom: 12 }}>
            <input type="date" style={fld} value={from} onChange={(e) => setFrom(e.target.value)} aria-label="From date" />
            <span style={{ alignSelf: 'center', color: 'var(--muted)' }}>→</span>
            <input type="date" style={fld} value={to} onChange={(e) => setTo(e.target.value)} aria-label="To date" />
          </div>
          <div style={{ display: 'flex', gap: 8, marginBottom: 18 }}>
            <button style={chip} onClick={() => { setFrom(monthKey().slice(0, 10)); setTo(todayISO()); }}>This month</button>
            <button style={chip} onClick={() => { const n = new Date(); setFrom(new Date(n.getFullYear(), n.getMonth() - 2, 1).toISOString().slice(0, 10)); setTo(todayISO()); }}>Last 3 months</button>
            <button style={chip} onClick={() => { setFrom(`${new Date().getFullYear()}-01-01`); setTo(todayISO()); }}>This year</button>
          </div>

          <label style={lbl}>Include</label>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 9, fontSize: 13.5, marginBottom: 20 }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <input type="checkbox" checked={onlyReclaimable} onChange={(e) => setOnlyReclaimable(e.target.checked)} /> Only reclaimable tax invoices
            </label>
          </div>

          <label style={lbl}>Format</label>
          <div style={{ display: 'flex', gap: 11, marginBottom: 14 }}>
            <button onClick={() => setFmt('csv')} style={opt(fmt === 'csv')}>📄 CSV (Excel)</button>
            <button onClick={() => setFmt('pdf')} style={opt(fmt === 'pdf')}>📕 PDF</button>
          </div>
          {fmt === 'pdf' && <div style={{ fontSize: 12.5, color: '#B5760B', marginBottom: 14 }}>PDF export is coming soon — use CSV for now.</div>}

          <button
            onClick={generate}
            disabled={fmt === 'pdf' || loading || totals.count === 0}
            style={{ width: '100%', border: 'none', background: 'var(--brand)', color: '#fff', textAlign: 'center', padding: 14, borderRadius: 12, fontSize: 15, fontWeight: 700, cursor: fmt === 'pdf' || totals.count === 0 ? 'default' : 'pointer', opacity: fmt === 'pdf' || totals.count === 0 ? 0.5 : 1 }}
          >
            {fmt === 'pdf' ? 'PDF coming soon' : `Download CSV · ${totals.count} receipt${totals.count === 1 ? '' : 's'}`}
          </button>
        </div>

        <div className="card">
          <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 16 }}>This report covers</div>
          {loading ? (
            <div style={{ color: 'var(--muted)', fontSize: 13 }}>Loading…</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <Stat label="Receipts in range" value={String(totals.count)} />
              <Stat label="Total spend" value={ksh(totals.total)} />
              <Stat label="Input VAT" value={ksh(totals.vat)} />
              <Stat label="Reclaimable invoices" value={String(totals.reclaimable)} />
            </div>
          )}
          <div style={{ marginTop: 16, background: 'var(--bg)', borderRadius: 12, padding: 14, fontSize: 12.5, color: '#6B7280', lineHeight: 1.5 }}>
            💡 The CSV opens directly in Excel or Google Sheets. PDF export and scheduled emails to your accountant are coming soon.
          </div>
        </div>
      </div>
    </>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', borderBottom: '1px solid var(--panel)', paddingBottom: 10 }}>
      <span style={{ fontSize: 13.5, color: '#6B7280' }}>{label}</span>
      <span style={{ fontSize: 17, fontWeight: 800 }}>{value}</span>
    </div>
  );
}
