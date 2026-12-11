import type { SupabaseClient } from '@supabase/supabase-js';

/** Auth / tenant bootstrap helpers shared by both apps. */

/** Returns the id of a business the current user belongs to, or null. */
export async function getMyBusinessId(sb: SupabaseClient): Promise<string | null> {
  const { data, error } = await sb
    .from('business_members')
    .select('business_id')
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  return (data as { business_id: string } | null)?.business_id ?? null;
}

/**
 * Ensures the signed-in user has a business, creating one (and an owner
 * membership) on first run. Idempotent: returns the existing id if present.
 *
 * Delegates to the `ensure_business` SECURITY DEFINER function so the
 * create-then-read happens atomically without tripping the businesses_select
 * RLS policy (which only passes once the membership row exists).
 */
export async function ensureBusiness(sb: SupabaseClient, name = 'My Business'): Promise<string> {
  const { data, error } = await sb.rpc('ensure_business', { p_name: name });
  if (error) throw error;
  return data as string;
}
