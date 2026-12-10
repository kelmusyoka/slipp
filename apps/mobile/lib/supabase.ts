import AsyncStorage from '@react-native-async-storage/async-storage';
import { createSupabase } from '@slipp/api';

/** Mobile Supabase client. Points at the SAME project as the web app. */
export const supabase = createSupabase(
  process.env.EXPO_PUBLIC_SUPABASE_URL ?? '',
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '',
  { storage: AsyncStorage }
);
