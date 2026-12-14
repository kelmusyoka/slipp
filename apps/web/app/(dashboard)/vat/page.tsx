'use client';
import { useCallback, useEffect, useState } from 'react';
import type { CSSProperties } from 'react';
import Link from 'next/link';
import type { Receipt, VatSummary } from '@slipp/types';
import { ensureBusiness, vatSummary, listReceipts } from '@slipp/api';
import { checkReclaimable } from '@slipp/logic';
import { createClient } from '@/lib/supabase/client';
import { monthKey, monthLong, monthShort } from '@/lib/dates';

const th: CSSProperties = { textAlign: 'left', fontSize: 11.5, color: 'var(--muted)', fontWeight: 700, padding: '0 14px 12px' };
const td: CSSProperties = { padding: '11px 14px', fontSize: 13, borderTop: '1px solid #F0EEE9' };
const ksh = (n: number) => 'KSh ' + Math.round(n).toLocaleString('en-KE');

function statusOf(r: Receipt): { label: string; color: string } {
  const chk = checkReclaimable({ document_type: r.document_type, etims_invoice_no: r.etims_invoice_no, cu_serial: r.cu_serial, merchant_kra_pin: r.merchant_kra_pin, vat_amount: r.vat_amount });
  if (chk.valid) return { label: 'Valid', color: '#17A673' };
  if (r.document_type !== 'tax_invoice') return { label: 'Not a tax invoice', color: '#C0392B' };
  return { label: chk.reasons[0] ?? 'Non-compliant', color: '#C98A1E' };
}

