'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

export default function ResetPasswordPage() {
  const router = useRouter()
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)
  const [ready, setReady] = useState(false)

  const supabase = createClient()

  // Supabase sends the token in the URL hash — the SSR client picks it up
  useEffect(() => {
    supabase.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') setReady(true)
    })
  }, [supabase.auth])

  async function handleReset(e: React.FormEvent) {
    e.preventDefault()
    if (password !== confirm) {
      setError('Passwords do not match.')
      return
    }
    setLoading(true)
    setError('')

    const { error } = await supabase.auth.updateUser({ password })

    if (error) {
      setError(error.message)
      setLoading(false)
      return
    }

    setSuccess(true)
    setTimeout(() => router.push('/login?message=Password updated successfully'), 2000)
  }

  if (success) {
    return (
      <div className="page-center">
        <div className="auth-card card animate-in" style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>✅</div>
          <h1 style={{ marginBottom: '0.5rem' }}>Password updated!</h1>
          <p className="text-muted text-sm">Redirecting you to login…</p>
        </div>
      </div>
    )
  }

  if (!ready) {
    return (
      <div className="page-center">
        <div className="auth-card card animate-in" style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '2rem', marginBottom: '1rem' }}>🔐</div>
          <h1 style={{ marginBottom: '0.5rem' }}>Verifying link…</h1>
          <p className="text-muted text-sm">
            Make sure you opened this link from your email.
          </p>
          <div style={{ marginTop: '1.5rem' }}>
            <Link href="/forgot-password" className="btn btn-outline btn-full">
              Request a new link
            </Link>
          </div>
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

        <h1 className="page-title">Set new password</h1>
        <p className="page-subtitle">Choose a strong password for your account.</p>

        {error && (
          <div className="alert alert-error mb-4">
            <span>⚠</span> <span>{error}</span>
          </div>
        )}

        <form className="form" onSubmit={handleReset}>
          <div className="field">
            <label htmlFor="new-password">New password</label>
            <input
              id="new-password"
              type="password"
              placeholder="Min. 8 characters"
              value={password}
              onChange={e => setPassword(e.target.value)}
              required
              minLength={8}
              autoComplete="new-password"
            />
          </div>

          <div className="field">
            <label htmlFor="confirm-password">Confirm password</label>
            <input
              id="confirm-password"
              type="password"
              placeholder="Repeat your password"
              value={confirm}
              onChange={e => setConfirm(e.target.value)}
              required
              minLength={8}
              autoComplete="new-password"
            />
          </div>

          <button id="btn-reset-submit" type="submit" className="btn btn-primary btn-full" disabled={loading}>
            {loading ? <><span className="spinner" /> Updating…</> : 'Update password'}
          </button>
        </form>
      </div>
    </div>
  )
}
