import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'

async function signOut() {
  'use server'
  const { createClient } = await import('@/lib/supabase/server')
  const supabase = await createClient()
  await supabase.auth.signOut()
  redirect('/login')
}

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/login')

  const isAdmin =
    user.user_metadata?.role === 'admin' ||
    user.app_metadata?.role === 'admin'

  const displayName =
    user.user_metadata?.full_name ||
    user.email?.split('@')[0] ||
    'User'

  const initials = displayName
    .split(' ')
    .map((n: string) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2)

  return (
    <div className="dashboard-shell">
      {/* Sidebar */}
      <nav className="sidebar">
        <div className="sidebar-logo">
          <div className="logo">
            <div className="logo-icon" style={{ width: 28, height: 28, fontSize: '0.8rem' }}>⚡</div>
            <span className="logo-text" style={{ fontSize: '1rem' }}>SupaTest</span>
          </div>
        </div>

        <span className="sidebar-section">Navigation</span>
        <Link href="/profile" className="sidebar-link">
          <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
            <circle cx="12" cy="8" r="4"/><path d="M4 20c0-4 3.6-7 8-7s8 3 8 7"/>
          </svg>
          Profile
        </Link>

        {isAdmin && (
          <>
            <span className="sidebar-section">Admin</span>
            <Link href="/admin" className="sidebar-link">
              <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/>
                <rect x="14" y="14" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/>
              </svg>
              Users
            </Link>
            <Link href="/admin/newsletter" className="sidebar-link">
              <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/>
                <polyline points="22,6 12,13 2,6"/>
              </svg>
              Newsletter
            </Link>
            <Link href="/admin/contacts" className="sidebar-link">
              <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/>
              </svg>
              Contacts
            </Link>
          </>
        )}

        {/* Bottom user strip */}
        <div style={{ marginTop: 'auto', paddingTop: '1rem', borderTop: '1px solid var(--border)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem', padding: '0.5rem 0.75rem', marginBottom: '0.5rem' }}>
            <div className="avatar" style={{ width: 32, height: 32, fontSize: '0.8rem' }}>{initials}</div>
            <div style={{ overflow: 'hidden' }}>
              <div className="truncate" style={{ fontSize: '0.8rem', fontWeight: 600, maxWidth: 130 }}>{displayName}</div>
              {isAdmin && <span className="badge badge-purple" style={{ fontSize: '0.62rem' }}>Admin</span>}
            </div>
          </div>
          <form action={signOut}>
            <button type="submit" className="sidebar-link btn-ghost" style={{ width: '100%', border: 'none', cursor: 'pointer', fontSize: '0.875rem' }}>
              <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9"/>
              </svg>
              Sign out
            </button>
          </form>
        </div>
      </nav>

      {/* Main */}
      <main className="main-content">
        {children}
      </main>
    </div>
  )
}
