import { z } from 'zod';

/**
 * Kenyan KRA PIN format: one letter prefix (A or P for individuals/companies),
 * 9 digits, one trailing letter. e.g. P051987654Z / A001234567X.
 */
export const KRA_PIN_REGEX = /^[AP]\d{9}[A-Z]$/;

export function isValidKraPin(pin: string | null | undefined): boolean {
  if (!pin) return false;
  return KRA_PIN_REGEX.test(pin.trim().toUpperCase());
}

export const kraPinSchema = z
  .string()
  .trim()
  .transform((v) => v.toUpperCase())
  .refine((v) => KRA_PIN_REGEX.test(v), {
    message: 'KRA PIN must look like P051987654Z (letter, 9 digits, letter).',
  });

export const optionalKraPin = kraPinSchema.nullable().optional();

export const documentTypeSchema = z.enum(['tax_invoice', 'receipt', 'proforma']);
export const paymentMethodSchema = z.enum(['mpesa', 'cash', 'card', 'bank']);
export const vatTreatmentSchema = z.enum(['standard_16', 'reduced_8', 'zero_rated', 'exempt']);

export const lineItemSchema = z.object({
  description: z.string().min(1),
  quantity: z.number().nonnegative().default(1),
  unit_price: z.number().nonnegative().default(0),
  line_total: z.number().nonnegative().default(0),
  vat_amount: z.number().nonnegative().default(0),
  position: z.number().int().nonnegative().default(0),
});

/** Validation for the Review screen before saving a receipt. */
export const receiptDraftSchema = z
  .object({
    merchant_name: z.string().min(1, 'Merchant name is required'),
    merchant_kra_pin: optionalKraPin,
    buyer_kra_pin: optionalKraPin,
    document_type: documentTypeSchema,
    invoice_no: z.string().nullable().optional(),
    etims_invoice_no: z.string().nullable().optional(),
    cu_serial: z.string().nullable().optional(),
    receipt_date: z.string().nullable(),
    receipt_time: z.string().nullable().optional(),
    subtotal: z.number().nonnegative(),
    vat_treatment: vatTreatmentSchema,
    vat_rate: z.number().min(0).max(100),
    vat_amount: z.number().nonnegative(),
    total: z.number().nonnegative(),
    currency: z.string().default('KES'),
    payment_method: paymentMethodSchema.nullable(),
    category_id: z.string().uuid().nullable(),
    line_items: z.array(lineItemSchema).default([]),
  })
  .refine((r) => Math.abs(r.subtotal + r.vat_amount - r.total) < 0.5, {
    message: 'Subtotal + VAT must equal Total.',
    path: ['total'],
  });

export type ReceiptDraft = z.infer<typeof receiptDraftSchema>;

export const businessProfileSchema = z.object({
  name: z.string().min(1, 'Business name is required'),
  kra_pin: optionalKraPin,
  vat_registered: z.boolean(),
  currency: z.string().default('KES'),
});

export type BusinessProfileInput = z.infer<typeof businessProfileSchema>;

export const budgetSchema = z.object({
  category_id: z.string().uuid().nullable(),
  period_month: z.string(), // ISO date, first of month
  amount: z.number().nonnegative(),
});
