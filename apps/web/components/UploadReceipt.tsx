'use client';

import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { ExtractedReceipt, Receipt } from '@slipp/types';
import { ensureBusiness, saveReceipt } from '@slipp/api';
import { checkReclaimable } from '@slipp/logic';
import { createClient } from '@/lib/supabase/client';

const BRAND = '#F2641E';
const INK = '#1A1A18';

function fileToBase64(file: File): Promise<{ base64: string; mediaType: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string; // data:<type>;base64,<data>
      resolve({ base64: result.slice(result.indexOf(',') + 1), mediaType: file.type || 'image/jpeg' });
    };
    reader.onerror = () => reject(new Error('Could not read the file.'));
    reader.readAsDataURL(file);
  });
}

const money = (n: number | null | undefined) =>
  n == null ? '—' : `KSh ${n.toLocaleString('en-KE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export function UploadReceipt() {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [supabase] = useState(() => createClient());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ExtractedReceipt | null>(null);
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = ''; // allow re-picking the same file
    if (!file) return;
    setOpen(true);
    setBusy(true);
    setError(null);
    setResult(null);
    setSaved(false);
    try {
      const { base64, mediaType } = await fileToBase64(file);
      const { data, error: fnErr } = await supabase.functions.invoke('extract-receipt', {
        body: { image_base64: base64, media_type: mediaType },
      });
      if (fnErr) throw new Error(fnErr.message);
      if (data?.error) throw new Error(String(data.error));
      setResult(data.extracted as ExtractedReceipt);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not read the receipt.');
    } finally {
      setBusy(false);
    }
  }

  async function onSave() {
    if (!result || saving) return;
    setSaving(true);
    setError(null);
    try {
      const reclaim = checkReclaimable({
        document_type: result.document_type,
        etims_invoice_no: result.etims_invoice_no,
        cu_serial: result.cu_serial,
        merchant_kra_pin: result.merchant_kra_pin,
        vat_amount: result.vat_amount,
      });
      const businessId = await ensureBusiness(supabase);
      await saveReceipt(supabase, businessId, {
        merchant_name: result.merchant_name,
        merchant_kra_pin: result.merchant_kra_pin,
        buyer_kra_pin: result.buyer_kra_pin,
        document_type: result.document_type,
        invoice_no: result.invoice_no,
        etims_invoice_no: result.etims_invoice_no,
        cu_serial: result.cu_serial,
        receipt_date: result.receipt_date,
        receipt_time: result.receipt_time,
        subtotal: result.subtotal,
        vat_rate: result.vat_rate,
        vat_amount: result.vat_amount,
        total: result.total,
        currency: result.currency,
        payment_method: result.payment_method,
        confidence: result.confidence as Receipt['confidence'],
        status: reclaim.valid ? 'ready' : 'needs_review',
        tax_invoice_valid: reclaim.valid,
        line_items: result.line_items as Array<Record<string, unknown>>,
      });
      setSaved(true);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save the receipt.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <input ref={inputRef} type="file" accept="image/*" onChange={onFile} style={{ display: 'none' }} />
      <button
        onClick={() => inputRef.current?.click()}
        style={{
          position: 'fixed', right: 28, bottom: 28, zIndex: 50,
          display: 'flex', alignItems: 'center', gap: 9,
          background: INK, color: '#fff', border: 'none', borderRadius: 30,
          padding: '14px 22px', fontSize: 14.5, fontWeight: 700, cursor: 'pointer',
          boxShadow: '0 6px 20px rgba(0,0,0,0.25)',
        }}
      >
        <span style={{ fontSize: 17 }}>🧾</span> Upload receipt
      </button>

      {open && (
        <div
          onClick={() => !busy && setOpen(false)}
          style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.45)', zIndex: 60, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{ background: '#fff', borderRadius: 16, width: '100%', maxWidth: 440, maxHeight: '85vh', overflow: 'auto', padding: 24, boxShadow: '0 20px 60px rgba(0,0,0,0.3)' }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <h3 style={{ margin: 0, fontSize: 18, color: INK }}>Scanned receipt</h3>
              <button onClick={() => !busy && setOpen(false)} style={{ border: 'none', background: 'transparent', fontSize: 20, cursor: busy ? 'default' : 'pointer', color: '#888' }}>✕</button>
            </div>

            {busy && <p style={{ color: '#666' }}>Reading your receipt…</p>}

            {error && (
              <div style={{ color: '#C0392B', fontSize: 14 }}>
                <p style={{ fontWeight: 600 }}>Couldn’t read that one</p>
                <p style={{ marginTop: 4 }}>{error}</p>
                <button onClick={() => inputRef.current?.click()} style={{ marginTop: 10, background: BRAND, color: '#fff', border: 'none', borderRadius: 9, padding: '9px 16px', fontWeight: 700, cursor: 'pointer' }}>
                  Try another photo
                </button>
              </div>
            )}

            {result && !busy && (
              <div style={{ display: 'grid', gap: 10 }}>
                <Row label="Merchant" value={result.merchant_name ?? '—'} />
                <Row label="Document" value={result.document_type} />
                <Row label="Date" value={result.receipt_date ?? '—'} />
                <Row label="ETIMS invoice no." value={result.etims_invoice_no ?? '—'} />
                <Row label="Control unit serial" value={result.cu_serial ?? '—'} />
                <Row label="Seller KRA PIN" value={result.merchant_kra_pin ?? '—'} />
                <Row label="Buyer KRA PIN" value={result.buyer_kra_pin ?? '—'} />
                <Row label="Subtotal" value={money(result.subtotal)} />
                <Row label="VAT" value={money(result.vat_amount)} />
                <div style={{ background: INK, color: '#fff', borderRadius: 10, padding: '12px 14px', display: 'flex', justifyContent: 'space-between', marginTop: 4 }}>
                  <span style={{ color: '#CFCEC9' }}>Total</span>
                  <strong>{money(result.total)}</strong>
                </div>
                {result.line_items?.length > 0 && (
                  <div style={{ marginTop: 6 }}>
                    <p style={{ fontSize: 12, fontWeight: 700, color: INK, margin: '4px 0' }}>Line items</p>
                    {result.line_items.map((li, i) => (
                      <div key={i} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, padding: '4px 0', borderBottom: '1px solid #eee' }}>
                        <span style={{ color: '#444' }}>{li.description}</span>
                        <span style={{ color: INK }}>{money(li.line_total)}</span>
                      </div>
                    ))}
                  </div>
                )}
                {saved ? (
                  <div style={{ marginTop: 10, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, background: '#E3F5EC', borderRadius: 10, padding: '12px 14px' }}>
                    <span style={{ color: 'var(--green)', fontWeight: 700, fontSize: 13.5 }}>✓ Saved to your receipts</span>
                    <button onClick={() => { setOpen(false); router.push('/receipts'); }} style={{ background: 'transparent', border: 'none', color: BRAND, fontWeight: 700, cursor: 'pointer', fontSize: 13.5 }}>View receipts →</button>
                  </div>
                ) : (
                  <button onClick={onSave} disabled={saving} style={{ marginTop: 10, background: BRAND, color: '#fff', border: 'none', borderRadius: 10, padding: '13px 16px', fontWeight: 700, fontSize: 14.5, cursor: saving ? 'default' : 'pointer', opacity: saving ? 0.7 : 1 }}>
                    {saving ? 'Saving…' : 'Save to receipts'}
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14, gap: 12 }}>
      <span style={{ color: '#8A877F' }}>{label}</span>
      <span style={{ color: INK, fontWeight: 600, textAlign: 'right', wordBreak: 'break-all' }}>{value}</span>
    </div>
  );
}
