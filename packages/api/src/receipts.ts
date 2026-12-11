import type { SupabaseClient } from '@supabase/supabase-js';
import type {
  Receipt, ReceiptWithItems, SpendByCategory, VatSummary, MonthlySpend, Category, Budget,
} from '@slipp/types';

/** Data-access layer. Pure functions over a Supabase client, shared by both apps. */

export async function listReceipts(sb: SupabaseClient, businessId: string, opts?: {
  status?: string; categoryId?: string; from?: string; to?: string; search?: string;
}): Promise<Receipt[]> {
  let q = sb.from('receipts').select('*').eq('business_id', businessId).order('receipt_date', { ascending: false });
  if (opts?.status) q = q.eq('status', opts.status);
  if (opts?.categoryId) q = q.eq('category_id', opts.categoryId);
  if (opts?.from) q = q.gte('receipt_date', opts.from);
  if (opts?.to) q = q.lte('receipt_date', opts.to);
  if (opts?.search) q = q.ilike('merchant_name', `%${opts.search}%`);
  const { data, error } = await q;
  if (error) throw error;
  return data as Receipt[];
}

export async function getReceipt(sb: SupabaseClient, id: string): Promise<ReceiptWithItems> {
  const { data, error } = await sb
    .from('receipts')
    .select('*, line_items:receipt_line_items(*), category:categories(*)')
    .eq('id', id)
    .single();
  if (error) throw error;
  return data as ReceiptWithItems;
}

export async function saveReceipt(sb: SupabaseClient, businessId: string, draft: Partial<Receipt> & {
  line_items?: Array<Record<string, unknown>>;
}): Promise<string> {
  const { line_items, ...receipt } = draft;
  const { data, error } = await sb
    .from('receipts')
    .upsert({ ...receipt, business_id: businessId })
    .select('id')
    .single();
  if (error) throw error;
  const receiptId = (data as { id: string }).id;

  if (line_items) {
    await sb.from('receipt_line_items').delete().eq('receipt_id', receiptId);
    if (line_items.length) {
      const rows = line_items.map((li, i) => ({ ...li, receipt_id: receiptId, position: i }));
      const { error: liErr } = await sb.from('receipt_line_items').insert(rows);
      if (liErr) throw liErr;
    }
  }
  return receiptId;
}

export async function deleteReceipt(sb: SupabaseClient, id: string): Promise<void> {
  const { error } = await sb.from('receipts').delete().eq('id', id);
  if (error) throw error;
}

export async function listCategories(sb: SupabaseClient, businessId: string): Promise<Category[]> {
  const { data, error } = await sb
    .from('categories')
    .select('*')
    .or(`business_id.eq.${businessId},business_id.is.null`)
    .order('name');
  if (error) throw error;
  return data as Category[];
}

export async function createCategory(
  sb: SupabaseClient,
  businessId: string,
  input: { name: string; color: string; icon?: string | null }
): Promise<Category> {
  const { data, error } = await sb
    .from('categories')
    .insert({ business_id: businessId, name: input.name, color: input.color, icon: input.icon ?? null })
    .select('*')
    .single();
  if (error) throw error;
  return data as Category;
}

export async function deleteCategory(sb: SupabaseClient, id: string): Promise<void> {
  const { error } = await sb.from('categories').delete().eq('id', id);
  if (error) throw error;
}

export async function spendByCategory(sb: SupabaseClient, businessId: string, month: string): Promise<SpendByCategory[]> {
  const { data, error } = await sb
    .from('v_spend_by_category')
    .select('*')
    .eq('business_id', businessId)
    .eq('period_month', month);
  if (error) throw error;
  return data as SpendByCategory[];
}

export async function vatSummary(sb: SupabaseClient, businessId: string, month: string): Promise<VatSummary | null> {
  const { data, error } = await sb
    .from('v_vat_summary')
    .select('*')
    .eq('business_id', businessId)
    .eq('period_month', month)
    .maybeSingle();
  if (error) throw error;
  return data as VatSummary | null;
}

export async function monthlySpend(sb: SupabaseClient, businessId: string, months = 7): Promise<MonthlySpend[]> {
  const { data, error } = await sb
    .from('v_monthly_spend')
    .select('*')
    .eq('business_id', businessId)
    .order('period_month', { ascending: false })
    .limit(months);
  if (error) throw error;
  return (data as MonthlySpend[]).reverse();
}

export async function listBudgets(sb: SupabaseClient, businessId: string, month: string): Promise<Budget[]> {
  const { data, error } = await sb
    .from('budgets')
    .select('*')
    .eq('business_id', businessId)
    .eq('period_month', month);
  if (error) throw error;
  return data as Budget[];
}

export async function upsertBudget(sb: SupabaseClient, businessId: string, b: Omit<Budget, 'id' | 'created_at' | 'business_id'>): Promise<void> {
  const { error } = await sb.from('budgets').upsert(
    { ...b, business_id: businessId },
    { onConflict: 'business_id,category_id,period_month' }
  );
  if (error) throw error;
}
