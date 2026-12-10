import type { VatTreatment } from '@slipp/types';
import { isValidKraPin } from '@slipp/validation';

export const VAT_RATES: Record<VatTreatment, number> = {
  standard_16: 16,
  reduced_8: 8,
  zero_rated: 0,
  exempt: 0,
};

export function rateFor(treatment: VatTreatment): number {
  return VAT_RATES[treatment];
}

/** Given a VAT-inclusive total and a treatment, split into subtotal + VAT. */
export function splitInclusive(total: number, treatment: VatTreatment) {
  const rate = VAT_RATES[treatment];
  const subtotal = rate > 0 ? total / (1 + rate / 100) : total;
  const vat = total - subtotal;
  return { subtotal: round2(subtotal), vat_amount: round2(vat), vat_rate: rate };
}

/** Given a VAT-exclusive subtotal, compute VAT + total. */
export function applyExclusive(subtotal: number, treatment: VatTreatment) {
  const rate = VAT_RATES[treatment];
  const vat = (subtotal * rate) / 100;
  return { vat_amount: round2(vat), total: round2(subtotal + vat), vat_rate: rate };
}

export function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

export interface ReclaimCheckInput {
  document_type: string;
  etims_invoice_no?: string | null;
  cu_serial?: string | null;
  merchant_kra_pin?: string | null;
  vat_amount: number;
}

export interface ReclaimCheck {
  valid: boolean;
  reasons: string[];
}

/**
 * Whether a receipt qualifies as an ETIMS tax invoice whose input VAT can be reclaimed.
 * Mirrors the "non-compliant" logic shown on the VAT screen.
 */
export function checkReclaimable(r: ReclaimCheckInput): ReclaimCheck {
  const reasons: string[] = [];
  if (r.document_type !== 'tax_invoice') reasons.push('Not a tax invoice');
  if (!r.etims_invoice_no || r.etims_invoice_no === 'pending')
    reasons.push('Missing ETIMS invoice number');
  if (!isValidKraPin(r.merchant_kra_pin)) reasons.push('Missing or invalid seller KRA PIN');
  if (!r.vat_amount || r.vat_amount <= 0) reasons.push('No VAT charged');
  return { valid: reasons.length === 0, reasons };
}
