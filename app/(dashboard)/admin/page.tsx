import { createAdminClient } from '@/lib/supabase/server'
import type { Metadata } from 'next'
import type { Profile } from '@/lib/types'

export const metadata: Metadata = { title: 'Admin — Users' }

function formatDate(d: string | null) {
  if (!d) return '—'
  return new Date(d).toLocaleDateString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric',
  })
}

function getProvider(appMeta: Record<string, unknown>): string {
  const providers = appMeta?.providers as string[] | undefined
  if (providers?.length) return providers.join(', ')
  return (appMeta?.provider as string) ?? 'email'
}

export default async function AdminUsersPage() {
  const adminClient = await createAdminClient()

  const { data, error } = await adminClient.auth.admin.listUsers({ page: 1, perPage: 100 })
  const users = data?.users ?? []

  // Fetch all profiles in one query
  const supabase = adminClient
  const { data: rawProfiles } = await supabase.from('profiles').select('*')
  const profiles = (rawProfiles ?? []) as unknown as Profile[]
  const profileMap = new Map(profiles.map(p => [p.id, p]))

  return (
    <div className="animate-in">
      <div className="page-header">
        <div className="page-header-left">
          <h1>Users</h1>
          <p>All registered accounts — including OAuth and email users</p>
        </div>
        <span className="badge badge-purple">{users.length} total</span>
      </div>

      {error && (
        <div className="alert alert-error mb-4">
          <span>⚠</span> <span>{error.message}</span>
        </div>
      )}

      <div className="card" style={{ padding: 0 }}>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>User</th>
                <th>Provider</th>
                <th>Plan</th>
                <th>Department</th>
                <th>Role</th>
                <th>Joined</th>
                <th>Last sign-in</th>
                <th>user_metadata</th>
              </tr>
            </thead>
            <tbody>
              {users.map(user => {
                const profile = profileMap.get(user.id)
                const meta = (user.user_metadata ?? {}) as Record<string, unknown>
                const appMeta = (user.app_metadata ?? {}) as Record<string, unknown>
                const isAdmin = meta.role === 'admin' || appMeta.role === 'admin'
                const displayName = (meta.full_name as string) || (meta.name as string) || user.email?.split('@')[0] || '—'
                const plan = (profile?.plan ?? meta.plan ?? 'free') as string
                const planColors: Record<string, string> = { free: 'badge-blue', pro: 'badge-purple', enterprise: 'badge-green' }

                return (
                  <tr key={user.id}>
                    <td>
                      <div style={{ fontWeight: 600, color: 'var(--text)' }}>{displayName}</div>
                      <div className="text-xs text-muted truncate" style={{ maxWidth: 200 }}>{user.email}</div>
                      <div className="text-xs text-muted" style={{ fontFamily: 'monospace', opacity: 0.5 }}>{user.id.slice(0, 8)}…</div>
                    </td>
                    <td>
                      <span className="chip">{getProvider(appMeta)}</span>
                    </td>
                    <td>
                      <span className={`badge ${planColors[plan] ?? 'badge-blue'}`}>{plan}</span>
                    </td>
                    <td className="text-muted">{profile?.department || (meta.department as string) || '—'}</td>
                    <td>
                      {isAdmin
                        ? <span className="badge badge-yellow">admin</span>
                        : <span className="text-muted text-xs">user</span>}
                    </td>
                    <td className="text-muted text-xs">{formatDate(user.created_at)}</td>
                    <td className="text-muted text-xs">{formatDate(user.last_sign_in_at ?? null)}</td>
                    <td>
                      <details>
                        <summary style={{ cursor: 'pointer', fontSize: '0.75rem', color: '#a78bfa' }}>view JSON</summary>
                        <pre className="meta-box" style={{ marginTop: '0.5rem', fontSize: '0.68rem', maxWidth: 260 }}>
                          {JSON.stringify(meta, null, 2)}
                        </pre>
                      </details>
                    </td>
                  </tr>
                )
              })}
              {users.length === 0 && (
                <tr>
                  <td colSpan={8} style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-3)' }}>
                    No users found
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Backup info callout */}
      <div className="alert alert-info mt-6">
        <span>ℹ</span>
        <span>
          <strong>Backup test note:</strong> The data above is fetched from <code>auth.users</code> via the service role.
          A pg_dump of the <code>auth</code> schema will capture these rows, including <code>raw_user_meta_data</code> and
          <code> raw_app_meta_data</code>.
        </span>
      </div>
    </div>
  )
}
