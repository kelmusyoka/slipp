// Supabase Edge Function: qbo-sync
// Pushes a receipt to QuickBooks Online as a Purchase, idempotently.
// Idempotency: before posting, check sync_logs for an existing 'synced' entry for this
// (receipt_id, provider). If found, skip — so retries never double-post.
//
// Deploy: supabase functions deploy qbo-sync
// Secrets: QBO_CLIENT_ID, QBO_CLIENT_SECRET, QBO_ENVIRONMENT, SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY

import { createClient, type SupabaseClient } from 'jsr:@supabase/supabase-js@2';
import { json } from '../_shared/cors.ts';

const TOKEN_URL = 'https://oauth.platform.intuit.com/oauth2/v1/tokens/bearer';

function apiBase() {
  return Deno.env.get('QBO_ENVIRONMENT') === 'production'
    ? 'https://quickbooks.api.intuit.com'
    : 'https://sandbox-quickbooks.api.intuit.com';
}

async function freshToken(sb: SupabaseClient, integration: Record<string, any>): Promise<string> {
  if (new Date(integration.expires_at).getTime() - Date.now() > 60_000) return integration.access_token;
  // Refresh.
  const basic = btoa(`${Deno.env.get('QBO_CLIENT_ID')}:${Deno.env.get('QBO_CLIENT_SECRET')}`);
  const resp = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: { Authorization: `Basic ${basic}`, 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
    body: new URLSearchParams({ grant_type: 'refresh_token', refresh_token: integration.refresh_token }),
  });
  if (!resp.ok) throw new Error('Token refresh failed: ' + (await resp.text()));
  const tok = await resp.json();
  await sb.from('integrations').update({
    access_token: tok.access_token,
    refresh_token: tok.refresh_token ?? integration.refresh_token,
    expires_at: new Date(Date.now() + tok.expires_in * 1000).toISOString(),
  }).eq('id', integration.id);
  return tok.access_token;
}

Deno.serve(async (req: Request) => {
  if (req.method !== 'POST') return json({ error: 'POST only' }, 405);
  let body: { receipt_id?: string };
  try { body = await req.json(); } catch { return json({ error: 'Invalid JSON' }, 400); }
  if (!body.receipt_id) return json({ error: 'receipt_id required' }, 400);

  const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);

  // Idempotency guard.
  const { data: existing } = await sb.from('sync_logs')
    .select('id, external_id').eq('receipt_id', body.receipt_id).eq('provider', 'quickbooks').eq('status', 'synced').maybeSingle();
  if (existing) return json({ status: 'skipped', reason: 'already synced', external_id: existing.external_id });

  const { data: receipt, error: rErr } = await sb.from('receipts')
    .select('*, category:categories(*)').eq('id', body.receipt_id).single();
  if (rErr || !receipt) return json({ error: 'Receipt not found' }, 404);

  const { data: integration } = await sb.from('integrations')
    .select('*').eq('business_id', receipt.business_id).eq('provider', 'quickbooks').single();
  if (!integration) return json({ error: 'QuickBooks not connected' }, 400);

  let token: string;
  try { token = await freshToken(sb, integration); }
  catch (e) {
    await sb.from('sync_logs').insert({ business_id: receipt.business_id, receipt_id: receipt.id, provider: 'quickbooks', status: 'failed', message: String(e) });
    return json({ error: String(e) }, 502);
  }

  const accountId = receipt.category?.qbo_account_id ?? integration.account_mappings?.['default'];
  if (!accountId) return json({ error: 'No QuickBooks account mapped for this category' }, 400);

  const purchase = {
    PaymentType: receipt.payment_method === 'card' ? 'CreditCard' : 'Cash',
    AccountRef: { value: integration.account_mappings?.['bank'] ?? accountId },
    TxnDate: receipt.receipt_date,
    CurrencyRef: { value: receipt.currency ?? 'KES' },
    Line: [{
      Amount: Number(receipt.total),
      DetailType: 'AccountBasedExpenseLineDetail',
      Description: receipt.merchant_name ?? 'Slipp receipt',
      AccountBasedExpenseLineDetail: {
        AccountRef: { value: accountId },
        TaxCodeRef: { value: receipt.tax_invoice_valid ? 'TAX' : 'NON' },
      },
    }],
    PrivateNote: `Slipp receipt ${receipt.id}${receipt.etims_invoice_no ? ' · ETIMS ' + receipt.etims_invoice_no : ''}`,
  };

  const resp = await fetch(`${apiBase()}/v3/company/${integration.realm_id}/purchase?minorversion=73`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(purchase),
  });

  if (!resp.ok) {
    const detail = await resp.text();
    await sb.from('sync_logs').insert({ business_id: receipt.business_id, receipt_id: receipt.id, provider: 'quickbooks', status: 'failed', message: detail.slice(0, 500) });
    return json({ error: 'QuickBooks rejected the purchase', detail }, 502);
  }

  const created = await resp.json();
  const externalId = created?.Purchase?.Id ?? null;
  await sb.from('sync_logs').insert({ business_id: receipt.business_id, receipt_id: receipt.id, provider: 'quickbooks', status: 'synced', external_id: externalId });
  await sb.from('receipts').update({ status: 'synced' }).eq('id', receipt.id);

  // TODO: attach the receipt image via the QBO Attachable API (upload from Storage).
  return json({ status: 'synced', external_id: externalId });
});
