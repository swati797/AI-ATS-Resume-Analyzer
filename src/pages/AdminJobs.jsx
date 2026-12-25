import React, { useContext, useEffect, useMemo, useState } from 'react'
import AuthContext from '../context/AuthContext'
import StatusBadge from '../components/StatusBadge'
import EmptyState from '../components/EmptyState'
import { IconBriefcase, IconPlus, IconSearch } from '../components/PortalIcons'

export default function AdminJobs() {
  const { authFetch } = useContext(AuthContext)
  const [jobs, setJobs] = useState([])
  const [companies, setCompanies] = useState([])
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [form, setForm] = useState({
    companyId: '',
    jobTitle: '',
    location: '',
    salary: '',
    minimumCGPA: '0',
    applicationDeadline: '',
  })

  const load = async () => {
    setLoading(true)
    try {
      const [jRes, cRes] = await Promise.all([
        authFetch('/api/jobs'),
        authFetch('/api/companies'),
      ])
      const [jData, cData] = await Promise.all([
        jRes.ok ? jRes.json() : [],
        cRes.ok ? cRes.json() : [],
      ])
      setJobs(Array.isArray(jData) ? jData : [])
      setCompanies(Array.isArray(cData) ? cData : [])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const remove = async (id) => {
    if (!confirm('Delete job?')) return
    await authFetch('/api/jobs/' + id, { method: 'DELETE' })
    load()
  }

  const toggle = async (job) => {
    await authFetch('/api/jobs/' + job._id, {
      method: 'PUT',
      body: JSON.stringify({ status: job.status === 'open' ? 'closed' : 'open' }),
    })
    load()
  }

  const createJob = async (e) => {
    e.preventDefault()
    if (!form.jobTitle.trim() || !form.companyId) return
    const res = await authFetch('/api/jobs', {
      method: 'POST',
      body: JSON.stringify({
        ...form,
        minimumCGPA: Number(form.minimumCGPA) || 0,
        status: 'open',
      }),
    })
    if (res.ok) {
      setModalOpen(false)
      setForm({
        companyId: companies[0]?._id || '',
        jobTitle: '',
        location: '',
        salary: '',
        minimumCGPA: '0',
        applicationDeadline: '',
      })
      load()
    }
  }

  const filtered = useMemo(() => {
    return jobs.filter((j) => {
      const matchesStatus =
        statusFilter === 'all' || (j.status || 'open') === statusFilter
      const q = query.trim().toLowerCase()
      const text = `${j.jobTitle || ''} ${j.companyId?.companyName || ''} ${j.location || ''}`.toLowerCase()
      return matchesStatus && (!q || text.includes(q))
    })
  }, [jobs, statusFilter, query])

  return (
    <div className="portal-card">
      <div className="portal-toolbar">
        <div>
          <h2 className="portal-card-title">Jobs</h2>
          <p className="portal-card-subtitle">
            Manage campus job postings, activation status, and deadlines
          </p>
        </div>

        <div className="portal-toolbar-group">
          <div className="position-relative d-flex align-items-center">
            <span className="position-absolute ms-2 text-muted" style={{ pointerEvents: 'none' }}>
              <IconSearch size={14} />
            </span>
            <input
              type="search"
              className="form-control form-control-sm ps-4"
              placeholder="Search jobs..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              style={{ minWidth: 190 }}
            />
          </div>
          <select
            className="form-select form-select-sm"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            style={{ width: 130 }}
          >
            <option value="all">All Status</option>
            <option value="open">Open</option>
            <option value="closed">Closed</option>
          </select>
          <button
            className="btn btn-primary btn-sm d-inline-flex align-items-center gap-1"
            onClick={() => {
              setForm((prev) => ({
                ...prev,
                companyId: prev.companyId || companies[0]?._id || '',
              }))
              setModalOpen(true)
            }}
          >
            <IconPlus size={15} />
            <span>Create Job</span>
          </button>
        </div>
      </div>

      {loading ? (
        <div className="text-center py-4 text-muted">Loading jobs...</div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<IconBriefcase size={22} />}
          title="No jobs found"
          message="Create a job posting or adjust your filters."
        />
      ) : (
        <div className="portal-table-wrap">
          <table className="portal-table">
            <thead>
              <tr>
                <th>Job Title</th>
                <th>Company</th>
                <th>Location</th>
                <th>Deadline</th>
                <th>Status</th>
                <th className="text-end">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((j) => (
                <tr key={j._id}>
                  <td className="portal-table-title">{j.jobTitle}</td>
                  <td>{j.companyId?.companyName || '—'}</td>
                  <td>{j.location || '—'}</td>
                  <td>
                    {j.applicationDeadline
                      ? new Date(j.applicationDeadline).toLocaleDateString()
                      : 'Open'}
                  </td>
                  <td>
                    <StatusBadge status={j.status === 'open' ? 'Active' : 'Closed'} />
                  </td>
                  <td className="text-end">
                    <div className="d-inline-flex gap-2">
                      <button
                        className="btn btn-sm btn-outline-secondary"
                        onClick={() => toggle(j)}
                      >
                        {j.status === 'open' ? 'Deactivate' : 'Activate'}
                      </button>
                      <button
                        className="btn btn-sm btn-outline-danger"
                        onClick={() => remove(j._id)}
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {modalOpen && (
        <div className="portal-modal-backdrop" role="dialog" aria-modal="true" aria-label="Create Job">
          <div className="portal-modal">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h5 className="fw-bold mb-0">Create Job</h5>
              <button type="button" className="btn-close" onClick={() => setModalOpen(false)} aria-label="Close" />
            </div>
            <form onSubmit={createJob}>
              <div className="mb-3">
                <label className="form-label small">Company *</label>
                <select
                  className="form-select"
                  value={form.companyId}
                  onChange={(e) => setForm({ ...form, companyId: e.target.value })}
                  required
                >
                  <option value="">Select company...</option>
                  {companies.map((c) => (
                    <option key={c._id} value={c._id}>
                      {c.companyName}
                    </option>
                  ))}
                </select>
              </div>
              <div className="mb-3">
                <label className="form-label small">Job Title *</label>
                <input
                  className="form-control"
                  value={form.jobTitle}
                  onChange={(e) => setForm({ ...form, jobTitle: e.target.value })}
                  required
                />
              </div>
              <div className="row g-3 mb-3">
                <div className="col-md-6">
                  <label className="form-label small">Location</label>
                  <input
                    className="form-control"
                    value={form.location}
                    onChange={(e) => setForm({ ...form, location: e.target.value })}
                  />
                </div>
                <div className="col-md-6">
                  <label className="form-label small">Package / Salary</label>
                  <input
                    className="form-control"
                    value={form.salary}
                    onChange={(e) => setForm({ ...form, salary: e.target.value })}
                  />
                </div>
                <div className="col-md-6">
                  <label className="form-label small">Min CGPA</label>
                  <input
                    type="number"
                    step="0.1"
                    className="form-control"
                    value={form.minimumCGPA}
                    onChange={(e) => setForm({ ...form, minimumCGPA: e.target.value })}
                  />
                </div>
                <div className="col-md-6">
                  <label className="form-label small">Deadline</label>
                  <input
                    type="date"
                    className="form-control"
                    value={form.applicationDeadline}
                    onChange={(e) => setForm({ ...form, applicationDeadline: e.target.value })}
                  />
                </div>
              </div>
              <div className="d-flex justify-content-end gap-2">
                <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Create Job
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
