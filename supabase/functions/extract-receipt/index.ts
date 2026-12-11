// Supabase Edge Function: extract-receipt
// Receives a receipt image, calls a vision model, and returns structured fields
// (merchant, ETIMS/CU, KRA PINs, VAT, line items) with per-field confidence.
//
// Why a vision model over template OCR: Kenyan receipts/ETIMS layouts vary wildly
// (supermarket till slips, utility invoices, handwritten mama-mboga notes). A model
// generalizes far better and returns clean JSON we can map straight to the Review screen.
//
// Deploy: supabase functions deploy extract-receipt
// Secrets needed: ANTHROPIC_API_KEY

import { corsHeaders, json } from '../_shared/cors.ts';

const MODEL = 'claude-sonnet-5-5';

const SYSTEM_PROMPT = `You extract structured data from a photographed receipt or tax invoice for a Kenyan business expense app.
Return ONLY valid JSON matching this TypeScript type, no prose:

{
  "merchant_name": string | null,
  "merchant_kra_pin": string | null,   // seller PIN, format like P051987654Z
  "buyer_kra_pin": string | null,      // buyer PIN if printed
  "document_type": "tax_invoice" | "receipt" | "proforma",
  "invoice_no": string | null,
  "etims_invoice_no": string | null,   // KRA ETIMS invoice number (often ~16 digits)
  "cu_serial": string | null,          // Control Unit serial, often starts KRACU
  "receipt_date": string | null,       // ISO yyyy-mm-dd
  "receipt_time": string | null,       // HH:mm
  "subtotal": number,                  // VAT-exclusive
  "vat_rate": number,                  // 16, 8, or 0
  "vat_amount": number,
  "total": number,                     // VAT-inclusive grand total
  "currency": string,                  // "KES" unless clearly otherwise
  "payment_method": "mpesa" | "cash" | "card" | "bank" | null,
  "line_items": Array<{ description: string, quantity: number, unit_price: number, line_total: number, vat_amount: number }>,
  "confidence": Record<string, number> // 0..1 per field name above; be honest, flag anything blurry or inferred
}

Rules:
- If a field is absent or unreadable, use null (or 0 for required numbers) and set its confidence low.
- document_type is "tax_invoice" ONLY if it shows an ETIMS invoice number / CU serial / "TAX INVOICE" wording.
- Numbers must be plain (no thousands separators, no currency symbol).
- Prefer the printed totals; only compute if a value is clearly missing.`;

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: 'POST only' }, 405);

  const apiKey = Deno.env.get('ANTHROPIC_API_KEY');
  if (!apiKey) return json({ error: 'ANTHROPIC_API_KEY not configured' }, 500);

  let body: { image_base64?: string; media_type?: string };
  try {
    body = await req.json();
  } catch {
    return json({ error: 'Invalid JSON body' }, 400);
  }
  if (!body.image_base64) return json({ error: 'image_base64 is required' }, 400);

  const resp = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
      'content-type': 'application/json',
    },
    body: JSON.stringify({
      model: MODEL,
      max_tokens: 1500,
      system: SYSTEM_PROMPT,
      messages: [
        {
          role: 'user',
          content: [
            {
              type: 'image',
              source: { type: 'base64', media_type: body.media_type ?? 'image/jpeg', data: body.image_base64 },
            },
            { type: 'text', text: 'Extract this receipt as JSON.' },
          ],
        },
      ],
    }),
  });

  if (!resp.ok) {
    return json({ error: 'Vision model error', detail: await resp.text() }, 502);
  }

  const data = await resp.json();
  const blocks: Array<{ type?: string; text?: string }> = Array.isArray(data?.content) ? data.content : [];
  const text = blocks.filter((b) => b?.type === 'text').map((b) => b.text ?? '').join('\n').trim();
  const match = text.match(/\{[\s\S]*\}/);
  if (!match) return json({ error: 'Model did not return JSON', raw: text, stop_reason: data?.stop_reason }, 502);

  try {
    const extracted = JSON.parse(match[0]);
    return json({ extracted });
  } catch {
    return json({ error: 'Failed to parse model JSON', raw: text }, 502);
  }
});
