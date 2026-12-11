import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { Session } from '@supabase/supabase-js';
import { ensureBusiness } from '@slipp/api';
import { supabase } from './supabase';

type SessionCtx = {
  session: Session | null;
  businessId: string | null;
  loading: boolean;
};

const Ctx = createContext<SessionCtx>({ session: null, businessId: null, loading: true });

export const useSession = () => useContext(Ctx);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [businessId, setBusinessId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => setSession(s));
    return () => sub.subscription.unsubscribe();
  }, []);

  // Make sure the signed-in user has a business to attach receipts to.
  useEffect(() => {
    let active = true;
    if (!session) {
      setBusinessId(null);
      return;
    }
    (async () => {
      try {
        const id = await ensureBusiness(supabase);
        if (active) setBusinessId(id);
      } catch {
        if (active) setBusinessId(null);
      }
    })();
    return () => {
      active = false;
    };
  }, [session?.user?.id]);

  return <Ctx.Provider value={{ session, businessId, loading }}>{children}</Ctx.Provider>;
}
