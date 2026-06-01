import { createAdminClient } from '@/lib/supabase/server'
import type { Metadata } from 'next'
import type { ContactSubmission } from '@/lib/types'

export const metadata: Metadata = { title: 'Admin — Contact Submissions' }

function formatDate(d: string | null) {
  if (!d) return '—'
  return new Date(d).toLocaleString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit',
  })
}

const inquiryColors: Record<string, string> = {
  general: 'badge-blue',
  support: 'badge-yellow',
  sales: 'badge-green',
  partnership: 'badge-purple',
  feedback: 'badge-purple',
  other: 'badge-red',
}

export default async function ContactsPage() {
  const supabase = await createAdminClient()
  const { data: rawSubmissions, error } = await supabase
    .from('contact_submissions')
    .select('*')
    .order('submitted_at', { ascending: false })

  const submissions = (rawSubmissions ?? []) as unknown as ContactSubmission[]

  return (
    <div className="animate-in">
      <div className="page-header">
        <div className="page-header-left">
          <h1>Contact Submissions</h1>
          <p>All messages from the <code style={{ color: '#a78bfa' }}>contact_submissions</code> table</p>
        </div>
        <span className="badge badge-purple">{submissions?.length ?? 0} submissions</span>
      </div>

      {error && (
        <div className="alert alert-error mb-4">
          <span>⚠</span>
          <span>
            {error.message.includes('does not exist')
              ? 'Table "contact_submissions" not found. Make sure it exists in your Supabase project.'
              : error.message}
          </span>
        </div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        {(submissions ?? []).map(sub => (
          <div key={sub.id} className="card" style={{ padding: '1.25rem' }}>
            <div className="flex items-center justify-between mb-4" style={{ flexWrap: 'wrap', gap: '0.5rem' }}>
              <div>
                <span style={{ fontWeight: 600, color: 'var(--text)' }}>{sub.full_name}</span>
                <span className="text-muted text-xs" style={{ marginLeft: '0.5rem' }}>{sub.email}</span>
                {sub.phone_number && (
                  <span className="text-muted text-xs" style={{ marginLeft: '0.5rem' }}>📞 {sub.phone_number}</span>
                )}
              </div>
              <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                <span className={`badge ${inquiryColors[sub.inquiry_type?.toLowerCase()] ?? 'badge-blue'}`}>
                  {sub.inquiry_type}
                </span>
                {sub.agreed_to_policy && (
                  <span className="badge badge-green" title="Agreed to privacy policy">✓ Policy</span>
                )}
                <span className="text-muted text-xs">{formatDate(sub.submitted_at)}</span>
              </div>
            </div>
            <p style={{ color: 'var(--text-2)', fontSize: '0.875rem', lineHeight: 1.6 }}>
              {sub.message}
            </p>
          </div>
        ))}

        {!submissions?.length && !error && (
          <div className="card empty-state">
            <svg width="40" height="40" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24">
              <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/>
            </svg>
            <p>No contact submissions yet</p>
          </div>
        )}
      </div>
    </div>
  )
}
