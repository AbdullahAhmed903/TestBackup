import { createAdminClient } from '@/lib/supabase/server'
import type { Metadata } from 'next'
import type { NewsletterSubscriber } from '@/lib/types'

export const metadata: Metadata = { title: 'Admin — Newsletter' }

function formatDate(d: string | null) {
  if (!d) return '—'
  return new Date(d).toLocaleString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit',
  })
}

export default async function NewsletterPage() {
  const supabase = await createAdminClient()
  const { data: rawSubscribers, error } = await supabase
    .from('newsletter_subscribers')
    .select('*')
    .order('subscribed_at', { ascending: false })

  const subscribers = (rawSubscribers ?? []) as unknown as NewsletterSubscriber[]

  return (
    <div className="animate-in">
      <div className="page-header">
        <div className="page-header-left">
          <h1>Newsletter Subscribers</h1>
          <p>All subscribers from the <code style={{ color: '#a78bfa' }}>newsletter_subscribers</code> table</p>
        </div>
        <span className="badge badge-green">{subscribers?.length ?? 0} subscribers</span>
      </div>

      {error && (
        <div className="alert alert-error mb-4">
          <span>⚠</span>
          <span>
            {error.message.includes('does not exist')
              ? 'Table "newsletter_subscribers" not found. Make sure it exists in your Supabase project.'
              : error.message}
          </span>
        </div>
      )}

      <div className="card" style={{ padding: 0 }}>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>Email</th>
                <th>Status</th>
                <th>Subscribed at</th>
              </tr>
            </thead>
            <tbody>
              {(subscribers ?? []).map((sub, idx) => (
                <tr key={sub.id}>
                  <td className="text-muted text-xs">{idx + 1}</td>
                  <td style={{ fontWeight: 500, color: 'var(--text)' }}>{sub.email}</td>
                  <td>
                    <span className={`badge ${sub.is_active !== false ? 'badge-green' : 'badge-red'}`}>
                      {sub.is_active !== false ? 'active' : 'inactive'}
                    </span>
                  </td>
                  <td className="text-muted text-xs">{formatDate(sub.subscribed_at)}</td>
                </tr>
              ))}
              {!subscribers?.length && !error && (
                <tr>
                  <td colSpan={4} style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-3)' }}>
                    No subscribers yet
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
