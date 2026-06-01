'use client'

import { useState, useEffect, useRef } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { Profile } from '@/lib/types'

interface UploadedFile {
  name: string
  url: string
  size: number
  created_at: string
}

export default function ProfilePage() {
  const supabase = createClient()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const avatarInputRef = useRef<HTMLInputElement>(null)

  const [profile, setProfile] = useState<Profile | null>(null)
  const [userMeta, setUserMeta] = useState<Record<string, unknown>>({})
  const [appMeta, setAppMeta] = useState<Record<string, unknown>>({})
  const [userId, setUserId] = useState('')
  const [userEmail, setUserEmail] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  // Form state
  const [fullName, setFullName]     = useState('')
  const [bio, setBio]               = useState('')
  const [website, setWebsite]       = useState('')
  const [plan, setPlan]             = useState('free')
  const [department, setDepartment] = useState('')

  // Upload state
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null)
  const [uploadingAvatar, setUploadingAvatar] = useState(false)
  const [uploadingFile, setUploadingFile] = useState(false)
  const [documents, setDocuments] = useState<UploadedFile[]>([])
  const [loadingDocs, setLoadingDocs] = useState(false)

  useEffect(() => {
    async function load() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      setUserId(user.id)
      setUserEmail(user.email ?? '')
      setUserMeta(user.user_metadata ?? {})
      setAppMeta(user.app_metadata ?? {})

      const { data } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single()

      const profileData = data as Profile | null
      if (profileData) {
        setProfile(profileData)
        setFullName(profileData.full_name ?? '')
        setBio(profileData.bio ?? '')
        setWebsite(profileData.website ?? '')
        setPlan(profileData.plan ?? 'free')
        setDepartment(profileData.department ?? '')
        if (profileData.avatar_url) {
          setAvatarUrl(profileData.avatar_url)
        }
      }

      // Load user documents
      await loadDocuments(user.id)

      setLoading(false)
    }
    load()
  }, [])

  async function loadDocuments(uid: string) {
    setLoadingDocs(true)
    const { data: files } = await supabase.storage
      .from('documents')
      .list(uid, { limit: 50, sortBy: { column: 'created_at', order: 'desc' } })

    if (files && files.length > 0) {
      const docs: UploadedFile[] = files
        .filter(f => f.name !== '.emptyFolderPlaceholder')
        .map(f => {
          const { data: urlData } = supabase.storage
            .from('documents')
            .getPublicUrl(`${uid}/${f.name}`)
          return {
            name: f.name,
            url: urlData.publicUrl,
            size: f.metadata?.size ?? 0,
            created_at: f.created_at ?? '',
          }
        })
      setDocuments(docs)
    }
    setLoadingDocs(false)
  }

  async function handleAvatarUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file || !userId) return

    setUploadingAvatar(true)
    setError('')

    // Use a consistent filename so it replaces the old avatar
    const fileExt = file.name.split('.').pop()
    const filePath = `${userId}/avatar.${fileExt}`

    const { error: uploadError } = await supabase.storage
      .from('avatars')
      .upload(filePath, file, { upsert: true })

    if (uploadError) {
      setError(`Avatar upload failed: ${uploadError.message}`)
      setUploadingAvatar(false)
      return
    }

    // Get the public URL
    const { data: urlData } = supabase.storage
      .from('avatars')
      .getPublicUrl(filePath)

    const publicUrl = urlData.publicUrl

    // Update profile with the new avatar URL
    await supabase
      .from('profiles')
      .upsert({ id: userId, avatar_url: publicUrl, updated_at: new Date().toISOString() } as any)

    setAvatarUrl(publicUrl + '?t=' + Date.now()) // cache bust
    setUploadingAvatar(false)
    setSuccess('Avatar updated!')
    setTimeout(() => setSuccess(''), 3000)
  }

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file || !userId) return

    setUploadingFile(true)
    setError('')

    const filePath = `${userId}/${Date.now()}_${file.name}`

    const { error: uploadError } = await supabase.storage
      .from('documents')
      .upload(filePath, file)

    if (uploadError) {
      setError(`File upload failed: ${uploadError.message}`)
      setUploadingFile(false)
      return
    }

    setUploadingFile(false)
    setSuccess('File uploaded!')
    setTimeout(() => setSuccess(''), 3000)

    // Refresh document list
    await loadDocuments(userId)
  }

  async function handleDeleteDoc(fileName: string) {
    if (!userId) return
    const { error: delError } = await supabase.storage
      .from('documents')
      .remove([`${userId}/${fileName}`])

    if (delError) {
      setError(`Delete failed: ${delError.message}`)
      return
    }

    setDocuments(prev => prev.filter(d => d.name !== fileName))
  }

  async function handleDownloadDoc(fileName: string) {
    if (!userId) return
    const { data, error: dlError } = await supabase.storage
      .from('documents')
      .download(`${userId}/${fileName}`)

    if (dlError || !data) {
      setError(`Download failed: ${dlError?.message}`)
      return
    }

    // Trigger browser download
    const url = URL.createObjectURL(data)
    const a = document.createElement('a')
    a.href = url
    a.download = fileName
    a.click()
    URL.revokeObjectURL(url)
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    setError('')
    setSuccess('')

    const { error: profileErr } = await supabase
      .from('profiles')
      .upsert({
        id: userId,
        full_name: fullName,
        bio,
        website,
        plan,
        department,
        updated_at: new Date().toISOString(),
      } as any)

    if (profileErr) {
      setError(profileErr.message)
      setSaving(false)
      return
    }

    // Also update user_metadata — so we can test what backup captures
    const { error: metaErr } = await supabase.auth.updateUser({
      data: { full_name: fullName, plan, department },
    })

    if (metaErr) {
      setError(metaErr.message)
      setSaving(false)
      return
    }

    // Refresh metadata display
    const { data: { user } } = await supabase.auth.getUser()
    if (user) setUserMeta(user.user_metadata ?? {})

    setSuccess('Profile saved successfully!')
    setSaving(false)
  }

  function formatFileSize(bytes: number) {
    if (bytes < 1024) return bytes + ' B'
    if (bytes < 1048576) return (bytes / 1024).toFixed(1) + ' KB'
    return (bytes / 1048576).toFixed(1) + ' MB'
  }

  const initials = fullName
    ? fullName.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
    : userEmail[0]?.toUpperCase() ?? '?'

  const planColors: Record<string, string> = {
    free: 'badge-blue',
    pro: 'badge-purple',
    enterprise: 'badge-green',
  }

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '60vh' }}>
        <span className="spinner" style={{ width: 32, height: 32 }} />
      </div>
    )
  }

  return (
    <div className="animate-in">
      <div className="page-header">
        <div className="page-header-left">
          <h1>My Profile</h1>
          <p>Manage your account information and metadata</p>
        </div>
      </div>

      {/* Profile header strip */}
      <div className="card mb-6" style={{ padding: '1.5rem' }}>
        <div className="profile-header">
          {/* Avatar with upload */}
          <div className="avatar-upload-wrapper" onClick={() => avatarInputRef.current?.click()}>
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt="Avatar"
                className="avatar avatar-lg"
                style={{ objectFit: 'cover' }}
              />
            ) : (
              <div className="avatar avatar-lg">{initials}</div>
            )}
            <div className="avatar-overlay">
              {uploadingAvatar ? (
                <span className="spinner" />
              ) : (
                <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path d="M23 19a2 2 0 01-2 2H3a2 2 0 01-2-2V8a2 2 0 012-2h4l2-3h6l2 3h4a2 2 0 012 2z"/>
                  <circle cx="12" cy="13" r="4"/>
                </svg>
              )}
            </div>
            <input
              ref={avatarInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              onChange={handleAvatarUpload}
              style={{ display: 'none' }}
            />
          </div>

          <div>
            <h2 style={{ marginBottom: '0.25rem' }}>{fullName || userEmail}</h2>
            <p className="text-muted text-sm" style={{ marginBottom: '0.5rem' }}>{userEmail}</p>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              <span className={`badge ${planColors[plan] ?? 'badge-blue'}`}>
                {plan}
              </span>
              {department && <span className="chip">{department}</span>}
              {(userMeta?.role === 'admin' || appMeta?.role === 'admin') && (
                <span className="badge badge-yellow">admin</span>
              )}
            </div>
          </div>
        </div>
      </div>

      {error   && <div className="alert alert-error mb-4"><span>⚠</span> <span>{error}</span></div>}
      {success && <div className="alert alert-success mb-4"><span>✓</span> <span>{success}</span></div>}

      <div className="grid-2" style={{ gap: '1.5rem', alignItems: 'start' }}>
        {/* Left column: Edit form + File upload */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {/* Edit form */}
          <div className="card animate-in-delay">
            <p className="section-title">Edit Profile</p>

            <form className="form" onSubmit={handleSave}>
              <div className="field">
                <label htmlFor="full-name">Full name</label>
                <input id="full-name" type="text" value={fullName} onChange={e => setFullName(e.target.value)} placeholder="Jane Doe" />
              </div>

              <div className="field">
                <label htmlFor="bio">Bio</label>
                <textarea id="bio" value={bio} onChange={e => setBio(e.target.value)} placeholder="Tell us a bit about yourself…" />
              </div>

              <div className="field">
                <label htmlFor="website">Website</label>
                <input id="website" type="url" value={website} onChange={e => setWebsite(e.target.value)} placeholder="https://yoursite.com" />
              </div>

              <div className="grid-2">
                <div className="field">
                  <label htmlFor="plan">Plan</label>
                  <select id="plan" value={plan} onChange={e => setPlan(e.target.value)}>
                    <option value="free">Free</option>
                    <option value="pro">Pro</option>
                    <option value="enterprise">Enterprise</option>
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="department">Department</label>
                  <input id="department" type="text" value={department} onChange={e => setDepartment(e.target.value)} placeholder="Engineering" />
                </div>
              </div>

              <button id="btn-save-profile" type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? <><span className="spinner" /> Saving…</> : 'Save changes'}
              </button>
            </form>
          </div>

          {/* Document upload */}
          <div className="card animate-in-delay-2">
            <p className="section-title">Documents</p>
            <p className="text-muted text-xs mb-4">
              Upload files to the <code style={{ color: '#a78bfa' }}>documents</code> storage bucket (PDF, DOCX, images — max 10 MB)
            </p>

            <div
              className="upload-dropzone"
              onClick={() => fileInputRef.current?.click()}
            >
              {uploadingFile ? (
                <span className="spinner" style={{ width: 24, height: 24 }} />
              ) : (
                <>
                  <svg width="28" height="28" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24" style={{ opacity: 0.5 }}>
                    <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/>
                    <polyline points="17 8 12 3 7 8"/>
                    <line x1="12" y1="3" x2="12" y2="15"/>
                  </svg>
                  <span>Click to upload a file</span>
                  <span className="text-xs text-muted">PDF, DOCX, TXT, JPEG, PNG — up to 10 MB</span>
                </>
              )}
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.doc,.docx,.txt,.jpg,.jpeg,.png,.webp"
                onChange={handleFileUpload}
                style={{ display: 'none' }}
              />
            </div>

            {/* Files list */}
            {loadingDocs ? (
              <div style={{ textAlign: 'center', padding: '1rem' }}>
                <span className="spinner" />
              </div>
            ) : documents.length > 0 ? (
              <div className="file-list mt-4">
                {documents.map(doc => (
                  <div key={doc.name} className="file-item">
                    <div className="file-icon">
                      {doc.name.endsWith('.pdf') ? (
                        <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24">
                          <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/>
                          <polyline points="14 2 14 8 20 8"/>
                          <line x1="16" y1="13" x2="8" y2="13"/>
                          <line x1="16" y1="17" x2="8" y2="17"/>
                        </svg>
                      ) : (
                        <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24">
                          <rect x="3" y="3" width="18" height="18" rx="2"/>
                          <circle cx="8.5" cy="8.5" r="1.5"/>
                          <polyline points="21 15 16 10 5 21"/>
                        </svg>
                      )}
                    </div>
                    <div className="file-info">
                      <span className="file-name">{doc.name.replace(/^\d+_/, '')}</span>
                      <span className="text-muted text-xs">{formatFileSize(doc.size)}</span>
                    </div>
                    <div className="file-actions">
                      <button className="btn btn-ghost btn-sm" onClick={() => handleDownloadDoc(doc.name)} title="Download">
                        <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                          <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/>
                          <polyline points="7 10 12 15 17 10"/>
                          <line x1="12" y1="15" x2="12" y2="3"/>
                        </svg>
                      </button>
                      <button className="btn btn-ghost btn-sm" onClick={() => handleDeleteDoc(doc.name)} title="Delete" style={{ color: 'var(--error)' }}>
                        <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                          <polyline points="3 6 5 6 21 6"/>
                          <path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/>
                        </svg>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-muted text-xs mt-4" style={{ textAlign: 'center' }}>No documents uploaded yet</p>
            )}
          </div>
        </div>

        {/* Right column: Metadata inspector */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div className="card animate-in-delay-2">
            <p className="section-title">User Metadata (user_metadata)</p>
            <p className="text-muted text-xs mb-4">Stored in <code style={{ color: '#a78bfa' }}>auth.users.raw_user_meta_data</code></p>
            <pre className="meta-box">{JSON.stringify(userMeta, null, 2)}</pre>
          </div>

          <div className="card">
            <p className="section-title">App Metadata (app_metadata)</p>
            <p className="text-muted text-xs mb-4">Stored in <code style={{ color: '#a78bfa' }}>auth.users.raw_app_meta_data</code></p>
            <pre className="meta-box">{JSON.stringify(appMeta, null, 2)}</pre>
          </div>

          <div className="card">
            <p className="section-title">User ID</p>
            <pre className="meta-box" style={{ fontSize: '0.7rem' }}>{userId}</pre>
          </div>
        </div>
      </div>
    </div>
  )
}
