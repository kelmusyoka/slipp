import { createClient, type SupabaseClient } from '@supabase/supabase-js';

/**
 * Creates a Supabase client. Both apps call this with their own env values,
 * but they point at the SAME project, so they share one backend/database.
 *
 *   web:    createSupabase(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!)
 *   mobile: createSupabase(process.env.EXPO_PUBLIC_SUPABASE_URL!, process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY!, { storage: AsyncStorage })
 */
export interface SupabaseOptions {
  /** Pass a storage adapter on mobile (AsyncStorage/SecureStore) so sessions persist. */
  storage?: unknown;
}

export function createSupabase(url: string, anonKey: string, opts: SupabaseOptions = {}): SupabaseClient {
  if (!url || !anonKey) {
    throw new Error('Supabase URL and anon key are required. Check your .env.');
  }
  return createClient(url, anonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: false,
      ...(opts.storage ? { storage: opts.storage as never } : {}),
    },
  });
}

export const RECEIPTS_BUCKET = 'receipts';
