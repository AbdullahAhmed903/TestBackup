'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import Link from 'next/link'

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [sent, setSent] = useState(false)

  const supabase = createClient()

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')

    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    })

    if (error) {
      setError(error.message)
      setLoading(false)
      return
    }

    setSent(true)
    setLoading(false)
  }

  if (sent) {
    return (
      <div className="page-center">
        <div className="auth-card card animate-in" style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>🔑</div>
          <h1 style={{ marginBottom: '0.5rem' }}>Check your email</h1>
          <p className="text-muted text-sm" style={{ marginBottom: '1.5rem' }}>
            We sent a password reset link to{' '}
            <strong style={{ color: '#a78bfa' }}>{email}</strong>.
          </p>
          <Link href="/login" className="btn btn-outline btn-full">
            Back to login
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="page-center">
      <div className="auth-card card animate-in">
        <div className="logo">
          <div className="logo-icon">⚡</div>
          <span className="logo-text">SupaTest</span>
        </div>

        <h1 className="page-title">Reset password</h1>
        <p className="page-subtitle">
          Enter your email and we&apos;ll send you a reset link.
        </p>

        {error && (
          <div className="alert alert-error mb-4">
            <span>⚠</span> <span>{error}</span>
          </div>
        )}

        <form className="form" onSubmit={handleSubmit}>
          <div className="field">
            <label htmlFor="email">Email address</label>
            <input
              id="email"
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={e => setEmail(e.target.value)}
              required
              autoComplete="email"
            />
          </div>

          <button id="btn-forgot-submit" type="submit" className="btn btn-primary btn-full" disabled={loading}>
            {loading ? <><span className="spinner" /> Sending…</> : 'Send reset link'}
          </button>
        </form>

        <p className="auth-link">
          Remember your password? <Link href="/login">Sign in</Link>
        </p>
      </div>
    </div>
  )
}
