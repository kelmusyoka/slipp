// Domain types shared by mobile + web.
// The authoritative DB types can be generated with `npm run db:types` into ./database.ts;
// these hand-written domain types are what the app code consumes.

export type MemberRole = 'owner' | 'admin' | 'member';
export type DocumentType = 'tax_invoice' | 'receipt' | 'proforma';
export type PaymentMethod = 'mpesa' | 'cash' | 'card' | 'bank';
export type ReceiptStatus = 'processing' | 'needs_review' | 'ready' | 'synced' | 'failed';
export type VatTreatment = 'standard_16' | 'reduced_8' | 'zero_rated' | 'exempt';
export type IntegrationProvider = 'quickbooks';
export type IntegrationStatus = 'connected' | 'expired' | 'error' | 'disconnected';
export type SyncStatus = 'pending' | 'synced' | 'failed' | 'skipped';

export interface Business {
  id: string;
  name: string;
  kra_pin: string | null;
  vat_registered: boolean;
  currency: string;
  created_at: string;
  updated_at: string;
}

export interface Category {
  id: string;
  business_id: string | null;
  name: string;
  color: string;
  icon: string | null;
  is_default: boolean;
  qbo_account_id: string | null;
  created_at: string;
}

export interface ReceiptLineItem {
  id: string;
  receipt_id: string;
  description: string;
  quantity: number;
  unit_price: number;
  line_total: number;
  vat_amount: number;
  position: number;
}

/** Per-field OCR confidence, 0..1. Fields below a threshold render the "LOW CONFIDENCE" tag. */
export type FieldConfidence = Partial<Record<keyof Receipt, number>>;

export interface Receipt {
  id: string;
  business_id: string;
  created_by: string | null;
  category_id: string | null;

  merchant_name: string | null;
  merchant_kra_pin: string | null;
  buyer_kra_pin: string | null;

  document_type: DocumentType;
  invoice_no: string | null;
  etims_invoice_no: string | null;
  cu_serial: string | null;

  receipt_date: string | null; // ISO date
  receipt_time: string | null; // HH:mm[:ss]

  subtotal: number;
  vat_treatment: VatTreatment;
  vat_rate: number;
  vat_amount: number;
  total: number;
  currency: string;
  payment_method: PaymentMethod | null;

  status: ReceiptStatus;
  image_path: string | null;
  notes: string | null;
  confidence: FieldConfidence;
  tax_invoice_valid: boolean;

  created_at: string;
  updated_at: string;
}

export interface ReceiptWithItems extends Receipt {
  line_items: ReceiptLineItem[];
  category?: Category | null;
}

export interface Budget {
  id: string;
  business_id: string;
  category_id: string | null;
  period_month: string; // ISO date (first of month)
  amount: number;
  created_at: string;
}

export interface Integration {
  id: string;
  business_id: string;
  provider: IntegrationProvider;
  status: IntegrationStatus;
  realm_id: string | null;
  last_synced_at: string | null;
  account_mappings: Record<string, string>;
  created_at: string;
}

export interface SyncLogEntry {
  id: string;
  business_id: string;
  receipt_id: string | null;
  provider: IntegrationProvider;
  status: SyncStatus;
  message: string | null;
  external_id: string | null;
  created_at: string;
}

// ----- Aggregate / dashboard shapes (from the reporting views) -----
export interface SpendByCategory {
  business_id: string;
  period_month: string;
  category_id: string | null;
  category_name: string | null;
  category_color: string | null;
  total_spend: number;
  receipt_count: number;
}

export interface VatSummary {
  business_id: string;
  period_month: string;
  reclaimable_vat: number;
  valid_invoice_count: number;
  non_compliant_count: number;
  total_vat: number;
}

export interface MonthlySpend {
  business_id: string;
  period_month: string;
  total_spend: number;
  receipt_count: number;
}

/** Shape returned by the OCR edge function for the Review screen. */
export interface ExtractedReceipt {
  merchant_name: string | null;
  merchant_kra_pin: string | null;
  buyer_kra_pin: string | null;
  document_type: DocumentType;
  invoice_no: string | null;
  etims_invoice_no: string | null;
  cu_serial: string | null;
  receipt_date: string | null;
  receipt_time: string | null;
  subtotal: number;
  vat_rate: number;
  vat_amount: number;
  total: number;
  currency: string;
  payment_method: PaymentMethod | null;
  line_items: Array<Omit<ReceiptLineItem, 'id' | 'receipt_id'>>;
  confidence: Record<string, number>;
}
