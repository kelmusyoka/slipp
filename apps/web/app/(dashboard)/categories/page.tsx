'use client';

import { useCallback, useEffect, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import type { Category } from '@slipp/types';
import { ensureBusiness, listCategories, createCategory, deleteCategory } from '@slipp/api';
import { createClient } from '@/lib/supabase/client';

const PALETTE = ['#F2641E', '#2F6BD6', '#17A673', '#B5760B', '#9B51E0', '#E5604D', '#0E9AA7', '#6B7280'];
const BRAND = '#F2641E';
const INK = '#1A1A18';

export default function CategoriesPage() {
  const [supabase] = useState(() => createClient());
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);

  const [cats, setCats] = useState<Category[]>([]);
  const [businessId, setBusinessId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [color, setColor] = useState<string>(PALETTE[0]!);
  const [busy, setBusy] = useState(false);

  // Auth form
  const [mode, setMode] = useState<'in' | 'up'>('in');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authErr, setAuthErr] = useState<string | null>(null);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setReady(true);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => sub.subscription.unsubscribe();
  }, [supabase]);

  const load = useCallback(async () => {
    if (!session) return;
    setLoading(true);
    setErr(null);
    try {
      const bid = await ensureBusiness(supabase);
      setBusinessId(bid);
      setCats(await listCategories(supabase, bid));
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Could not load categories.');
    } finally {
      setLoading(false);
    }
  }, [session, supabase]);

  useEffect(() => {
    load();
  }, [load]);

  async function signIn() {
    setAuthErr(null);
    setAuthNotice(null);
    try {
      const creds = { email: email.trim(), password };
      if (mode === 'up') {
        const { error } = await supabase.auth.signUp(creds);
        if (error) throw error;
        const { data } = await supabase.auth.getSession();
        if (!data.session) setAuthNotice('Account created. Check your email to confirm, then sign in.');
      } else {
        const { error } = await supabase.auth.signInWithPassword(creds);
        if (error) throw error;
      }
    } catch (e) {
      setAuthErr(e instanceof Error ? e.message : 'Something went wrong');
    }
  }

  async function add() {
    const trimmed = name.trim();
    if (!trimmed || busy || !businessId) return;
    setBusy(true);
    try {
      await createCategory(supabase, businessId, { name: trimmed, color });
      setName('');
      setColor(PALETTE[0]!);
      await load();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Could not add category.');
    } finally {
      setBusy(false);
    }
  }

  async function remove(c: Category) {
    if (!confirm(`Delete "${c.name}"? Receipts keep their data but become uncategorised.`)) return;
    try {
      await deleteCategory(supabase, c.id);
      await load();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Could not delete.');
    }
  }

  if (!ready) return <p style={{ color: 'var(--muted)' }}>Loading…</p>;

  // Not signed in → inline sign-in (category changes require an authenticated user).
  if (!session) {
    return (
      <div style={{ maxWidth: 380 }}>
        <h1 style={{ fontSize: 24, fontWeight: 800, color: INK }}>Categories</h1>
        <p style={{ color: 'var(--muted)', marginTop: 6 }}>Sign in to manage your categories.</p>
        <div style={{ marginTop: 18, display: 'grid', gap: 10 }}>
          <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" placeholder="you@example.com" style={inp} />
          <input value={password} onChange={(e) => setPassword(e.target.value)} type="password" placeholder="Password" style={inp} />
          {authErr && <p style={{ color: '#C0392B', fontSize: 13 }}>{authErr}</p>}
          {authNotice && <p style={{ color: '#17A673', fontSize: 13 }}>{authNotice}</p>}
          <button onClick={signIn} style={{ ...btn, background: BRAND, color: '#fff' }}>{mode === 'in' ? 'Sign in' : 'Create account'}</button>
          <button onClick={() => { setMode(mode === 'in' ? 'up' : 'in'); setAuthErr(null); setAuthNotice(null); }} style={{ ...btn, background: 'transparent', color: 'var(--muted)' }}>
            {mode === 'in' ? 'New to Slipp? Create an account' : 'Already have an account? Sign in'}
          </button>
        </div>
      </div>
    );
  }

  const custom = cats.filter((c) => c.business_id !== null);
  const defaults = cats.filter((c) => c.business_id === null);

  return (
    <div style={{ maxWidth: 560 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h1 style={{ fontSize: 24, fontWeight: 800, color: INK }}>Categories</h1>
        <button onClick={() => supabase.auth.signOut()} style={{ ...btn, background: 'transparent', color: 'var(--muted)', padding: '6px 10px' }}>Sign out</button>
      </div>

      <div style={card}>
        <div style={{ fontSize: 13, fontWeight: 700, color: INK, marginBottom: 10 }}>New category</div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Marketing" style={{ ...inp, flex: '1 1 200px' }} />
          <button onClick={add} disabled={!name.trim() || busy} style={{ ...btn, background: BRAND, color: '#fff', opacity: !name.trim() || busy ? 0.5 : 1 }}>Add</button>
        </div>
        <div style={{ display: 'flex', gap: 8, marginTop: 11, flexWrap: 'wrap' }}>
          {PALETTE.map((c) => (
            <button key={c} onClick={() => setColor(c)} aria-label={`color ${c}`} style={{ width: 28, height: 28, borderRadius: 14, background: c, border: color === c ? `2px solid ${INK}` : '2px solid transparent', cursor: 'pointer' }} />
          ))}
        </div>
      </div>

      {err && <p style={{ color: '#C0392B', fontSize: 13, marginTop: 12 }}>{err}</p>}
      {loading ? (
        <p style={{ color: 'var(--muted)', marginTop: 16 }}>Loading…</p>
      ) : (
        <>
          <div style={sec}>YOUR CATEGORIES</div>
          {custom.length === 0 && <p style={{ color: 'var(--muted)', fontSize: 13.5 }}>None yet — add one above.</p>}
          {custom.map((c) => (
            <div key={c.id} style={row}>
              <span style={{ color: c.color, fontSize: 18 }}>●</span>
              <span style={{ flex: 1, fontWeight: 600, color: INK }}>{c.name}</span>
              <button onClick={() => remove(c)} style={{ ...btn, background: 'transparent', color: '#D14D6B', padding: '6px 10px' }}>Delete</button>
            </div>
          ))}

          <div style={{ ...sec, marginTop: 10 }}>DEFAULTS</div>
          {defaults.map((c) => (
            <div key={c.id} style={row}>
              <span style={{ color: c.color, fontSize: 18 }}>●</span>
              <span style={{ flex: 1, fontWeight: 600, color: INK }}>{c.name}</span>
              <span style={{ fontSize: 10, color: 'var(--muted)', fontWeight: 700 }}>DEFAULT</span>
            </div>
          ))}
        </>
      )}
    </div>
  );
}

const inp: React.CSSProperties = { border: '1.5px solid #E3DED5', borderRadius: 10, padding: '11px 12px', fontSize: 14, color: INK, background: '#fff' };
const btn: React.CSSProperties = { border: 'none', borderRadius: 10, padding: '11px 18px', fontWeight: 700, fontSize: 14, cursor: 'pointer' };
const card: React.CSSProperties = { background: '#fff', border: '1px solid #E7E4DE', borderRadius: 16, padding: 16, marginTop: 16 };
const sec: React.CSSProperties = { fontSize: 11, fontWeight: 700, color: 'var(--muted)', letterSpacing: 0.4, margin: '16px 0 8px' };
const row: React.CSSProperties = { display: 'flex', alignItems: 'center', gap: 11, background: '#fff', border: '1px solid #E7E4DE', borderRadius: 13, padding: 13, marginBottom: 8 };