export default function VatPage() {
  const [supabase] = useState(() => createClient());
  const month = monthKey();
  const [vat, setVat] = useState<VatSummary | null>(null);
  const [rows, setRows] = useState<Receipt[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const businessId = await ensureBusiness(supabase);
      const [v, all] = await Promise.all([
        vatSummary(supabase, businessId, month),
        listReceipts(supabase, businessId),
      ]);
      setVat(v);
      const prefix = month.slice(0, 7); // YYYY-MM
      setRows(all.filter((r) => (r.receipt_date ?? '').startsWith(prefix) && Number(r.vat_amount) > 0));
    } finally {
      setLoading(false);
    }
  }, [supabase, month]);

  useEffect(() => { load(); }, [load]);

  const reclaimable = Number(vat?.reclaimable_vat ?? 0);
  const validCount = Number(vat?.valid_invoice_count ?? 0);
  const nonCompliant = Number(vat?.non_compliant_count ?? 0);
  const totalVat = Number(vat?.total_vat ?? 0);
  const recoverable = Math.max(0, totalVat - reclaimable);
  const pct = validCount + nonCompliant > 0 ? Math.round((validCount / (validCount + nonCompliant)) * 100) : 0;

  return (
    <>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, marginBottom: 20 }}>
        <div>
          <div style={{ fontSize: 13, color: 'var(--muted)' }}>For KRA filing</div>
          <div style={{ fontSize: 26, fontWeight: 800, letterSpacing: '-.4px' }}>VAT / Tax report</div>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <div style={{ background: '#fff', border: '1px solid #E8E6E1', borderRadius: 11, padding: '10px 15px', fontSize: 13.5, fontWeight: 600 }}>Period: {monthShort(month)} {new Date(month + 'T00:00:00').getFullYear()}</div>
          <Link href="/reports" style={{ background: 'var(--brand)', color: '#fff', borderRadius: 11, padding: '11px 16px', fontSize: 13.5, fontWeight: 700 }}>⤓ Export for KRA</Link>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,minmax(0,1fr))', gap: 14, marginBottom: 16 }}>
        <div className="card" style={{ background: 'var(--ink)', color: '#fff' }}>
          <div style={{ fontSize: 12, color: 'var(--muted)', fontWeight: 600 }}>RECLAIMABLE INPUT VAT</div>
          <div style={{ fontSize: 28, fontWeight: 800, marginTop: 5 }}>{loading ? '…' : ksh(reclaimable)}</div>
          <div style={{ fontSize: 12, color: '#2FBF84', fontWeight: 600, marginTop: 3 }}>From {validCount} valid invoice{validCount === 1 ? '' : 's'}</div>
        </div>
        <div className="card">
          <div style={{ fontSize: 12, color: 'var(--muted)', fontWeight: 600 }}>OUTPUT VAT (SALES)</div>
          <div style={{ fontSize: 28, fontWeight: 800, marginTop: 5, color: 'var(--muted)' }}>—</div>
          <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 3 }}>Connect QuickBooks to import sales</div>
        </div>
        <div className="card" style={{ borderColor: '#F7D9C2', background: '#FFF7F1' }}>
          <div style={{ fontSize: 12, color: '#B5760B', fontWeight: 600 }}>TOTAL INPUT VAT THIS MONTH</div>
          <div style={{ fontSize: 28, fontWeight: 800, marginTop: 5, color: '#9A4A17' }}>{loading ? '…' : ksh(totalVat)}</div>
          <div style={{ fontSize: 12, color: '#B5760B', marginTop: 3 }}>{ksh(recoverable)} not yet reclaimable</div>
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
              <div style={{ fontSize: 13, marginBottom: 7 }}><span style={{ color: '#17A673' }}>●</span> {validCount} valid tax invoice{validCount === 1 ? '' : 's'}</div>
              <div style={{ fontSize: 13 }}><span style={{ color: '#C0392B' }}>●</span> {nonCompliant} non-compliant</div>
            </div>
          </div>
        </div>
        <div className="card" style={{ background: '#FDECEC', borderColor: '#F3C3C3' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 9, marginBottom: 10 }}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 3 2 20h20L12 3Z" stroke="#C0392B" strokeWidth="1.7" strokeLinejoin="round" /><path d="M12 9v5M12 17h.01" stroke="#C0392B" strokeWidth="1.8" strokeLinecap="round" /></svg>
            <span style={{ fontSize: 15, fontWeight: 800, color: '#9B2C22' }}>{nonCompliant} receipt{nonCompliant === 1 ? '' : 's'} can&apos;t be reclaimed</span>
          </div>
          <div style={{ fontSize: 13, color: '#9B2C22', lineHeight: 1.55, marginBottom: 12 }}>
            Missing ETIMS number, seller PIN, or not a tax invoice. Worth ~<b>{ksh(recoverable)}</b> in VAT if corrected.
          </div>
          <Link href="/receipts" style={{ background: '#fff', color: '#C0392B', borderRadius: 10, padding: '10px 14px', fontSize: 13, fontWeight: 700, display: 'inline-block' }}>Review non-compliant →</Link>
        </div>
      </div>

      <div className="card" style={{ padding: '18px 6px 10px' }}>
        <div style={{ padding: '0 14px', fontSize: 16, fontWeight: 700, marginBottom: 14 }}>Input VAT by invoice — {monthLong(month)}</div>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr>
              <th style={{ ...th, paddingLeft: 18 }}>SUPPLIER</th><th style={th}>ETIMS NO.</th><th style={th}>SELLER PIN</th>
              <th style={{ ...th, textAlign: 'right' }}>NET</th><th style={{ ...th, textAlign: 'right' }}>VAT</th>
              <th style={{ ...th, textAlign: 'right', paddingRight: 18 }}>STATUS</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const st = statusOf(r);
              return (
                <tr key={r.id}>
                  <td style={{ ...td, paddingLeft: 18, fontWeight: 600 }}>{r.merchant_name ?? 'Unknown'}</td>
                  <td style={{ ...td, color: '#6B7280' }}>{r.etims_invoice_no ?? '—'}</td>
                  <td style={{ ...td, color: '#6B7280' }}>{r.merchant_kra_pin ?? '—'}</td>
                  <td style={{ ...td, textAlign: 'right' }}>{ksh(Number(r.subtotal))}</td>
                  <td style={{ ...td, textAlign: 'right', fontWeight: 700, color: 'var(--brand)' }}>{ksh(Number(r.vat_amount))}</td>
                  <td style={{ ...td, textAlign: 'right', paddingRight: 18 }}><span style={{ fontSize: 11, fontWeight: 700, color: st.color }}>{st.label}</span></td>
                </tr>
              );
            })}
            {!loading && rows.length === 0 && (
              <tr><td colSpan={6} style={{ ...td, textAlign: 'center', color: 'var(--muted)', paddingLeft: 18 }}>No VAT receipts for {monthLong(month)} yet.</td></tr>
            )}
            {loading && (
              <tr><td colSpan={6} style={{ ...td, textAlign: 'center', color: 'var(--muted)', paddingLeft: 18 }}>Loading…</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}
