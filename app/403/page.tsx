import Link from 'next/link'
import type { Metadata } from 'next'

export const metadata: Metadata = { title: '403 — Forbidden' }

export default function ForbiddenPage() {
  return (
    <div className="page-center">
      <div className="auth-card card animate-in" style={{ textAlign: 'center' }}>
        <div style={{ fontSize: '4rem', marginBottom: '0.5rem' }}>🚫</div>
        <h1 style={{ marginBottom: '0.5rem' }}>Access Denied</h1>
        <p className="text-muted text-sm" style={{ marginBottom: '1.5rem' }}>
          You don&apos;t have permission to view this page.
          Ask an administrator to set <code style={{ color: '#a78bfa' }}>role: &quot;admin&quot;</code> in your user metadata.
        </p>
        <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center' }}>
          <Link href="/profile" className="btn btn-primary">Go to Profile</Link>
          <Link href="/login"   className="btn btn-outline">Sign in as admin</Link>
        </div>
      </div>
    </div>
  )
}
