'use client';
import { createBrowserClient } from '@supabase/ssr';

/** Browser Supabase client for the web app. Points at the shared project. */
export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}
