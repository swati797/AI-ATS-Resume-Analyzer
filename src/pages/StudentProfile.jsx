import React, { useContext, useEffect, useState } from 'react'
import AuthContext from '../context/AuthContext'

export default function StudentProfile() {
  const { authFetch } = useContext(AuthContext)
  const [profile, setProfile] = useState(null)
  const [editing, setEditing] = useState(false)
  const [form, setForm] = useState({})
  const [msg, setMsg] = useState('')

  useEffect(() => {
    const load = async () => {
      const res = await authFetch('/api/students/me/profile')
      const data = await res.json()
      if (res.ok) {
        setProfile(data)
        setForm(data)
      }
    }
    load()
  }, [])

  const handle = (e) => setForm({ ...form, [e.target.name]: e.target.value })

  const save = async () => {
    setMsg('')
    const res = await authFetch('/api/students/me/profile', {
      method: 'PUT',
      body: JSON.stringify(form),
    })
    const data = await res.json()
    if (!res.ok) return setMsg(data.message || 'Update failed')
    setProfile(data)
    setEditing(false)
    setMsg('Profile updated')
  }

  if (!profile) {
    return (
      <div className="portal-card text-center py-5 text-muted">
        Loading student profile...
      </div>
    )
  }

  const fields = ['enrollmentNumber', 'course', 'branch', 'year', 'cgpa', 'phone', 'skills']
  const filled = fields.filter((f) => {
    const v = profile[f]
    if (Array.isArray(v)) return v.filter(Boolean).length > 0
    return v !== undefined && v !== null && String(v).trim().length > 0
  }).length
  const completion = Math.round((filled / fields.length) * 100)

  return (
    <div className="portal-card">
      <div className="portal-card-header">
        <div>
          <h2 className="portal-card-title">My Profile</h2>
          <p className="portal-card-subtitle">
            Academic details, skills, and certifications visible to recruiters
          </p>
        </div>
        <div className="d-flex align-items-center gap-3">
          <div style={{ minWidth: 160 }}>
            <div className="d-flex justify-content-between small fw-semibold mb-1">
              <span>Completion</span>
              <span style={{ color: '#4338ca' }}>{completion}%</span>
            </div>
            <div className="portal-progress-track">
              <div className="portal-progress-fill" style={{ width: `${completion}%` }} />
            </div>
          </div>
          {!editing && (
            <button
              className="btn btn-outline-primary btn-sm"
              onClick={() => setEditing(true)}
            >
              Edit Profile
            </button>
          )}
        </div>
      </div>

      {msg && <div className="alert alert-info">{msg}</div>}

      {!editing ? (
        <div className="row g-3 mt-1">
          {[
            ['Name', profile.userId?.name],
            ['Email', profile.userId?.email],
            ['Phone', profile.phone],
            ['Enrollment Number', profile.enrollmentNumber],
            ['Course', profile.course],
            ['Branch', profile.branch],
            ['Academic Year', profile.year],
            ['CGPA', profile.cgpa],
            ['Backlogs', profile.backlogs ?? 0],
            [
              'Skills',
              Array.isArray(profile.skills) ? profile.skills.join(', ') : profile.skills,
            ],
            [
              'Certifications',
              Array.isArray(profile.certifications)
                ? profile.certifications.join(', ')
                : profile.certifications,
            ],
          ].map(([label, value]) => (
            <div className="col-12 col-md-6" key={label}>
              <div
                className="p-3 rounded-3 h-100"
                style={{ background: '#f8fafc', border: '1px solid #e2e8f0' }}
              >
                <div className="small text-muted fw-semibold mb-1">{label}</div>
                <div className="fw-semibold" style={{ color: '#0f172a' }}>
                  {value !== undefined && value !== null && String(value).trim() !== ''
                    ? value
                    : '—'}
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="row g-3 mt-1">
          <div className="col-md-6">
            <label className="form-label small">Name</label>
            <input name="userId.name" value={form.userId?.name || ''} className="form-control" disabled />
          </div>
          <div className="col-md-6">
            <label className="form-label small">Email</label>
            <input name="userId.email" value={form.userId?.email || ''} className="form-control" disabled />
          </div>
          <div className="col-md-6">
            <label className="form-label small">Phone</label>
            <input name="phone" value={form.phone || ''} onChange={handle} className="form-control" />
          </div>
          <div className="col-md-6">
            <label className="form-label small">Enrollment</label>
            <input name="enrollmentNumber" value={form.enrollmentNumber || ''} onChange={handle} className="form-control" />
          </div>
          <div className="col-md-4">
            <label className="form-label small">Course</label>
            <input name="course" value={form.course || ''} onChange={handle} className="form-control" />
          </div>
          <div className="col-md-4">
            <label className="form-label small">Branch</label>
            <input name="branch" value={form.branch || ''} onChange={handle} className="form-control" />
          </div>
          <div className="col-md-4">
            <label className="form-label small">Year</label>
            <input name="year" value={form.year || ''} onChange={handle} className="form-control" />
          </div>
          <div className="col-md-4">
            <label className="form-label small">CGPA</label>
            <input name="cgpa" value={form.cgpa || ''} onChange={handle} className="form-control" />
          </div>
          <div className="col-md-4">
            <label className="form-label small">Backlogs</label>
            <input name="backlogs" value={form.backlogs || ''} onChange={handle} className="form-control" />
          </div>
          <div className="col-md-4">
            <label className="form-label small">Skills (comma separated)</label>
            <input
              name="skills"
              value={Array.isArray(form.skills) ? form.skills.join(', ') : form.skills || ''}
              onChange={(e) =>
                setForm({
                  ...form,
                  skills: e.target.value.split(',').map((s) => s.trim()),
                })
              }
              className="form-control"
            />
          </div>
          <div className="col-12">
            <label className="form-label small">Certifications (comma separated)</label>
            <input
              name="certifications"
              value={
                Array.isArray(form.certifications)
                  ? form.certifications.join(', ')
                  : form.certifications || ''
              }
              onChange={(e) =>
                setForm({
                  ...form,
                  certifications: e.target.value.split(',').map((s) => s.trim()),
                })
              }
              className="form-control"
            />
          </div>
          <div className="col-12 d-flex gap-2 mt-2">
            <button className="btn btn-primary" onClick={save}>
              Save Changes
            </button>
            <button className="btn btn-secondary" onClick={() => setEditing(false)}>
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
