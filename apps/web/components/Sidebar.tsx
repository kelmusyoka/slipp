'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

const NAV = [
  { href: '/overview', label: '◱ Overview' },
  { href: '/analytics', label: '◴ Analytics' },
  { href: '/budgets', label: '◷ Budgets' },
  { href: '/receipts', label: '🧾 Receipts' },
  { href: '/categories', label: '🏷️ Categories' },
  { href: '/vat', label: '% VAT / Tax' },
  { href: '/reports', label: '⤓ Reports' },
  { href: '/integrations', label: '⇄ Integrations' },
  { href: '/settings', label: '⚙ Settings' },
];

export function Sidebar() {
  const path = usePathname();
  const router = useRouter();

  async function signOut() {
    await createClient().auth.signOut();
    router.push('/login');
    router.refresh();
  }

  return (
    <aside
      style={{
        flex: '0 0 232px', minWidth: 200, background: 'var(--panel)', padding: '22px 16px',
        display: 'flex', flexDirection: 'column', gap: 5, borderRight: '1px solid #E7E4DE',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '4px 10px 20px' }}>
        <div style={{ width: 34, height: 34, borderRadius: 10, background: 'var(--brand)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <svg width="19" height="19" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M6 3h9l3 3v15l-2.2-1.4L13.6 21l-2.2-1.4L9.2 21 7 19.6 4 21V5a2 2 0 0 1 2-2Z" stroke="#fff" strokeWidth="1.6" strokeLinejoin="round" />
          </svg>
        </div>
        <span style={{ fontSize: 20, fontWeight: 800 }}>Slipp</span>
      </div>
      {NAV.map((n) => {
        const on = path === n.href || path.startsWith(n.href + '/');
        return (
          <Link
            key={n.href}
            href={n.href}
            style={{
              display: 'flex', alignItems: 'center', gap: 11, padding: '10px 13px', borderRadius: 11,
              fontSize: 14, fontWeight: 600,
              color: on ? 'var(--ink)' : 'var(--muted)',
              background: on ? '#fff' : 'transparent',
              boxShadow: on ? '0 1px 3px rgba(0,0,0,.05)' : 'none',
            }}
          >
            {n.label}
          </Link>
        );
      })}
      <button
        onClick={signOut}
        style={{
          marginTop: 'auto', display: 'flex', alignItems: 'center', gap: 11, padding: '10px 13px', borderRadius: 11,
          fontSize: 14, fontWeight: 600, color: 'var(--muted)', background: 'transparent', border: 'none', cursor: 'pointer', textAlign: 'left',
        }}
      >
        ↪ Sign out
      </button>
    </aside>
  );
}
