'use client';

import { useState, type CSSProperties } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

const fld: CSSProperties = { border: '1.5px solid #E8E6E1', borderRadius: 11, padding: '13px 14px', fontSize: 14.5, width: '100%', boxSizing: 'border-box' };
const lbl: CSSProperties = { fontSize: 12.5, fontWeight: 600, color: '#6B7280', display: 'block', marginBottom: 7 };

export default function LoginPage() {
  const router = useRouter();
  const [supabase] = useState(() => createClient());
  const [mode, setMode] = useState<'in' | 'up' | 'reset'>('in');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const creds = { email: email.trim(), password };
      if (mode === 'reset') {
        const { error: err } = await supabase.auth.resetPasswordForEmail(email.trim(), {
          redirectTo: `${window.location.origin}/reset`,
        });
        if (err) throw err;
        setNotice('Check your email for a link to set a new password.');
        return;
      }
      if (mode === 'up') {
        const { error: err } = await supabase.auth.signUp(creds);
        if (err) throw err;
        const { data } = await supabase.auth.getSession();
        if (!data.session) {
          setNotice('Account created. Check your email to confirm, then sign in.');
          return;
        }
      } else {
        const { error: err } = await supabase.auth.signInWithPassword(creds);
        if (err) throw err;
      }
      router.push('/receipts');
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)', display: 'flex', flexWrap: 'wrap' }}>
      <div style={{ flex: '1 1 520px', minWidth: 0, background: 'var(--ink)', color: '#fff', padding: '72px 64px', position: 'relative', overflow: 'hidden', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
        <div style={{ position: 'absolute', top: -80, right: -60, width: 360, height: 360, borderRadius: '50%', background: 'radial-gradient(circle,rgba(242,100,30,.55) 0,rgba(242,100,30,0) 70%)' }} />
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 40, position: 'relative' }}>
          <div style={{ width: 46, height: 46, borderRadius: 13, background: 'var(--brand)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M6 3h9l3 3v15l-2.2-1.4L13.6 21l-2.2-1.4L9.2 21 7 19.6 4 21V5a2 2 0 0 1 2-2Z" stroke="#fff" strokeWidth="1.6" strokeLinejoin="round" />
              <path d="M7.5 9h7M7.5 12.5h7M7.5 16h4" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
          </div>
          <span style={{ fontSize: 27, fontWeight: 800 }}>Slipp</span>
        </div>
        <h1 style={{ fontSize: 46, lineHeight: 1.08, fontWeight: 800, letterSpacing: '-1.5px', margin: 0, position: 'relative' }}>Your receipts,<br />already filed.</h1>
        <p style={{ fontSize: 17, color: '#B9B8B3', margin: '22px 0 0', maxWidth: 430, lineHeight: 1.55, position: 'relative' }}>
          Every tax invoice read, categorised and reconciled against your budgets and VAT — synced to QuickBooks in seconds.
        </p>
        <div style={{ display: 'flex', gap: 40, marginTop: 48, position: 'relative' }}>
          {[['16%', 'VAT tracked'], ['4.9★', 'Play Store'], ['ETIMS', 'compliant']].map(([v, l]) => (
            <div key={l}><div style={{ fontSize: 30, fontWeight: 800 }}>{v}</div><div style={{ fontSize: 13, color: 'var(--muted)' }}>{l}</div></div>
          ))}
        </div>
      </div>

      <div style={{ flex: '1 1 520px', minWidth: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 64 }}>
        <form onSubmit={submit} style={{ width: '100%', maxWidth: 400 }}>
          <div style={{ fontSize: 26, fontWeight: 800, letterSpacing: '-.4px' }}>{mode === 'in' ? 'Sign in to your dashboard' : mode === 'up' ? 'Create your account' : 'Reset your password'}</div>
          <div style={{ fontSize: 14, color: 'var(--muted)', margin: '6px 0 30px' }}>{mode === 'reset' ? "We'll email you a link to set a new password." : 'Snap receipts, track spend, stay KRA-ready.'}</div>

          <label style={lbl} htmlFor="email">Work email</label>
          <input id="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" style={{ ...fld, marginBottom: 18 }} />
          {mode !== 'reset' && (
            <>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                <label style={lbl} htmlFor="password">Password</label>
                {mode === 'in' && (
                  <button type="button" onClick={() => { setMode('reset'); setError(null); setNotice(null); }} style={{ color: 'var(--brand)', fontWeight: 600, background: 'none', border: 'none', cursor: 'pointer', fontSize: 12.5 }}>
                    Forgot password?
                  </button>
                )}
              </div>
              <input id="password" type="password" autoComplete={mode === 'in' ? 'current-password' : 'new-password'} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" style={{ ...fld, marginBottom: 14 }} />
            </>
          )}

          {error && <div style={{ color: '#C0392B', fontSize: 13, marginBottom: 12 }}>{error}</div>}
          {notice && <div style={{ color: 'var(--green)', fontSize: 13, marginBottom: 12 }}>{notice}</div>}

          <button type="submit" disabled={busy} style={{ display: 'block', width: '100%', background: 'var(--brand)', color: '#fff', textAlign: 'center', padding: 15, borderRadius: 12, fontSize: 15, fontWeight: 700, border: 'none', cursor: busy ? 'default' : 'pointer', opacity: busy ? 0.7 : 1, marginTop: mode === 'reset' ? 4 : 0 }}>
            {busy ? 'Please wait…' : mode === 'in' ? 'Sign in' : mode === 'up' ? 'Create account' : 'Send reset link'}
          </button>
          <div style={{ textAlign: 'center', fontSize: 13.5, color: 'var(--muted)', marginTop: 18 }}>
            {mode === 'reset' ? (
              <button type="button" onClick={() => { setMode('in'); setError(null); setNotice(null); }} style={{ color: 'var(--brand)', fontWeight: 600, background: 'none', border: 'none', cursor: 'pointer', fontSize: 13.5 }}>
                ‹ Back to sign in
              </button>
            ) : (
              <>
                {mode === 'in' ? 'New to Slipp? ' : 'Already have an account? '}
                <button type="button" onClick={() => { setMode(mode === 'in' ? 'up' : 'in'); setError(null); setNotice(null); }} style={{ color: 'var(--brand)', fontWeight: 600, background: 'none', border: 'none', cursor: 'pointer', fontSize: 13.5 }}>
                  {mode === 'in' ? 'Create a business account' : 'Sign in'}
                </button>
              </>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
