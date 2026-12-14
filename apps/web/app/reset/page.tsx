'use client';

import { useEffect, useState, type CSSProperties } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

const fld: CSSProperties = { border: '1.5px solid #E8E6E1', borderRadius: 11, padding: '13px 14px', fontSize: 14.5, width: '100%', boxSizing: 'border-box' };
const lbl: CSSProperties = { fontSize: 12.5, fontWeight: 600, color: '#6B7280', display: 'block', marginBottom: 7 };

export default function ResetPage() {
  const router = useRouter();
  const [supabase] = useState(() => createClient());
  const [ready, setReady] = useState(false);
  const [hasSession, setHasSession] = useState(false);
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    let active = true;
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => {
      if (session && active) { setHasSession(true); setReady(true); }
    });
    (async () => {
      const { data } = await supabase.auth.getSession();
      if (!active) return;
      if (data.session) { setHasSession(true); setReady(true); return; }
      const code = new URLSearchParams(window.location.search).get('code');
      if (code) {
        const { error: err } = await supabase.auth.exchangeCodeForSession(code);
        if (!active) return;
        if (err) { setError('This reset link is invalid or has expired.'); setReady(true); return; }
        setHasSession(true);
        setReady(true);
        return;
      }
      // Give implicit-flow (hash token) auto-detection a moment to fire.
      setTimeout(() => { if (active) setReady(true); }, 1500);
    })();
    return () => { active = false; sub.subscription.unsubscribe(); };
  }, [supabase]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    if (password.length < 6) { setError('Password must be at least 6 characters.'); return; }
    if (password !== confirm) { setError('Passwords do not match.'); return; }
    setBusy(true);
    setError(null);
    try {
      const { error: err } = await supabase.auth.updateUser({ password });
      if (err) throw err;
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update your password.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
      <div style={{ width: '100%', maxWidth: 400 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 11, marginBottom: 28 }}>
          <div style={{ width: 42, height: 42, borderRadius: 12, background: 'var(--brand)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M6 3h9l3 3v15l-2.2-1.4L13.6 21l-2.2-1.4L9.2 21 7 19.6 4 21V5a2 2 0 0 1 2-2Z" stroke="#fff" strokeWidth="1.6" strokeLinejoin="round" />
              <path d="M7.5 9h7M7.5 12.5h7M7.5 16h4" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
          </div>
          <span style={{ fontSize: 24, fontWeight: 800 }}>Slipp</span>
        </div>

        {!ready ? (
          <p style={{ color: 'var(--muted)' }}>Checking your reset link…</p>
        ) : done ? (
          <div>
            <div style={{ fontSize: 24, fontWeight: 800, letterSpacing: '-.4px' }}>Password updated</div>
            <p style={{ fontSize: 14, color: 'var(--muted)', margin: '8px 0 24px' }}>You can now use your new password.</p>
            <button onClick={() => { router.push('/receipts'); router.refresh(); }} style={{ display: 'block', width: '100%', background: 'var(--brand)', color: '#fff', textAlign: 'center', padding: 15, borderRadius: 12, fontSize: 15, fontWeight: 700, border: 'none', cursor: 'pointer' }}>
              Continue to dashboard
            </button>
          </div>
        ) : !hasSession ? (
          <div>
            <div style={{ fontSize: 24, fontWeight: 800, letterSpacing: '-.4px' }}>Link expired</div>
            <p style={{ fontSize: 14, color: 'var(--muted)', margin: '8px 0 24px' }}>{error ?? 'This reset link is invalid or has expired. Request a new one from the sign-in screen.'}</p>
            <button onClick={() => router.push('/login')} style={{ display: 'block', width: '100%', background: 'var(--brand)', color: '#fff', textAlign: 'center', padding: 15, borderRadius: 12, fontSize: 15, fontWeight: 700, border: 'none', cursor: 'pointer' }}>
              Back to sign in
            </button>
          </div>
        ) : (
          <form onSubmit={submit}>
            <div style={{ fontSize: 24, fontWeight: 800, letterSpacing: '-.4px' }}>Set a new password</div>
            <p style={{ fontSize: 14, color: 'var(--muted)', margin: '8px 0 26px' }}>Choose a password you&apos;ll remember.</p>

            <label style={lbl} htmlFor="password">New password</label>
            <input id="password" type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" style={{ ...fld, marginBottom: 18 }} />
            <label style={lbl} htmlFor="confirm">Confirm password</label>
            <input id="confirm" type="password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} placeholder="••••••••" style={{ ...fld, marginBottom: 14 }} />

            {error && <div style={{ color: '#C0392B', fontSize: 13, marginBottom: 12 }}>{error}</div>}

            <button type="submit" disabled={busy} style={{ display: 'block', width: '100%', background: 'var(--brand)', color: '#fff', textAlign: 'center', padding: 15, borderRadius: 12, fontSize: 15, fontWeight: 700, border: 'none', cursor: busy ? 'default' : 'pointer', opacity: busy ? 0.7 : 1 }}>
              {busy ? 'Saving…' : 'Update password'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
